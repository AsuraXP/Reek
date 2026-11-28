// Scene staging: every shot is a pure function of the frame number. Cast cards are 600x1000 design-space
// canvases placed on a ground plane through a cheap camera (zoom + pan + roll + parallax).
import { cv, rng, clamp, lerp, smooth, mix, shade, rgba, poly, line, band, ell, litFill, pathClosed, gradV, gradDir, grain, drawBlurred, INK } from './paint.js';
import * as T from './toon.js';
import * as Wd from './world.js';
import { shotAt, camAt, ramp, FPS, flashAt, PHRASES, TITLE } from './story.js';

const W = 1080, H = 1920;
const FOC = 1150;

export const CAST = {
  monk: { jacket: '#2f6f9e', robe: '#463a70', skin: '#f3c9a2', hat: 'usnisa', sash: '#d7a83c', beads: true, boots: '#463a5a', build: 'tall', earring: true, cloak: '#e0b24a', halo: '#ffd27a' },
  human: { jacket: '#b8543c', pants: '#5a4a3e', skin: '#e2ae7e', hair: '#2b211c', hat: 'hair', boots: '#4a3020', sash: '#e0b24a', build: 'stout' },
  woman: { jacket: '#8a4a6a', dress: '#b0644e', skin: '#eab98a', hair: '#3b2a20', hat: 'hair', boots: '#5a3b2a' },
  nagaM: { jacket: '#2f6f66', robe: '#1d4440', skin: '#b7dcc4', hat: 'crown', boots: '#1d4440', build: 'tall' },
  nagaF: { jacket: '#5a7a4a', robe: '#3a4a32', skin: '#cfe0b4', hat: 'crown', boots: '#3a4a32', dress: '#4a6a48' },
  nagaOld: { jacket: '#6f6a3c', robe: '#42381f', skin: '#c8c08a', hat: 'crown', boots: '#42381f', build: 'stout', moustache: '#efe6c8' },
};

const cache = new Map();
function card(key, drawFn) {
  if (cache.has(key)) return cache.get(key);
  const c = cv(600, 1000), g = c.getContext('2d');
  drawFn(g);
  cache.set(key, c);
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return c;
}
const q = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;
const blinkAt = (f, seed) => { const per = 38 + ((seed * 17) % 31), ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };

export function castCard(o, opts = {}) {
  const key = 'c|' + JSON.stringify([opts, o.jacket, o.skin]);
  return card(key, (g) => {
    if (o.halo) T.drawHalo(g, { seed: opts.seed || 3, halo: o.halo, r: 1.9 });
    if (opts.tail) Wd.nagaTail(g, 300, 720, 1.0, opts.tailT || 0, { dir: opts.tailDir || 1, n: 1 });
    T.bodyFront(g, o, opts);
  });
}
export function fxCard(key, fn) { return card('f|' + key, fn); }

export function placeCard(g, cam, img, wx, wy, cz, h, opts = {}) {
  const { alpha = 1, flip = false, roll = 0, shadow = true } = opts;
  const K = (FOC * cam.z) / Math.max(80, cz - (cam.camZ || 0));
  const sx = W / 2 + (wx - W / 2 - cam.x * 0.9) * K;
  const sy = H / 2 + (wy - H / 2 - cam.y * 0.9) * K;
  const hh = h * 860 * K, ww = hh * 0.6;
  g.save();
  g.globalAlpha = alpha;
  if (shadow) {
    g.save(); g.translate(sx, sy + hh * 0.004); g.scale(1, 0.26);
    const sh = g.createRadialGradient(0, 0, 1, 0, 0, ww * 0.52);
    sh.addColorStop(0, rgba(INK, 0.42)); sh.addColorStop(0.55, rgba(INK, 0.16)); sh.addColorStop(1, rgba(INK, 0));
    g.beginPath(); g.arc(0, 0, ww * 0.52, 0, 7); g.fillStyle = sh; g.fill(); g.restore();
  }
  if (roll) { g.translate(sx, sy); g.rotate(roll * Math.PI / 180); g.translate(-sx, -sy); }
  if (flip) { g.translate(sx, 0); g.scale(-1, 1); g.translate(-sx, 0); }
  g.drawImage(img, sx - ww / 2, sy - hh, ww, hh);
  g.restore();
  return { sx, sy, ww, hh, K };
}

