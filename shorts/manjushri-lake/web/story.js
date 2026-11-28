// Shot plan for "The Lake That Became a City" - vertical short, 33 s, 30 fps.
// Narration (79 words) is delivered straight to camera; the picture is timed under it.
export const FPS = 30, TOTAL = 990;
export const TITLE = 'The Lake That Became a City';
export const SUBTITLE = 'a Kathmandu legend';

export const SCRIPT = `Legends say Kathmandu was once a lake, with a flame burning under the water.
Nobody could reach it - the lake was deep, and the nagas guarded it.
Then a young monk came from the north, carrying a sword.
The nagas begged him not to drain their home.
He promised them a new one, then cut the hills at Chobhar.
The lake roared out through the gap.
And the flame on the island? It still burns - at Swayambhunath.`;

// spoken phrases: [startFrame, endFrame, text]
export const PHRASES = [
  [6, 96, 'Legends say Kathmandu was once a lake,'],
  [100, 168, 'with a flame burning under the water.'],
  [184, 268, "Nobody could reach it - the lake was deep,"],
  [272, 330, 'and the nagas guarded it.'],
  [344, 424, 'Then a young monk came from the north,'],
  [428, 470, 'carrying a sword.'],
  [486, 560, "The nagas begged him not to drain their home."],
  [574, 650, 'He promised them a new one,'],
  [654, 700, 'then cut the hills at Chobhar.'],
  [712, 768, 'The lake roared out through the gap.'],
  [784, 862, 'And the flame on the island?'],
  [866, 924, 'It still burns -'],
  [928, 992, 'at Swayambhunath.'],
];
export const PHRASE_TIMES = PHRASES; // [a, b, text] in frames

