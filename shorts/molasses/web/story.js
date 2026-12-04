// Shot plan for "The Boston Molasses Flood (1919)" — timed to voice.mp3 (39.63 s, 1189 frames @ 30 fps).
// Phrase timings (s):
//   0.13- 3.90 (f   4-117) A twenty-five-foot wave of molasses swallowed a Boston street.
//   4.29- 5.97 (f 129-179) January nineteen nineteen.
//   6.58-10.35 (f 197-310) A giant tank in the North End held two point three million gallons.
//  10.65-12.02 (f 319-361) It leaked from day one,
//  12.40-15.06 (f 372-452) so the company painted it brown to hide the drips.
//  15.41-16.36 (f 462-491) Folks complained.
//  16.83-17.62 (f 505-528) The company said,
//  17.91-18.50 (f 537-555) trust us.
//  18.86-19.32 (f 566-580) You see,
//  19.58-22.88 (f 587-686) the steel was too thin — a balloon one breath past its limit.
//  23.25-24.49 (f 698-735) One warm afternoon,
//  24.73-25.36 (f 742-761) it burst,
//  25.66-28.70 (f 770-861) and the syrup raced downhill at thirty-five miles an hour.
//  29.07-30.09 (f 872-903) Twenty-one died,
//  30.48-31.80 (f 915-954) a hundred and fifty were hurt.
//  32.14-33.76 (f 964-1013) The company blamed anarchists.
//  34.08-35.75 (f1022-1072) The court blamed cheap steel,
//  36.15-39.41 (f1085-1182) and old-timers swore they could smell molasses for decades.

import { M, clamp, lerp, ramp, camFromKeys, idle, blinkAt, q } from './motion.js';