const SKY = {
  dawn: { sunX: 0.64, sunY: 0.34, sunR: 74, cloudsN: 4, cloudY: 0.2 },
  day: { sunX: 0.3, sunY: 0.14, sunR: 56, cloudsN: 5, cloudY: 0.15 },
  gold: { sunX: 0.7, sunY: 0.38, sunR: 88, cloudsN: 3, cloudY: 0.25 },
  dusk: { sunX: 0.3, sunY: 0.42, sunR: 70, cloudsN: 2, cloudY: 0.3 },
  storm: { sunX: 0.5, sunY: 0.2, sunR: 44, cloudsN: 7, cloudY: 0.22 },
};
function environment(g, P, cam, f, o = {}) {
  Wd.sky(g, P, { ...(SKY[o.pal || 'dawn']), t: f / FPS });
  Wd.ranges(g, cam, P, { k: 0.16, y: (o.ridgeY ?? 0.44) - 0.04, h: (o.ridgeH ?? 330) * 1.05, snow: (o.snow ?? 0.7) * 0.7, seed: 19, col: mix(P.far, '#dfe8f4', 0.25), lit: 0.22, inkW: 0, shade: mix(P.ink, '#5566aa', 0.5) });
  Wd.ranges(g, cam, P, { k: 0.3, y: o.ridgeY ?? 0.44, h: (o.ridgeH ?? 330) * 1.15, snow: o.snow ?? 0.7, seed: 5, lit: 0.14 });
  if (o.hills !== false) Wd.hills(g, cam, P, { k: 0.46, y: o.waterY ?? 0.54, h: o.hillH ?? 210, seed: 8 });
}
/** a dark foreground band so the eye lands in the frame, plus two corner rocks */
function foreground(g, y = 1846, col = '#241d28') {
  poly(g, [[-60, 1920], [-60, y + 30], [220, y - 20], [560, y + 18], [880, y - 14], [1140, y + 24], [1140, 1920]], rgba(col, 0.85), 0);
  ell(g, -40, y + 60, 240, 90, rgba(col, 0.9));
  ell(g, 1120, y + 70, 220, 80, rgba(col, 0.9));
}

// ---------------- shots ----------------
function shotHook(g, f, cam, P) {
  const t = f / FPS;
  environment(g, P, cam, f, { pal: 'dawn', ridgeY: 0.4, hillY: 0.5 });
  Wd.lake(g, cam, P, { k: 0.62, y: 0.55, t, beam: 0.85, beamX: 0.5 });
  const waterY = 1120;
  // the great lotus on the water, the flame standing in it
  Wd.lotus(g, 540, waterY + 30, 2.1, 0.9 + 0.1 * Math.sin(t * 1.1), t);
  Wd.lightPillar(g, 540, waterY - 16, 900, t, { w: 130, a: 1 });
  // smaller lotuses around it
  const lm = [[140, 1230, 0.8], [300, 1300, 0.62], [790, 1250, 0.72], [960, 1330, 0.6], [420, 1380, 0.5], [700, 1400, 0.55]];
  lm.forEach(([x, y, s2], i) => Wd.lotus(g, x, y, s2, 0.8 + 0.2 * Math.sin(t * 1.2 + i), t));
  for (let i = 0; i < 10; i++) { const ph = (t * 0.4 + i / 10) % 1; ell(g, 540 + Math.sin(i * 3 + t) * 90, waterY + 40 - ph * 300, 3 + (i % 3) * 1.5, 3 + (i % 3) * 1.5, rgba('#fff3cf', 0.5 * (1 - ph))); }
  // the great naga surfacing far off at the end of the shot
  const up = smooth(ramp(f, 132, 180));
  if (up > 0.01) {
    g.save(); g.globalAlpha = 0.55 * up;
    Wd.nagaLord(g, 790, 1310 - up * 60, 0.6, { expr: 'stern', t, look: -0.05 });
    g.restore();
    Wd.spray(g, 790, 1340, 150 * up, t, 12, 10);
  }
  for (let i = 0; i < 3; i++) Wd.bird(g, 200 + i * 150 + t * 20, 330 + i * 40 + Math.sin(t + i) * 8, 1.4, t + i, rgba('#3a2b3f', 0.5));
}

