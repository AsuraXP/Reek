// Bean-head cast library: superellipse heads, single-stroke limbs with ink-dot hands, thick-thin plum
// outlines weighted away from the light. Design space 600 x 1000 units, soles at y = 975.
// Ported to Canvas2D from the kit's Pen/toon system (mromidev/claude-animated-shorts, MIT).
import { INK, mix, shade, rgba, poly, line, band, ell, litFill, pathClosed as pathClosedLocal, lerp } from './paint.js';
export const SKIN = '#ffe2c2';

export const MOUTH = '#5a1e28', TONGUE = '#e86e78', WHITE = '#ffffff';
const rad = (d) => (d * Math.PI) / 180;
const SH_SKIN = '#e3cfc9', SH_CLOTH = '#9aa0b4', SH_FELT = '#9aa0b4';
const rnd = (seed, k) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts, a, cx, cy) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const curve = (a, k, b, n = 10) => { const c = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], o = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; o.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]); } return o; };
export const taper = (g, a, b, wa, wb, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  poly(g, [[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2], [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  ell(g, a[0], a[1], wa / 2, wa / 2, col); ell(g, b[0], b[1], wb / 2, wb / 2, col);
};

export const blobPts = (cx, cy, B, n = 64) => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2), pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e; const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const rr = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * rr, y = B.b * Y * rr;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
export const headBlob = (seed, a = 118, facing = 0) => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)), nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5), asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});
/** outline weight: aimed at ~0.9% of the body height in pixels, split into the inked "ring" */
const ring = (g, pts, ow, thick, k = 0.45, col = INK) => {
  const n = pts.length; let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / n; cy += y / n; }
  const out = [], inn = [];
  pts.forEach((q, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const h = 0.5 * ow * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
    out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
  });
  g.beginPath();
  out.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  inn.reverse().forEach(([x, y]) => g.lineTo(x, y));
  g.closePath(); g.fillStyle = col; g.fill();
};
const defLight = rad(-120);

