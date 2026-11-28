// Flat-with-dark-seams painting helpers for the Canvas2D renderer (same look rules as engine/paint.js).
// Deterministic: every brush is seeded. Units are pixels at 1080x1920 unless a function says otherwise.
import { createCanvas } from '@napi-rs/canvas';

export const INK = '#241726';
export const cv = (w, h) => createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
export const rng = (seed) => { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const mix = (a, b, t) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, '0');
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
export const shade = (c, k) => mix(c, k < 1 ? '#000000' : '#ffffff', k < 1 ? 1 - k : k - 1);
export const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// ---------------- paths ----------------
export const pathClosed = (g, pts) => {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
};
export const pathOpen = (g, pts) => {
  g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
};
/** closed organic curve through the points (midpoint quadratics) */
export const pathSmooth = (g, pts) => {
  const n = pts.length; g.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]); g.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); g.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
  g.closePath();
};
export const poly = (g, pts, fill, inkW = 0, inkCol = INK) => {
  if (!pts || pts.length < 2) return;
  pathClosed(g, pts);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (inkW > 0) { g.lineWidth = inkW; g.strokeStyle = inkCol; g.lineJoin = 'round'; g.stroke(); }
};
export const blob = (g, pts, fill, inkW = 0, inkCol = INK) => {
  if (!pts || pts.length < 2) return;
  pathSmooth(g, pts);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (inkW > 0) { g.lineWidth = inkW; g.strokeStyle = inkCol; g.lineJoin = 'round'; g.stroke(); }
};
export const line = (g, pts, w, col = INK, cap = 'round') => {
  if (!pts || pts.length < 2) return;
  g.lineCap = cap; g.lineJoin = 'round';
  pathOpen(g, pts); g.lineWidth = w; g.strokeStyle = col; g.stroke();
};
/** line with a soft outer ink seam (the kit's "band") */
export const band = (g, pts, fill, w, rim = 1.8, cap = 'round') => {
  g.lineCap = cap; g.lineJoin = 'round';
  pathOpen(g, pts); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
  pathOpen(g, pts); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  g.lineCap = 'round';
};
export const ell = (g, cx, cy, rx, ry, fill, inkW = 0, rot = 0) => {
  g.beginPath(); g.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (inkW > 0) { g.lineWidth = inkW; g.strokeStyle = INK; g.stroke(); }
};
export const arcPath = (cx, cy, r, a0, a1) => { const o = []; for (let i = 0; i <= 32; i++) { const a = a0 + (a1 - a0) * i / 32; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
export const rrect = (x0, y0, x1, y1, r) => {
  const o = [], q = Math.PI / 2;
  const corners = [[x1 - r, y0 + r, -q, 0], [x1 - r, y1 - r, 0, q], [x0 + r, y1 - r, q, 2 * q], [x0 + r, y0 + r, 2 * q, 3 * q]];
  for (const [cx, cy, a0, a1] of corners) for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return o;
};

// ---------------- colour fills ----------------
export const gradV = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
export const gradDir = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => gr.addColorStop(t, c)); return gr; };
/** filled shape lit from `ang` (radians): base colour, fading to a darker edge */
export const litFill = (g, pts, base, dark, ang = -2.1, flat = 0.34) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) * 0.62;
  const gr = gradDir(g, cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, cx - Math.cos(ang) * r, cy - Math.sin(ang) * r, [[0, base], [flat, base], [1, dark]]);
  pathClosed(g, pts); g.fillStyle = gr; g.fill();
};
export const speckle = (g, x0, y0, x1, y1, r, n, cols, rad = [1, 3]) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.beginPath(); g.ellipse(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), rad[0] + r() * rad[1], rad[0] + r() * rad[1] * 0.7, r() * 3, 0, 7); g.fill(); }
};
/** dashed hand-inked hatching inside the current clip */
export const hatch = (g, x0, y0, x1, y1, step, col, w = 1.4, ang = 0.7) => {
  g.save(); g.strokeStyle = col; g.lineWidth = w;
  const dx = Math.cos(ang), dy = Math.sin(ang), L = Math.hypot(x1 - x0, y1 - y0);
  for (let d = -L; d < L; d += step) { const cx = (x0 + x1) / 2 + d * -dy, cy = (y0 + y1) / 2 + d * dx; line(g, [[cx - dx * L / 2, cy - dy * L / 2], [cx + dx * L / 2, cy + dy * L / 2]], w, col); }
  g.restore();
};