function shotMonk(g, f, cam, P) {
  const t = f / FPS;
  environment(g, P, cam, f, { pal: 'gold', waterY: 0.5, ridgeY: 0.38, snow: 0.45 });
  Wd.lake(g, cam, P, { k: 0.58, y: 0.5, t, beam: 0.95, beamX: 0.42 });
  Wd.mist(g, 960, '#ffe0bc', 0.5, 21);
  Wd.lightPillar(g, 330, 990, 380, t, { w: 44, a: 0.55 });
  const ridgePts = [[-120, 1560], [120, 1516], [380, 1500], [640, 1520], [920, 1504], [1200, 1548], [1200, 1960], [-120, 1960]];
  litFill(g, ridgePts, '#8b7a62', '#3f3330', -2.0, 0.42); poly(g, ridgePts, null, 3.2, INK);
  g.save(); pathClosed(g, ridgePts); g.clip();
  for (let i = 0; i < 10; i++) line(g, [[-120, 1600 + i * 34], [1200, 1620 + i * 34]], 2.2, rgba('#3a2c28', 0.2));
  for (let i = 0; i < 26; i++) { const r = rng(i + 5); ell(g, -80 + r() * 1240, 1620 + r() * 320, 10 + r() * 26, 4 + r() * 8, rgba('#6f6050', 0.45)); }
  g.restore();
  for (let i = 0; i < 9; i++) Wd.tuft(g, 90 + i * 130, 1535 + (i % 3) * 10, 0.7, '#8e8e4a', 1.2, i);
  for (let i = 0; i < 4; i++) Wd.rock(g, 130 + i * 300, 1540, 46, 24, '#8a8278', '#4a4440', 2.2, i + 2);
  const walk = smooth(ramp(f, 346, 434));
  const mx = lerp(-180, 380, walk);
  const stepping = walk > 0.001 && walk < 0.999;
  const step = stepping ? (f / 9) % 1 : null;
  const bob = step !== null ? Math.sin(step * Math.PI * 2) * 0.014 : 0.004 * Math.sin(t * 1.6);
  const reach = smooth(ramp(f, 438, 470));
  const c = castCard(CAST.monk, {
    expr: f < 402 ? 'neutral' : f < 452 ? 'wonder' : 'determined', seed: 3,
    L: 'med', R: reach > 0.5 ? 'hold' : 'med', blink: blinkAt(f, 3),
    step: step === null ? null : q(step, 2), bob: q(bob, 4), headTilt: q(Math.sin(t * 0.9) * 1.6, 1),
    prop: reach > 0.5 ? 'sword' : null, swordAng: -66,
  });
  const pos = placeCard(g, cam, c, mx, 1536, 1700, 1.14);
  if (reach > 0) Wd.sparks(g, pos.sx + pos.ww * 0.3, pos.sy - pos.hh * 0.72, 130 * reach, reach * (0.55 + 0.45 * Math.sin(t * 6)), 8, 9, '#fff8d8');
  for (let i = 0; i < 4; i++) Wd.bird(g, 720 + i * 80 + t * 26, 380 + i * 28, 1.2, t + i, rgba('#4a3a2a', 0.45));
  foreground(g, 1878, '#2a2028');
}

function shotBeg(g, f, cam, P) {
  const t = f / FPS;
  environment(g, P, cam, f, { pal: 'dusk', waterY: 0.52, ridgeY: 0.4, snow: 0.35 });
  Wd.lake(g, cam, P, { k: 0.58, y: 0.52, t, beam: 0.4, beamX: 0.62 });
  const bank = [[-120, 1520], [200, 1490], [540, 1502], [900, 1482], [1200, 1520], [1200, 1960], [-120, 1960]];
  litFill(g, bank, '#7c6c52', '#3a3030', -2.0, 0.4); poly(g, bank, null, 3, INK);
  for (let i = 0; i < 5; i++) Wd.rock(g, 120 + i * 240, 1520, 44, 20, '#6f6a5a', '#3a3630', 2, i + 5);
  const plead = 0.5 + 0.5 * Math.sin(t * 2.6);
  const tt = Math.round(t * 2) / 2;
  const n1 = castCard(CAST.nagaM, { expr: 'nervous', seed: 7, L: 'pray', R: 'pray', blink: blinkAt(f, 7), headTilt: q(3 + plead * 3, 1), bob: 0.006 * Math.sin(t * 2.2), tail: true, tailT: tt, tailDir: 1 });
  const n2 = castCard(CAST.nagaOld, { expr: 'nervous', seed: 9, L: 'pray', R: 'pray', blink: blinkAt(f, 9), headTilt: q(-4 - plead * 2, 1), bob: 0.006 * Math.sin(t * 2.2 + 1), tail: true, tailT: tt, tailDir: -1 });
  placeCard(g, cam, n1, 290, 1600, 1500, 1.0);
  placeCard(g, cam, n2, 600, 1540, 1700, 0.93);
  const m = castCard(CAST.monk, { expr: 'stern', seed: 3, L: 'med', R: 'hold', blink: blinkAt(f, 3), bob: 0.004 * Math.sin(t * 1.4), headTilt: q(2 * Math.sin(t * 0.8), 1), prop: 'sword', swordAng: 40 });
  placeCard(g, cam, m, 900, 1580, 2400, 1.0);
  foreground(g, 1890, '#201a20');
}

