import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, DECK, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(44, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([95, 95, 95, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const facM = (c) => toon({ map: P.tex(c, 1, 1) });
const M = {
  brickR: texM(P.brick(31, 8, 50, 36), 1, 1), brickB: texM(P.brick(32, 18, 40, 30), 1, 1), brickT: texM(P.brick(33, 34, 30, 48), 1, 1),
  setts: texM(P.setts(71), 1, 1), concrete: texM(P.concrete(51), 1, 1), stone: texM(P.stone(4, 36, 12, 70, 128, 64), 1, 1),
  plank: texM(P.planks(1), 2, 4), panel: texM(P.woodPanel(61), 1, 1), roof: texM(P.roof(9), 2, 2),
  steelSet: toon({ map: P.tex(P.rivetedSteel(41), 1, 3), color: '#dfe4ee' }),
  rivet: toon({ color: '#e8ecf4' }), steelDark: toon({ color: '#3a4258' }), bronze: toon({ color: '#8a6a3a' }),
  tankLower: toon({ map: P.tex(P.rivetedSteel(41), 14, 1.5), color: '#a2a2a2' }),
  tankUpper: toon({ map: P.tex(P.rivetedSteel(42), 14, 2.7), color: '#a2a2a2' }),
  molasses: texM(P.molasses(81), 3, 2),
  molassesInner: toon({ color: '#2e1608', side: THREE.BackSide }),
  molassesFlat: toon({ color: '#3a1b0b' }),
  iron: toon({ color: '#33353a' }), darkWood: toon({ color: '#4a2f1c' }), wood: toon({ color: '#7a5232' }),
  lampGlass: toon({ color: '#fff1c4' }), glowWin: toon({ color: '#f5cc6e' }), window: toon({ color: '#1b2230' }), frame: toon({ color: '#e9e2d2' }),
  snow: toon({ color: '#f2f6fb' }), rubber: toon({ color: '#1e1a1a' }), distant: toon({ color: '#7f93a8' }),
  steelNight: toon({ color: '#1b2a44' }), funnel: toon({ color: '#2a2a2e' }), hullDark: toon({ color: '#3a3a3e' }),
};
const facCache = {};
const facadeMat = (kind, cols, rows, awn) => {
  const k = `${kind}-${cols}-${rows}-${awn}`;
  if (!facCache[k]) {
    const base = { R: [8, 50, 36], B: [18, 40, 30], T: [34, 30, 48] }[kind];
    facCache[k] = facM(P.facade(40 + cols * 7 + rows * 3 + kind.charCodeAt(0), base[0], base[1], base[2], cols, rows, true, awn));
  }
  return facCache[k];
};
M.firehouseFacade = facM(P.firehouseFacade(34));
M.ladder = toon({ map: P.tex(P.ladder(), 1, 1), alphaTest: 0.5, side: THREE.DoubleSide });
M.sign = toon({ map: P.tex(P.stencilSign('MOLASSES'), 1, 1) });

// ---------- ink / normal-depth contract ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = opts.cast ?? true; m.receiveShadow = opts.recv ?? true;
  parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world (1919 Boston North End: Commercial Street, the molasses tank, the harbor) ----------
const world = new THREE.Group(); scene.add(world);

// --- street (x -6..6, z -30..70), sidewalks, plaza (z -70..-30), wharf (z 72..80) ---
add(tbox(12, 0.4, 100, 2.5), M.setts, 0, -0.2, 20, world, { cast: false });
add(tbox(2, 0.3, 100, 2), M.stone, -7, 0, 20, world, { cast: false });
add(tbox(2, 0.3, 100, 2), M.stone, 7, 0, 20, world, { cast: false });
add(tbox(48, 0.4, 40, 3), M.concrete, 0, -0.2, -50, world, { cast: false });
add(tbox(40, 0.6, 8, 2), M.plank, 0, -0.05, 76, world, { cast: false });
for (const bx of [-16, -8, 0, 8, 16]) add(new THREE.CylinderGeometry(0.22, 0.26, 0.7, 10), M.iron, bx, 0.55, 79.4, world);
// wharf railing along the water edge (z=79.6): posts + two rails, with a gap where the memorial plaque stands
const RAIL_X0 = -19, RAIL_X1 = 19, RAIL_GAP = [-0.2, 5.2]; // gap for the plaque at x=2.5
for (let x = RAIL_X0; x <= RAIL_X1 + 0.01; x += 2.4) {
  if (x > RAIL_GAP[0] && x < RAIL_GAP[1]) continue;
  add(box(0.16, 1.1, 0.16), M.wood, x, 0.8, 79.6, world);
}
add(box(0.16, 1.1, 0.16), M.wood, RAIL_GAP[0], 0.8, 79.6, world); add(box(0.16, 1.1, 0.16), M.wood, RAIL_GAP[1], 0.8, 79.6, world);
for (const [ry, rt] of [[1.3, 0.07], [0.9, 0.05]]) {
  const lw = RAIL_GAP[0] - RAIL_X0, rw = RAIL_X1 - RAIL_GAP[1];
  add(box(lw, rt, rt), M.wood, RAIL_X0 + lw / 2, ry, 79.6, world);
  add(box(rw, rt, rt), M.wood, RAIL_GAP[1] + rw / 2, ry, 79.6, world);
}
// low granite curb at the wharf edge
add(tbox(40, 0.35, 0.5, 1), M.stone, 0, 0.42, 79.9, world, { cast: false });
// memorial plaque: fully painted 2D card (story.js) standing on a low 3D granite pad at the water's edge
add(tbox(1.9, 0.3, 1.1, 1), M.stone, 2.5, 0.3, 79.4, world);
// melting January snow patches
{ const r = P.rng(7); for (const [sx, sz, sr] of [[-7, 3, 1.3], [7.2, 22, 1.1], [-7.4, 48, 1.5], [6.8, -12, 0.9], [-14, -36, 2.4], [16, -40, 2.0], [-3, -62, 2.2], [12, -62, 1.8]]) {
  const m = add(new THREE.CircleGeometry(sr, 20), M.snow, sx + (r() - 0.5), 0.17, sz + (r() - 0.5), world, { cast: false }); m.rotation.x = -Math.PI / 2; m.scale.set(1, 0.6 + r() * 0.5, 1);
} }

// --- brick tenements with painted facades ---
const BUILDINGS = [
  { s: -1, z0: -16, z1: -6, h: 13, k: 'R', cols: 4, rows: 4, awn: '#a33a30' }, { s: -1, z0: -6, z1: 4, h: 15, k: 'T', cols: 4, rows: 5, awn: '#3f7a4a' },
  { s: -1, z0: 4, z1: 16, h: 12, k: 'B', cols: 5, rows: 4, awn: '#2f5a8a' }, { s: -1, z0: 16, z1: 27, h: 16, k: 'R', cols: 4, rows: 5, awn: '#a33a30' },
  { s: -1, z0: 27, z1: 38, h: 13, k: 'T', cols: 5, rows: 4, awn: '#3f7a4a' }, { s: -1, z0: 38, z1: 50, h: 14, k: 'B', cols: 4, rows: 4, awn: '#2f5a8a' },
  { s: -1, z0: 50, z1: 62, h: 12, k: 'R', cols: 4, rows: 4, awn: '#a33a30' }, { s: -1, z0: 62, z1: 72, h: 15, k: 'T', cols: 4, rows: 5, awn: '#3f7a4a' },
  { s: 1, z0: -16, z1: -6, h: 14, k: 'B', cols: 4, rows: 4, awn: '#2f5a8a' }, { s: 1, z0: -6, z1: 4, h: 12, k: 'R', cols: 4, rows: 4, awn: '#a33a30' },
  { s: 1, z0: 4, z1: 16, h: 16, k: 'T', cols: 5, rows: 5, awn: '#3f7a4a' }, { s: 1, z0: 16, z1: 27, h: 13, k: 'R', cols: 4, rows: 4, awn: '#a33a30' },
  { s: 1, z0: 27, z1: 38, h: 15, k: 'B', cols: 5, rows: 5, awn: '#2f5a8a' }, { s: 1, z0: 38, z1: 50, h: 12, k: 'T', cols: 4, rows: 4, awn: '#3f7a4a' },
  { s: 1, z0: 50, z1: 62, h: 14, k: 'R', cols: 4, rows: 4, awn: '#a33a30' }, { s: 1, z0: 62, z1: 72, h: 13, k: 'B', cols: 4, rows: 4, awn: '#2f5a8a' },
];
const chimneyTops = [];
for (const b of BUILDINGS) {
  const w = b.z1 - b.z0, d = 14, zc = (b.z0 + b.z1) / 2, xc = b.s * (8 + d / 2), brick = M['brick' + b.k];
  add(tbox(d, b.h, w, 2.5), brick, xc, b.h / 2, zc, world);
  const f = add(new THREE.PlaneGeometry(w - 0.1, b.h - 0.05), facadeMat(b.k, b.cols, b.rows, b.awn), b.s * 7.96, b.h / 2, zc, world, { cast: false });
  f.rotation.y = b.s < 0 ? Math.PI / 2 : -Math.PI / 2;
  add(tbox(d + 0.4, 0.4, w + 0.4, 2.5), brick, xc, b.h + 0.2, zc, world);
  for (const cz of [zc - w * 0.25, zc + w * 0.25]) { add(tbox(0.9, 1.6, 0.9, 2), brick, xc + b.s * 2, b.h + 1.2, cz, world); chimneyTops.push([xc + b.s * 2, b.h + 2.1, cz]); }
}

// --- fire station (Engine 31): tilts off its foundation when the wave hits ---
add(tbox(14.4, 0.5, 10.4, 2), M.concrete, -15, 0.25, -23, world);
const firehouse = new THREE.Group(); firehouse.position.set(-15, 0.5, -23); world.add(firehouse);
add(tbox(14, 11.5, 10, 2.5), M.brickR, 0, 5.75, 0, firehouse);
{ const f = add(new THREE.PlaneGeometry(9.9, 11.45), M.firehouseFacade, 7.04, 5.75, 0, firehouse, { cast: false }); f.rotation.y = Math.PI / 2; }
add(tbox(14.4, 0.4, 10.4, 2.5), M.brickR, 0, 11.7, 0, firehouse);
add(tbox(3.2, 17.5, 3.2, 2.5), M.brickR, -5, 8.75, 4, firehouse);
{ const cr = add(new THREE.ConeGeometry(2.6, 2.2, 4), M.roof, -5, 18.6, 4, firehouse); cr.rotation.y = Math.PI / 4; }
add(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 6), M.iron, -5, 21.2, 4, firehouse);

// --- street lamps (topple when the wave passes) ---
const lamps = [];
const mkLamp = (x, z) => {
  const g = new THREE.Group(); g.position.set(x, 0.15, z); world.add(g);
  const dir = x < 0 ? 1 : -1;
  add(new THREE.CylinderGeometry(0.09, 0.14, 5.2, 10), M.iron, 0, 2.6, 0, g);
  add(box(0.95, 0.08, 0.08), M.iron, dir * 0.475, 5.15, 0, g);
  add(box(0.42, 0.34, 0.42), M.lampGlass, dir * 0.95, 4.92, 0, g);
  add(box(0.52, 0.08, 0.52), M.iron, dir * 0.95, 5.12, 0, g);
  lamps.push({ g, z });
};
for (const z of [-20, -4, 12, 28, 44]) { mkLamp(-6.9, z); mkLamp(6.9, z); }

// --- delivery wagon (flips in the flood) ---
const wagon = new THREE.Group(); wagon.position.set(-4.6, 0, 6); world.add(wagon);
add(tbox(2.2, 0.45, 3.6, 1.5), M.plank, 0, 1.0, 0, wagon);
add(tbox(2.2, 0.5, 0.12, 1.5), M.plank, 0, 1.45, -1.75, wagon); add(tbox(2.2, 0.5, 0.12, 1.5), M.plank, 0, 1.45, 1.75, wagon);
for (const [wx, wz] of [[-1.15, -1.25], [1.15, -1.25], [-1.15, 1.25], [1.15, 1.25]]) {
  const wh = add(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 14), M.wood, wx, 0.56, wz, wagon); wh.rotation.z = Math.PI / 2;
  const rim = add(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 14), M.iron, wx, 0.56, wz, wagon); rim.rotation.z = Math.PI / 2;
}
add(box(0.8, 0.7, 0.8), M.wood, -0.4, 1.57, -0.9, wagon); add(box(0.7, 0.6, 0.7), M.wood, 0.45, 1.52, 0.8, wagon);
add(box(0.1, 0.1, 1.8), M.wood, 0, 0.95, 2.6, wagon);