// ---------------- shots ----------------
export const SHOTS = [
  { id: 'hook', a: 0, b: 183, pal: 'dawn', label: 'the lake at dawn', music: 'A' },
  { id: 'deep', a: 184, b: 343, pal: 'storm', label: 'nagas under the water', music: 'A' },
  { id: 'monk', a: 344, b: 485, pal: 'gold', label: 'the monk from the north', music: 'B' },
  { id: 'beg', a: 486, b: 573, pal: 'dusk', label: 'the nagas beg', music: 'B' },
  { id: 'cut', a: 574, b: 711, pal: 'storm', label: 'the sword cut at Chobhar', music: 'C' },
  { id: 'roar', a: 712, b: 783, pal: 'day', label: 'the lake roars out', music: 'D' },
  { id: 'city', a: 784, b: 4e9, pal: 'dawn', label: 'the valley and the flame', music: 'E' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (f, a, b) => clamp((f - a) / (b - a));

// ---------------- camera: {x, y, z, roll}. z = zoom, x/y = pan of the vanishing centre ----------------
const CAMS = {
  hook: [
    { f: 0, x: -16, y: 10, z: 1.05, roll: 0 },
    { f: 92, x: 4, y: -6, z: 1.12, roll: 0.4 },
    { f: 183, x: 26, y: -30, z: 1.26, roll: -0.5 },
  ],
  deep: [
    { f: 184, x: 40, y: -22, z: 1.36, roll: -1.4 },
    { f: 300, x: 66, y: 6, z: 1.62, roll: 1.2 },
    { f: 343, x: 78, y: 20, z: 1.78, roll: 2.2, ease: 'easeOut' },
  ],
  monk: [
    { f: 344, x: 70, y: -34, z: 1.5, roll: 0 },
    { f: 420, x: 20, y: -10, z: 1.22, roll: -0.8 },
    { f: 485, x: 2, y: 4, z: 1.1, roll: -0.4 },
  ],
  beg: [
    { f: 486, x: 10, y: 0, z: 1.12, roll: 0.6 },
    { f: 573, x: -14, y: 10, z: 1.26, roll: 1.4 },
  ],
  cut: [
    { f: 574, x: 6, y: 10, z: 1.22, roll: 0 },
    { f: 640, x: 0, y: -6, z: 1.14, roll: 0 },
    { f: 711, x: -6, y: -20, z: 1.06, roll: -0.8 },
  ],
  roar: [
    { f: 712, x: 20, y: 30, z: 1.3, roll: -2.2, ease: 'easeOut' },
    { f: 783, x: -6, y: 8, z: 1.12, roll: 1.6 },
  ],
  city: [
    { f: 784, x: 14, y: 30, z: 1.34, roll: 1.2 },
    { f: 900, x: -2, y: 10, z: 1.24, roll: 0.2 },
    { f: 992, x: -10, y: -4, z: 1.16, roll: -0.6 },
  ],
};
const KICKS = [
  { f: 296, a: 0.035, n: 6 }, { f: 640, a: 0.09, n: 9 }, { f: 700, a: 0.06, n: 7 },
  { f: 716, a: 0.07, n: 8 }, { f: 930, a: 0.02, n: 5 },
];
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else {
    const i = K.findIndex((k, j) => f >= k.f && f <= K[j + 1].f), a = K[i], b = K[i + 1];
    const e = b.ease === 'easeOut' ? 1 - Math.pow(1 - ramp(f, a.f, b.f), 3) : smooth(ramp(f, a.f, b.f));
    c = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: lerp(a.z, b.z, e), roll: lerp(a.roll || 0, b.roll || 0, e) };
  }
  // creep: never fully still
  c.z *= 1 + 0.0006 * Math.max(0, f - K[0].f);
  c.x += Math.sin(f * 0.07) * 0.5; c.y += Math.cos(f * 0.053) * 0.4;
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < k.n) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / k.n); c.x += s * 900; c.y += s * 620; c.roll += s * 40; } }
  return c;
};
/** white flash on cuts / the sword strike */
export const flashAt = (f) => {
  if (f >= 344 && f < 348) return 0.14 * (1 - (f - 344) / 4);
  if (f >= 640 && f < 646) return 0.14 * (1 - (f - 640) / 6);
  if (f >= 712 && f < 716) return 0.10 * (1 - (f - 712) / 4);
  if (f >= 784 && f < 788) return 0.12 * (1 - (f - 784) / 4);
  return 0;
};

// ---------------- sound cue table (frames) ----------------
export const CUES = [
  { f: 0, id: 'wind', gain: 0.5 }, { f: 0, id: 'drone', gain: 0.9 },
  { f: 96, id: 'shimmer', gain: 0.5 },
  { f: 186, id: 'rumble', gain: 0.7 }, { f: 300, id: 'hiss', gain: 0.7 },
  { f: 344, id: 'whoosh', gain: 0.8 }, { f: 344, id: 'chime', gain: 0.7 },
  { f: 430, id: 'ting', gain: 0.5 },
  { f: 486, id: 'beg', gain: 0.8 }, { f: 574, id: 'ting', gain: 0.6 },
  { f: 638, id: 'draw', gain: 0.9 }, { f: 640, id: 'slash', gain: 1.0 }, { f: 644, id: 'rumble', gain: 1.0 },
  { f: 712, id: 'roar', gain: 1.0 }, { f: 716, id: 'crash', gain: 0.9 },
  { f: 784, id: 'chime', gain: 0.8 }, { f: 928, id: 'bell', gain: 0.9 }, { f: 950, id: 'wind', gain: 0.4 },
];
export const MUSIC = [
  { a: 0, b: 344, mood: 'A', bpm: 76 },
  { a: 344, b: 574, mood: 'B', bpm: 84 },
  { a: 574, b: 640, mood: 'C', bpm: 92 },
  { a: 640, b: 712, mood: 'D', bpm: 112 },
  { a: 712, b: 784, mood: 'D', bpm: 112 },
  { a: 784, b: 660, mood: 'E', bpm: 70 },
];
