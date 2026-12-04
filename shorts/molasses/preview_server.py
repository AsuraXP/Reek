#!/usr/bin/env python3
"""Static + HTTP Range server for previewing shorts/molasses on 0.0.0.0:8080."""
import os, re, sys, mimetypes, http.server

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("audio/wav", ".wav")

class RangeHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def guess_type(self, path):
        if path.endswith(".js"):
            return "application/javascript"
        if path.endswith(".mp4"):
            return "video/mp4"
        return super().guess_type(path)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_HEAD(self):
        if self.path.split("?")[0] in ("/", "/index.html"):
            self.path = "/preview.html"
        return super().do_HEAD()

    def do_GET(self):
        if self.path.split("?")[0] in ("/", "/index.html"):
            self.path = "/preview.html"
        path = self.translate_path(self.path)
        if not os.path.isfile(path):
            return super().do_GET()

        rng = self.headers.get("Range")
        size = os.path.getsize(path)
        ctype = self.guess_type(path)
        # ?download (or ?download=1) forces a one-click "Save as" instead of inline playback.
        attachment = None
        if re.search(r"[?&]download(=|&|$)", self.path):
            attachment = f'attachment; filename="{os.path.basename(path)}"'

        def _common(code):
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            if attachment:
                self.send_header("Content-Disposition", attachment)

        try:
            if rng:
                m = re.match(r"bytes=(\d*)-(\d*)", rng)
                if m:
                    start = int(m.group(1)) if m.group(1) else 0
                    end = int(m.group(2)) if m.group(2) else size - 1
                    end = min(end, size - 1)
                    if start <= end < size:
                        length = end - start + 1
                        _common(206)
                        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                        self.send_header("Content-Length", str(length))
                        self.end_headers()
                        with open(path, "rb") as f:
                            f.seek(start)
                            remaining = length
                            while remaining > 0:
                                chunk = f.read(min(65536, remaining))
                                if not chunk:
                                    break
                                self.wfile.write(chunk)
                                remaining -= len(chunk)
                        return

            _common(200)
            self.send_header("Content-Length", str(size))
            self.end_headers()
            with open(path, "rb") as f:
                while True:
                    chunk = f.read(65536)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *a):
        pass

if __name__ == "__main__":
    srv = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), RangeHandler)
    print(f"Preview server listening on http://0.0.0.0:{PORT}", flush=True)
    srv.serve_forever()