// --- barrels (float on the flood) ---
const barrels = [];
const BARRELS0 = [[-4.6, -20], [4.9, -8], [-5.6, 18], [5.3, 32], [3.2, -36]];
for (const [bx, bz] of BARRELS0) {
  const g = new THREE.Group(); g.position.set(bx, 0.48, bz); world.add(g);
  add(new THREE.CylinderGeometry(0.38, 0.33, 0.95, 12), M.wood, 0, 0, 0, g);
  add(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12), M.iron, 0, 0.3, 0, g); add(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12), M.iron, 0, -0.3, 0, g);
  barrels.push(g);
}

// --- harbor water (z > 80) + distant skyline + steamer ---
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#235d7d') }, shal: { value: new THREE.Color('#4d9eb5') }, glint: { value: new THREE.Color('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*vec2(.18,.26) + vec2(-t*.15, -t*.3);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4;
      vec3 c = mix(deep, shal, .3 + .42*n);
      float streak = smoothstep(.70, .77, noise(vW.xz*vec2(.14,.55) + vec2(0., -t*.6)));
      c = mix(c, glint, streak*.72);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), waterMat);
water.rotation.x = -Math.PI / 2; water.position.set(0, -0.7, 280);
water.userData.nd = waterNd; water.receiveShadow = false; world.add(water);
{ const r = P.rng(99); for (let i = 0; i < 16; i++) { const w = 14 + r() * 26, h = 8 + r() * 26, d = 12 + r() * 20; add(tbox(w, h, d, 6), M.distant, -190 + i * 25 + r() * 8, h / 2 - 0.7, 300 + r() * 120, world, { cast: false }); } }
const steamer = new THREE.Group(); world.add(steamer);
add(tbox(12, 2.2, 3.6, 3), M.hullDark, 0, 0.6, 0, steamer); add(tbox(3, 1.8, 2.6, 3), M.frame, -2, 2.5, 0, steamer);
add(new THREE.CylinderGeometry(0.45, 0.55, 2.6, 10), M.funnel, 1.5, 3.6, 0, steamer);

