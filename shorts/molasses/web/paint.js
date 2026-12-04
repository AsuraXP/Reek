// Canvas2D painted textures (flat-with-dark-seams style) — 1919 Boston North End edition. Deterministic.
import * as THREE from './lib/three.module.js';

export const rng = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const tex = (c, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// ---------------- masonry ----------------
function brickBase(g, r, W, H, hue, sat, lig, bw = 96, bh = 32) {
  g.fillStyle = '#cfc2b0'; g.fillRect(0, 0, W, H);
  for (let row = 0; row < H / bh; row++) for (let col = -1; col < W / bw + 1; col++) {
    const x = col * bw + (row % 2) * bw / 2, y = row * bh, L = lig - 5 + r() * 10, Hh = hue + r() * 8 - 4;
    g.fillStyle = hsl(Hh, sat, L); g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    g.fillStyle = hsl(Hh, sat, L + 9, .35); g.fillRect(x + 2, y + 2, bw - 4, 3);
    g.fillStyle = hsl(Hh, sat, L - 10, .4); g.fillRect(x + 2, y + bh - 5, bw - 4, 3);
    for (let k = 0; k < 5; k++) { g.fillStyle = hsl(Hh, sat, L - 8 - r() * 8, .45); g.beginPath(); g.ellipse(x + 4 + r() * (bw - 8), y + 4 + r() * (bh - 8), 2 + r() * 5, 1 + r() * 2, 0, 0, 7); g.fill(); }
  }
}
export function brick(seed = 31, hue = 8, sat = 48, lig = 36) { const [c, g] = cv(512, 512); brickBase(g, rng(seed), 512, 512, hue, sat, lig); return c; }

/** Brick tenement facade with painted window grid, cornice and shopfront. 512x1024, mapped 1:1 onto the street face. */
export function facade(seed = 32, hue = 10, sat = 46, lig = 36, cols = 4, rows = 4, shop = true, awning = '#a33a30') {
  const W = 512, H = 1024, [c, g] = cv(W, H), r = rng(seed);
  brickBase(g, r, W, H, hue, sat, lig, 96, 32);
  const mTop = 90, mBot = shop ? 230 : 70, mw = 36;
  const cw = (W - 2 * mw) / cols, rh = (H - mTop - mBot) / rows;
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const x = mw + col * cw + cw * 0.22, y = mTop + row * rh + rh * 0.16, w = cw * 0.56, h = rh * 0.6;
    g.fillStyle = 'rgba(255,245,230,.22)'; g.fillRect(x - 9, y - 14, w + 18, 7);
    g.fillStyle = '#efe6d2'; g.fillRect(x - 7, y - 7, w + 14, h + 14);
    g.fillStyle = '#1c2331'; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(170,200,235,.35)'; g.fillRect(x + 4, y + 4, w * 0.42, h * 0.42);
    g.fillStyle = '#efe6d2'; g.fillRect(x, y + h / 2 - 3, w, 6); g.fillRect(x + w / 2 - 3, y, 6, h);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 9, y + h + 7, w + 18, 8);
  }
  g.fillStyle = 'rgba(255,240,220,.8)'; g.fillRect(0, 0, W, 44); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(0, 44, W, 10);
  g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, 10, W, 6);
  if (shop) {
    const y0 = H - mBot + 30;
    g.fillStyle = '#2a221c'; g.fillRect(0, y0, W, mBot - 30);
    g.fillStyle = '#c9a86a'; g.fillRect(40, y0 + 12, W - 80, 54);
    g.fillStyle = 'rgba(60,40,20,.8)'; g.fillRect(56, y0 + 26, W - 112, 26);
    g.fillStyle = '#1b2431'; g.fillRect(50, y0 + 90, (W - 100) * 0.62, mBot - 130);
    g.fillStyle = '#e8dcc4'; g.fillRect((W - 100) * 0.62 + 70, y0 + 90, 90, mBot - 120);
    g.fillStyle = '#2a221c'; g.fillRect((W - 100) * 0.62 + 102, y0 + 120, 26, mBot - 150);
    g.fillStyle = 'rgba(170,200,235,.3)'; g.fillRect(60, y0 + 100, (W - 100) * 0.3, 40);
    g.fillStyle = awning; g.fillRect(30, y0 + 76, (W - 100) * 0.62 + 40, 22);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 8; i++) g.fillRect(40 + i * 36, y0 + 76, 14, 22);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(30, y0 + 96, (W - 100) * 0.62 + 40, 6);
  }
  return c;
}