function shotDeep(g, f, cam, P) {
  const t = f / FPS;
  const rise = smooth(ramp(f, 236, 330));
  // deep water: a soft vertical gradient with a bright surface lid
  g.fillStyle = gradV(g, -60, H, [[0, '#8fd6d6'], [0.12, '#3f8f9c'], [0.42, '#1b5a68'], [0.75, '#123c48'], [1, '#0a2028']]);
  g.fillRect(-200, -200, W + 400, H + 400);
  // surface lid: wobbling blobs + caustic net
  g.save(); g.globalAlpha = 0.5;
  for (let i = 0; i < 16; i++) {
    const r = rng(i + 3), x = -60 + r() * (W + 120), y = -30 + r() * 190;
    ell(g, x + Math.sin(t + i) * 16, y, 90 + r() * 150, 16 + r() * 18, rgba('#dffcff', 0.5));
  }
  g.restore();
  for (let i = 0; i < 12; i++) {
    const r = rng(i + 40), x = r() * W, y = 40 + r() * 260;
    g.save(); g.globalAlpha = 0.22 + 0.12 * Math.sin(t * 2 + i); g.strokeStyle = '#eaffff'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(x, y, 60 + r() * 90, 22 + r() * 30, r() * 3, 0, 7); g.stroke(); g.restore();
  }
  // soft god rays (screen blend so they read as light, not slabs)
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 200, w = 70 + (i % 3) * 60;
    drawBlurred(g, (b) => {
      const gr = b.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, rgba('#d8f8ff', 0.3 + 0.08 * Math.sin(t * 1.2 + i))); gr.addColorStop(1, rgba('#d8f8ff', 0));
      b.beginPath(); b.moveTo(x - w * 0.3, 0); b.lineTo(x + w * 0.3, 0); b.lineTo(x + w, H); b.lineTo(x - w, H); b.closePath(); b.fillStyle = gr; b.fill();
    }, 0, 0, W, H, 26);
  }
  // the flame, small, up there through the water
  Wd.lightPillar(g, 250, 520, 340, t, { w: 40, a: 0.55 });
  // the bed
  const bed = [[-60, 1780], [200, 1720], [520, 1740], [860, 1700], [1140, 1760], [1140, 1960], [-60, 1960]];
  litFill(g, bed, '#1d4a44', '#0c2a2a', -2.2, 0.4); poly(g, bed, null, 2.5, rgba('#0a1f22', 0.8));
  for (let i = 0; i < 16; i++) {
    const wx = -40 + i * 76 + Math.sin(i * 3) * 18, hh = 130 + (i % 4) * 80;
    const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push([wx + Math.sin(t * 1.1 + i + u * 3) * 26 * u, 1760 - hh * u * (1 - u * 0.2)]); }
    line(g, pts, 11 + (i % 3) * 5, rgba('#2f7a5c', 0.7));
  }
  // slow push-in on the nagas so the long beat still breathes
  const push = 1 + 0.07 * smooth(ramp(f, 190, 340));
  g.save();
  g.translate(560, 1300); g.scale(push, push); g.translate(-560, -1300 + Math.sin(t * 0.7) * 6 - 18 * smooth(ramp(f, 190, 340)));
  // the naga lord: huge hooded head, eyes lit by the flame above
  Wd.nagaLord(g, 560, 1210 - rise * 70 + Math.sin(t * 1.1) * 7, 1.75, { expr: f > 286 ? 'kind' : 'stern', t, look: 0.16 - rise * 0.3, skin: '#2f8072' });
  // the mate, to the right, smaller
  Wd.nagaLord(g, 900, 1460, 0.62, { expr: 'kind', t, look: -0.5, skin: '#3a8a74' });
  g.restore();
  // coils across the foreground
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let i = 0; i <= 22; i++) { const u = i / 22; pts.push([-80 + u * (W + 160), 1690 + k * 80 + Math.sin(u * 4.2 + t * 1.3 + k * 2) * 44 - Math.sin(u * Math.PI) * 34]); }
    for (let i = 0; i < pts.length - 1; i++) { const u = i / (pts.length - 1); line(g, [pts[i], pts[i + 1]], lerp(66, 24, u), k ? '#1e5a4e' : '#2a7261'); }
    for (let i = 1; i < pts.length - 1; i += 2) line(g, [pts[i], pts[i + 1]], 8, rgba('#d8efe0', 0.18));
  }
  // floating motes everywhere
  const r = rng(5);
  for (let i = 0; i < 46; i++) {
    const ph = (t * 0.22 + i / 46) % 1, x = 30 + r() * 1020 + Math.sin(t * 0.8 + i) * 14;
    ell(g, x, 1900 - ph * 1800, 1.6 + r() * 3.4, 1.6 + r() * 3.4, rgba('#e8fbff', 0.3 * (1 - ph * 0.6)));
  }
  g.fillStyle = gradV(g, 1520, H, [[0, 'rgba(5,20,26,0)'], [1, 'rgba(5,20,26,0.72)']]); g.fillRect(0, 1520, W, 400);
}