export const FPS = 30, TOTAL = 1189, DECK = 0;
export const SHOTS = [
  { id: 'hook',      a: 0,    b: 122, light: 'day' },
  { id: 'tank',      a: 123,  b: 314, light: 'day' },
  { id: 'leaks',     a: 315,  b: 457, light: 'day' },
  { id: 'complain',  a: 458,  b: 560, light: 'day' },
  { id: 'steel',     a: 561,  b: 693, light: 'steel' },
  { id: 'burst',     a: 694,  b: 768, light: 'warm' },
  { id: 'flood',     a: 769,  b: 868, light: 'warm' },
  { id: 'aftermath', a: 869,  b: 960, light: 'somber' },
  { id: 'court',     a: 961,  b: 1080, light: 'court' },
  { id: 'coda',      a: 1081, b: 1188, light: 'coda' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// ---------- lights ----------
export const LIGHTS = {
  day: {
    az: 150, el: 28, sky: '#d7e3f0', ground: '#7a7468', hemi: 1.1, sun: '#fff0dc', sunI: 2.2,
    fog: '#c9d7e6', fogNear: 60, fogFar: 700, skyTop: '#4d86c8', skyHor: '#d4e0ee', sat: 1.05, vig: 0.2, shadowExt: 30,
    waterDeep: '#245d7f', waterShal: '#4c9eb6', glint: '#effaff',
  },
  steel: {
    az: 20, el: 30, sky: '#8fa6cc', ground: '#2a3250', hemi: 1.9, sun: '#e6eeff', sunI: 3.0,
    fog: '#1c2a46', fogNear: 18, fogFar: 160, skyTop: '#0f1a36', skyHor: '#2f4a78', sat: 1.0, vig: 0.24, shadowExt: 12,
    waterDeep: '#10203a', waterShal: '#1c3458', glint: '#6f9fd0',
  },
  warm: {
    az: 125, el: 24, sky: '#e8d8c4', ground: '#7a6050', hemi: 1.05, sun: '#ffd3a0', sunI: 2.7,
    fog: '#ead6bc', fogNear: 50, fogFar: 600, skyTop: '#5a95d2', skyHor: '#f3d9b4', sunDisc: '#fff2d0', sunSize: 0.0035,
    sat: 1.12, gain: '#fff3e4', vig: 0.22, shadowExt: 30,
    waterDeep: '#2d5a7a', waterShal: '#7aa6b8', glint: '#fff0d0',
  },
  somber: {
    az: 160, el: 35, sky: '#c9d3de', ground: '#8a8278', hemi: 1.35, sun: '#eef2f6', sunI: 1.7,
    fog: '#b9c4d0', fogNear: 40, fogFar: 450, skyTop: '#6a7c94', skyHor: '#cfd8e2', sat: 0.9, vig: 0.24, shadowExt: 30,
    waterDeep: '#2b4458', waterShal: '#5a7a90', glint: '#d8e4ee',
  },
  court: {
    az: 60, el: 38, sky: '#e9dcc8', ground: '#4a3a2c', hemi: 0.95, sun: '#ffe2b8', sunI: 2.3,
    fog: '#d9c8ae', fogNear: 20, fogFar: 120, skyTop: '#e9dcc8', skyHor: '#d9c8ae', sat: 1.05, vig: 0.26, shadowExt: 9,
    waterDeep: '#2b4458', waterShal: '#5a7a90', glint: '#d8e4ee',
  },
  coda: {
    az: 18, el: 10, sky: '#c9b2c9', ground: '#6d5a46', hemi: 1.0, sun: '#ffc27e', sunI: 2.8,
    fog: '#f0cfa0', fogNear: 40, fogFar: 500, skyTop: '#5f67a8', skyHor: '#ffcf96', sunDisc: '#fff4d6', sunSize: 0.004,
    sat: 1.1, gain: '#fff1e0', vig: 0.24, shadowExt: 12,
    waterDeep: '#3a6080', waterShal: '#d8a070', glint: '#ffe6b0',
  },
};

export const lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  if (S.id === 'tank') L.shadowExt = lerp(14, 34, M.smooth(ramp(f, 123, 300)));
  if (S.id === 'leaks' || S.id === 'complain') L.shadowExt = 14;
  if (S.id === 'burst' || S.id === 'flood') L.shadowExt = 26;
  if (S.id === 'aftermath') L.shadowExt = lerp(30, 20, M.smooth(ramp(f, 869, 960)));
  if (S.id === 'coda') L.shadowExt = 10;
  return L;
};

// ---------- cameras ----------
const CAMS = {
  hook: [
    { f: 0,   pos: [0.6, 1.7, 40],   look: [0, 3.2, -20], fov: 46 },
    { f: 60,  pos: [0.8, 1.8, 40.5], look: [0, 3.6, -24], fov: 46, roll: -1.5 },
    { f: 122, pos: [1.0, 1.9, 41],   look: [0, 4.0, -28], fov: 45, roll: 1.5 },
  ],
  tank: [
    { f: 123, pos: [1.5, 1.6, 14], look: [0, 6, -50],  fov: 50 },
    { f: 230, pos: [4, 5, 12],    look: [0, 6.5, -50], fov: 48 },
    { f: 314, pos: [7, 11, 6],    look: [0, 7.0, -50], fov: 46 },
  ],
  leaks: [
    { f: 315, pos: [9.5, 1.6, -27], look: [5.6, 2.0, -41], fov: 46 },
    { f: 457, pos: [9.0, 1.7, -28.5], look: [5.6, 2.2, -41], fov: 44 },
  ],
  complain: [
    { f: 458, pos: [0, 1.7, -23],    look: [-0.4, 1.9, -35], fov: 48 },
    { f: 560, pos: [-0.3, 1.75, -24.5], look: [-0.4, 2.0, -35], fov: 46 },
  ],
  steel: [
    { f: 561, pos: [206.5, 2.4, 4.8], look: [200.4, 3.0, -0.4], fov: 46 },
    { f: 693, pos: [205.6, 2.5, 4.2], look: [200.4, 3.1, -0.4], fov: 44 },
  ],
  burst: [
    { f: 694, pos: [1.5, 2.6, -8],  look: [0, 4.5, -50], fov: 50 },
    { f: 740, pos: [1.2, 2.8, -10], look: [0, 5.0, -50], fov: 49 },
    { f: 768, pos: [1.0, 3.0, -12], look: [0, 4.2, -50], fov: 48, roll: -3 },
  ],
  flood: [
    { f: 769, pos: [-0.5, 3.2, 20],   look: [0, 2.4, -14], fov: 50 },
    { f: 868, pos: [-0.2, 2.6, 18], look: [0, 2.0, -10], fov: 48, roll: 2 },
  ],
  aftermath: [
    { f: 869, pos: [0, 6.5, 30],   look: [0, 0.5, -10], fov: 48 },
    { f: 960, pos: [0.5, 4.5, 24], look: [0, 0.6, -12], fov: 45 },
  ],
  court: [
    { f: 961,  pos: [-200.2, 1.8, 7.6], look: [-200.1, 2.0, -2.5], fov: 48 },
    { f: 1021, pos: [-200.2, 1.8, 7.2], look: [-200.3, 2.0, -2.5], fov: 47 },
    { f: 1080, pos: [-200.0, 1.9, 5.8], look: [-200.2, 2.2, -2.8], fov: 44, ease: 'easeOut', roll: -2.0 },
  ],
  coda: [
    { f: 1081, pos: [1.6, 1.7, 69], look: [2.0, 1.8, 79.0], fov: 46 },
    { f: 1188, pos: [2.2, 1.75, 71], look: [2.2, 1.9, 79.0], fov: 43 },
  ],
};

const KICKS = [
  { f: 68, a: 0.02 }, { f: 104, a: 0.025 },
  { f: 746, a: 0.06 }, { f: 799, a: 0.025 }, { f: 834, a: 0.03 }, { f: 845, a: 0.035 }, { f: 861, a: 0.04 },
  { f: 1022, a: 0.05 }, { f: 1032, a: 0.03 },
];

export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  const c = camFromKeys(K, f, { creep: 0.001, kicks: KICKS });
  c.flash = f >= 746 && f < 750 ? (1 - (f - 746) / 4) * 0.28 : f >= 561 && f < 566 ? (1 - (f - 561) / 5) * 0.5 : f >= 961 && f < 965 ? (1 - (f - 961) / 4) * 0.4 : 0;
  if (S.id === 'hook') c.shadowAt = [0, 1, 10];
  if (S.id === 'tank') c.shadowAt = [0, 6, -38];
  if (S.id === 'leaks') c.shadowAt = [5.5, 2, -40];
  if (S.id === 'complain') c.shadowAt = [0, 1.2, -35];
  if (S.id === 'burst') c.shadowAt = [0, 4, -36];
  if (S.id === 'flood') c.shadowAt = [0, 1, -4];
  if (S.id === 'aftermath') c.shadowAt = [0, 0.5, 0];
  if (S.id === 'coda') c.shadowAt = [2.0, 1, 78.5];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f), W_ = worldAt(f);
  switch (S.id) {
    case 'hook': return { focus: dist(C.pos, [0, 1.5, (W_.wave ? W_.wave.z : -18) + 2]), cinf: lerp(7, 2, M.smooth(ramp(f, 60, 115))) };
    case 'tank': return { focus: dist(C.pos, [0, 6, -39]), cinf: lerp(6, 3, M.smooth(ramp(f, 123, 250))) };
    case 'leaks': return { focus: dist(C.pos, [6.8, 2.2, -40.3]), cinf: 11 };
    case 'complain': return { focus: dist(C.pos, [-0.4, 1.4, -35]), cinf: 9 };
    case 'steel': return { focus: dist(C.pos, [200.6, 2.4, 0.8]), cinf: 12 };
    case 'burst': return { focus: dist(C.pos, f < 746 ? [0, 4.5, -39] : [0, 2, W_.wave ? W_.wave.z : -30]), cinf: lerp(5, 8, M.smooth(ramp(f, 746, 768))) };
    case 'flood': return { focus: dist(C.pos, [0, 1.2, W_.wave ? W_.wave.z : -34]), cinf: 6 };
    case 'aftermath': return { focus: dist(C.pos, [0, 0.6, 2]), cinf: 4 };
    case 'court': return { focus: dist(C.pos, f < 1022 ? [-200.2, 1.6, -1.0] : [-199.7, 1.8, -2.2]), cinf: 8 };
    case 'coda': return { focus: dist(C.pos, [2.0, 1.3, 78.5]), cinf: 10 };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
// linear wave-front travel: z(f) from z0 to z1 over [f0, f1]; inverse gives the frame it reaches a given z
const travel = (f, f0, f1, z0, z1) => ({ z: lerp(z0, z1, ramp(f, f0, f1)), fAt: (z) => f0 + (z - z0) / (z1 - z0) * (f1 - f0) });
const LAMP_Z = [-20, -4, 12, 28, 44];
const lampAngles = (f, tv) => { const o = {}; for (const lz of LAMP_Z) { const fp = tv.fAt(lz + 1.5); o[lz] = 82 * M.smooth(ramp(f, fp, fp + 9)); } return o; };
const floodFrom = (back, front, top = 0.75) => ({ top, w: 16, h: 1.4, zc: (back + front) / 2, len: Math.max(0.1, front - back) });

export const worldAt = (f) => {
  const S = shotAt(f);
  const W_ = { tank: { lower: 1, upper: 1, panelOut: 0 }, wave: null, flood: null, plazaFlood: null, lamps: {}, wagon: { visible: true }, firehouse: {}, barrels: null, court: false, steel: false, waterBrown: 0, rivets: null, world: true };

  if (S.id === 'hook') {
    // flash-forward: the wave is already racing up Commercial Street toward the viewer
    const tv = travel(f, 0, 115, -30, 6);
    W_.tank.panelGone = true;
    W_.wave = { z: tv.z, w: 7.2, h: 5.2, l: 5.5 };
    W_.flood = floodFrom(-62, tv.z - 3.5);
    W_.plazaFlood = { top: 0.75, r: 23 };
    W_.lamps = lampAngles(f, tv);
    W_.firehouse = { tilt: -6, dx: 0.4 };
    W_.wagon = { x: -5.2, y: 0.9, z: 7.5, rz: -80 };
    W_.barrels = [[-4.2, 0.5, -30 + tv.z * 0.3, 20], [4.6, 0.5, -22 + tv.z * 0.3, -15], [-5.2, 0.5, -10 + tv.z * 0.3, 40], [5.1, 0.48, 32, 0], [3.2, 0.48, -36, 0]];
  }

  else if (S.id === 'tank') {
    W_.tank.lower = 0; W_.tank.upper = 0;
  }

  else if (S.id === 'leaks') {
    W_.tank.lower = M.smooth(ramp(f, 372, 452)); W_.tank.upper = 0;
  }

  else if (S.id === 'complain') {
    W_.tank.lower = 1; W_.tank.upper = 0;
  }

  else if (S.id === 'steel') {
    W_.steel = true; W_.world = false;
  }

  else if (S.id === 'burst') {
    W_.tank.lower = 1; W_.tank.upper = 1;
    W_.tank.panelOut = M.smooth(ramp(f, 736, 746));
    if (f >= 746) {
      W_.tank.panelGone = true;
      const t = ramp(f, 746, 768);
      W_.tank.debris = { x: 0.4 * t, y: 5 + 2.5 * t, z: -39 + 11 * t, rx: t * 126, ry: t * 86, rz: t * 52, s: 1 - 0.1 * t };
      const rv = [];
      for (let i = 0; i < 6; i++) {
        const tt = Math.max(0, (f - 744 - i * 0.6) / 30), a = (i / 6) * Math.PI * 2;
        rv.push([4.0 * Math.cos(a) + 3 * Math.cos(a) * tt, 5 + 4 * Math.sin(a) * tt + 5 * tt - 4.9 * tt * tt, -38.8 + 7 * tt + i * 0.3]);
      }
      W_.rivets = rv;
    }
    if (f >= 748) {
      const t = ramp(f, 748, 768), zw = lerp(-38, -27, t);
      W_.wave = { z: zw, w: lerp(4, 8, t), h: lerp(2.2, 4.0, t), l: lerp(2, 5, t) };
      W_.flood = floodFrom(-39, zw - 1.5);
      W_.plazaFlood = { top: 0.2 + 0.55 * M.smooth(ramp(f, 750, 768)), r: 23 };
    }
    W_.barrels = [[-4.6, 0.48, -20, 0], [4.9, 0.48, -8, 0], [-5.6, 0.48, 18, 0], [5.3, 0.48, 32, 0], [3.2, 0.48, -36, 0]];
  }

  else if (S.id === 'flood') {
    const tv = travel(f, 769, 861, -34, 8);
    W_.tank.panelGone = true;
    W_.wave = { z: tv.z, w: 7.4, h: 4.6, l: 5.5 };
    W_.flood = floodFrom(-62, tv.z - 3.5);
    W_.plazaFlood = { top: 0.75, r: 23 };
    W_.lamps = lampAngles(f, tv);
    const fhT = M.smooth(ramp(f, 794, 812));
    W_.firehouse = { tilt: -6 * fhT, dx: 0.4 * fhT };
    const wf = M.smooth(ramp(f, 843, 858));
    W_.wagon = { x: -4.6 - 0.9 * wf, y: 0.9 * wf + 1.2 * Math.sin(wf * Math.PI) * 0.6, z: 6 + 1.6 * wf, rz: -80 * wf };
    W_.barrels = [[-4.2, 0.5, Math.max(-30, -34 + tv.z * 0.6), 20], [4.6, 0.5, Math.max(-22, -28 + tv.z * 0.6), -15], [-5.2, 0.48, 18, 0], [5.3, 0.48, 32, 0], [3.2, 0.5, -36, 40]];
  }

  else if (S.id === 'aftermath') {
    W_.tank.panelGone = true;
    W_.flood = floodFrom(-62, 30, 0.7);
    W_.plazaFlood = { top: 0.7, r: 23 };
    W_.lamps = { [-20]: 82, [-4]: 82, 12: 82, 28: 82, 44: 82 };
    W_.firehouse = { tilt: -6, dx: 0.4 };
    W_.wagon = { x: -5.2, y: 0.9, z: 7.5, rz: -80 };
    W_.barrels = [[-4.2, 0.42, -14, 20], [4.6, 0.42, -4, -15], [-5.2, 0.42, 10, 40], [5.3, 0.42, -22, 0], [3.2, 0.42, -36, 0]];
  }

  else if (S.id === 'court') {
    W_.court = true; W_.world = false;
  }

  else if (S.id === 'coda') {
    W_.waterBrown = 0.35;
    W_.steamer = { x: -30 + (f - 1081) * 0.08, z: 150 };
    W_.barrels = [[-4.6, 0.48, -20, 0], [4.9, 0.48, -8, 0], [-5.6, 0.48, 18, 0], [5.3, 0.48, 32, 0], [3.2, 0.48, -36, 0]];
    W_.wagon = { visible: false };
  }
  return W_;
};

// ---------- actors (2D cards) ----------
const R = (T, who, o, pos, extra = {}) => ({
  key: who + JSON.stringify(o),
  draw: (p) => T.bostonFront(p, who, o),
  x: pos[0], y: pos[1], z: pos[2],
  ...extra,
});
const TINT = { day: '#ffffff', steel: '#cfe0ff', warm: '#ffe6cc', somber: '#d6e0ea', court: '#ffffff', coda: '#ffe4c4' };

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], tint = TINT[S.light];
  const W_ = worldAt(f);

  if (S.id === 'hook') {
    // worker sprinting for a doorway, and a man hugging a lamp post that the wave flattens
    const t = ramp(f, 0, 62), run = f < 62;
    out.push(R(T, 'worker', {
      seed: 11, expr: f < 40 ? 'nervous' : 'shock', L: 'up', R: 'up', step: run ? q((f * 0.16) % 1, 2) : 0,
      facing: run ? -1 : 1, sweat: true, bob: q(Math.abs(Math.sin(f * 0.32)) * (run ? 0.03 : 0.004), 3),
      blink: blinkAt(f, 11),
    }, [lerp(-2.2, -7.0, t), lerp(0, 0.15, ramp(t, 0.6, 1)), lerp(4, 15, t)], { tint, ground: 0.15 }));
    const sunk = M.smooth(ramp(f, 68, 84));
    out.push(R(T, 'man', {
      seed: 12, expr: f < 30 ? 'nervous' : 'shock', L: 'reach', R: 'reach', facing: 1, look: 0.6, sweat: true,
      tilt: q(3 * Math.sin(f * 0.5), 1), blink: f < 30 ? blinkAt(f, 12) : 0,
    }, [6.0, 0.15 - 1.5 * sunk, 12.3], { tint, ground: 0.15 }));
  }

  else if (S.id === 'tank' || S.id === 'burst') {
    const idK = idle(f, 21), idM = idle(f, 22);
    if (S.id === 'tank' && f < 150) { out.length = 0; }
    else {
      const panic = S.id === 'burst' && f >= 740;
      const run = panic ? ramp(f, 740, 768) : 0;
      const zK = S.id === 'burst' ? lerp(-24, -16, run) : -16, zM = S.id === 'burst' ? lerp(-25, -16.6, run) : -17.2;
      out.push(R(T, 'kid', {
        seed: 21, expr: panic ? 'shock' : 'grin', L: panic ? 'up' : 'hang', R: 'up', step: panic ? q((f * 0.2) % 1, 2) : 0,
        bob: q(idK.bob + (panic ? Math.abs(Math.sin(f * 0.4)) * 0.03 : 0), 3), headTilt: q(panic ? 0 : 8, 1), blink: panic ? 0 : blinkAt(f, 21),
      }, [1.2, 0, zK], { tint, ground: 0, s: 0.72 }));
      out.push(R(T, 'man', {
        seed: 22, expr: panic ? 'shock' : 'neutral', L: panic ? 'up' : 'hip', R: 'up', step: panic ? q((f * 0.19) % 1, 2) : 0,
        bob: q(idM.bob, 3), headTilt: q(panic ? 0 : 10, 1), blink: panic ? 0 : blinkAt(f, 22),
      }, [2.2, 0, zM], { tint, ground: 0 }));
    }
  }

  else if (S.id === 'leaks') {
    const stroke = Math.sin(f * 0.26);
    const paintY = 2.0 + 0.35 * stroke;
    out.push(R(T, 'painter', {
      seed: 31, expr: f >= 430 ? 'smug' : 'neutral', L: 'hang', R: 'up', facing: -1, roller: q(0.5 + 0.5 * Math.sin(f * 0.26 + Math.PI / 2), 2), bucket: true,
      bob: q(0, 3), tilt: q(-2 + 2 * stroke, 1), blink: blinkAt(f, 31),
    }, [6.6, q(1.9 + 0.35 * stroke, 2), -40.2], { tint, ground: 0, blob: false, shadow: true }));
    const idJ = idle(f, 32);
    out.push(R(T, 'kid', {
      seed: 32, expr: 'grin', L: 'hang', R: 'reach', jar: true, facing: -1, look: -0.5, headTilt: q(-12 + idJ.headTilt, 1),
      bob: q(idJ.bob, 3), blink: blinkAt(f, 32),
    }, [4.0, 0, -38.5], { tint, ground: 0, s: 0.72 }));
  }

  else if (S.id === 'complain') {
    const idW = idle(f, 41), idM = idle(f, 42), idC = idle(f, 43);
    const trust = f >= 537, wave = f >= 548;
    out.push(R(T, 'woman', {
      seed: 41, expr: f >= 505 ? 'nervous' : 'stern', L: 'hip', R: 'up', facing: 1, look: 0.5, headTilt: q(10 + idW.headTilt, 1),
      bob: q(idW.bob + (f >= 462 && f < 491 ? Math.abs(Math.sin(f * 0.5)) * 0.02 : 0), 3), blink: blinkAt(f, 41),
    }, [-1.3, 0, -35], { tint, ground: 0 }));
    out.push(R(T, 'man', {
      seed: 42, expr: trust ? 'squint' : 'stern', L: 'cross', R: 'cross', facing: 1, headTilt: q(-6 + idM.headTilt, 1),
      bob: q(idM.bob, 3), blink: blinkAt(f, 42),
    }, [-2.7, 0, -34.3], { tint, ground: 0 }));
    out.push(R(T, 'company', {
      seed: 43, expr: trust ? 'smug' : 'smug', L: trust ? 'shrug' : 'hang', R: wave ? 'wave' : trust ? 'shrug' : 'hold', clipboard: !trust,
      facing: -1, wv: q(f * 0.45, 1), headTilt: q(trust ? -8 : 4 + idC.headTilt, 1), bob: q(idC.bob, 3), blink: blinkAt(f, 43),
    }, [1.7, 0, -35.3], { tint, ground: 0 }));
  }

  else if (S.id === 'steel') {
    if (f < 662) {
      const k = 0.55 + 0.8 * M.smooth(ramp(f, 575, 660));
      out.push({ key: 'balloon' + q(k, 2), draw: (p) => T.fxBalloon(p, k), x: 201.0, y: 2.0 + 0.2 * Math.sin(f * 0.1), z: -0.4, s: 1.6 + 0.7 * M.smooth(ramp(f, 575, 660)), blob: false, shadow: true, order: 3, roll: q(Math.sin(f * 0.07) * 0.035, 3) });
    } else {
      const t = ramp(f, 662, 684);
      out.push({ key: 'pop' + q(t, 2), draw: (p) => T.fxPop(p, t), x: 201.0, y: 2.0, z: -0.4, s: 2.6, blob: false, shadow: false, order: 3 });
    }
    const ct = ramp(f, 600, 662);
    out.push({ key: 'crack' + q(ct, 2), draw: (p) => T.fxCrack(p, ct), x: 200.14, y: 2.6, z: 1.4, s: 2.0, blob: false, shadow: false, order: 4, face: Math.PI / 2 });
  }

  else if (S.id === 'flood') {
    const run = ramp(f, 769, 852);
    const sunk = M.smooth(ramp(f, 852, 868));
    out.push(R(T, 'worker', {
      seed: 51, expr: 'shock', L: 'up', R: 'up', step: f < 852 ? q((f * 0.17) % 1, 2) : 0, sweat: true, facing: 0,
      bob: q(Math.abs(Math.sin(f * 0.34)) * (f < 852 ? 0.03 : 0.004), 3), tilt: q(f < 852 ? 0 : 6 * Math.sin(f * 0.6), 1), blink: 0,
    }, [-1.4, -1.6 * sunk, lerp(4, 9.5, run)], { tint, ground: 0 }));
    // wagon driver, thrown flat when the wagon flips
    const wf = M.smooth(ramp(f, 843, 858)), phi = -80 * wf * Math.PI / 180;
    const lx = 0.2, ly = 1.35, wx = -4.6 - 0.9 * wf, wy = 0.9 * wf + 1.2 * Math.sin(wf * Math.PI) * 0.6, wz = 6 + 1.6 * wf;
    out.push(R(T, 'man', {
      seed: 52, expr: f < 843 ? 'nervous' : 'shock', L: f < 843 ? 'hold' : 'up', R: f < 843 ? 'hold' : 'up', sweat: true,
      bob: q(f < 843 ? Math.abs(Math.sin(f * 0.3)) * 0.015 : 0, 3), blink: f < 843 ? blinkAt(f, 52) : 0,
    }, [wx + lx * Math.cos(phi) - ly * Math.sin(phi), wy + lx * Math.sin(phi) + ly * Math.cos(phi) - 0.7 * ramp(f, 858, 868), wz - 0.8], { tint, ground: 0, roll: phi, blob: false, order: 3 }));
  }

  else if (S.id === 'aftermath') {
    const idA = idle(f, 61), idB = idle(f, 62), idC = idle(f, 63);
    out.push(R(T, 'worker', { seed: 61, expr: 'pained', L: 'up', R: 'up', tilt: q(idA.tilt + 3 * Math.sin(f * 0.45), 1), bob: q(idA.bob, 3), blink: blinkAt(f, 61) }, [-1.4, -0.55, 6], { tint, ground: 0, blob: false }));
    out.push(R(T, 'fireman', { seed: 62, expr: 'stern', L: 'reach', R: 'reach', bob: q(idB.bob + Math.abs(Math.sin(f * 0.2)) * 0.01, 3), tilt: q(idB.tilt, 1), blink: blinkAt(f, 62) }, [1.6, -0.5, -2], { tint, ground: 0, blob: false }));
    out.push(R(T, 'fireman', { seed: 63, expr: 'nervous', L: 'reach', R: 'reach', facing: -1, bob: q(idC.bob, 3), tilt: q(-4 + idC.tilt, 1), blink: blinkAt(f, 63) }, [3.2, -0.55, -9], { tint, ground: 0, blob: false }));
    out.push(R(T, 'fireman', { seed: 64, expr: 'nervous', L: 'reach', R: 'reach', facing: -1, bob: q(idle(f, 64).bob, 3), tilt: q(-5 + idle(f, 64).tilt, 1), blink: blinkAt(f, 64) }, [3.9, -0.55, -10.5], { tint, ground: 0, blob: false }));
    out.push(R(T, 'man', { seed: 65, expr: 'pained', L: 'cheek', R: 'hang', bob: q(idle(f, 65).bob, 3), tilt: q(-8 + idle(f, 65).tilt, 1), blink: blinkAt(f, 65) }, [-5.2, 1.0, 7.5], { tint, ground: 0.9, blob: false, roll: -0.12 }));
  }

  else if (S.id === 'court') {
    const idL = idle(f, 71), idJ = idle(f, 72), idB = idle(f, 73);
    const sting = f >= 1022, slam = f >= 1032;
    out.push(R(T, 'lawyer', {
      seed: 71, expr: sting ? (f >= 1040 ? 'pained' : 'shock') : 'nervous', L: sting ? 'cheek' : 'cheek', R: sting ? 'up' : 'up', facing: 1, sweat: sting || f >= 990,
      wv: q(f * 0.5, 1), bob: q(idL.bob + (sting ? 0 : Math.abs(Math.sin(f * 0.3)) * 0.012), 3), tilt: q(sting ? -4 : 3 * Math.sin(f * 0.3), 1), blink: sting ? 0 : blinkAt(f, 71),
    }, [-200.9, 0, 0.6], { tint, ground: 0, order: 3 }));
    out.push(R(T, 'judge', {
      seed: 72, expr: f >= 1000 && !slam ? 'squint' : 'stern', L: 'belly', R: sting && !slam ? 'up' : 'hip', gavel: sting && !slam ? -0.9 : slam && f < 1040 ? 0.35 : 0,
      facing: -1, bob: q(idJ.bob, 3), headTilt: q(idJ.headTilt, 1), blink: blinkAt(f, 72),
    }, [-199.8, 0, -3.9], { tint, ground: 0, blob: false, order: 2 }));
    out.push(R(T, 'bailiff', {
      seed: 73, expr: sting ? 'stern' : 'neutral', L: sting ? 'lift' : 'hang', R: sting ? 'lift' : 'hang', facing: 1, bob: q(idB.bob, 3), tilt: q(idB.tilt, 1), blink: blinkAt(f, 73),
    }, [-199.5, 0, -1.2], { tint, ground: 0 }));
    if (sting) {
      const t = ramp(f, 1022, 1040), s = 0.2 + 0.8 * M.back(t, 1.6);
      const cr = 0.3 + 0.7 * M.smooth(ramp(f, 1030, 1060));
      out.push({ key: 'plate' + q(cr, 2), draw: (p) => T.fxPlate(p, cr), x: -199.5, y: 1.55, z: -1.0, s: q(s, 3), blob: false, shadow: false, order: 4, roll: q(Math.sin(f * 0.1) * 0.04, 3) });
    }
  }

  else if (S.id === 'coda') {
    const idO = idle(f, 81), idK2 = idle(f, 82);
    const breath = f >= 1140 && f < 1170 ? Math.sin(ramp(f, 1140, 1170) * Math.PI) : 0;
    out.push(R(T, 'oldTimer', {
      seed: 81, expr: f >= 1120 ? 'relief' : 'sniff', L: 'hang', R: 'nose', cane: true, facing: 1, headTilt: q(6 + idO.headTilt, 1),
      bob: q(idO.bob - 0.018 * breath, 3), blink: 0,
    }, [1.25, 0.25, 77.6], { tint, ground: 0.25 }));
    out.push(R(T, 'kid', {
      seed: 82, expr: 'neutral', L: 'hang', R: 'point', facing: -1, bob: q(idK2.bob, 3), headTilt: q(idK2.headTilt, 1), blink: blinkAt(f, 82),
    }, [1.75, 0.25, 78.1], { tint, ground: 0.25, s: 0.7 }));
    out.push({ key: 'plaque', draw: (p) => T.fxPlaque(p), x: 2.5, y: 0.45, z: 79.2, s: 0.86, blob: false, shadow: true, order: 2, ground: 0.45 });
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 6, ...extra });
const smokeAt = (T, p, t) => { p.g.translate(300, 700); p.g.scale(0.9, 0.9); p.g.translate(-300, -700); T.fxSmoke(p, t); };
const dustAt = (T, p, t, col) => { p.g.translate(300, 620); p.g.scale(0.72, 0.72); p.g.translate(-300, -520); T.fxDust(p, t, col); };
const SPLASH_AT = (T, p, t) => { p.g.translate(300, 960); p.g.scale(0.7, 0.7); p.g.translate(-300, -720); T.fxMolSplash(p, t); };
const CHIMNEYS = [[-13, 17.6, 10], [13, 18.6, -2], [-13, 17.8, 52]];
const smokeFx = (f, out, T) => { for (let i = 0; i < CHIMNEYS.length; i++) { const t = q(((f + i * 30) % 90) / 90, 2); out.push(FX('smoke' + i + t, (p) => smokeAt(T, p, t), CHIMNEYS[i], 1.6)); } };