// ---------- THE TANK (r=11 m, 14 m tall) at the end of the street ----------
const tank = new THREE.Group(); tank.position.set(0, 0, -50); world.add(tank);
const TR = 11, T_LOW = 5, T_TOP = 14, PANE = rx(24);
add(new THREE.CylinderGeometry(TR, TR, T_LOW, 64, 1, true, PANE, Math.PI * 2 - 2 * PANE), M.tankLower, 0, T_LOW / 2, 0, tank);
add(new THREE.CylinderGeometry(TR, TR, T_TOP - T_LOW, 64, 1, true, PANE, Math.PI * 2 - 2 * PANE), M.tankUpper, 0, (T_TOP + T_LOW) / 2, 0, tank);
add(new THREE.CylinderGeometry(TR, TR, 0.6, 16, 1, true, -PANE, 2 * PANE), M.tankLower, 0, 0.3, 0, tank);
add(new THREE.CylinderGeometry(TR, TR, T_TOP - 9.6, 16, 1, true, -PANE, 2 * PANE), M.tankUpper, 0, (T_TOP + 9.6) / 2, 0, tank);
const panelL = add(new THREE.CylinderGeometry(TR + 0.05, TR + 0.05, T_LOW - 0.6, 16, 1, true, -PANE, 2 * PANE), M.tankLower, 0, (T_LOW + 0.6) / 2, 0, tank);
const panelU = add(new THREE.CylinderGeometry(TR + 0.05, TR + 0.05, 9.6 - T_LOW, 16, 1, true, -PANE, 2 * PANE), M.tankUpper, 0, (9.6 + T_LOW) / 2, 0, tank);
add(new THREE.CylinderGeometry(TR + 0.6, TR + 0.6, 1.6, 64), M.iron, 0, T_TOP + 0.8, 0, tank);
add(box(1.4, 0.9, 1.4), M.iron, 0, T_TOP + 2.0, 0, tank);
add(new THREE.CylinderGeometry(TR - 0.35, TR - 0.35, 13.5, 48, 1, true), M.molassesInner, 0, 6.75, 0, tank);
// inlet pipe near the top
{ const pipe = add(new THREE.CylinderGeometry(0.22, 0.22, 9, 10), M.iron, TR + 4.5, 12.6, 0, tank); pipe.rotation.z = Math.PI / 2; add(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 10), M.iron, TR + 9, 12.6, 0, tank).rotation.z = Math.PI / 2; }
// ladder (alpha plane) and stencilled sign, both on the street-facing (+z) side
{ const th = rx(35), lad = add(new THREE.PlaneGeometry(1.05, 13.5), M.ladder, (TR + 0.12) * Math.sin(th), 6.75, (TR + 0.12) * Math.cos(th), tank, { cast: false }); lad.rotation.y = th; lad.userData.nd = cardNd(M.ladder.map); }
{ const th = rx(-22), sg = add(new THREE.PlaneGeometry(4.4, 1.35), M.sign, (TR + 0.14) * Math.sin(th), 11.3, (TR + 0.14) * Math.cos(th), tank, { cast: false }); sg.rotation.y = th; }
// leak streaks on the lower wall (thin dark strips hugging the steel)
for (const [deg, len, yc] of [[-38, 2.1, 3.2], [-30, 1.4, 2.6], [-14, 2.6, 3.4], [-3, 1.2, 2.4], [9, 2.2, 3.0], [21, 1.6, 2.7], [33, 2.4, 3.3]]) {
  const th = rx(deg), m = add(box(0.16, len, 0.06), M.molassesFlat, (TR + 0.06) * Math.sin(th), yc, (TR + 0.06) * Math.cos(th), tank, { cast: false }); m.rotation.y = th;
}
// low concrete wall around the tank's street side
{ const wll = add(new THREE.CylinderGeometry(13.2, 13.2, 1.0, 48, 1, true, -rx(100), rx(200)), toon({ map: P.tex(P.concrete(52), 12, 0.5) }), 0, 0.5, 0, tank); }
// burst debris plate + popped rivets
const debris = add(box(9, 9, 0.14), toon({ map: P.tex(P.rivetedSteel(43), 2, 2), color: '#7d4a24' }), 0, 5, -39, world); debris.visible = false;
const rivets = []; for (let i = 0; i < 6; i++) { const rv = add(new THREE.SphereGeometry(0.14, 10, 8), M.iron, 0, 0, 0, world); rv.visible = false; rivets.push(rv); }