function shotCut(g, f, cam, P) {
  const t = f / FPS;
  const kw = f < 636 ? 0.12 : smooth(ramp(f, 636, 704));
  environment(g, P, cam, f, { pal: 'storm', ridgeY: 0.3, waterY: 0.42, hillH: 170, snow: 0.28 });
  // a misty basin behind the ridge
  Wd.mist(g, 860, '#9db4cc', 0.55, 18);
  Wd.mist(g, 980, '#8aa6c4', 0.4, 24);
  // the ridge: two rock shoulders, a notch between them that opens on the strike
  Wd.gorge(g, 600, 880, 1700, 900, Math.max(kw, 0.55), t, P);
  // the monk stands on the left crest, small against the rock
  const swing = f < 616 ? 0 : f < 640 ? smooth(ramp(f, 616, 640)) : 1;
  const ang = lerp(-82, 32, swing);
  const mon = castCard(CAST.monk, {
    expr: f > 622 ? 'determined' : 'stern', seed: 3, L: 'med', R: 'cut', prop: 'sword', swordAng: ang,
    blink: blinkAt(f, 3), tilt: q(-11 * (1 - swing), 1), bob: 0.004 * Math.sin(t * 2),
  });
  const pos = placeCard(g, cam, mon, 300, 892, 2400, 0.5);
  // the arc of the blade, sweeping down into the notch
  if (f >= 606 && f < 668) {
    const k = ramp(f, 606, 646), a = 1 - k;
    const hx = pos.sx + pos.ww * 0.3, hy = pos.sy - pos.hh * 0.66;
    const tipX = lerp(hx + 200, 596, k), tipY = lerp(hy + 120, 1130, k);
    g.save(); g.globalAlpha = 0.75 * a;
    litFill(g, [[hx, hy - 10], [hx + 20, hy + 26], [tipX, tipY + 16], [tipX - 26, tipY - 14]], '#ffffff', '#9fd8f0', -1.2, 0.6);
    g.restore();
    Wd.sparks(g, tipX, tipY, 120 * a, a, 5, 14, '#ffffff');
  }
  if (f >= 636) {
    const k = smooth(ramp(f, 636, 716));
    flowChannel(g, 596, 1176, 1980, 110 + 40 * k, 520, t, 3);
    Wd.sparks(g, 600, 1140, 340, k, 4, 24, '#fff8d8');
    Wd.spray(g, 600, 1180, 200 + 80 * k, t, 23, 22);
    Wd.spray(g, 590, 1560, 170 + 60 * k, t + 3, 19, 15);
    Wd.lightPillar(g, 604, 1150, 240 * k, t, { w: 42, a: 0.5 * k });
  }
  for (let i = 0; i < 5; i++) Wd.bird(g, 140 + i * 140 + t * 46, 420 - i * 16 - kw * 60, 1.4, t + i, rgba(INK, 0.45));
  foreground(g, 1870, '#1a1620');
}

function shotRoar(g, f, cam, P) {
  const t = f / FPS;
  const k = smooth(ramp(f, 712, 774));
  Wd.sky(g, P, { ...SKY.day, sunX: 0.66, sunY: 0.1, cloudsN: 4, t });
  Wd.ranges(g, cam, P, { k: 0.3, y: 0.26, h: 320, snow: 0.5, seed: 5 });
  Wd.lake(g, cam, P, { k: 0.55, y: 0.4, t, beam: 0.45, beamX: 0.7, churn: 0.8 });
  // the cliff on the right, wet and dark, the monk watching from its lip
  const cliffR = [[1200, 700], [760, 760], [700, 860], [690, 1120], [740, 1400], [820, 1720], [880, 2000], [1200, 2000]];
  litFill(g, cliffR, '#5b544a', '#241f1e', -2.0, 0.34); poly(g, cliffR, null, 3.4, INK);
  g.save(); pathClosed(g, cliffR); g.clip();
  for (let i = 0; i < 16; i++) line(g, [[1200, 780 + i * 46], [700 + i * 6, 820 + i * 50]], 2.6, rgba('#1c1716', 0.3));
  for (let i = 0; i < 10; i++) { const r = rng(i + 3); ell(g, 760 + r() * 380, 820 + r() * 700, 24 + r() * 60, 10 + r() * 22, rgba('#8a8072', 0.22)); }
  g.restore();
  for (let i = 0; i < 6; i++) Wd.tuft(g, 726 + i * 16, 790 + i * 26, 0.5, '#7a8a46', 1.0, i);
  // a smaller shoulder on the left, framing the gap
  const cliffL = [[-120, 820], [250, 872], [320, 980], [300, 1260], [220, 1600], [150, 2000], [-120, 2000]];
  litFill(g, cliffL, '#6a6154', '#2a2422', -2.0, 0.36); poly(g, cliffL, null, 3.4, INK);
  // the water bursting through the gap: an asymmetric sheet of white water sweeping to the left
  const sheet = [
    [470, 900], [560, 906], [700, 1010], [880, 1230], [1010, 1560], [1080, 1900],
    [300, 1980], [90, 1900], [10, 1660], [40, 1380], [180, 1120], [330, 980],
  ];
  litFill(g, sheet, '#bfe8f6', '#1b5c80', -1.5, 0.5); poly(g, sheet, null, 2.8, rgba(INK, 0.35));
  g.save(); pathClosed(g, sheet); g.clip();
  const rq0 = rng(23);
  for (let i = 0; i < 54; i++) {
    const u = rq0(), y = lerp(930, 1980, u ** 0.8);
    const xL = lerp(470, 200, u), xR = lerp(560, 1080, u);
    const xx = lerp(xL, xR, rq0());
    line(g, [[xx, y], [xx - 30 - 70 * u, y + 26 + 40 * u]], 2 + rq0() * 5, rgba('#ffffff', 0.3 + rq0() * 0.5));
  }
  for (let i = 0; i < 40; i++) {
    const u = rq0(), y = lerp(940, 1960, u ** 0.75);
    const xx = lerp(lerp(480, 220, u), lerp(550, 1060, u), rq0());
    ell(g, xx, y, 6 + rq0() * 26 * (0.4 + u), 4 + rq0() * 12 * (0.4 + u), rgba('#ffffff', 0.45 + rq0() * 0.5));
  }
  g.restore();
  // foam crest along the leading (left) edge
  const rr3 = rng(41);
  for (let i = 0; i < 26; i++) {
    const u = i / 25, y = lerp(920, 1950, u ** 0.9);
    const xL = lerp(468, 196, u) + (rr3() - 0.5) * 50;
    const sz = 6 + 34 * u;
    ell(g, xL, y, sz * (0.7 + rr3() * 0.7), sz * 0.55 * (0.7 + rr3() * 0.7), rgba('#ffffff', 0.5 + rr3() * 0.4));
  }
  // churn at the mouth + spray sheets thrown sideways
  Wd.spray(g, 520, 902, 170 + 40 * k, t, 19, 18);
  Wd.spray(g, 220, 1180, 210, t + 2, 17, 15);
  Wd.spray(g, 380, 1560, 250, t + 1, 16, 14);
  Wd.spray(g, 620, 1000, 240, t + 4, 19, 18);
  Wd.dustCloud(g, 520, 940, 1.6, k * 0.5, '#e8f4f8');
  Wd.mist(g, 1180, '#dff0f8', 0.5, 15);
  // the monk on the cliff lip
  const mon = castCard(CAST.monk, { expr: 'wonder', seed: 3, L: 'med', R: 'med', blink: 1, bob: 0.005 * Math.sin(t * 2), headTilt: q(4 * Math.sin(t * 1.2), 1) });
  placeCard(g, cam, mon, 800, 782, 1500, 0.55);
  // foreground rocks, wet, dark
  const rq = rng(31);
  poly(g, [[-60, 2000], [-60, 1866], [200, 1840], [450, 1876], [720, 1836], [1000, 1870], [1140, 1856], [1140, 2000]], '#2b3534', 0);
  g.save(); g.globalAlpha = 0.85;
  for (let i = 0; i < 12; i++) { const xx = rq() * W, yy = 1830 + rq() * 120; ell(g, xx, yy, 14 + rq() * 30, 9 + rq() * 18, rgba('#cfeeff', 0.35)); }
  g.restore();
}