/** Fire station (Engine 31 style) facade: brick, two arched engine doors, upper windows. 512x640. */
export function firehouseFacade(seed = 34) {
  const W = 512, H = 640, [c, g] = cv(W, H), r = rng(seed);
  brickBase(g, r, W, H, 10, 50, 36, 96, 32);
  g.fillStyle = '#8f8a80'; g.fillRect(0, H - 70, W, 70);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, H - 70, W, 6);
  for (const x0 of [60, 280]) {
    g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(x0, H - 70); g.lineTo(x0, 330); g.arc(x0 + 86, 330, 86, Math.PI, 0); g.lineTo(x0 + 172, H - 70); g.closePath(); g.fill();
    g.fillStyle = '#1c2331'; g.beginPath(); g.moveTo(x0 + 10, H - 70); g.lineTo(x0 + 10, 335); g.arc(x0 + 86, 335, 76, Math.PI, 0); g.lineTo(x0 + 162, H - 70); g.closePath(); g.fill();
    g.fillStyle = '#a33a30'; for (let i = 0; i < 4; i++) g.fillRect(x0 + 10, 360 + i * 60, 152, 6);
    g.fillStyle = 'rgba(170,200,235,.25)'; g.fillRect(x0 + 20, 345, 60, 50);
  }
  for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
    const x = 70 + col * 140, y = 90 + row * 100, w = 72, h = 70;
    g.fillStyle = '#efe6d2'; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.fillStyle = '#1c2331'; g.fillRect(x, y, w, h);
    g.fillStyle = '#efe6d2'; g.fillRect(x + w / 2 - 3, y, 6, h); g.fillRect(x, y + h / 2 - 3, w, 6);
    g.fillStyle = 'rgba(170,200,235,.3)'; g.fillRect(x + 4, y + 4, 28, 28);
  }
  g.fillStyle = 'rgba(255,240,220,.8)'; g.fillRect(0, 0, W, 40); g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(0, 40, W, 10);
  return c;
}

export function stone(seed = 4, hue = 36, sat = 14, lig = 64, bw = 128, bh = 64) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#4a4238'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 512 / bh; row++) for (let col = -1; col < 512 / bw + 1; col++) {
    const x = col * bw + (row % 2) * bw / 2, y = row * bh, L = lig - 6 + r() * 12;
    g.fillStyle = hsl(hue + r() * 8 - 4, sat, L); g.beginPath(); g.roundRect(x + 3, y + 3, bw - 6, bh - 6, 6); g.fill();
    g.fillStyle = hsl(hue, sat, L + 7, .6); g.fillRect(x + 6, y + 5, bw - 14, 5);
    g.fillStyle = hsl(hue, sat, L - 12, .5); g.fillRect(x + 6, y + bh - 10, bw - 12, 5);
    for (let k = 0; k < 5; k++) { g.fillStyle = hsl(hue, sat, L - 8 - r() * 8, .55); g.beginPath(); g.ellipse(x + r() * bw, y + r() * bh, 2 + r() * 5, 1 + r() * 3, 0, 0, 7); g.fill(); }
  }
  return c;
}
export function cobble(seed = 5) { return stone(seed, 32, 10, 58, 96, 64); }
/** 1919 granite street setts: small dark grey blocks. */
export function setts(seed = 71) { return stone(seed, 220, 6, 40, 64, 40); }

export function concrete(seed = 51) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = '#9a948a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) { g.fillStyle = hsl(36, 6, 50 + r() * 20, .35); g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 30, 4 + r() * 16, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(40,36,30,.5)'; g.fillRect(0, 0, 3, 256); g.fillRect(0, 0, 256, 3);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(3, 3, 250, 2);
  return c;
}

// ---------------- wood ----------------
export function planks(seed = 1, hue = 30, sat = 42, lig = 52) {
  const [c, g] = cv(512, 512), r = rng(seed), n = 8, w = 512 / n;
  for (let i = 0; i < n; i++) {
    const L = lig + r() * 10, H = hue + r() * 6;
    g.fillStyle = hsl(H, sat, L); g.fillRect(i * w, 0, w, 512);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = hsl(H - 4, sat, L - 10 - r() * 8, 0.5); g.lineWidth = 1 + r() * 2;
      g.beginPath(); const x = i * w + 4 + r() * (w - 8); g.moveTo(x, 0);
      g.bezierCurveTo(x + r() * 6 - 3, 170, x + r() * 6 - 3, 340, x + r() * 4 - 2, 512); g.stroke();
    }
    const cut = r() * 512; g.fillStyle = 'rgba(40,24,14,.9)'; g.fillRect(i * w, cut, w, 4);
    for (const y of [cut - 18, cut + 18]) { g.fillStyle = '#2b2620'; g.beginPath(); g.arc(i * w + w * 0.3, y, 2.6, 0, 7); g.arc(i * w + w * 0.7, y, 2.6, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(28,16,10,.95)'; g.fillRect(i * w, 0, 3, 512);
  }
  return c;
}

/** Dark raised-panel courtroom panelling. 256x512. */
export function woodPanel(seed = 61) {
  const [c, g] = cv(256, 512), r = rng(seed);
  g.fillStyle = '#4a2e1a'; g.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 64) {
    g.fillStyle = hsl(26, 45, 24 + r() * 8); g.fillRect(x + 3, 0, 58, 512);
    g.fillStyle = 'rgba(20,10,5,.8)'; g.fillRect(x, 0, 3, 512);
    for (let k = 0; k < 12; k++) { g.strokeStyle = hsl(26, 40, 18 + r() * 10, .5); g.lineWidth = 1 + r(); g.beginPath(); const xx = x + 6 + r() * 52; g.moveTo(xx, 0); g.bezierCurveTo(xx + r() * 6 - 3, 170, xx + r() * 6 - 3, 340, xx + r() * 4 - 2, 512); g.stroke(); }
  }
  for (const y of [40, 300]) {
    g.strokeStyle = 'rgba(255,220,180,.28)'; g.lineWidth = 6; g.strokeRect(14, y, 228, 170);
    g.strokeStyle = 'rgba(20,10,5,.75)'; g.lineWidth = 3; g.strokeRect(20, y + 6, 216, 158);
    g.fillStyle = 'rgba(255,220,180,.08)'; g.fillRect(26, y + 12, 204, 146);
  }
  return c;
}

