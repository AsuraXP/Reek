// Painted sets for "The Lake That Became a City": ink-edged flat colour with dark seams, banded shading.
import { cv, rng, clamp, lerp, smooth, mix, shade, rgba, poly, line, band, ell, blob, litFill, pathClosed, pathSmooth, gradV, gradDir, noiseTile, paperTooth, grain, mountain, cloud, tree, pine, tuft, rock, terrace, inkSeam, hatch, drawBlurred, INK } from './paint.js';

export const W = 1080, H = 1920;
export { mountain, cloud, tree, pine, tuft, rock, terrace };

export const PAL = {
  dawn: { top: '#4a6aa8', mid: '#9fb6d4', hor: '#ffd9a6', sun: '#ffeec6', glow: '#ffcf8a', haze: '#f2c9a2', water: ['#3a5f8c', '#7ba3c8', '#ffe6b8'], far: '#93a4c0', land: '#7d8a52', ink: '#33243a' },
  day: { top: '#3d7ed4', mid: '#8ec0e8', hor: '#dceef7', sun: '#fff8de', glow: '#fff0c0', haze: '#cfe3ef', water: ['#1f5f86', '#3f93b4', '#cdeaf4'], far: '#7fa4c4', land: '#6e9455', ink: '#241726' },
  gold: { top: '#3e4a8e', mid: '#d9a583', hor: '#ffc274', sun: '#fff3cc', glow: '#ffb060', haze: '#f6c08c', water: ['#4a5578', '#9a7e88', '#ffcf9a'], far: '#8f96b4', land: '#8a7a4e', ink: '#2b1f2b' },
  dusk: { top: '#2e3a6c', mid: '#7d5a76', hor: '#f09a6e', sun: '#ffd2a4', glow: '#ff9a5a', haze: '#b87c72', water: ['#2a3860', '#4d5a80', '#e0a08c'], far: '#5a5a80', land: '#5a6440', ink: '#1d1426' },
  storm: { top: '#2a3a58', mid: '#5a7288', hor: '#a8bcc4', sun: '#e2ecf0', glow: '#b8cad4', haze: '#8fa6b2', water: ['#1c4a60', '#3a7a8c', '#bcdce2'], far: '#617a92', land: '#5f7052', ink: '#1b1a24' },
};

// ---------------- camera ----------------
export const layerT = (g, cam, k) => {
  g.save();
  g.translate(W / 2, H / 2);
  g.rotate((cam.roll || 0) * Math.PI / 180);
  const s = 1 + (cam.z - 1) * (0.7 + 0.3 * k);
  g.scale(s, s);
  g.translate(-W / 2 - cam.x * k, -H / 2 - cam.y * k);
};