function shotCity(g, f, cam, P) {
  const t = f / FPS;
  Wd.sky(g, P, { ...SKY.dawn, sunX: 0.79, sunY: 0.17, sunR: 44, cloudsN: 3, cloudY: 0.14, t });
  Wd.ranges(g, cam, P, { k: 0.2, y: 0.42, h: 260, snow: 0.7, seed: 23, col: mix(P.far, '#ffffff', 0.42), lit: 0.2, inkW: 0 });
  Wd.ranges(g, cam, P, { k: 0.28, y: 0.45, h: 220, snow: 0.55, seed: 7, col: mix(P.far, P.land, 0.28), lit: 0.16 });
  // the last of the lake, far off, catching the dawn
  Wd.lake(g, cam, P, { k: 0.4, y: 0.5, t, beam: 0.7, beamX: 0.79 });
  Wd.mist(g, 1040, '#ffe8cc', 0.5, 31);
  Wd.valleyFloor(g, cam, P, { k: 0.74, y0: 0.56, y1: 1.02, t, houses: 0, fields: 10, seed: 14 });
  // Swayambhu hill, centre, with the stupa and the flame it still carries
  const hill = [[250, 1360], [380, 1180], [510, 1070], [660, 1030], [810, 1080], [910, 1230], [950, 1470], [250, 1470]];
  litFill(g, hill, '#6f8a46', '#3c4a2c', -2.0, 0.42); poly(g, hill, null, 3, INK);
  for (let i = 0; i < 26; i++) Wd.pine(g, 270 + ((i * 43) % 640), 1110 + (i % 4) * 26, 40 + (i % 3) * 16, '#3f6b36', '#2a4a2a', 1.6, 0.5, i);
  Wd.stupa(g, 660, 1036, 1.35, P);
  Wd.lightPillar(g, 660, 990, 360, t, { w: 28, a: 0.9 });
  // the new city on the drained land
  const hr = rng(21);
  for (let i = 0; i < 12; i++) { const cx2 = 30 + (i % 5) * 96 + hr() * 20, cy2 = 1330 + Math.floor(i / 5) * 48 + hr() * 14; Wd.newarHouse(g, cx2, cy2, 40 + hr() * 14, 34 + hr() * 12); }
  for (let i = 0; i < 7; i++) { const cx2 = 790 + (i % 4) * 84 + hr() * 16, cy2 = 1320 + Math.floor(i / 4) * 50; Wd.newarHouse(g, cx2, cy2, 38 + hr() * 12, 32 + hr() * 10); }
  // paths and meadow detail
  const pr = rng(33);
  for (let i = 0; i < 4; i++) { const y0 = 1420 + i * 90; g.save(); g.globalAlpha = 0.45; line(g, [[-40, y0 + 30], [380, y0], [880, y0 + 40], [1140, y0 + 20]], 8 + i * 3, '#b8a274'); g.restore(); }
  for (let i = 0; i < 26; i++) { const x = pr() * W, y = 1420 + pr() * 360; ell(g, x, y, 30 + pr() * 90, 10 + pr() * 22, rgba('#8a9a56', 0.45)); }
  Wd.crowd(g, 520, 1560, 10, 0.92, t, 6);
  Wd.crowd(g, 250, 1690, 8, 1.1, t + 2, 8);
  Wd.lotus(g, 950, 1660, 0.85, 1, t);
  for (let i = 0; i < 5; i++) Wd.bird(g, 160 + i * 140 + t * 22, 320 + i * 30, 1.4, t + i, rgba('#4a3a3a', 0.4));
  foreground(g, 1904, '#3a2a22');
}