export function roof(seed = 9) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = '#8b321e'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const x = col * 32 + (row % 2) * 16, y = row * 32; g.fillStyle = hsl(12 + r() * 8, 58, 44 + r() * 10);
    g.beginPath(); g.ellipse(x + 16, y + 16, 14, 17, 0, 0, Math.PI); g.lineTo(x + 2, y); g.fill();
    g.fillStyle = 'rgba(255,220,180,.25)'; g.fillRect(x + 6, y + 2, 5, 22);
  }
  return c;
}

// ---------------- metal & molasses ----------------
/** Riveted painted steel plate (neutral grey; tint via material.color). 512x512 = one tile with 2 plate columns. */
export function rivetedSteel(seed = 41, lig = 60) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = hsl(30, 6, lig); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = hsl(30, 5, lig - 8 + r() * 16, .3); g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 40, 6 + r() * 20, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 24; i++) { const x = r() * 512, y0 = r() * 400, len = 30 + r() * 110; g.fillStyle = `rgba(70,40,20,${0.08 + r() * 0.12})`; g.fillRect(x, y0, 2 + r() * 4, Math.min(len, 512 - y0)); }
  const rivet = (x, y) => { g.fillStyle = '#2a2522'; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x - 1.2, y - 1.4, 2, 0, 7); g.fill(); };
  for (const x of [0, 256]) {
    g.fillStyle = 'rgba(25,18,14,.85)'; g.fillRect(x, 0, 4, 512);
    for (let y = 14; y < 512; y += 34) { rivet(x + 15, y); rivet(x + 249, y + 17); }
  }
  g.fillStyle = 'rgba(25,18,14,.85)'; g.fillRect(0, 254, 512, 4);
  for (let x = 14; x < 512; x += 34) { rivet(x, 269); rivet(x + 17, 243); }
  return c;
}

/** Glossy dark molasses skin with lighter swirls. */
export function molasses(seed = 81) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = '#3a1b0b'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,70,30,${0.12 + r() * 0.15})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 40, 3 + r() * 10, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(255,200,140,${0.08 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 6 + r() * 20, 2 + r() * 4, 0, 0, 7); g.fill(); }
  return c;
}

/** Steel tank ladder (alpha), 160x2048 -> ~1.05 m x 13.5 m plane. */
export function ladder() {
  const [c, g] = cv(160, 2048);
  g.fillStyle = '#3a3634'; g.fillRect(22, 0, 16, 2048); g.fillRect(122, 0, 16, 2048);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(24, 0, 4, 2048); g.fillRect(124, 0, 4, 2048);
  g.strokeStyle = '#241726'; g.lineWidth = 5; g.strokeRect(22, 0, 16, 2048); g.strokeRect(122, 0, 16, 2048);
  for (let y = 40; y < 2048; y += 80) { g.fillStyle = '#3a3634'; g.fillRect(22, y, 116, 12); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(22, y, 116, 3); g.strokeStyle = '#241726'; g.lineWidth = 4; g.strokeRect(22, y, 116, 12); }
  return c;
}

/** Stencilled tank sign board with (non-mirrored) diegetic text. 512x160. */
export function stencilSign(text = 'MOLASSES') {
  const [c, g] = cv(512, 160);
  g.fillStyle = '#4a3320'; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#2a1a10'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 150);
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(14, 14, 484, 8);
  g.font = 'bold 92px "DejaVu Sans", Arial, sans-serif'; g.fillStyle = '#f1e4c6'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const chars = [...text], gap = 8; const widths = chars.map((ch) => g.measureText(ch).width);
  let x = (512 - (widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1))) / 2;
  chars.forEach((ch, i) => { g.fillText(ch, x, 86); x += widths[i] + gap; });
  return c;
}

export function radial(col = '0,0,0', a = 0.55) {
  const [c, g] = cv(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}