export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];

  if (S.id === 'hook') {
    const tv = travel(f, 0, 115, -30, 6);
    for (let i = 0; i < 3; i++) { const t = q(((f + i * 6) % 18) / 18, 2); out.push(FX('spl' + i + t, (p) => SPLASH_AT(T, p, t), [-3.2 + i * 3.2, 0.6, tv.z + 1.0], 1.1)); }
    out.push({ key: 'hat', draw: (p) => T.fxHat(p), x: 1.6, y: 0.78, z: tv.z - 7, s: 0.8, blob: false, shadow: false, order: 5, flat: true, yaw: f * 0.03 });
    smokeFx(f, out, T);
  }

  if (S.id === 'tank') smokeFx(f, out, T);

  if (S.id === 'leaks') {
    for (let i = 0; i < 5; i++) {
      const deg = [19, 26, 32, 41, 45][i], th = deg * Math.PI / 180, ph = ((f * 0.9 + i * 13) % 36) / 36;
      const y = 4.3 - 4.1 * ph;
      out.push(FX('drop' + i + q(ph, 2), (p) => T.fxMolDrop(p, q(ph, 2)), [11.2 * Math.sin(th), q(y - 1.0, 2), -50 + 11.2 * Math.cos(th)], 0.5));
    }
    out.push(FX('pud1', (p) => T.fxPuddle(p, 1.1), [4.3, 0.02, -38.4], 1.3, { flat: true, order: 1 }));
    out.push(FX('pud2', (p) => T.fxPuddle(p, 0.8), [5.9, 0.02, -39.6], 1.0, { flat: true, order: 1 }));
    out.push(FX('pud3', (p) => T.fxPuddle(p, 0.6), [3.2, 0.02, -39.5], 0.9, { flat: true, order: 1 }));
  }

  if (S.id === 'burst') {
    if (f >= 746 && f < 774) {
      const t = q((f - 746) / 28, 2);
      out.push(FX('dstL' + t, (p) => dustAt(T, p, t, '#8a6a4a'), [-4.6, 4.5, -38.3], 3.2));
      out.push(FX('dstR' + t, (p) => dustAt(T, p, t, '#8a6a4a'), [4.6, 4.5, -38.3], 3.2));
    }
    if (f >= 748) { const t = q(((f - 748) % 16) / 16, 2); out.push(FX('bspl' + t, (p) => SPLASH_AT(T, p, t), [0, 0.5, -37], 2.2)); }
  }

  if (S.id === 'flood') {
    const tv = travel(f, 769, 861, -34, 8);
    for (let i = 0; i < 3; i++) { const t = q(((f + i * 7) % 20) / 20, 2); out.push(FX('fspl' + i + t, (p) => SPLASH_AT(T, p, t), [-3.6 + i * 3.6, 0.4, tv.z - 1.0], 1.8)); }
    for (const lz of [-20, -4]) { const fp = tv.fAt(lz + 1.5); if (f >= fp + 3 && f < fp + 24) { const t = q((f - fp - 3) / 21, 2); out.push(FX('ld' + lz + t, (p) => dustAt(T, p, t, '#b0a898'), [-6.9, 0.6, lz], 1.4)); } }
    out.push({ key: 'hat', draw: (p) => T.fxHat(p), x: -1.8, y: 0.78, z: tv.z - 9, s: 0.8, blob: false, shadow: false, order: 5, flat: true, yaw: f * 0.03 });
  }

  if (S.id === 'aftermath') {
    out.push({ key: 'hat', draw: (p) => T.fxHat(p), x: 1.5, y: 0.72, z: -4, s: 0.8, blob: false, shadow: false, order: 5, flat: true, yaw: 0.6 });
  }

  if (S.id === 'coda') {
    if (f >= 1095) for (let i = 0; i < 2; i++) { const t = q(((f * 0.7 + i * 20) % 60) / 60, 2); out.push(FX('sniff' + i + t, (p) => T.fxSniff(p, t), [1.1 + i * 0.15, 1.9, 77.6], 0.55)); }
    out.push(FX('ssmoke' + q(((f % 80) / 80), 2), (p) => smokeAt(T, p, (f % 80) / 80), [-30 + (f - 1081) * 0.08 + 1.5, 6, 150], 1.4));
  }
  return out;
};