/** a river of water pouring from (topY) down to the bottom of frame, wavy sides, ripples, foam */
function flowChannel(g, x0, topY, botY, wTop, wBot, t, seed = 3) {
  const r = rng(seed);
  const N = 16, L = [], R = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, y = lerp(topY, botY, u), w = lerp(wTop, wBot, u ** 0.9);
    const cx = x0 + Math.sin(u * 3.1 + 0.6) * 26 * u + (Math.sin(t * 1.4 + u * 4) * 5 * u);
    L.push([cx - w / 2, y]); R.push([cx + w / 2, y]);
  }
  const body = [...L, ...R.reverse()];
  litFill(g, body, '#bfe7f4', '#1d6086', -1.6, 0.5);
  poly(g, body, null, 2.6, rgba(INK, 0.3));
  g.save(); pathClosed(g, body); g.clip();
  // long streaks with perspective
  for (let i = 0; i < 40; i++) {
    const u = r(), y = lerp(topY + 8, botY, u ** 0.85), w = lerp(wTop, wBot, u ** 0.9);
    const cx = x0 + Math.sin(u * 3.1 + 0.6) * 26 * u + (r() - 0.5) * w * 0.92;
    const len = lerp(18, 90, u) * (0.5 + r());
    line(g, [[cx, y], [cx + (r() - 0.5) * 26 * u, y + len]], 1.6 + r() * 3.6 * (0.4 + u), rgba('#ffffff', 0.22 + r() * 0.5));
  }
  // foam blobs, bigger nearer the camera
  for (let i = 0; i < 34; i++) {
    const u = r(), y = lerp(topY + 10, botY, u ** 0.8), w = lerp(wTop, wBot, u ** 0.9);
    const cx = x0 + Math.sin(u * 3.1 + 0.6) * 26 * u + (r() - 0.5) * w * 0.9;
    const sz = lerp(4, 26, u) * (0.45 + r());
    ell(g, cx, y, sz, sz * 0.55, rgba('#ffffff', 0.35 + r() * 0.55));
  }
  g.restore();
  // churn at the lip: a mound of foam, blurred then dusted with spatter
  const fg2 = cv(Math.ceil(wTop + 120), 170);
  const f2 = fg2.getContext('2d');
  f2.fillStyle = 'rgba(255,255,255,0.8)';
  f2.beginPath();
  f2.ellipse((wTop + 120) / 2, 104, wTop * 0.44, 40, 0, 0, Math.PI * 2); f2.fill();
  f2.beginPath();
  f2.ellipse((wTop + 120) / 2, 70, wTop * 0.26, 26, 0, 0, Math.PI * 2); f2.fill();
  (() => {
    const bl = cv(fg2.width, fg2.height); const bg = bl.getContext('2d');
    bg.filter = 'blur(16px)'; bg.drawImage(fg2, 0, 0); bg.filter = 'none';
    g.save(); g.globalAlpha = 0.62; g.drawImage(bl, x0 - (wTop + 120) / 2, topY - 96); g.restore();
  })();
  for (let i = 0; i < 16; i++) {
    const r = rng(i + seed)();
    ell(g, x0 - wTop * 0.55 + r * wTop * 1.1, topY - 40 + rng(i)() * 70, 8 + r * 26, 6 + r * 16, rgba('#ffffff', 0.55 + r * 0.4));
  }
}

