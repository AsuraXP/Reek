#!/usr/bin/env python3
"""Render frames via bundled Kaleido HeadlessChrome + SwiftShader WebGL2.
Usage: python3 render_kaleido.py <outdir> <frames: "a-b" or "1,2,3"> [step] [quality] [workers]
Supports RESUME=1 env var to skip existing JPEGs.
"""
import os, sys, json, time, base64, http.server, threading, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

KALEIDO_EXE = "/tmp/envtest/kaleido/kaleido/executable/kaleido"

def parse_frames(spec, step=1):
    out = []
    for part in spec.split(","):
        if "-" in part:
            a, b = map(int, part.split("-"))
            out.extend(range(a, b + 1, step))
        else:
            out.append(int(part))
    return out

def main():
    outdir = sys.argv[1]
    spec = sys.argv[2]
    step = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    qual = float(sys.argv[4]) if len(sys.argv) > 4 else 0.95
    workers = int(sys.argv[5]) if len(sys.argv) > 5 else 2

    os.makedirs(outdir, exist_ok=True)
    frames = parse_frames(spec, step)
    if os.environ.get("RESUME"):
        frames = [f for f in frames if not os.path.exists(os.path.join(outdir, f"f{f:04d}.jpg"))]
    if not frames:
        print("All frames already rendered.")
        return

    web_dir = os.path.abspath(os.environ.get("WEB", "web"))
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw): super().__init__(*a, directory=web_dir, **kw)
        def guess_type(self, path):
            if path.endswith(".js"): return "application/javascript"
            return super().guess_type(path)
        def end_headers(self):
            self.send_header("Access-Control-Allow-Origin", "*")
            super().end_headers()
        def log_message(self, *a): pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    dbg = os.environ.get("HASH", "")
    shim_js = f"""
if (!CanvasRenderingContext2D.prototype.roundRect) {{
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {{
    if (typeof r === 'number') r = {{tl:r, tr:r, br:r, bl:r}};
    else if (Array.isArray(r)) r = {{tl:r[0]||0, tr:r[1]||0, br:r[2]||0, bl:r[3]||0}};
    else r = r || {{tl:0, tr:0, br:0, bl:0}};
    this.moveTo(x + r.tl, y);
    this.lineTo(x + w - r.tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    this.lineTo(x + w, y + h - r.br);
    this.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    this.lineTo(x + r.bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    this.lineTo(x, y + r.tl);
    this.quadraticCurveTo(x, y, x + r.tl, y);
    return this;
  }};
}}
window._readyP = null;
window.__err = null;
window.addEventListener('error', e => {{ window.__err = 'PAGE: ' + e.message + ' @' + (e.filename||'').split('/').pop() + ':' + e.lineno; }});
window.addEventListener('unhandledrejection', e => {{ window.__err = 'REJECT: ' + String((e.reason && (e.reason.stack || e.reason.message)) || e.reason); }});
function ensureLoaded() {{
  if (!window._readyP) {{
    window._readyP = (async () => {{
      const c = document.createElement('canvas');
      c.id = 'c'; c.width = 1080; c.height = 1920;
      document.body.appendChild(c);
      if ("{dbg}" === "#nd") window.DEBUG_ND = 1;
      if ("{dbg}" === "#e") window.DEBUG_E = 1;
      try {{ await import('http://127.0.0.1:{port}/main.js'); }}
      catch (e) {{ window.__err = 'IMPORT: ' + String((e && e.stack) || e); }}
      return true;
    }})();
  }}
  return window._readyP;
}}
window.Plotly = {{
  version: "2.0.0",
  toImage: async function(fig, opts) {{
    await ensureLoaded();
    if (window.__err) return btoa(unescape(encodeURIComponent('__ERR__' + window.__err)));
    const f = fig && fig.data && fig.data[0] ? fig.data[0].frame : 0;
    try {{ window.__DBG = ('{dbg}' === '#dbg'); window.renderFrame(f); if (window.__dbg) return btoa(unescape(encodeURIComponent('__DBG__' + JSON.stringify(window.__dbg)))); }}
    catch (e) {{ return btoa(unescape(encodeURIComponent('__ERR__RENDER: ' + String((e && e.stack) || e)))); }}
    return document.getElementById('c').toDataURL('image/jpeg', {qual}).split(',')[1];
  }}
}};
"""
    fd, shim_path = tempfile.mkstemp(suffix=".js", prefix="kaleido_shim_")
    with os.fdopen(fd, "w") as fp:
        fp.write(shim_js)

    lock = threading.Lock()
    done_cnt = [0]
    t0 = time.time()
    total = len(frames)
    chunks = [frames[i::workers] for i in range(workers) if frames[i::workers]]

    def worker(sub_frames):
        cmd = [
            KALEIDO_EXE, "plotly",
            f"--plotlyjs={Path(shim_path).as_uri()}",
            "--no-sandbox", "--disable-dev-shm-usage",
            "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist",
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        init = proc.stdout.readline()
        if '"code": 0' not in init:
            raise RuntimeError(f"Kaleido init failed: {init} / {proc.stderr.read()}")
        try:
            for f in sub_frames:
                req = json.dumps({"data": {"data": [{"frame": f}], "layout": {}}, "format": "jpeg", "width": 100, "height": 100, "scale": 1})
                proc.stdin.write(req + "\n")
                proc.stdin.flush()
                line = proc.stdout.readline()
                if not line:
                    raise RuntimeError(f"Kaleido exited early on frame {f}: {proc.stderr.read()}")
                resp = json.loads(line)
                if resp.get("code") != 0:
                    raise RuntimeError(f"Frame {f} error: {resp}")
                result = base64.b64decode(resp["result"])
                if result.startswith(b"__DBG__"):
                    print(result.decode('utf-8', 'replace')[:3000]); return
                if result.startswith(b"__ERR__"):
                    raise RuntimeError(f"Frame {f} JS error:\n{result.decode('utf-8', 'replace')[:4000]}")
                out_file = os.path.join(outdir, f"f{f:04d}.jpg")
                with open(out_file, "wb") as fp:
                    fp.write(base64.b64decode(resp["result"]))
                with lock:
                    done_cnt[0] += 1
                    c = done_cnt[0]
                    if c % 25 == 0 or c == total:
                        el = time.time() - t0
                        rate = el / c
                        eta = rate * (total - c)
                        print(f"[{c}/{total}] {rate:.2f}s/frame elapsed={el:.1f}s eta={eta:.1f}s", flush=True)
        finally:
            proc.terminate()
            proc.wait()

    try:
        with ThreadPoolExecutor(max_workers=len(chunks)) as ex:
            futs = [ex.submit(worker, ch) for ch in chunks]
            for fu in futs:
                fu.result()
    finally:
        srv.shutdown()
        if os.path.exists(shim_path):
            os.remove(shim_path)
    print(f"done {total} frames in {time.time()-t0:.1f}s ({(time.time()-t0)/total:.2f}s/frame effective)")

if __name__ == "__main__":
    main()