// ---------------- sky ----------------
export function sky(g, P, opts = {}) {
  const { sunX = 0.62, sunY = 0.3, sunR = 70, cloudsN = 0, cloudY = 0.24, t = 0 } = opts;
  g.fillStyle = gradV(g, -200, H * 0.72, [[0, P.top], [0.5, P.mid], [0.84, P.hor], [1, P.hor]]);
  g.fillRect(-400, -2600, W + 800, H + 2800);
  const sx = W * sunX, sy = H * sunY;
  const gr = g.createRadialGradient(sx, sy, sunR * 0.2, sx, sy, sunR * 4.4);
  gr.addColorStop(0, rgba(P.sun, 0.9)); gr.addColorStop(0.1, rgba(P.glow, 0.4)); gr.addColorStop(0.4, rgba(P.glow, 0.1)); gr.addColorStop(1, rgba(P.glow, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, sunR * 4.4, 0, 7); g.fill();
  ell(g, sx, sy, sunR, sunR, P.sun);
  for (let i = 0; i < cloudsN; i++) {
    const r = rng(40 + i);
    const cx = ((i * 271 + r() * 150) % (W + 420)) - 210, cy = H * cloudY + (r() - 0.5) * 130 + Math.sin(t * 0.2 + i) * 6;
    cloud(g, cx, cy, 0.5 + r() * 0.5, rgba('#fff7ea', 0.9), rgba(P.haze, 0.45), 7 + i);
  }
}
export function mist(g, y, col = '#f2ece2', a = 0.75, seed = 9) {
  drawBlurred(g, (b) => {
    const r = rng(seed);
    for (let i = 0; i < 16; i++) {
      const x = -140 + (i / 15) * (W + 280) + (r() - 0.5) * 70;
      ell(b, x, 120 + (r() - 0.5) * 40, 120 + r() * 170, 20 + r() * 22, rgba(col, 0.8));
    }
  }, 0, y - 120, W, 260, 18, a);
}

// ---------------- ridges ----------------
/** a continuous jagged mountain range with snow only on the high peaks */
export function ranges(g, cam, P, opts = {}) {
  const { snow = 0.6, k = 0.25, y = 0.44, h = 300, seed = 5, col, dark, inkW = 2, lit = 0.16, shade = P.ink } = opts;
  layerT(g, cam, k);
  const r = rng(seed), baseY = H * y + 210, c = col || P.far, dk = dark || mix(c, P.ink, 0.4);
  const peaks = [], pts = [[-260, baseY + 80]];
  let x = -260;
  while (x < W + 260) {
    const w = 150 + r() * 230, px = x + w * (0.3 + r() * 0.4), ph = h * (0.5 + 0.5 * r()) * (0.8 + 0.4 * ((x / 300 | 0) % 2));
    pts.push([x + w * 0.12, baseY - ph * (0.4 + 0.2 * r())]);
    const apex = [px, baseY - ph];
    pts.push(apex);
    pts.push([px + w * 0.16, baseY - ph * (0.55 + 0.25 * r())]);
    peaks.push({ x: px, y: apex[1], t: ph / h, w });
    x += w;
  }
  pts.push([W + 260, baseY + 80]);
  const shape = [...pts, [W + 260, baseY + 30], [-260, baseY + 30]];
  g.save(); pathClosed(g, shape); g.clip();
  g.fillStyle = gradV(g, baseY - h, baseY + 260, [[0, mix(c, '#ffffff', lit)], [0.45, c], [1, mix(dk, P.ink, 0.25)]]);
  g.fillRect(-300, baseY - h - 100, W + 600, h + 160);
  // vertical rock seams running down from the ridgeline
  for (let i = 0; i < 26; i++) {
    const px = -200 + r() * (W + 400), py = baseY - h * (0.2 + 0.6 * r());
    line(g, [[px, py], [px + (r() - 0.5) * 40, Math.min(baseY, py + 90 + r() * 140)]], 2.4, rgba(dk, 0.28));
  }
  g.restore();
  if (inkW) poly(g, shape.slice(0, pts.length), null, inkW * 0.8, rgba(mix(dk, P.ink, 0.4), 0.55));
  // snow caps on the tall peaks
  for (const pk of peaks) {
    if (pk.t < 0.55 || snow < 0.05) continue;
    const d = (pk.y - baseY) * -0.34 * snow;
    const cap = [[pk.x, pk.y - 4]];
    const n = 6;
    for (let i = 1; i <= n; i++) { const t = i / n; cap.push([pk.x - pk.w * 0.3 * t, pk.y + d * t * (0.9 + 0.25 * Math.sin(t * 7 + seed))]); }
    for (let i = n; i >= 1; i--) { const t = i / n; cap.push([pk.x + pk.w * 0.28 * t, pk.y + d * t * (0.85 + 0.3 * Math.sin(t * 5 + seed * 2)) + 6]); }
    litFill(g, cap, '#f3f7fc', mix('#f3f7fc', dk, 0.35), -2.0, 0.4);
    line(g, cap, 2.2, rgba(mix(dk, P.ink, 0.3), 0.35));
  }
  g.save(); g.globalAlpha = 0.5;
  g.fillStyle = gradV(g, baseY - 120, baseY + 40, [[0, rgba(P.haze, 0)], [1, rgba(P.haze, 0.95)]]);
  g.fillRect(-300, baseY - 120, W + 600, 200);
  g.restore();
  g.restore();
}
export function hills(g, cam, P, opts = {}) {
  const { k = 0.5, y = 0.55, h = 280, col, seed = 6, inkW = 2.4, n = 3 } = opts;
  layerT(g, cam, k);
  const baseY = H * y + 20, c = col || mix(P.land, P.ink, 0.1);
  for (let i = 0; i < n; i++) {
    const x = -180 + i * 520, w = 760 + (i % 2) * 160;
    const pts = [[x - w / 2, baseY + 40]];
    const m = 8;
    for (let j = 0; j <= m; j++) { const t = j / m; pts.push([x - w / 2 + w * t, baseY - Math.sin(t * Math.PI) ** 0.65 * h * (0.8 + 0.3 * ((i + j) % 3) / 3)]); }
    pts.push([x + w / 2, baseY + 40]);
    litFill(g, pts, c, mix(c, P.ink, 0.4), -1.9, 0.42); if (inkW) poly(g, pts, null, inkW, rgba(P.ink, 0.85));
    g.save(); pathClosed(g, pts); g.clip();
    for (let j = 0; j < 5; j++) line(g, [[x - w, baseY - h * 0.16 + j * 30], [x + w, baseY - h * 0.16 + j * 30 + 20]], 2.4, rgba(mix(c, P.ink, 0.5), 0.45));
    for (let j = 0; j < 7; j++) { const px = x + (Math.sin(j * 2.7 + i) * w) / 2.8; pine(g, px, baseY + 30 - (j % 3) * 10, 44 + (j % 4) * 14, mix('#3f6b36', c, 0.22), mix('#26452a', c, 0.2), 1.4, 0.5, j + i); }
    g.restore();
  }
  g.restore();
}
export function newarHouse(g, x, y, w, h) {
  const body = [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y - h], [x - w / 2, y - h]];
  litFill(g, body, '#bb6a4a', '#7d4030', -1.9, 0.45); poly(g, body, null, 2.2);
  line(g, [[x - w / 2, y - h * 0.56], [x + w / 2, y - h * 0.56]], 2, rgba('#5a2a20', 0.5));
  for (let i = 0; i < 2; i++) {
    const wy = y - h * (0.32 + i * 0.33), ww = w * 0.24;
    for (const s of [-1, 1]) { const wx = x + s * w * 0.22; g.fillStyle = '#3a2430'; g.fillRect(wx - ww / 2, wy - ww * 0.9, ww, ww * 1.1); poly(g, [[wx - ww / 2, wy - ww * 0.9], [wx + ww / 2, wy - ww * 0.9], [wx + ww / 2, wy + ww * 0.2], [wx - ww / 2, wy + ww * 0.2]], null, 1.6); }
  }
  const rw = w * 0.7, rh = h * 0.4;
  const roof = [[x - rw, y - h], [x - rw * 0.52, y - h - rh * 0.72], [x, y - h - rh], [x + rw * 0.52, y - h - rh * 0.72], [x + rw, y - h], [x + rw * 0.88, y - h + rh * 0.18], [x, y - h + rh * 0.1], [x - rw * 0.88, y - h + rh * 0.18]];
  litFill(g, roof, '#82594a', '#4a3230', -2.0, 0.45); poly(g, roof, null, 2.4);
  for (let i = -3; i <= 3; i++) line(g, [[x + i * rw / 3.6, y - h - rh * 0.82 + Math.abs(i) * 5], [x + i * rw / 3.2, y - h + rh * 0.12]], 1.5, rgba('#3a2622', 0.4));
  return roof;
}
export function valleyFloor(g, cam, P, opts = {}) {
  const { k = 0.8, y0 = 0.6, y1 = 1.02, t = 0, houses = 0, fields = 6, seed = 12 } = opts;
  layerT(g, cam, k);
  const r = rng(seed), top = H * y0, bot = H * y1;
  const base = mix(P.land, P.ink, 0.04);
  g.fillStyle = gradV(g, top, bot, [[0, mix(base, P.haze, 0.42)], [0.35, base], [1, mix(base, P.ink, 0.3)]]);
  g.fillRect(-300, top - 10, W + 600, bot - top + 500);
  g.save(); g.beginPath(); g.rect(-300, top - 10, W + 600, bot - top + 500); g.clip();
  for (let i = 0; i < fields; i++) {
    const r2 = rng(seed + i * 7), fy = lerp(top + 24, bot - 30, r2()), fh = 34 + r2() * 60, fx = -160 + r2() * (W + 200), fw = 200 + r2() * 320;
    const fc = ['#c8b26a', '#a9a860', '#d8c58a', '#8fa552'][i % 4];
    g.fillStyle = rgba(mix(fc, base, 0.35), 0.5);
    g.fillRect(fx, fy, fw, fh);
    for (let j = 1; j < 5; j++) line(g, [[fx + 4, fy + fh * j / 5], [fx + fw - 4, fy + fh * j / 5]], 1.8, rgba(mix('#8a7a3a', P.ink, 0.3), 0.35));
  }
  for (let i = 1; i <= 6; i++) {
    const yy = lerp(top, bot, (i / 7) ** 1.6);
    line(g, [[-300, yy + 12], [W / 2, yy], [W + 300, yy + 14]], 2.4 + i * 0.5, rgba(mix(P.ink, base, 0.25), 0.38));
  }
  for (let i = 0; i < houses; i++) {
    const rr = rng(seed * 3 + i), hx = -40 + rr() * (W + 80), hy = lerp(top + 30, bot - 40, rr()), hw = 46 + rr() * 48, hh = hw * (0.72 + rr() * 0.5);
    newarHouse(g, hx, hy, hw, hh);
  }
  g.restore();
  g.restore();
}
export function stupa(g, x, y, s, P) {
  const gold = '#e8c33f';
  const dome = [[x - 92 * s, y], [x - 86 * s, y - 40 * s], [x - 52 * s, y - 74 * s], [x, y - 84 * s], [x + 52 * s, y - 74 * s], [x + 86 * s, y - 40 * s], [x + 92 * s, y]];
  litFill(g, dome, '#f6f2e6', '#c4bda9', -2.0, 0.42); poly(g, dome, null, 3.4 * s, INK);
  for (let i = 0; i < 6; i++) line(g, [[x - 90 * s, y - i * 8 * s], [x + 90 * s, y - i * 8 * s]], 1.6 * s, rgba('#a89f88', 0.35));
  poly(g, [[x - 30 * s, y - 78 * s], [x + 30 * s, y - 78 * s], [x + 27 * s, y - 100 * s], [x - 27 * s, y - 100 * s]], '#f2ecdc', 2.8 * s);
  const sp = [[x - 17 * s, y - 100 * s], [x + 17 * s, y - 100 * s], [x + 7 * s, y - 184 * s], [x - 7 * s, y - 184 * s]];
  litFill(g, sp, gold, shade(gold, 0.55), -2.0, 0.4); poly(g, sp, null, 2.8 * s);
  for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x, y - (108 + i * 12) * s, (16 - i * 1.5) * s, 3.8 * s, 0, 0, 7); g.lineWidth = 2.2 * s; g.strokeStyle = gold; g.stroke(); }
  ell(g, x, y - 192 * s, 11 * s, 11 * s, gold, 2.8 * s);
  for (const sx of [-1, 1]) { line(g, [[x + sx * 36 * s, y - 46 * s], [x + sx * 12 * s, y - 30 * s]], 5 * s, '#3a2b3f'); }
  line(g, [[x - 46 * s, y - 34 * s], [x, y - 22 * s], [x + 46 * s, y - 34 * s]], 3.6 * s, '#3a2b3f');
  for (let i = 0; i < 9; i++) {
    const t = i / 8, fx = x + 14 * s + t * 210 * s, fy = y - 186 * s + t * 82 * s + Math.sin(t * 4) * 6 * s;
    poly(g, [[fx, fy], [fx + 13 * s, fy + 5 * s], [fx + 2 * s, fy + 24 * s]], ['#d84a3a', '#e8c33f', '#3a7a5a', '#3a6aa8'][i % 4], 1.5 * s);
  }
}