// ---------------- frame ----------------
let _canvas = null, _tmpC = null;
const _tmp = () => (_tmpC || (_tmpC = cv(W, H)));
export function renderFrame(f) {
  const g = (_canvas || (_canvas = cv(W, H))).getContext('2d');
  const S = shotAt(f), cam = camAt(f), P = Wd.PAL[S.pal] || Wd.PAL.dawn;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  ({ hook: shotHook, deep: shotDeep, monk: shotMonk, beg: shotBeg, cut: shotCut, roar: shotRoar }[S.id] || shotCity)(g, f, cam, P);
  // finishing: a touch of saturation + contrast, then warm light wrap, grain and vignette
  const pc = _canvas.getContext('2d');
  const tmp = _tmp();
  const tg = tmp.getContext('2d');
  tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, W, H);
  tg.filter = 'saturate(1.3) contrast(1.1) brightness(1.02)';
  tg.drawImage(_canvas, 0, 0);
  tg.filter = 'none';
  pc.setTransform(1, 0, 0, 1, 0, 0);
  pc.drawImage(tmp, 0, 0);
  pc.save(); pc.globalCompositeOperation = 'soft-light'; pc.globalAlpha = 0.18;
  pc.fillStyle = gradV(pc, 0, H, [[0, P.top], [0.5, P.mid], [1, P.ink]]); pc.fillRect(0, 0, W, H);
  pc.restore();
  grain(pc, W, H, 0.045, f);
  Wd.vignette(pc, 0.3);
  const flash = flashAt(f);
  if (flash > 0) { g.fillStyle = rgba(P.sun, flash); g.fillRect(0, 0, W, H); }
  drawCaptions(pc, f);
  return _canvas;
}
/** caption band: words rise, the current word is lit */
function drawCaptions(pc, f) {
  const ph = PHRASES.find(([a, b]) => f >= a && f < b + 4);
  if (!ph) return;
  const [a, b, text] = ph;
  const kin = smooth(ramp(f, a, a + 7)), kout = 1 - smooth(ramp(f, b - 3, b + 4));
  const alpha = Math.min(kin, kout);
  if (alpha <= 0.01) return;
  const words = text.split(' ');
  const n = words.length;
  const prog = Math.min(1, Math.max(0, (f - a) / Math.max(1, b - a)));
  const wi = Math.min(n - 1, Math.floor(prog * n));
  pc.save();
  pc.globalAlpha = alpha;
  pc.font = '700 62px Caveat, CaveatReg, sans-serif';
  pc.textBaseline = 'middle'; pc.textAlign = 'center';
  const space = pc.measureText(' ').width;
  const widths = words.map((w) => pc.measureText(w).width);
  const total = widths.reduce((x, y) => x + y, 0) + space * (n - 1);
  const maxW = 900;
  let scale = Math.min(1, maxW / total);
  pc.translate(W / 2, 1712 + (1 - kin) * 26 - (1 - kout) * 14);
  pc.scale(scale, scale);
  let x = -total / 2;
  for (let i = 0; i < n; i++) {
    const cx = x + widths[i] / 2, w = widths[i];
    const isNow = i === wi;
    if (isNow) {
      const k = smooth(ramp(f, a, a + 6));
      pc.fillStyle = 'rgba(255,238,178,0.22)';
      const pad = 12 + 4 * Math.sin(f * 0.3);
      roundRect(pc, cx - w / 2 - pad, -44, w + pad * 2, 88, 20); pc.fill();
    }
    pc.lineWidth = 9; pc.strokeStyle = 'rgba(30,20,32,0.72)'; pc.lineJoin = 'round';
    pc.strokeText(words[i], cx, 0);
    pc.fillStyle = isNow ? '#fff3c4' : '#f4ece6';
    pc.fillText(words[i], cx, 0);
    x += widths[i] + space;
  }
  pc.restore();
  // title on the first beat only
  if (f < 96) {
    const k = smooth(ramp(f, 4, 20)) * (1 - smooth(ramp(f, 78, 94)));
    pc.save(); pc.globalAlpha = k * 0.92;
    pc.textAlign = 'center'; pc.textBaseline = 'middle';
    pc.font = '700 96px Caveat, CaveatReg, sans-serif';
    pc.lineWidth = 10; pc.strokeStyle = 'rgba(28,20,30,0.6)'; pc.lineJoin = 'round';
    pc.strokeText(TITLE, W / 2, 300);
    pc.fillStyle = '#fff6d8'; pc.fillText(TITLE, W / 2, 300);
    pc.restore();
  }
}

function roundRect(pc, x, y, w, h, r) {
  pc.beginPath();
  pc.moveTo(x + r, y); pc.lineTo(x + w - r, y); pc.quadraticCurveTo(x + w, y, x + w, y + r);
  pc.lineTo(x + w, y + h - r); pc.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  pc.lineTo(x + r, y + h); pc.quadraticCurveTo(x, y + h, x, y + h - r);
  pc.lineTo(x, y + r); pc.quadraticCurveTo(x, y, x + r, y); pc.closePath();
}

export { W as FRAME_W, H as FRAME_H };