// ---------- MOLASSES: wave front, street flood, plaza pool ----------
// Wave front: a curling profile (lip forward + over, tail sloping back) swept across the street width, scaled per frame.
const waveGeo = (() => {
  const prof = []; // [dz, dy] in unit space: front lip at dz=+0.5, tail at dz=-0.5
  prof.push([-0.5, 0], [-0.5, 0.15], [-0.44, 0.35], [-0.34, 0.55], [-0.22, 0.72], [-0.08, 0.86], [0.06, 0.95], [0.2, 1.0], [0.32, 1.0], [0.42, 0.97], [0.5, 0.9], [0.54, 0.8], [0.55, 0.68], [0.52, 0.56], [0.47, 0.47], [0.42, 0.4], [0.4, 0.32], [0.38, 0.22], [0.3, 0.12], [0.16, 0.05], [0.0, 0.02], [-0.2, 0], [0.55, 0]);
  const NX = 24, pos = [], idx = [], uvs = [];
  for (let i = 0; i <= NX; i++) {
    const u = i / NX, x = u - 0.5, bulge = Math.sin(u * Math.PI); // slight forward belly in the middle
    for (const [dz, dy] of prof) { pos.push(x, dy * (0.9 + 0.1 * bulge), dz + 0.08 * bulge * dy); uvs.push(u, dy); }
  }
  const NP = prof.length;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NP - 1; j++) {
    const a = i * NP + j, b = a + 1, c = a + NP, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
})();
const waveFront = new THREE.Mesh(waveGeo, M.molasses); waveFront.castShadow = true; waveFront.visible = false; world.add(waveFront);
const flood = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), M.molasses); flood.visible = false; world.add(flood);
const plazaFlood = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48), M.molasses); plazaFlood.visible = false; plazaFlood.position.set(0, 0.25, -50); world.add(plazaFlood);