// ---------------- noise / texture ----------------
const noiseCache = new Map();
export function noiseTile(seed = 7, size = 256) {
  const k = seed + ':' + size;
  if (noiseCache.has(k)) return noiseCache.get(k);
  const c = cv(size, size), g = c.getContext('2d'), r = rng(seed);
  const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = 118 + (r() - 0.5) * 210; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  noiseCache.set(k, c); return c;
}
export function grain(g, W, H, alpha = 0.05, f = 0, mode = 'overlay') {
  const t = noiseTile(11, 256);
  g.save(); g.globalCompositeOperation = mode; g.globalAlpha = alpha;
  const ox = ((f * 61) % 256), oy = ((f * 97) % 256);
  for (let y = -oy; y < H; y += 256) for (let x = -ox; x < W; x += 256) g.drawImage(t, x, y);
  g.restore();
}
/** vertical paper/canvas tooth for the whole frame */
export function paperTooth(g, W, H) {
  const t = noiseTile(23, 256);
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.16;
  for (let y = 0; y < H; y += 256) for (let x = 0; x < W; x += 256) g.drawImage(t, x, y);
  g.restore();
}

// ---------------- scenery brushes ----------------
/** ridge silhouette from seeded noise; returns closed points down to `floor` */
export function ridge(seed, x0, x1, baseY, amp, floor = 2200, n = 26, jag = 0.5) {
  const r = rng(seed), ph = [r() * 9, r() * 9, r() * 9], pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = lerp(x0, x1, t);
    const y = baseY - amp * (0.55 * Math.sin(t * 6.1 + ph[0]) + 0.3 * Math.sin(t * 13.7 + ph[1]) + 0.15 * Math.sin(t * 27.1 + ph[2]));
    pts.push([x, y + (r() - 0.5) * amp * 0.12 * jag]);
  }
  return [...pts, [x1, floor], [x0, floor]];
}
/** a clean two-facet mountain with an inked ridge line and a soft snow cap */
export function mountain(g, seed, cx, baseY, w, h, opts = {}) {
  const { col = '#8fa7b8', dark = '#6d8296', snow = 0.4, inkW = 0, snowCol = '#f7f9fc', snowShadow } = opts;
  const r = rng(seed);
  const ax = cx + (r() - 0.5) * w * 0.18, apex = [ax, baseY - h];
  const lx = cx - w / 2, rx = cx + w / 2;
  const midL = [lerp(lx, ax, 0.55), lerp(baseY, apex[1], 0.42) + (r() - 0.5) * h * 0.08];
  const midR = [lerp(rx, ax, 0.55), lerp(baseY, apex[1], 0.4) + (r() - 0.5) * h * 0.08];
  const left = [apex, midL, [lx, baseY + 6], [ax, baseY + 6]];
  const right = [apex, midR, [rx, baseY + 6], [ax, baseY + 6]];
  litFill(g, left, mix(col, '#ffffff', 0.12), mix(col, '#ffffff', 0.02), -2.1, 0.5);
  litFill(g, right, dark, mix(dark, INK, 0.25), -2.4, 0.45);
  if (inkW) { line(g, [apex, midL, [lx, baseY + 6]], inkW, rgba(INK, 0.55)); line(g, [apex, midR, [rx, baseY + 6]], inkW, rgba(INK, 0.55)); line(g, [apex, [ax, baseY + 6]], inkW * 0.9, rgba(INK, 0.35)); }
  if (snow > 0.02) {
    const d = h * snow, tL = 0.5, tR = 0.5, pts = [apex];
    for (let i = 1; i <= 5; i++) { const t = i / 5; pts.push([lerp(ax, lx, t * tL * 1.5), apex[1] + d * t * (0.85 + 0.22 * Math.sin(t * 6 + seed))]); }
    const BL = lerp(ax, lx, tL * 1.5), BR = lerp(ax, rx, tR * 1.5);
    for (let i = 1; i <= 7; i++) { const t = i / 7; pts.push([lerp(BL, BR, t), apex[1] + d * (1.0 + 0.3 * Math.sin(t * 7 + seed * 3)) + h * 0.02]); }
    for (let i = 4; i >= 0; i--) { const t = i / 5; pts.push([lerp(ax, rx, t * tR * 1.5), apex[1] + d * t * (0.9 + 0.22 * Math.sin(t * 5 + seed * 2))]); }
    litFill(g, pts, snowCol, snowShadow || mix(snowCol, '#9fb4c8', 0.45), -2.0, 0.45);
    if (inkW) line(g, pts, inkW * 0.7, rgba(INK, 0.35));
  }
  return [apex, lx, rx, baseY];
}
export function cloud(g, x, y, s, col = '#fdfbf4', shadeCol = '#cfd9ea', seed = 1) {
  const r = rng(seed), blobs = [];
  const n = 6 + ((r() * 3) | 0);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    blobs.push([x + (t - 0.5) * 260 * s, y - Math.sin(t * Math.PI) * 46 * s + (r() - 0.5) * 14 * s, (38 + 40 * Math.sin(t * Math.PI)) * s * (0.8 + r() * 0.5)]);
  }
  g.save();
  for (const [bx, by, br] of blobs) { g.beginPath(); g.ellipse(bx, by + br * 0.2, br * 1.05, br * 0.8, 0, 0, 7); g.fillStyle = shadeCol; g.fill(); }
  for (const [bx, by, br] of blobs) { g.beginPath(); g.ellipse(bx, by - br * 0.12, br, br * 0.78, 0, 0, 7); g.fillStyle = col; g.fill(); }
  g.restore();
}
/** pine / cypress silhouette: stacked triangles with an inked edge */
export function pine(g, x, y, h, col = '#4d7a3c', dark = '#2f4f2a', inkW = 1.6, wRatio = 0.42, seed = 1) {
  const r = rng(seed), w = h * wRatio, tiers = 3 + ((r() * 2) | 0);
  const pts = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, yy = y - h * (0.25 + 0.75 * t);
    pts.push([x - w * (1 - t) * 0.9, yy]);
  }
  const left = [], right = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, yy = y - h * (0.2 + 0.8 * t), ww = w * (1 - t * 0.72);
    left.push([x - ww, yy + h * 0.06], [x - ww * 0.55, yy - h * 0.05]);
    right.push([x + ww, yy + h * 0.06], [x + ww * 0.55, yy - h * 0.05]);
  }
  left.push([x, y - h]); right.reverse();
  const shape = [...left, ...right];
  litFill(g, shape, col, dark, -1.9, 0.42);
  if (inkW) poly(g, shape, null, inkW);
  line(g, [[x, y - h * 0.02], [x, y - h * 0.14]], Math.max(1, inkW * 1.2), dark);
  return shape;
}
/** broadleaf (rhododendron / champ) tree: a lumpy ink-edged crown on a trunk */
export function tree(g, x, y, h, col = '#4f7a38', dark = '#2c4a26', inkW = 1.8, seed = 2, trunkCol = '#6a4a32') {
  const r = rng(seed), w = h * 0.62;
  const tr = [[x - h * 0.035, y], [x - h * 0.02, y - h * 0.5], [x + h * 0.02, y - h * 0.5], [x + h * 0.045, y]];
  litFill(g, tr, trunkCol, shade(trunkCol, 0.6), -1.9, 0.5); if (inkW) poly(g, tr, null, inkW * 0.8);
  const pts = [];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, rr = (0.42 + 0.13 * Math.sin(i * 2.3 + r() * 2)) * w;
    pts.push([x + Math.cos(a) * rr * 1.08, y - h * 0.66 + Math.sin(a) * rr * 0.78]);
  }
  litFill(g, pts, col, dark, -1.95, 0.4); if (inkW) poly(g, pts, null, inkW);
  g.save(); pathClosed(g, pts); g.clip();
  for (let i = 0; i < 9; i++) { const bx = x + (r() - 0.5) * w, by = y - h * 0.66 + (r() - 0.5) * h * 0.4; ell(g, bx, by, 10 + r() * 26, 8 + r() * 18, rgba(dark, 0.5)); }
  g.restore();
  return pts;
}
export function tuft(g, x, y, s, col = '#5d8a3a', inkW = 1.2, seed = 3) {
  const r = rng(seed), n = 5 + ((r() * 4) | 0);
  for (let i = 0; i < n; i++) {
    const dx = (i / (n - 1) - 0.5) * 60 * s, hh = (30 + r() * 50) * s;
    line(g, [[x + dx * 0.4, y], [x + dx, y - hh * 0.6], [x + dx * 1.5, y - hh]], Math.max(1.2, 5 * s), col);
  }
  if (inkW) line(g, [[x - 26 * s, y], [x + 26 * s, y]], inkW, rgba(INK, 0.5));
}
export function rock(g, x, y, w, h, col = '#9c9a92', dark = '#64635e', inkW = 1.8, seed = 4) {
  const r = rng(seed), pts = [];
  const n = 8;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([x + Math.cos(a) * w * (0.8 + r() * 0.4), y + Math.sin(a) * h * (0.8 + r() * 0.4)]); }
  litFill(g, pts, col, dark, -1.7, 0.3); if (inkW) poly(g, pts, null, inkW);
  return pts;
}
/** flat-topped terraced hill band with an inked seam */
export function terrace(g, x0, x1, y, h, col, seamCol, seed = 6) {
  const pts = [[x0, y + h]];
  const r = rng(seed);
  for (let x = x0; x <= x1; x += 90) pts.push([x, y - 10 * Math.sin(x * 0.004 + r())]);
  pts.push([x1, y + h]);
  g.save(); pathClosed(g, pts); g.fillStyle = col; g.fill();
  g.clip();
  for (let k = 1; k < 5; k++) line(g, [[x0, y + h * k / 5], [x1, y + h * k / 5]], 3, seamCol);
  for (let i = 0; i < 40; i++) { const xx = x0 + r() * (x1 - x0), yy = y + r() * h; ell(g, xx, yy, 18 + r() * 40, 6 + r() * 10, rgba(seamCol, 0.18)); }
  g.restore();
  poly(g, pts, null, 2.2, seamCol);
}
/** the ink outline pass helper: a hand-drawn double stroke */
export const inkSeam = (g, pts, w = 2.4, a = 0.9) => { line(g, pts, w, rgba(INK, a)); line(g, pts.map(([x, y]) => [x + 1.1, y + 0.7]), w * 0.45, rgba(INK, a * 0.5)); };

// ---------------- soft-focus helpers (napi-rs blur is unreliable in-place, so blur offscreen) ----------------
const _blurCv = new Map();
export function blurred(draw, w, h, sigma, pad = 80) {
  const key = w + 'x' + h + ':' + sigma + ':' + pad;
  let t = _blurCv.get(key);
  if (!t) { t = cv(w + pad * 2, h + pad * 2); _blurCv.set(key, t); if (_blurCv.size > 24) { const k = _blurCv.keys().next().value; _blurCv.delete(k); } }
  const g = t.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, t.width, t.height);
  g.save(); g.translate(pad, pad);
  g.filter = `blur(${sigma}px)`;
  draw(g);
  g.filter = 'none';
  g.restore();
  return { canvas: t, pad };
}
export function drawBlurred(dst, draw, x, y, w, h, sigma, alpha = 1) {
  const b = blurred(draw, w, h, sigma);
  dst.save(); dst.globalAlpha = alpha;
  dst.drawImage(b.canvas, x - b.pad, y - b.pad, w + b.pad * 2, h + b.pad * 2);
  dst.restore();
}