// ---------------- water ----------------
export function lake(g, cam, P, opts = {}) {
  const { k = 0.7, y = 0.56, t = 0, beam = 1, beamX = 0.5, turbid = 0, churn = 0 } = opts;
  layerT(g, cam, k);
  const top = H * y, bot = H + 300;
  const r = rng(31);
  const deep = mix(P.water[0], P.ink, 0.1), mid = mix(P.water[0], P.water[1], 0.35), near = mix(P.water[1], P.hor, 0.3);
  g.fillStyle = gradV(g, top, bot, [[0, mix(near, P.hor, 0.65)], [0.05, near], [0.26, mid], [0.66, deep], [1, mix(deep, P.ink, 0.26)]]);
  g.fillRect(-400, top, W + 800, bot - top);
  // far-shore reflection
  g.fillStyle = gradV(g, top, top + 120, [[0, rgba(mix(P.far, mid, 0.4), 0.45)], [1, rgba(mid, 0)]]);
  g.fillRect(-400, top, W + 800, 130);
  // wide swell bands
  for (let i = 0; i < 26; i++) {
    const d = (i / 26) ** 1.5, yy = top + 12 + d * (H * 0.62), w = 26 + d * 420;
    g.save(); g.globalAlpha = 0.07 + 0.07 * Math.max(0, Math.sin(i * 1.3 + t * 0.8));
    ell(g, 540 + Math.sin(i * 2.1) * 260, yy, w * 1.6, 5 + d * 12, mix(near, '#ffffff', 0.35));
    g.restore();
  }
  // glitter: thin dashes, two tones, drifting
  for (let i = 0; i < 200; i++) {
    const d = r() ** 1.7, yy = top + 6 + d * (H * 0.56), w = 8 + r() * (16 + d * 120);
    const xx = W * beamX + (r() - 0.5) * (160 + d * 1100) + Math.sin(t * 0.5 + i) * 4;
    g.fillStyle = rgba(r() < 0.5 ? mix(near, '#ffffff', 0.5) : '#ffffff', 0.1 + r() * 0.32);
    g.fillRect(xx - w / 2, yy + Math.sin(t * 1.4 + i) * 1.4, w, 1.4 + d * 4.5);
  }
  // a few crisp near ripples
  for (let i = 0; i < 12; i++) {
    const yy = top + 200 + (i / 12) ** 1.3 * (H * 0.5);
    g.save(); g.globalAlpha = 0.18;
    line(g, [[be(-200), yy + 10], [540, yy], [be(W + 200), yy + 12]], 2 + i * 0.3, mix(near, '#ffffff', 0.4));
    g.restore();
  }
  if (beam > 0.02) {
    const bx = W * beamX;
    const gr = gradDir(g, 0, top, 0, bot, [[0, rgba(P.sun, 0.5 * beam)], [0.4, rgba(P.glow, 0.2 * beam)], [1, rgba(P.glow, 0)]]);
    g.save(); g.beginPath(); g.moveTo(bx - 26, top); g.lineTo(bx + 26, top); g.lineTo(bx + 190, bot); g.lineTo(bx - 190, bot); g.closePath(); g.fillStyle = gr; g.fill(); g.restore();
    for (let i = 0; i < 40; i++) {
      const yy = top + (r() ** 1.5) * (H * 0.46), w = 10 + r() * 60 * (1 + (yy - top) / 400);
      g.fillStyle = rgba('#fff6dc', (0.25 + r() * 0.5) * beam);
      g.fillRect(bx + (r() - 0.5) * (40 + (yy - top) * 0.7) - w / 2, yy, w, 2 + r() * 3);
    }
  }
  if (turbid > 0) { g.save(); g.globalAlpha = turbid * 0.5; g.fillStyle = mix('#7d6a4a', mid, 0.4); g.fillRect(-400, top, W + 800, bot - top); g.restore(); }
  if (churn > 0) {
    for (let i = 0; i < 70; i++) {
      const yy = top + 50 + r() * (H * 0.4), xx = W / 2 + (r() - 0.5) * (W + 300);
      const s2 = (5 + r() * 18) * churn;
      ell(g, xx, yy + Math.sin(t * 4 + i) * 6, s2, s2 * 0.5, rgba('#f4fbff', 0.6 * churn));
    }
  }
  g.restore();
}
const be = (x) => x;
export function gush(g, x, y0, y1, w, t, col = '#d6eef7', deep = '#4f9cb8') {
  const shape = [[x - w / 2, y0], [x + w / 2, y0], [x + w * 0.72, y1], [x - w * 0.72, y1]];
  litFill(g, shape, col, deep, -1.6, 0.42);
  g.save(); pathClosed(g, shape); g.clip();
  const r = rng(77);
  for (let i = 0; i < 30; i++) {
    const xx = x - w * 0.75 + r() * w * 1.5, ph = r() * 10;
    line(g, [[xx, y0], [xx + Math.sin(t * 3 + ph) * 10, (y0 + y1) / 2], [xx + Math.sin(t * 4 + ph) * 16, y1]], 2 + r() * 4, rgba('#ffffff', 0.4 + r() * 0.45));
  }
  g.restore();
  poly(g, shape, null, 2.4, rgba(INK, 0.45));
}
export function spray(g, x, y, s, t, seed = 3, n = 22) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = (0.25 + r()) * s, ph = ((t * 1.4 + r()) % 1);
    ell(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.42 - ph * s * 0.5, (7 + r() * 15) * (1 - ph * 0.5), (6 + r() * 12) * (1 - ph * 0.5), rgba('#f6fdff', 0.45 + r() * 0.35));
  }
}