// ---------- explanatory set (night-blue): the too-thin plate, pushed by the syrup ----------
const steelSet = new THREE.Group(); steelSet.position.set(200, 0, 0); steelSet.visible = false; scene.add(steelSet);
add(new THREE.CylinderGeometry(14, 14, 0.2, 48), M.steelNight, 0, -0.1, 0, steelSet, { cast: false });
// back wall of the "lab" so the set is not floating in void
add(box(0.4, 12, 20), M.steelNight, -6, 6, 0, steelSet, { cast: false });
// molasses mass pressing from the left (behind the plate), wider than the plate so it bulges around
add(box(3.2, 6.6, 9.4), M.molasses, -1.85, 3.3, 0, steelSet);
add(box(1.2, 6.2, 9.6), M.molasses, -0.7, 3.3, 0, steelSet);
// THE PLATE: too thin (0.12 m for a tank wall), riveted, slight belly in the middle
add(tbox(0.12, 6, 8, 2), M.steelSet, 0, 3, 0, steelSet);
// rivet rows along the plate edges (thin bright dots, catch the light)
for (let i = 0; i < 9; i++) { const zz = -3.6 + i * 0.9; for (const yy of [0.45, 5.55]) { const rv = add(new THREE.SphereGeometry(0.11, 8, 6), M.rivet, 0.08, yy, zz, steelSet, { cast: false }); rv.scale.set(0.5, 1, 1); } }
// side ribs (the plate's vertical seams) so it reads as a wall, not a card
for (const zz of [-4.0, 4.0]) add(box(0.22, 6.2, 0.3), M.steelDark, 0, 3.05, zz, steelSet);
// floor shadow-catcher grid lines (lab floor)
for (let i = -3; i <= 3; i++) add(box(14, 0.02, 0.04), M.steelDark, 0, 0.02, i * 2, steelSet, { cast: false });