// ---------------- face ----------------
export const FACE = {
  neutral: { eye: ['lid', 'lid'], brow: [0, -1], mouth: 'dash' },
  stern: { eye: ['lid', 'lid'], brow: [3, -2], mouth: 'frown' },
  grin: { eye: ['happy', 'happy'], brow: [-3, -3], mouth: 'grin' },
  laugh: { eye: ['squeeze', 'squeeze'], brow: [-4, -4], mouth: 'laugh' },
  whistle: { eye: ['dash', 'dash'], brow: [-2, -4], mouth: 'o' },
  nervous: { eye: ['small', 'small'], brow: [-3, 2], mouth: 'wave' },
  shock: { eye: ['shock', 'shock'], brow: [-7, -6], mouth: 'O' },
  relief: { eye: ['happy', 'happy'], brow: [-2, 1], mouth: 'smileWide' },
  relief_open: { eye: ['happy', 'happy'], brow: [-2, 1], mouth: 'grin' },
  dazed: { eye: ['spiral', 'spiral'], brow: [-3, 2], mouth: 'wave' },
  pained: { eye: ['squeeze', 'lid'], brow: [-3, 2], mouth: 'teeth' },
  smile: { eye: ['dot', 'dot'], brow: [0, -1], mouth: 'smirk' },
  smile_closed: { eye: ['happy', 'happy'], brow: [0, -1], mouth: 'smile' },
  wonder: { eye: ['dot', 'dot'], brow: [-4, -5], mouth: 'o' },
  sleepy: { eye: ['dash', 'dash'], brow: [1, 2], mouth: 'dash' },
  determined: { eye: ['lid', 'lid'], brow: [6, -4], mouth: 'frown' },
};
const halfLid = (k) => (k === 'dot' || k === 'small' ? 'lid' : k === 'lid' ? 'slit' : k === 'shock' ? 'shockHalf' : k);
const eyeKind = (k, lid) => (lid >= 1 && k !== 'happy' && k !== 'squeeze' && k !== 'spiral' ? 'dash' : lid > 0 ? halfLid(k) : k);
const lidOf = (b) => (b === true ? 1 : Number(b) || 0);
const eye = (g, kind, x, ey, u, side, look, skin) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case 'dot': ell(g, lx, ey, 4.2 * u, 6 * u, INK); break;
    case 'small': ell(g, lx, ey, 3 * u, 4.4 * u, INK); break;
    case 'lid':
      g.save(); g.beginPath(); g.ellipse(lx, ey - 2 * u, 6.6 * u, 5.4 * u, 0, 0, Math.PI); g.fillStyle = INK; g.fill(); g.restore();
      line(g, [[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case 'slit':
      g.save(); g.beginPath(); g.ellipse(lx, ey - u, 7 * u, 2.8 * u, 0, 0, Math.PI); g.fillStyle = INK; g.fill(); g.restore();
      line(g, [[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case 'happy': { const pts = []; for (let i = 0; i <= 20; i++) { const a = rad(200 + 140 * i / 20); pts.push([x + Math.cos(a) * 8 * u, ey + 3 * u + Math.sin(a) * 6 * u]); } line(g, pts, lw); break; }
    case 'dash': line(g, [[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case 'squeeze': line(g, [[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case 'shock': case 'shockHalf':
      ell(g, x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); ell(g, lx - side * 1.5 * u, ey + 1.5 * u, 3 * u, 3 * u, INK);
      if (kind === 'shockHalf') { g.save(); g.beginPath(); g.ellipse(x, ey, 11 * u, 11 * u, 0, 0, Math.PI * 2); g.fillStyle = skin; g.fill(); g.restore(); line(g, [[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: { const s = []; for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]); line(g, s, 2.4 * u); }
  }
};
const dmouth = (g, mx, y, rx, ry, u, tongue = false) => {
  g.save(); g.beginPath(); g.ellipse(mx, y, rx, ry, 0, 0, Math.PI); g.fillStyle = MOUTH; g.fill(); g.restore();
  g.save(); g.beginPath(); g.ellipse(mx, y, rx, ry, 0, 0, Math.PI); g.clip();
  g.beginPath(); g.rect(mx - rx, y, rx * 2, 3 * u); g.fillStyle = WHITE; g.fill(); g.restore();
  if (tongue) ell(g, mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE);
  g.save(); g.beginPath(); g.ellipse(mx, y, rx, ry, 0, 0, Math.PI); g.lineWidth = 3 * u; g.strokeStyle = INK; g.stroke(); g.restore();
};
const mouth = (g, kind, mx, my, u, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case 'dash': line(g, [[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case 'frown': line(g, [[mx - 6.5 * u * k, my + 3 * u], [mx, my - 1 * u], [mx + 6.5 * u * k, my + 3 * u]], mw); break;
    case 'smirk': line(g, [[mx - 6 * u * k, my + 1 * u], [mx + u, my - 3 * u], [mx + 7 * u * k, my + u]], mw); break;
    case 'smile': line(g, [[mx - 8 * u * k, my - 3 * u], [mx, my + 2.4 * u], [mx + 8 * u * k, my - 3 * u]], mw); break;
    case 'smileWide': line(g, [[mx - 11 * u * k, my - 4 * u], [mx, my + 4 * u], [mx + 11 * u * k, my - 4 * u]], mw); break;
    case 'grin': dmouth(g, mx, my - u, 12 * u * k, 8 * u, u); break;
    case 'laugh': dmouth(g, mx, my, 16 * u * k, 11 * u, u, true); break;
    case 'o': ell(g, mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case 'O': ell(g, mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case 'wave': { const s = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); line(g, s, 3 * u); break; }
    case 'teeth':
      poly(g, [[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) line(g, [[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u); break;
  }
};
const faceFront = (g, cx, cy, W, expr, facing, look, lid, brim, skin, moustache, stout = false) => {
  const u = W / 100, F = FACE[expr] || FACE.neutral, fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === 'shock' ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex, kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(g, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === 'shock' || kind === 'shockHalf') line(g, [[x - 9 * u, by - 6 * u + 3 * u], [x, by - 8 * u], [x + 9 * u, by - 6 * u + 3 * u]], 4 * u);
    else taper(g, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(g, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1]) taper(g, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === 'nervous') ell(g, cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, '#9fd4ff', 2 * u);
};

// ---------------- headgear ----------------
const hatOn = (g, o, H, cx, hc, light, seed, facing) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const kind = o.hat;
  const capCol = o.cap || o.hair || '#3b2a20';
  if (kind === 'hair') {
    const pts = blobPts(cx, hc, { ...H, a: H.a * 1.025, b: H.b * 1.02, egg: 0, asym: H.asym * 0.5, seed: H.seed + 4 });
    const cutY = hc - (o.fringe ?? 0.26) * HH;
    const n = pts.length, above = pts.map(([x, y]) => y < cutY);
    let start = above.findIndex((v, i) => v && !above[(i + n - 1) % n]);
    if (start < 0) start = 0;
    const run = [];
    for (let i = 0; i < n; i++) { const k = (start + i) % n; if (!above[k]) break; run.push(pts[k]); }
    if (run.length > 3) {
      const [x0, y0] = run[run.length - 1], [x1, y1] = run[0];
      const fringe = [];
      for (let i = 1; i < 8; i++) { const t = i / 8; fringe.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 6 * u * Math.sin(t * Math.PI) + (i % 2 ? 5 * u : 0)]); }
      const shape = [...run, ...fringe];
      litFill(g, shape, capCol, shade(capCol, 0.55), -2.05, 0.42);
      poly(g, shape, null, ow * 0.9);
      g.save(); pathClosedLocal(g, shape); g.clip();
      for (let i = 0; i < 5; i++) { const t = i / 4; line(g, [[lerp(x0, x1, t), cutY - 30 * u], [lerp(x0, x1, t) + 14 * u, cutY + 6 * u]], 2 * u, rgba(shade(capCol, 1.6), 0.5)); }
      g.restore();
      if (o.sideburn) for (const s2 of [-1, 1]) poly(g, [[cx + s2 * H.a * 0.86, cutY - 6 * u], [cx + s2 * H.a * 1.02, cutY + 0.05 * HH], [cx + s2 * H.a * 0.8, cutY + 0.1 * HH]], capCol, ow * 0.5);
    }
    return;
  }
  if (kind === 'top') { // cloth cap (Nepali topi)
    const yb = crown + 0.3 * HH, wt = 0.95 * H.a, ht = 0.42 * HH;
    const body = [[cx - wt, yb], [cx - wt * 0.92, yb - ht * 0.55], [cx - wt * 0.55, yb - ht], [cx + wt * 0.55, yb - ht], [cx + wt * 0.92, yb - ht * 0.55], [cx + wt, yb], [cx + wt * 0.94, yb + 0.1 * HH], [cx, yb + 0.14 * HH], [cx - wt * 0.94, yb + 0.1 * HH]];
    litFill(g, body, capCol, shade(capCol, 0.6), -2.0, 0.4); poly(g, body, null, ow * 0.95);
    for (let i = -2; i <= 2; i++) line(g, [[cx + i * 0.3 * wt, yb - ht * 0.9], [cx + i * 0.26 * wt, yb + 0.06 * HH]], 1.6 * u, rgba(shade(capCol, 0.5), 0.8));
    return;
  }
  if (kind === 'crown') {
    const yb = crown + 0.26 * HH, w = 0.98 * H.a, ht = 0.52 * HH;
    const pts = [[cx - w, yb]];
    for (let i = 0; i < 6; i++) { const x0 = cx - w + (2 * w) * i / 6, x1 = cx - w + (2 * w) * (i + 1) / 6; pts.push([x0 + (x1 - x0) * 0.5, yb - ht]), pts.push([x1, yb - ht * 0.42]); }
    pts.push([cx + w, yb], [cx + w, yb + 0.12 * HH], [cx - w, yb + 0.12 * HH]);
    litFill(g, pts, '#e8c33f', '#b8862a', -2.0, 0.45); poly(g, pts, null, ow);
    for (const dx of [-0.5, 0, 0.5]) { ell(g, cx + dx * w, yb + 0.02 * HH, 5 * u, 5 * u, '#c8342f', 2 * u); }
    return;
  }
  if (kind === 'usnisa') { // the bodhisattva's topknot + diadem
    const yb = crown + 0.06 * HH;
    const bun = blobPts(cx, yb - 0.3 * HH, { ...H, a: 0.42 * H.a, b: 0.34 * H.b, egg: 0.1, asym: 0, seed: H.seed + 8 });
    litFill(g, bun, '#3a2b3f', '#221a28', -2.0, 0.4); poly(g, bun, null, ow * 0.8);
    const band0 = [[cx - 1.02 * H.a, hc - 0.34 * H.b], [cx + 1.02 * H.a, hc - 0.34 * H.b]];
    band(g, band0, '#d7a83c', 0.11 * HH, 1.8 * u);
    for (let i = -2; i <= 2; i++) ell(g, cx + i * 0.22 * H.a, hc - 0.33 * H.b, 4.6 * u, 4.6 * u, i === 0 ? '#2f7d5e' : '#2b5aa0', 1.6 * u);
    return;
  }
  if (kind === 'monk') { // close-shaved head, dark stubble crown + red tika
    const pts = blobPts(cx, hc - 0.02 * HH, { ...H, a: H.a * 1.0, b: H.b * 1.0, egg: 0, asym: H.asym * 0.4, seed: H.seed + 5 });
    const keep = pts.filter(([x, y]) => y < hc - 0.22 * H.b);
    if (keep.length > 3) { litFill(g, keep, '#4a3a44', '#2a2030', -2.0, 0.5); }
    line(g, [[cx - 6 * u, hc - 0.72 * H.b], [cx, hc - 0.6 * H.b], [cx + 6 * u, hc - 0.72 * H.b]], 3 * u, '#8a2b2b');
    return;
  }
  if (kind === 'helmet') { // plain round brass helm for the story drawings
    const yb = crown + 0.3 * HH, w = 1.08 * H.a;
    const pts = [[cx - w, yb], [cx - w * 0.85, yb - 0.42 * HH], [cx, yb - 0.62 * HH], [cx + w * 0.85, yb - 0.42 * HH], [cx + w, yb], [cx + w * 0.96, yb + 0.12 * HH], [cx - w * 0.96, yb + 0.12 * HH]];
    litFill(g, pts, '#b98f4e', '#7d5c2c', -2.0, 0.42); poly(g, pts, null, ow);
    line(g, [[cx - w * 0.9, yb - 0.02 * HH], [cx + w * 0.9, yb - 0.02 * HH]], 3.4 * u, '#6a4a20');
    return;
  }
};

// ---------------- body ----------------
const BUILD = { adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 }, stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 }, kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 }, tall: { a: 116, torso: 1.16, legs: 1.55, tw: 0.78 } };

/** arm target points in design space, relative to shoulders */
const ARMPOSE = (name, side, T, cx, sh, hipY, torsoBot, chin, HH, u, H, hc, walkSwing) => {
  const X = (k) => cx + side * (T.a * 1.05 + k * u);
  switch (name) {
    case 'med': // hands folded at the belly
      return { pts: [sh, [X(6), sh[1] + 0.5 * HH], [cx + side * 0.22 * T.a, torsoBot - 0.55 * HH]], front: true };
    case 'pray': // palms together at the chest
      return { pts: [sh, [X(10), sh[1] + 0.42 * HH], [cx + side * 0.1 * T.a, chin + 0.22 * HH]], front: true };
    case 'up': // both arms straight up (open palms)
      return { pts: [sh, [X(10), sh[1] - 0.45 * HH], [X(16), sh[1] - 1.05 * HH]], front: false };
    case 'sky': // one arm flung up
      return { pts: [sh, [X(18), sh[1] - 0.35 * HH], [X(26), sh[1] - 1.0 * HH]], front: false };
    case 'fist': // clenched at the side, angry
      return { pts: [sh, [X(10), sh[1] + 0.35 * HH], [X(12), sh[1] + 0.72 * HH]], front: true };
    case 'fistUp': // raised fist
      return { pts: [sh, [X(16), sh[1] - 0.15 * HH], [X(22), sh[1] - 0.7 * HH]], front: false };
    case 'cut': { // sword arm: from a high guard down through the diagonal
      return { pts: [sh, [X(6), sh[1] - 0.62 * HH], [X(30), sh[1] - 0.74 * HH]], front: true };
    }
    case 'hold': // one hand out, holding something up
      return { pts: [sh, [X(16), sh[1] + 0.2 * HH], [X(30), sh[1] + 0.34 * HH]], front: false };
    case 'point':
      return { pts: [sh, [X(18), sh[1] + 0.22 * HH], [X(40), sh[1] + 0.05 * HH]], front: false };
    case 'reach':
      return { pts: [sh, [X(20), sh[1] - 0.1 * HH], [X(42), sh[1] - 0.3 * HH]], front: false };
    case 'cheek':
      return { pts: [sh, [X(12), sh[1] + 0.1 * HH], [cx + side * (H.a + 4 * u), hc + 0.3 * H.b]], front: true };
    case 'chin':
      return { pts: [sh, [X(8), sh[1] + 0.4 * HH], [cx + side * 0.2 * H.a, chin + 0.05 * HH]], front: true };
    case 'shield':
      return { pts: [sh, [X(4), sh[1] + 0.45 * HH], [cx + side * 0.62 * T.a, torsoBot - 0.15 * HH]], front: true };
    default: // hang, with a small walk swing
      return { pts: [sh, [X(4 + walkSwing * 2), sh[1] + 0.48 * HH], [X(3 + walkSwing * 4), chin + 1.04 * HH]], front: false };
  }
};

export const bodyFront = (g, O, opts = {}) => {
  const { expr = 'neutral', blink = 0, look = 0, facing = 0, seed = 3, L = 'hang', R = 'hang', tilt = 0, headTilt = 0, bob = 0, step = null, light = defLight, prop = null } = opts;
  const Bd = BUILD[O.build || 'adult'], skin = O.skin || SKIN, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const sole = 975, sw = step === null ? 0 : Math.sin(step * Math.PI * 2);
  const torsoBot = sole - Bd.legs * HH + bob * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light)), ow = 5 * u, cx = 300;
  const legCol = mix(O.pants || O.jacket, INK, 0.55), armCol = mix(O.jacket, INK, 0.5);

  // ---- skirt / dhoti / robe behind legs ----
  if (O.robe) {
    const rp = [[cx - 0.42 * W, chin + 0.1 * HH], [cx + 0.42 * W, chin + 0.1 * HH], [cx + 0.66 * W, sole - 0.55 * HH], [cx + 0.3 * W, sole - 0.48 * HH], [cx, sole - 0.6 * HH], [cx - 0.3 * W, sole - 0.48 * HH], [cx - 0.66 * W, sole - 0.55 * HH]];
    litFill(g, rp, O.robe, mix(O.robe, INK, 0.45), light, 0.35); poly(g, rp, null, ow * 0.8);
    for (let i = -2; i <= 2; i++) line(g, [[cx + i * 0.18 * W, chin + 0.2 * HH], [cx + i * 0.24 * W, sole - 0.55 * HH]], 1.6 * u, rgba(mix(O.robe, INK, 0.5), 0.7));
  }
  if (O.dress) {
    const dp = [[cx - 0.44 * W, chin + 0.06 * HH], [cx + 0.44 * W, chin + 0.06 * HH], [cx + 0.7 * W, sole - 0.2 * HH], [cx + 0.36 * W, sole - 0.16 * HH], [cx, sole - 0.3 * HH], [cx - 0.36 * W, sole - 0.16 * HH], [cx - 0.7 * W, sole - 0.2 * HH]];
    litFill(g, dp, O.dress, mix(O.dress, INK, 0.42), light, 0.34); poly(g, dp, null, ow * 0.85);
    for (let i = -3; i <= 3; i++) line(g, [[cx + i * 0.13 * W, chin + 0.2 * HH], [cx + i * 0.2 * W, sole - 0.22 * HH]], 1.5 * u, rgba(mix(O.dress, INK, 0.5), 0.6));
  }
  // ---- legs ----
  if (!O.robe) for (const side of [-1, 1]) {
    const up = step === null ? 0 : Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 34;
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    line(g, curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    band(g, [[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], O.boots || '#4a3020', 7.5 * u, 1.4 * u);
  }
  // ---- torso ----
  const T = { a: 0.4 * W / 1.06 * (O.build === 'stout' ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.build === 'stout' ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const armL = ARMPOSE(L, -1, T, cx, sh(-1), hipY, torsoBot, chin, HH, u, H, hc, sw);
  const armR = ARMPOSE(R, 1, T, cx, sh(1), hipY, torsoBot, chin, HH, u, H, hc, -sw);
  if (O.cloak) { // shawl behind the shoulders
    const cp = [[cx - 0.96 * T.a, chin + 0.02 * HH], [cx + 0.96 * T.a, chin + 0.02 * HH], [cx + 1.25 * T.a, torsoBot + 0.35 * HH], [cx - 1.25 * T.a, torsoBot + 0.35 * HH]];
    litFill(g, cp, O.cloak, mix(O.cloak, INK, 0.45), light, 0.4); poly(g, cp, null, ow * 0.8);
  }
  const drawArm = (a) => {
    line(g, curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    if (a.fist) ell(g, a.pts[2][0], a.pts[2][1], 7.2 * u, 7.2 * u, armCol, 2 * u);
    else ell(g, a.pts[2][0], a.pts[2][1], 5.5 * u, 5.5 * u, armCol);
  };
  if (!armL.front) drawArm(armL); if (!armR.front) drawArm(armR);
  litFill(g, tp, O.jacket, mix(O.jacket, SH_CLOTH, 0.55), light, 0.3);
  // sash / stole
  if (O.sash) { band(g, [[tcx - 0.72 * T.a, chin - 0.04 * HH], [tcx + 0.78 * T.a, torsoBot - 0.12 * HH]], O.sash, 5.5 * u, 1.8 * u); }
  if (O.stole) { for (const s of [-1, 1]) band(g, [[tcx + s * 0.42 * T.a, chin + 0.18 * HH], [tcx + s * 0.62 * T.a, torsoBot - 0.05 * HH]], O.stole, 5 * u, 1.6 * u); }
  if (O.belt) band(g, [[tcx - 0.8 * T.a, torsoBot - 0.3 * HH], [tcx + 0.8 * T.a, torsoBot - 0.3 * HH]], O.belt, 4.4 * u, 1.6 * u);
  poly(g, tp, null, ow, mix(INK, O.jacket, 0.25));
  // necklace
  if (O.beads) { const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push([tcx + (t - 0.5) * 1.2 * T.a, chin + 0.1 * HH + Math.sin(t * Math.PI) * 0.22 * HH]); } line(g, p, 3 * u, rgba('#b8b0a0', 0.9)); }
  if (!armL.front) {} else drawArm(armL);
  if (!armR.front) {} else drawArm(armR);
  // ---- prop in the right hand ----
  if (prop === 'sword' && armR.pts) {
    const [hx, hy] = armR.pts[2];
    const ang = rad(opts.swordAng ?? -38), Ln = 0.95 * HH;
    const a = [hx - Math.cos(ang) * 0.12 * HH, hy - Math.sin(ang) * 0.12 * HH], b = [hx + Math.cos(ang) * Ln, hy + Math.sin(ang) * Ln];
    band(g, [a, b], '#dfe6ee', 4.4 * u, 1.4 * u);
    band(g, [a, [a[0] - Math.cos(ang) * 0.16 * HH, a[1] - Math.sin(ang) * 0.16 * HH]], '#8a5a34', 5 * u, 1.4 * u);
    band(g, [a, [a[0] - Math.sin(ang) * 0.16 * HH, a[1] + Math.cos(ang) * 0.16 * HH]], '#d7a83c', 3.4 * u, 1.2 * u);
  }
  if (prop === 'torch' && armR.pts) {
    const [hx, hy] = armR.pts[2];
    band(g, [[hx, hy + 4 * u], [hx + 5 * u, hy - 0.62 * HH]], '#7a5434', 5 * u, 1.5 * u);
    const fx = hx + 5 * u, fy = hy - 0.62 * HH;
    const fl = blobPts(fx, fy - 12 * u, { a: 14 * u, b: 22 * u, nTop: 1.4, nBot: 1.5, egg: -0.9, asym: 0, rot: 0, noise: 0.02, seed: 5 });
    litFill(g, fl, '#ffcf5a', '#f07a2a', -1.6, 0.35); poly(g, fl, null, 2 * u, '#b8431c');
  }
  // ---- head ----
  const Ah = tilt + headTilt;
  g.save();
  if (tilt) { const c = rotPts([[300, chin]], rad(tilt), 300, hipY)[0]; g.translate(c[0], c[1]); }
  if (Ah) g.translate(300, chin), g.rotate(rad(Ah)), g.translate(-300, -chin);
  const hp = blobPts(300, hc, H);
  litFill(g, hp, skin, mix(skin, SH_SKIN, 0.85), light, 0.34);
  ring(g, hp, ow, thick);
  if (O.tika) line(g, [[300, hc - 0.92 * H.b], [300, hc - 0.55 * H.b]], 6 * u, '#b3272b');
  hatOn(g, O, H, 300, hc, light, seed, facing);
  const brim = !!O.hat && O.hat !== 'hair' && O.hat !== 'cap' && O.hat !== 'monk';
  faceFront(g, 300, hc, W, expr, facing, look, lid, brim, skin, O.moustache, O.build === 'stout');
  // ear rings
  if (O.earring) for (const s of [-1, 1]) { ell(g, 300 + s * H.a * 0.98, hc + 0.18 * H.b, 6 * u, 9 * u, '#d7a83c', 2 * u); }
  g.restore();
  // ---- halo (behind the head; callers draw it before this when they want it behind) ----

};

// ---------------- effect cards (600x1000, drawn in design space) ----------------
export const fxBurst = (g, t, col = '#fff3b0', rays = 12, r0 = 60, r1 = 250) => {
  const e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad(i * 360 / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    poly(g, [[300 + r0 * 0.5 * Math.cos(a + 0.18), 460 + r0 * 0.5 * Math.sin(a + 0.18)], [300 + ra * Math.cos(a), 460 + ra * Math.sin(a)], [300 + r0 * 0.5 * Math.cos(a - 0.18), 460 + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(2, 9 * (1 - t)));
  }
  if (t < 0.5) ell(g, 300, 460, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 9);
};
export const fxRing = (g, t, cx = 300, cy = 480) => {
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22; if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(cx, cy, 60 + 230 * u, 60 + 230 * u, 0, 0, 7);
    g.lineWidth = 10 * (1 - u) + 3; g.strokeStyle = k === 0 ? '#f6fcff' : '#cfe8fa'; g.stroke();
  }
};
export const fxPuff = (g, t) => {
  for (let i = 0; i < 6; i++) {
    const a = rad(160 + i * 55), d = 40 + 130 * t, r = (34 + 22 * (i % 2)) * (1 - 0.55 * t);
    ell(g, 300 + d * Math.cos(a), 700 + d * 0.35 * Math.sin(a), r, r * 0.8, rgba('#eee1cd', 1 - t));
  }
};
export const fxDust = (g, k, col = '#e8dcc4') => {
  for (let i = 0; i < 9; i++) {
    const a = rad(i * 40 + 12), d = 30 + 220 * k, r = (26 + 14 * (i % 3)) * (1 - 0.4 * k);
    ell(g, 300 + d * Math.cos(a), 640 + d * 0.3 * Math.sin(a) - 40 * k, r, r * 0.85, rgba(col, 0.85 * (1 - k * 0.6)));
  }
};
export const fxDrops = (g, t, n = 7, cols = ['#a9dcf5', '#7fc6ee']) => {
  for (let i = 0; i < n; i++) {
    const a = rad(200 + i * 20), d = 120 + 380 * t, y = 620 + d * Math.sin(a) + 700 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.05 && r > 4) ell(g, 300 + d * Math.cos(a), y, r, r * 1.3, cols[i % 2], 4);
  }
};
export const fxSpark = (g, t, x = 300, y = 470, col = '#ffe08a') => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + i * Math.PI / 2, sxp = x + 160 * Math.cos(a), syp = y + 46 * Math.sin(a), pts = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([sxp + r * Math.cos(b), syp + r * Math.sin(b)]); }
    poly(g, pts, col, 5);
  }
};
export const fxNote = (g, t, i = 0, col = '#3a2b3f') => {
  const x = 300 + 90 * Math.sin(t * 6 + i), y = 640 - 260 * t;
  ell(g, x, y, 26, 20, col, 6, -0.4); line(g, [[x + 24, y], [x + 26, y - 110]], 7, col);
  poly(g, [[x + 26, y - 110], [x + 74, y - 128], [x + 74, y - 96], [x + 26, y - 78]], col, 0);
};
export const fxZzz = (g, t, i = 0) => {
  const p = (t + i * 0.33) % 1, x = 380 + p * 90, y = 380 - p * 200;
  g.save(); g.strokeStyle = rgba(INK, 1 - p); g.lineWidth = 9;
  const s = 20 + p * 26; line(g, [[x, y], [x + s, y], [x, y + s], [x + s, y + s]], 9, rgba(INK, 1 - p)); g.restore();
};
/** the nagas: long serpent bodies drawn as a wavy band */
export const serpent = (g, spines, col = '#2f6f66', col2 = '#dfe8e0', headAt = 0, t = 0) => {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, p = spines;
    const x = lerp(p[0][0], p[1][0], u), y = lerp(p[0][1], p[1][1], u) + Math.sin(u * 9 + t * 3 + (p[2] || 0)) * (p[3] || 50);
    pts.push([x, y]);
  }
  for (let i = 0; i < pts.length - 1; i += 1) {
    const u = i / (pts.length - 1), w = 40 * (1 - u * 0.55);
    line(g, [pts[i], pts[i + 1]], w, col);
  }
  line(g, pts.map(([x, y]) => [x, y]), 6, rgba(col2, 0.5));
  return pts;
};

/** halo disc, drawn before the body so it sits behind the head */
export const drawHalo = (g, opts = {}) => {
  const { seed = 3, halo = '#ffd27a', r = 1.5, a = 0.8 } = opts;
  const H = headBlob(seed, 118, 0), cx = 300;
  const sole = 975, torsoBot = sole - 1.4 * 2 * H.b, chin = torsoBot - 1.1 * 2 * H.b, hc = chin - H.b;
  const hr = H.a * r;
  const grd = g.createRadialGradient(cx, hc, hr * 0.25, cx, hc, hr);
  grd.addColorStop(0, rgba(halo, 0.05)); grd.addColorStop(0.7, rgba(halo, 0.22)); grd.addColorStop(1, rgba(halo, 0));
  g.beginPath(); g.arc(cx, hc, hr, 0, 7); g.fillStyle = grd; g.fill();
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx, hc, hr * (0.94 - k * 0.06), 0, 7); g.lineWidth = (6 - k * 1.6) * 0.6; g.strokeStyle = rgba(halo, a * (0.95 - k * 0.25)); g.stroke(); }
};