// ---------------- the flame / lotus ----------------
export function lightPillar(g, x, y, h, t, opts = {}) {
  const { w = 60, col = '#fff4cf', glow = '#ffbe72', a = 1 } = opts;
  g.save();
  // wide soft bloom at the base
  const rg = g.createRadialGradient(x, y, 2, x, y, h * 0.55);
  rg.addColorStop(0, rgba('#fffdf0', 0.95 * a)); rg.addColorStop(0.14, rgba('#ffeec2', 0.7 * a));
  rg.addColorStop(0.38, rgba(glow, 0.3 * a)); rg.addColorStop(1, rgba(glow, 0));
  g.beginPath(); g.arc(x, y, h * 0.55, 0, 7); g.fillStyle = rg; g.fill();
  // the beam: three nested cones, blurred edges
  for (const [ww, al] of [[1.0, 0.3], [0.42, 0.45], [0.13, 0.85]]) {
    const gr = gradV(g, y - h * 1.15, y, [[0, rgba(col, 0)], [0.3, rgba(col, al * a * 0.8)], [0.8, rgba(col, al * a)], [1, rgba('#fffdf2', al * a)]]);
    g.beginPath(); g.moveTo(x - w * ww * 0.18, y - h * 1.1); g.lineTo(x + w * ww * 0.18, y - h * 1.1); g.lineTo(x + w * ww, y); g.lineTo(x - w * ww, y); g.closePath(); g.fillStyle = gr; g.fill();
  }
  // flame tongues
  for (let i = 0; i < 6; i++) {
    const ph = t * 1.9 + i * 1.6, yy = y - 10 - Math.abs(Math.sin(ph)) * 22, s = 1 + Math.abs(Math.sin(ph * 1.3)) * 0.7;
    ell(g, x + Math.sin(ph * 0.7) * w * 0.16, yy, 8 * s, 15 * s, rgba('#ffcf72', 0.75 * a));
    ell(g, x + Math.sin(ph * 0.7) * w * 0.16, yy - 4, 4.6 * s, 9 * s, rgba('#fffce8', 0.9 * a));
  }
  // rising sparks
  for (let i = 0; i < 14; i++) {
    const ph = t * 1.2 + i * 1.1, yy = y - h * (0.05 + 0.85 * ((i / 14 + t * 0.08) % 1));
    ell(g, x + Math.sin(ph) * w * 0.34, yy, 1.8 + Math.abs(Math.sin(ph * 2)) * 2.6, 4.4, rgba('#fff8dc', 0.6 * a));
  }
  g.restore();
}
export function lotus(g, x, y, s, open = 1, t = 0, opts = {}) {
  const { petal = '#f9dbe6', edge = '#e08aa6', core = '#ffd97a', leaf = '#3f7a52' } = opts;
  // pads
  for (const [dx, dy, ss] of [[-1.7, 14, 0.62], [1.8, 20, 0.5], [-0.6, 28, 0.4]]) {
    const px = x + dx * s, py = y + dy * s;
    g.save(); g.beginPath(); g.ellipse(px, py, 56 * s * ss, 18 * s * ss, 0, 0, 7);
    g.fillStyle = leaf; g.fill(); g.lineWidth = 2.4; g.strokeStyle = rgba(INK, 0.6); g.stroke();
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + 46 * s * ss, py - 5); g.lineWidth = 2; g.strokeStyle = rgba(INK, 0.3); g.stroke(); g.restore();
  }
  // back petals, then front petals: teardrops fanning up
  const layers = [[6, 1.0, 0.62], [5, 0.72, 0.85]];
  for (const [n, k, off] of layers) {
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + ((i / (n - 1)) - 0.5) * 2.1 * (0.6 + 0.4 * open);
      const len = 62 * s * k, wid = 26 * s * k;
      const bx = x + Math.cos(ang) * 8 * s, by = y - 4 * s;
      const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      const p1 = [bx + nx * wid * 0.8, by + ny * wid * 0.8], p2 = [ex, ey], p3 = [bx - nx * wid * 0.8, by - ny * wid * 0.8];
      const pts = [];
      for (let q = 0; q <= 8; q++) { const u = q / 8; pts.push([p1[0] + (p2[0] - p1[0]) * u + nx * wid * 0.4 * Math.sin(u * Math.PI), p1[1] + (p2[1] - p1[1]) * u + ny * wid * 0.4 * Math.sin(u * Math.PI)]); }
      for (let q = 8; q >= 0; q--) { const u = q / 8; pts.push([p3[0] + (p2[0] - p3[0]) * u - nx * wid * 0.4 * Math.sin(u * Math.PI), p3[1] + (p2[1] - p3[1]) * u - ny * wid * 0.4 * Math.sin(u * Math.PI)]); }
      litFill(g, pts, k < 1 ? mix(petal, '#ffffff', 0.2) : petal, edge, -1.9, 0.5);
      poly(g, pts, null, 2.2 * Math.max(0.55, s * 0.9), rgba(INK, 0.55));
      line(g, [[bx + Math.cos(ang) * 10 * s, by + Math.sin(ang) * 10 * s], [ex - Math.cos(ang) * 8 * s, ey - Math.sin(ang) * 8 * s]], 1.6, rgba(edge, 0.55));
    }
  }
  ell(g, x, y - 6 * s, 15 * s, 8 * s, core, 2);
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * 0.6; ell(g, x + Math.cos(a) * 8 * s, y - 8 * s + Math.sin(a) * 4 * s, 2.4 * s, 2.4 * s, '#fff6c8'); }
}
// ---------------- nagas ----------------
/** the great naga lord: a hooded cobra with a jewelled crown, drawn in the cast's ink language */
export function nagaLord(g, x, y, s, opts = {}) {
  const { expr = 'stern', t = 0, look = 0, skin = '#2c6f66', belly = '#cfe6cb', a = 1 } = opts;
  g.save(); g.globalAlpha = a;
  const U = s;
  // hood: a broad fan with a scalloped rim and radiating ribs
  const hood = [[x - 30 * U, y + 130 * U], [x - 46 * U, y + 70 * U]];
  for (let i = 0; i <= 9; i++) {
    const ang = Math.PI * 0.94 - (i / 9) * Math.PI * 0.88;
    const rx = 196 * U, ry = 172 * U;
    hood.push([x + Math.cos(ang) * rx, y + 30 * U + Math.sin(ang) * ry]);
    if (i < 9) { const a2 = ang - Math.PI * 0.88 / 18; hood.push([x + Math.cos(a2) * rx * 0.9, y + 30 * U + Math.sin(a2) * ry * 0.9]); }
  }
  hood.push([x + 46 * U, y + 70 * U]);
  hood.push([x + 30 * U, y + 130 * U]);
  litFill(g, hood, mix(skin, '#16403a', 0.25), mix(skin, '#0b2422', 0.65), -2.1, 0.42); poly(g, hood, null, 4 * U, INK);
  g.save(); pathClosed(g, hood); g.clip();
  for (let i = -5; i <= 5; i++) line(g, [[x + i * 26 * U, y + 70 * U], [x + i * 40 * U, y - 150 * U]], 2.6 * U, rgba(mix(belly, skin, 0.5), 0.28));
  for (let i = 0; i < 4; i++) { const yy = y + 6 * U + i * 22 * U; line(g, [[x - 150 * U, yy + 30 * U], [x - 60 * U, yy]], 3 * U, rgba(belly, 0.35)); line(g, [[x + 60 * U, yy], [x + 150 * U, yy + 30 * U]], 3 * U, rgba(belly, 0.35)); }
  ell(g, x, y - 60 * U, 90 * U, 70 * U, rgba(mix(belly, skin, 0.6), 0.18));
  g.restore();
  // neck / jaw mass
  const head = [[x - 74 * U, y + 10 * U], [x - 86 * U, y - 70 * U], [x - 52 * U, y - 136 * U], [x, y - 152 * U], [x + 52 * U, y - 136 * U], [x + 86 * U, y - 70 * U], [x + 74 * U, y + 10 * U], [x + 40 * U, y + 44 * U], [x, y + 52 * U], [x - 40 * U, y + 44 * U]];
  litFill(g, head, skin, mix(skin, '#0b2422', 0.55), -2.0, 0.42); poly(g, head, null, 4 * U, INK);
  // muzzle: a rounded wedge that hangs below the eyes
  const snout = [[x - 66 * U, y - 34 * U], [x + 66 * U, y - 34 * U], [x + 58 * U, y + 40 * U], [x + 22 * U, y + 76 * U], [x - 22 * U, y + 76 * U], [x - 58 * U, y + 40 * U]];
  litFill(g, snout, mix(skin, belly, 0.22), mix(skin, '#0b2422', 0.5), -2.0, 0.45); poly(g, snout, null, 3.2 * U, INK);
  for (const sx of [-1, 1]) ell(g, x + sx * 16 * U, y + 62 * U, 5.5 * U, 4 * U, rgba(INK, 0.7));
  line(g, [[x - 34 * U, y + 46 * U], [x, y + 52 * U], [x + 34 * U, y + 46 * U]], 3 * U, rgba(INK, 0.55));
  // eyes: hooded amber globes with slit pupils + heavy brow ridge
  for (const sx of [-1, 1]) {
    const ex = x + sx * 44 * U + look * 7 * U, ey = y - 78 * U;
    ell(g, ex, ey, 21 * U, 17 * U, '#ffdc84', 3 * U);
    ell(g, ex + look * 6 * U, ey + 1 * U, 3.4 * U, 12 * U, INK);
    ell(g, ex + look * 6 * U - 4 * U, ey - 5 * U, 2.6 * U, 3.6 * U, rgba('#ffffff', 0.75));
    const tilt = expr === 'stern' ? sx * 9 * U : expr === 'kind' ? -sx * 4 * U : 0;
    poly(g, [[ex - sx * 24 * U, ey - 20 * U + tilt], [ex + sx * 20 * U, ey - 26 * U - tilt * 0.4], [ex + sx * 20 * U, ey - 12 * U - tilt * 0.4], [ex - sx * 24 * U, ey - 8 * U + tilt]], mix(skin, '#0b2422', 0.4), 2.4 * U);
  }
  // nostrils + teeth line
  for (const sx of [-1, 1]) ell(g, x + sx * 12 * U, y + 16 * U, 3 * U, 2 * U, rgba(INK, 0.45));
  for (const sx of [-1, 1]) poly(g, [[x + sx * 30 * U, y + 50 * U], [x + sx * 22 * U, y + 72 * U], [x + sx * 38 * U, y + 54 * U]], '#fbf7e6', 1.8 * U);
  // horns
  for (const sx of [-1, 1]) band(g, [[x + sx * 58 * U, y - 116 * U], [x + sx * 78 * U, y - 176 * U], [x + sx * 52 * U, y - 206 * U]], '#d7a83c', 10 * U, 2.6 * U, 'round');
  // crown
  const yb = y - 138 * U, w = 60 * U, ht = 46 * U;
  const pts = [[x - w, yb]];
  for (let i = 0; i < 5; i++) { const x0 = x - w + (2 * w) * i / 5, x1 = x - w + (2 * w) * (i + 1) / 5; pts.push([(x0 + x1) / 2, yb - ht]), pts.push([x1, yb - ht * 0.36]); }
  pts.push([x + w, yb], [x + w, yb + 9 * U], [x - w, yb + 9 * U]);
  litFill(g, pts, '#e8c33f', '#a8791f', -2.0, 0.45); poly(g, pts, null, 3 * U);
  for (const dx of [-0.6, 0, 0.6]) ell(g, x + dx * w, yb, 6.5 * U, 6.5 * U, '#c8342f', 2 * U);
  // throat scales
  for (let i = 0; i < 3; i++) line(g, [[x - 20 * U, y + 86 * U + i * 10 * U], [x + 20 * U, y + 86 * U + i * 10 * U]], 2 * U, rgba(belly, 0.4));
  g.restore();
}
/** a naga person's serpent tail, drawn behind the cast card: thick at the waist, tapering, curled */
export function nagaTail(g, x, y, s, t, opts = {}) {
  const { col = '#2f6f5e', belly = '#cfe0b8', wig = 1, dir = 1 } = opts;
  const P = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    P.push([x + dir * (Math.sin(u * 2.6 + t * 1.4) * 120 * u + u * 130) * wig, y + u * 268 * s - Math.sin(u * Math.PI) * 24]);
  }
  for (let i = 0; i < P.length - 1; i++) { const u = i / (P.length - 1); line(g, [P[i], P[i + 1]], lerp(84, 22, u) * s, col); }
  for (let i = 0; i < P.length - 1; i++) { const u = i / (P.length - 1); line(g, [[P[i][0], P[i][1] + lerp(20, 6, u) * s], [P[i + 1][0], P[i + 1][1] + lerp(20, 6, u) * s]], lerp(20, 6, u) * s, rgba(belly, 0.4)); }
  // a pointed tip + fin
  const tip = P[P.length - 1], pre = P[P.length - 3];
  const ang = Math.atan2(tip[1] - pre[1], tip[0] - pre[0]);
  poly(g, [[tip[0] - Math.sin(ang) * 14 * s, tip[1] + Math.cos(ang) * 14 * s], [tip[0] + Math.cos(ang) * 54 * s, tip[1] + Math.sin(ang) * 54 * s], [tip[0] + Math.sin(ang) * 14 * s, tip[1] - Math.cos(ang) * 14 * s]], col, 2 * s);
}
/** the older method kept for background work: coils in the water */
export function coils(g, x, y, s, t, opts = {}) {
  const { n = 3, col = '#2f6f66', belly = '#dfe8d6', w = 34, spread = 120, wig = 1 } = opts;
  for (let i = 0; i < n; i++) {
    const ph = t * 1.2 + i * 1.9, p = [];
    for (let k = 0; k <= 24; k++) {
      const u = k / 24;
      p.push([x + (i - (n - 1) / 2) * spread * s + Math.sin(u * 5 + ph) * 26 * s * wig, y + u * 240 * s - Math.sin(u * Math.PI) * 90 * s]);
    }
    for (let j = 0; j < p.length - 1; j++) line(g, [p[j], p[j + 1]], w * s, col);
    for (let j = 0; j < p.length - 1; j += 2) line(g, [p[j], p[j + 1]], w * 0.26 * s, rgba(belly, 0.5));
  }
}