// ---------- courtroom set ----------
const courtSet = new THREE.Group(); courtSet.position.set(-200, 0, 0); courtSet.visible = false; scene.add(courtSet);
add(tbox(16, 0.3, 14, 2), M.plank, 0, -0.15, 0, courtSet, { cast: false });
add(tbox(16, 7.5, 0.4, 2), M.panel, 0, 3.75, -5, courtSet);
add(tbox(0.4, 7.5, 14, 2), M.panel, -8, 3.75, 0, courtSet); add(tbox(0.4, 7.5, 14, 2), M.panel, 8, 3.75, 0, courtSet);
add(tbox(4.6, 1.1, 1.0, 1.5), M.darkWood, 0, 0.55, -3.2, courtSet); add(tbox(4.9, 0.12, 1.15, 1.5), M.darkWood, 0, 1.16, -3.2, courtSet);
add(tbox(1.3, 2.4, 0.25, 1.5), M.darkWood, 0.2, 2.4, -4.2, courtSet);
add(box(0.5, 0.12, 0.3), M.wood, 1.4, 1.28, -3.0, courtSet);
add(tbox(2.6, 0.85, 1.1, 1.5), M.darkWood, -1.6, 0.425, 1.6, courtSet); add(tbox(2.6, 0.85, 1.1, 1.5), M.darkWood, 2.2, 0.425, 1.6, courtSet);
for (const wx of [-3.2, 3.2]) { add(box(2.0, 2.6, 0.08), M.frame, wx, 4.2, -4.78, courtSet, { cast: false }); add(box(1.8, 2.4, 0.12), M.glowWin, wx, 4.2, -4.74, courtSet, { cast: false }); add(box(0.08, 2.4, 0.14), M.frame, wx, 4.2, -4.72, courtSet, { cast: false }); add(box(1.8, 0.08, 0.14), M.frame, wx, 4.2, -4.72, courtSet, { cast: false }); }
{ const ck = add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24), M.frame, 0, 5.4, -4.74, courtSet, { cast: false }); ck.rotation.x = Math.PI / 2; }

// ---------- clouds ----------
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 620 + r() * 240; m.position.set(Math.cos(a) * d, 110 + r() * 150, Math.sin(a) * d); m.scale.setScalar(150 + r() * 130);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  }
}

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor() {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 2, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));

const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<24;i++){ float fi = float(i); float r = sqrt((fi+.5)/24.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.glint.value.set(L.glint); waterU.shal.value.set(L.waterShal);
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

const GREY = new THREE.Color('#a2a2a2'), BROWN = new THREE.Color('#7d4a24'), SHAL0 = new THREE.Color(), BROWNW = new THREE.Color('#6b3a1a');
function worldState(W_, f) {
  const tk = W_.tank || {};
  M.tankLower.color.copy(GREY).lerp(BROWN, tk.lower ?? 0);
  M.tankUpper.color.copy(GREY).lerp(BROWN, tk.upper ?? 0);
  const bulge = tk.panelOut ?? 0;
  panelL.visible = panelU.visible = !tk.panelGone;
  panelL.scale.set(1 + bulge * 0.07, 1 + bulge * 0.02, 1 + bulge * 0.07); panelU.scale.set(1 + bulge * 0.07, 1 + bulge * 0.02, 1 + bulge * 0.07);
  tank.visible = tk.visible !== false;
  debris.visible = !!tk.debris;
  if (tk.debris) { const d = tk.debris; debris.position.set(d.x, d.y, d.z); debris.rotation.set(rx(d.rx), rx(d.ry), rx(d.rz)); debris.scale.setScalar(d.s); }
  if (W_.rivets) W_.rivets.forEach((rv, i) => { rivets[i].visible = true; rivets[i].position.set(rv[0], rv[1], rv[2]); });
  else rivets.forEach((r) => { r.visible = false; });

  waveFront.visible = !!W_.wave;
  if (W_.wave) { waveFront.position.set(0, -0.2, W_.wave.z); waveFront.scale.set(W_.wave.w, W_.wave.h, W_.wave.l); }
  flood.visible = !!W_.flood;
  if (W_.flood) { const fl = W_.flood; flood.scale.set(fl.w, fl.h, Math.max(0.05, fl.len)); flood.position.set(0, fl.top - fl.h / 2, fl.zc); }
  plazaFlood.visible = !!W_.plazaFlood;
  if (W_.plazaFlood) { plazaFlood.position.y = W_.plazaFlood.top - 0.5; plazaFlood.scale.set(W_.plazaFlood.r, 1, W_.plazaFlood.r); }

  for (const L of lamps) L.g.rotation.x = rx((W_.lamps && W_.lamps[L.z]) || 0);
  const wg = W_.wagon || {};
  wagon.visible = wg.visible !== false;
  wagon.position.set(wg.x ?? -4.6, wg.y ?? 0, wg.z ?? 6); wagon.rotation.set(rx(wg.rx || 0), rx(wg.ry || 0), rx(wg.rz || 0));
  const fh = W_.firehouse || {};
  firehouse.position.set(-15 + (fh.dx || 0), 0.5 + (fh.dy || 0), -23 + (fh.dz || 0)); firehouse.rotation.z = rx(fh.tilt || 0);
  const bs = W_.barrels || BARRELS0.map(([x, z]) => [x, 0.48, z, 0]);
  barrels.forEach((b, i) => { const s = bs[i] || bs[0]; b.position.set(s[0], s[1], s[2]); b.rotation.z = rx(s[3] || 0); });

  world.visible = W_.world !== false;
  courtSet.visible = !!W_.court; steelSet.visible = !!W_.steel;
  steamer.position.set(W_.steamer ? W_.steamer.x : -40, -0.6, W_.steamer ? W_.steamer.z : 150);
  SHAL0.copy(waterU.shal.value); waterU.shal.value.lerp(BROWNW, W_.waterBrown || 0);
  waterU.t.value = f / 30;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    if (a.flat) c.mesh.rotation.set(-Math.PI / 2, a.yaw || 0, a.roll || 0);
    else if (a.face != null) c.mesh.rotation.set(0, a.face, a.roll || 0);
    else c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false) {
      c.blob.visible = true;
      c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z);
      c.blob.scale.set(0.95 * s, 0.6 * s, 1);
    }
  });
}

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