// ---------------- action ----------------
export function swordArc(g, cx, cy, r, a0, a1, t, col = '#dff2ff') {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const a = lerp(a0, a1, i / 24); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  g.save(); g.globalAlpha = clamp(t, 0, 1);
  line(g, pts, 30, rgba('#ffffff', 0.45)); line(g, pts, 14, col); line(g, pts, 3.4, '#ffffff');
  g.restore();
}
export function sparks(g, x, y, s, t, seed = 5, n = 18, col = '#fff0b8') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = (0.2 + r() * 1.3) * s * clamp(t * 2.4, 0, 1);
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d - t * s * 0.28;
    const rr = (5 + r() * 10) * (1 - clamp(t, 0, 1) * 0.65);
    if (rr > 1.2) poly(g, [[px, py - rr], [px + rr * 0.32, py], [px, py + rr], [px - rr * 0.32, py]], col, 1.2);
  }
}
export function dustCloud(g, x, y, s, k, col = '#e8d8c0') {
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + k * 0.6, d = 30 + 230 * k * (0.4 + (i % 3) * 0.3);
    ell(g, x + Math.cos(a) * d * s * 0.55, y + Math.sin(a) * d * s * 0.2 - 24 * k, (34 + (i % 4) * 16) * s * (1 - 0.3 * k), (26 + (i % 3) * 12) * s * (1 - 0.3 * k), rgba(col, 0.85 * (1 - k * 0.7)));
  }
}
export function gorge(g, x, yTop, yBot, w, kw, t, P) {
  // a thick rock ridge across the frame with a V notch that opens as kw goes 0 -> 1
  const half = w / 2, notch = 24 + kw * (w * 0.13);
  for (const s of [-1, 1]) {
    const outer = x + s * half, inner = x + s * notch, crestY = yTop + 40;
    const pts = [[outer, yBot + 40], [outer, yTop + 120]];
    for (let i = 1; i <= 7; i++) { const u = i / 8; pts.push([lerp(outer, x + s * notch, u), crestY - 24 * Math.sin(u * Math.PI * 2 + s) - 9 * Math.sin(u * 9 + s)]); }
    pts.push([x + s * (notch + w * 0.05), yTop + 34], [inner + s * w * 0.012, yTop + 120 + (1 - kw) * 70], [inner, yBot + 40]);
    litFill(g, pts, s < 0 ? '#8f7d66' : '#75665a', '#3c302c', -2.0, 0.4); poly(g, pts, null, 3.2, INK);
    g.save(); pathClosed(g, pts); g.clip();
    for (let i = 0; i < 16; i++) { const yy = yTop + 50 + i * 32; line(g, [[outer, yy], [inner + s * 16, yy + 22]], 2.6, rgba('#332625', 0.2)); }
    for (let i = 0; i < 8; i++) { const yy = yTop + 90 + i * 62; line(g, [[inner, yy], [inner + s * 40, yy + 50]], 3, rgba('#241a18', 0.28)); }
    for (let i = 0; i < 10; i++) tuft(g, inner + s * (12 + (i % 3) * 20), yTop + 140 + i * 16, 0.45, '#7a8a46', 1, i);
    g.restore();
    for (let i = 0; i < 6; i++) { const px = lerp(outer, x + s * notch, 0.16 + i * 0.14); pine(g, px, crestY + 2, 32 + (i % 3) * 12, '#3a6234', '#26402a', 1.3, 0.55, i + (s > 0 ? 9 : 3)); }
  }
}
export function crowd(g, x, y, n, s, t, seed = 4, cols = ['#b8543c', '#c25a4a', '#8a6a3a', '#4f7fb8', '#d9a441']) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const px = x + (r() - 0.5) * 760 * s, py = y + (r() - 0.5) * 40 * s, sc = s * (0.8 + r() * 0.5);
    const bob = Math.sin(t * 3 + i * 1.7) * 3 * sc, col = cols[(r() * cols.length) | 0], h = 96 * sc;
    poly(g, [[px - 21 * sc, py], [px + 21 * sc, py], [px + 16 * sc, py - h * 0.62 + bob], [px - 16 * sc, py - h * 0.62 + bob]], col, 2 * sc);
    ell(g, px, py - h * 0.8 + bob, 16 * sc, 17 * sc, ['#eab98a', '#e2ae7e', '#d09a6a'][i % 3], 2 * sc);
    if (r() < 0.45) ell(g, px, py - h * 0.93 + bob, 16 * sc, 8 * sc, '#2b211c', 1.6 * sc);
    else line(g, [[px - 14 * sc, py - h * 0.96 + bob], [px + 15 * sc, py - h * 0.9 + bob]], 3 * sc, '#2b211c');
  }
}
export function bird(g, x, y, s, t, col = rgba(INK, 0.8)) {
  const f = Math.sin(t * 8) * 0.5 + 0.5;
  line(g, [[x - 14 * s, y - 8 * s * f], [x, y], [x + 14 * s, y - 8 * s * f]], 2.6 * s, col);
}

// ---------------- finishing ----------------
export function vignette(g, a = 0.32, col = '#1a1220') {
  const gr = g.createRadialGradient(W / 2, H * 0.46, H * 0.25, W / 2, H * 0.5, H * 0.82);
  gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.6, rgba(col, a * 0.45)); gr.addColorStop(1, rgba(col, a));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
export function grade(g, P, f) {
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.12;
  g.fillStyle = gradV(g, 0, H, [[0, P.top], [0.55, P.hor], [1, P.ink]]); g.fillRect(0, 0, W, H);
  g.restore();
  grain(g, W, H, 0.05, f);
}
