FACE.smug = { eye: ["lid", "lid"], brow: [3, -2], mouth: "smirk" };
FACE.sad = { eye: ["dot", "dot"], brow: [-5, 5], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };
FACE.sniff = { eye: ["happy", "happy"], brow: [-1, -1], mouth: "smile_closed" };

// ---------------- 1919 Boston North End cast (built on toon.ts Pen API) ----------------
const GOLD = "#eab83e", BOWLER = "#2a2622", SUIT = "#2e3140", LEATHER = "#5a3a26", cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export const OUTFITS = {
  company:  { tunic: SUIT, skin: SKIN, bowler: true, collar: "#f5f1e6", tie: "#7a1f24", moustache: "#2b211c", lean: true, watch: true },
  lawyer:   { tunic: "#3b3a2e", skin: "#f5c9a0", bowler: true, collar: "#f5f1e6", tie: "#27408b", hair: "#3a2a1e", lean: true },
  bailiff:  { tunic: SUIT, skin: "#c99067", hair: "#1e1714", collar: "#f5f1e6", tie: "#2a2a2a" },
  painter:  { tunic: "#5b7fa6", skin: SKIN, cap: "#7a6a55", apron: "#6a6a6a", moustache: "#5a3a22" },
  man:      { tunic: "#6b4f3a", skin: "#f5c9a0", cap: "#3b3b3b", moustache: "#3b2a1e", scarf: "#8c2a2a" },
  woman:    { tunic: "#3f5f4a", skin: SKIN, cloche: "#7a3b4a", dress: "#2f4a3a", hair: "#2b211c" },
  kid:      { tunic: "#b8a070", skin: SKIN, cap: "#345a8a", hair: "#8a5a2a" },
  judge:    { tunic: "#1c1a22", skin: "#f5c9a0", hair: "#e8e4dc", collar: "#f5f1e6", stout: true, spectacles: true },
  oldTimer: { tunic: "#7a6e5a", skin: SKIN, hair: "#d8d4cc", cardigan: "#5a4a3a", scarf: "#9a4a3a", beard: "#d8d4cc" },
  fireman:  { tunic: "#2a2a30", skin: "#f5c9a0", leatherHelmet: true, belt: "#c9a060", boots: "#1a1a1e" },
  worker:   { tunic: "#8a8a80", skin: "#c99067", cap: "#4a4a4a", suspenders: "#3a2a1a", moustache: "#2b211c" },
};

const drawBowler = (p, H, cx, hc, light, thick, ow, u) => {
  const yb = hc - H.b * 0.42, w = 0.98 * H.a, ht = 0.66 * H.b;
  const dome = ellPts(cx, yb, w * 0.78, ht, 180, 360, 0, 30);
  p.shadedFill(dome, BOWLER, mul(BOWLER, [0.55, 0.55, 0.6]), light, w, 0.35);
  p.inkRing(dome, ow * 0.85, thick);
  p.band([[cx - w * 0.74, yb - 3 * u], [cx + w * 0.74, yb - 3 * u]], "#15120f", 6 * u, 1 * u);
  const brim = ellPts(cx, yb + 2 * u, w, 0.22 * H.b, 0, 360, 0, 36);
  p.shadedFill(brim, BOWLER, mul(BOWLER, [0.5, 0.5, 0.55]), light, w, 0.35);
  p.inkRing(brim, ow * 0.9, thick);
};

const drawCloche = (p, H, cx, hc, light, thick, ow, u, col) => {
  const yb = hc - H.b * 0.40, w = 1.02 * H.a, ht = 0.78 * H.b;
  const pts = [[cx - w, yb + 3 * u], [cx - w * 0.92, yb - ht * 0.5], [cx - w * 0.5, yb - ht], [cx + w * 0.5, yb - ht], [cx + w * 0.92, yb - ht * 0.5], [cx + w, yb + 3 * u]];
  p.shadedFill(pts, col, mul(col, [0.6, 0.6, 0.7]), light, w, 0.35);
  p.inkRing(pts, ow * 0.9, thick);
  p.band([[cx - w * 0.98, yb - 2 * u], [cx + w * 0.98, yb - 2 * u]], "#2a1a20", 7 * u, 1.2 * u);
  p.band([[cx - w * 0.3, yb - ht * 0.95], [cx + w * 0.3, yb - ht * 0.95]], "#2a1a20", 5 * u, 0);
};

const drawLeatherHelmet = (p, H, cx, hc, light, thick, ow, u) => {
  const yb = hc - H.b * 0.46, w = 1.12 * H.a, ht = 0.72 * H.b, col = "#2a2522";
  const dome = ellPts(cx, yb, w * 0.7, ht, 180, 360, 0, 30);
  p.shadedFill(dome, col, mul(col, [0.55, 0.55, 0.6]), light, w, 0.35);
  p.inkRing(dome, ow * 0.85, thick);
  const brim = ellPts(cx, yb + 2 * u, w, 0.26 * H.b, 0, 360, 0, 36);
  p.shadedFill(brim, col, mul(col, [0.5, 0.5, 0.55]), light, w, 0.35);
  p.inkRing(brim, ow * 0.9, thick);
  // brass front shield
  p.poly([[cx - 11 * u, yb - 2 * u], [cx + 11 * u, yb - 2 * u], [cx + 8 * u, yb - ht * 0.7], [cx, yb - ht * 0.9], [cx - 8 * u, yb - ht * 0.7]], "#d8b45a", 2.2 * u);
  // crest ridge
  p.band([[cx - 9 * u, yb - ht * 0.55], [cx, yb - ht * 1.08], [cx + 9 * u, yb - ht * 0.55]], col, 6 * u, 1.5 * u);
};

export const bostonFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = "hang", tilt = 0, headTilt = 0,
    bob = 0, light = rad(-120), step = 0, sweat = false,
    clipboard = false, roller = 0, bucket = false, jar = false, cane = false, gavel = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : O.lean ? 1.04 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  p.rot = null;

  // ---- legs ----
  const dress = !!O.dress;
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 34 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    const shoe = O.boots ?? LEATHER;
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, shoe);
  }

  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.12 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(16), s[1] - 0.34 * HH], [X(24), s[1] - 0.78 * HH]], front: false };
      case "lift": return { pts: [s, [X(20), s[1] - 0.4 * HH], [X(8), s[1] - 0.92 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.22 * HH], [X(26 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.64 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "cheek": return { pts: [s, [X(18), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "reach": return { pts: [s, [X(32), s[1] - 0.12 * HH], [X(58), s[1] - 0.38 * HH]], front: false };
      case "hold": return { pts: [s, [X(20), s[1] + 0.25 * HH], [cx + side * 66 * u, torsoBot - 0.32 * HH]], front: true };
      case "carry": return { pts: [s, [X(26), s[1] + 0.2 * HH], [X(44), s[1] + 0.3 * HH]], front: true };
      case "cross": return { pts: [s, [X(14), s[1] + 0.3 * HH], [cx - side * 12 * u, torsoBot - 0.42 * HH]], front: true };
      case "shrug": return { pts: [s, [X(36), s[1] + 0.06 * HH], [X(58), s[1] - 0.2 * HH]], front: false };
      case "nose": return { pts: [s, [X(14), s[1] + 0.12 * HH], [cx + side * (H.a * 0.42), hc + 0.28 * H.b]], front: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
  };
  for (const a of arms) if (!a.front) drawArm(a);

  // torso / dress
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.collar) p.poly([[tcx - 0.55 * T.a, chin - 0.06 * HH], [tcx + 0.55 * T.a, chin - 0.06 * HH], [tcx, chin + 0.24 * HH]], O.collar, 1.8 * u);
    if (O.tie) p.poly([[tcx + 2 * u * facing - 5 * u, chin + 0.02 * HH], [tcx + 2 * u * facing + 5 * u, chin + 0.02 * HH], [tcx + 2 * u * facing + 3 * u, chin + 0.3 * HH], [tcx + 2 * u * facing, chin + 0.36 * HH], [tcx + 2 * u * facing - 3 * u, chin + 0.3 * HH]], O.tie, 1.6 * u);
    if (O.neckerchief || O.scarf) p.poly([[tcx - 0.5 * T.a, chin - 0.04 * HH], [tcx + 0.5 * T.a, chin - 0.04 * HH], [tcx, chin + 0.26 * HH]], O.neckerchief || O.scarf, 1.6 * u);
    if (O.suspenders) { for (const sx of [-0.45, 0.45]) p.band([[tcx + sx * T.a, chin + 0.02 * HH], [tcx + sx * T.a * 0.9, torsoBot - 0.06 * HH]], O.suspenders, 0.06 * HH, 1.2 * u); }
    if (O.belt) p.band([[tcx - 1.3 * T.a, torsoBot - 0.3 * HH], [tcx + 1.3 * T.a, torsoBot - 0.3 * HH]], O.belt, 0.08 * HH, 1.2 * u);
    if (O.watch) { p.band([[tcx + 0.3 * T.a, chin + 0.3 * HH], [tcx + 0.55 * T.a, torsoBot - 0.3 * HH]], GOLD, 2.2 * u, 0); p.dot(tcx + 0.3 * T.a, chin + 0.3 * HH, 4 * u, GOLD); }
    if (O.apron) {
      p.poly([[tcx - 0.65 * T.a, chin + 0.06 * HH], [tcx + 0.65 * T.a, chin + 0.06 * HH], [tcx + 0.72 * T.a, torsoBot + 0.24 * HH], [tcx - 0.72 * T.a, torsoBot + 0.24 * HH]], O.apron, 1.6 * u);
      for (const sx of [-0.5, 0.5]) p.band([[tcx + sx * T.a, chin + 0.04 * HH], [tcx + sx * T.a * 0.8, chin + 0.1 * HH]], O.apron, 0.06 * HH, 1.2 * u);
      p.poly([[tcx - 0.3 * T.a, torsoBot - 0.35 * HH], [tcx + 0.3 * T.a, torsoBot - 0.35 * HH], [tcx + 0.3 * T.a, torsoBot - 0.1 * HH], [tcx - 0.3 * T.a, torsoBot - 0.1 * HH]], mul(O.apron, [0.85, 0.85, 0.85]), 1.2 * u);
    }
    if (O.cardigan) {
      for (const sx of [-1, 1]) p.poly([[tcx + sx * 0.2 * T.a, chin + 0.04 * HH], [tcx + sx * 1.3 * T.a, chin + 0.02 * HH], [tcx + sx * 1.3 * T.a, torsoBot + 0.1 * HH], [tcx + sx * 0.2 * T.a, torsoBot + 0.1 * HH]], O.cardigan, 1.6 * u);
      for (let i = 0; i < 3; i++) p.dot(tcx + 0.26 * T.a, chin + 0.32 * HH + i * 0.2 * HH, 2.6 * u, "#2a1c10");
    }
    for (let i = 0; i < 3; i++) p.dot(tcx + 2 * u * facing, chin + 0.24 * HH + i * 0.18 * HH, 2.4 * u, "#3b2c20");
  });
  p.inkRing(tp, ow, thick);

  for (const a of arms) if (a.front) drawArm(a);

  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  const hp = blobPts(cx, hc, H);
  if (O.hair) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);

  if (O.bowler) drawBowler(p, H, cx, hc, light, thick, ow, u);
  else if (O.cloche) drawCloche(p, H, cx, hc, light, thick, ow, u, O.cloche);
  else if (O.leatherHelmet) drawLeatherHelmet(p, H, cx, hc, light, thick, ow, u);
  else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);

  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.6 * H.a, b: 0.7 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.85, 0.85, 0.9]), light, 0.6 * H.a, 0.3);
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, !!(O.bowler || O.cloche || O.leatherHelmet || O.cap), skin, O.moustache, !!O.stout);
  if (O.beard && (expr === "shock" || expr === "laugh" || expr === "grin")) p.ell(cx + 8 * u * facing, hc + 22 * u, 7 * u, 8 * u, "#5a1e28", 2 * u);
  if (sweat) p.ell(cx + 58 * u * (facing || 1), hc - 24 * u, 5 * u, 8.5 * u, "#8cd4ff", 2.2 * u);
  // spectacles for the judge
  if (O.spectacles) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc + 2 * u, 11 * u, 9 * u, "rgba(210,230,255,0.35)", 2 * u);
  p.rot = null;

  // ---- hand-held props (drawn after head so poles never clip behind the face) ----
  const [rx0, ry0] = arms[1].pts[2], [lx0, ly0] = arms[0].pts[2];
  if (clipboard) {
    p.poly(rrect(rx0 - 22 * u, ry0 - 30 * u, rx0 + 22 * u, ry0 + 34 * u, 4 * u), "#7a5232", 2.6 * u);
    p.poly(rrect(rx0 - 17 * u, ry0 - 24 * u, rx0 + 17 * u, ry0 + 28 * u, 2 * u), "#f3efe6", 1.6 * u);
    p.band([[rx0 - 10 * u, ry0 - 34 * u], [rx0 + 10 * u, ry0 - 34 * u]], "#33353a", 7 * u, 1.2 * u);
    for (let i = 0; i < 3; i++) p.band([[rx0 - 12 * u, ry0 - 10 * u + i * 11 * u], [rx0 + 12 * u, ry0 - 10 * u + i * 11 * u]], "#8a8a90", 2 * u, 0);
  }
  if (roller) {
    // roller pole from hand up to the wall, roller sleeve wet with brown paint
    const tx = rx0 + 30 * u, ty = ry0 - 135 * u - roller * 22 * u;
    p.stroke([[rx0, ry0], [tx, ty]], 3.4 * u, "#8a6a4a");
    p.poly(rrect(tx - 26 * u, ty - 15 * u, tx + 26 * u, ty + 15 * u, 7 * u), "#6b3f1d", 2.6 * u);
    p.band([[tx - 22 * u, ty - 6 * u], [tx + 22 * u, ty - 6 * u]], "rgba(255,220,180,.3)", 4 * u, 0);
  }
  if (bucket) {
    const bx = lx0 + 8 * u, by = ly0 + 20 * u;
    p.poly([[bx - 24 * u, by], [bx + 24 * u, by], [bx + 18 * u, by + 44 * u], [bx - 18 * u, by + 44 * u]], "#8c8c90", 2.6 * u);
    p.ell(bx, by, 24 * u, 7 * u, "#3a1b0b", 2.2 * u);
    p.arc(bx, by, 22 * u, 24 * u, 180, 360, 2.6 * u, INK);
  }
  if (jar) {
    const jx = rx0 + 4 * u, jy = ry0 - 6 * u;
    p.poly(rrect(jx - 14 * u, jy - 22 * u, jx + 14 * u, jy + 16 * u, 5 * u), "rgba(210,235,255,0.65)", 2.4 * u);
    p.poly(rrect(jx - 11 * u, jy - 4 * u, jx + 11 * u, jy + 13 * u, 3 * u), "#3a1b0b", 1.6 * u);
    p.band([[jx - 14 * u, jy - 22 * u], [jx + 14 * u, jy - 22 * u]], "#9a9a90", 6 * u, 1.2 * u);
  }
  if (cane) {
    const cx1 = rx0 + 10 * u, cy1 = sole - 6 * u;
    p.stroke(curve([rx0, ry0], [rx0 + 14 * u, ry0 + 40 * u], [cx1, cy1]), 3.6 * u, "#5a3a22");
    p.dot(rx0, ry0, 5.5 * u, "#5a3a22");
  }
  if (gavel) {
    // gavel: handle from the hand, head rotated by gavel (radians)
    const g = p.g; g.save(); g.translate(rx0, ry0); g.rotate(gavel);
    p.stroke([[0, 0], [0, -70 * u]], 4.2 * u, "#5a3a22");
    p.poly(rrect(-26 * u, -92 * u, 26 * u, -52 * u, 8 * u), "#8a5a32", 2.6 * u);
    g.restore();
  }
};

// ---------------- 2D effects ----------------
/** flat brown puddle (lay flat with a.flat) */
export const fxPuddle = (p, k = 1) => {
  p.ell(300, 500, 230 * k, 150 * k, "#3a1b0b", 10);
  p.ell(260, 470, 70 * k, 26 * k, "rgba(255,210,160,.22)", 0);
  p.ell(370, 545, 50 * k, 18 * k, "#2a1208", 0);
};
/** falling molasses drop; t 0..1 */
export const fxMolDrop = (p, t) => {
  const y = 300 + t * 300;
  p.ell(300, y, 26, 34 + t * 22, "#3a1b0b", 8);
  p.ell(300, y - 40, 10, 26 + t * 16, "#3a1b0b", 0);
  p.ell(292, y - 8, 6, 10, "rgba(255,220,180,.35)", 0);
};
/** brown splash burst; t 0..1 */
export const fxMolSplash = (p, t) => {
  t = cl(t); const a = Math.sin(t * Math.PI);
  // upward spray: droplets rise then fall along a fan, plus a base surge
  for (let i = 0; i < 9; i++) {
    const u = i / 8, ang = -Math.PI * (0.2 + 0.6 * u), rr = (60 + 300 * t) * (0.7 + 0.3 * ((i * 7) % 3) / 2);
    const dx = Math.cos(ang) * rr * 1.3, dy = -Math.sin(ang) * rr + 320 * t * t;
    p.ell(300 + dx, 600 + dy, 20 + 10 * a, 28 + 14 * a, "#3a1b0b", 7);
  }
  p.ell(300, 640, 170 + 90 * t, 40 + 20 * t, "#3a1b0b", 9);
  p.ell(300, 620, 110 + 60 * t, 18 + 10 * t, "rgba(255,210,160,.25)", 0);
};
/** scent swirls rising to the right of a nose; t 0..1 loop */
export const fxSniff = (p, t) => {
  const g = p.g; g.save(); g.globalAlpha = Math.sin(cl(t) * Math.PI);
  for (let i = 0; i < 3; i++) {
    const x0 = 330 + i * 36, y0 = 470 - i * 20, pts = [];
    for (let k = 0; k <= 10; k++) { const v = k / 10; pts.push([x0 + v * 50 + Math.sin(v * 6 + i) * 10, y0 - v * 90 - t * 60]); }
    p.stroke(pts, 9, "#cfd8e3"); p.stroke(pts, 4, "#ffffff");
  }
  g.restore();
};
/** red balloon centred at (300,440); k = inflate scale */
export const fxBalloon = (p, k = 1, col = "#c8352b") => {
  const cx = 300, cy = 440, r = 150 * k, ry = 185 * k;
  p.ell(cx, cy, r, ry, col, 11);
  p.ell(cx - r * 0.35, cy - ry * 0.4, r * 0.22, ry * 0.26, "rgba(255,255,255,.45)", 0);
  p.poly([[cx - 14, cy + ry - 2], [cx + 14, cy + ry - 2], [cx, cy + ry + 22]], col, 6);
  const pts = []; for (let i = 0; i <= 12; i++) { const v = i / 12; pts.push([cx + Math.sin(v * 5) * 18 * (1 - v), cy + ry + 22 + v * 300]); }
  p.stroke(pts, 5, "#4a3a3a");
};
/** balloon pop: burst star + shards; t 0..1 */
export const fxPop = (p, t) => {
  t = cl(t); const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - t);
  for (let i = 0; i < 12; i++) { const ang = i / 12 * Math.PI * 2, r0 = 60 + 240 * t, r1 = r0 + 70 + 60 * t; p.stroke([[300 + Math.cos(ang) * r0, 440 + Math.sin(ang) * r0], [300 + Math.cos(ang) * r1, 440 + Math.sin(ang) * r1]], 14, "#c8352b"); }
  for (let i = 0; i < 8; i++) { const ang = (i + 0.5) / 8 * Math.PI * 2, r = 110 + 230 * t, x = 300 + Math.cos(ang) * r, y = 440 + Math.sin(ang) * r + 120 * t * t; p.poly([[x - 16, y], [x, y - 22], [x + 16, y + 4], [x - 2, y + 18]], "#c8352b", 5); }
  g.restore();
};
/** growing jagged crack; t 0..1 (decal on the steel plate) */
export const fxCrack = (p, t) => {
  const c = [[300, 120], [270, 230], [325, 330], [262, 450], [318, 560], [282, 650], [310, 780], [280, 900]];
  const n = Math.max(2, Math.round(c.length * cl(t)));
  p.stroke(c.slice(0, n), 12, "#241726"); p.stroke(c.slice(0, n), 5, "#0e0e10");
  for (let i = 1; i < n - 1; i += 2) { const [x, y] = c[i]; p.stroke([[x, y], [x + 42, y + 36]], 6, "#241726"); p.stroke([[x, y], [x + 42, y + 36]], 2.5, "#0e0e10"); }
};
/** riveted steel plate with a crack (courtroom evidence); crack 0..1 */
export const fxPlate = (p, crack = 1) => {
  const x0 = 130, y0 = 260, x1 = 470, y1 = 700;
  p.poly(rrect(x0, y0, x1, y1, 10), "#7c7c7c", 10);
  p.poly(rrect(x0 + 10, y0 + 10, x1 - 10, y1 - 10, 8), "#9c9c9c", 0);
  p.band([[x0 + 20, y0 + 10], [x1 - 20, y0 + 10]], "rgba(255,255,255,.3)", 8, 0);
  for (let y = y0 + 40; y < y1; y += 60) for (const x of [x0 + 26, x1 - 26]) { p.dot(x, y, 9, "#2a2522"); p.dot(x - 3, y - 3, 3, "rgba(255,255,255,.5)"); }
  const c = [[300, y0 + 20], [280, y0 + 120], [320, y0 + 200], [270, y0 + 300], [310, y0 + 380], [290, y0 + 420]];
  const n = Math.max(2, Math.round(c.length * cl(crack)));
  p.stroke(c.slice(0, n), 9, "#241726"); p.stroke(c.slice(0, n), 4, "#1a1a1a");
};
/** bronze memorial plaque on a stone post (text drawn non-mirrored) */
export const fxPlaque = (p) => {
  p.poly(rrect(80, 700, 520, 1000, 14), "#8f8a80", 10);
  p.poly(rrect(100, 460, 500, 740, 16), "#8a6a3a", 10);
  p.poly(rrect(112, 472, 488, 728, 12), "#a8843f", 0);
  p.band([[120, 486], [480, 486]], "rgba(255,240,200,.35)", 6, 0);
  const g = p.g; g.fillStyle = "#2a1c0e"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 34px DejaVu Sans, Arial"; g.fillText("JANUARY 15, 1919", 300, 540);
  g.font = "bold 40px DejaVu Sans, Arial"; g.fillText("MOLASSES FLOOD", 300, 600);
  g.font = "22px DejaVu Sans, Arial"; g.fillText("IN MEMORY OF THE 21 LIVES LOST", 300, 658);
  for (const [x, y] of [[126, 488], [474, 488], [126, 712], [474, 712]]) p.dot(x, y, 6, "#5a4020");
};
/** floating bowler hat (lay flat) */
export const fxHat = (p) => { p.ell(300, 500, 110, 34, "#2a2622", 9); p.ell(300, 470, 84, 58, "#2a2622", 9); p.band([[230, 486], [370, 486]], "#15120f", 10, 0); };
/** chimney smoke puff rising; t 0..1 */
export const fxSmoke = (p, t) => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - t) * 0.85;
  for (let i = 0; i < 4; i++) { const r = 50 + i * 36 + t * 110, x = 300 + Math.sin(i * 1.7 + t * 3) * 40 + i * 26 * t, y = 700 - i * 70 - t * 260; p.ell(x, y, r, r * 0.8, "#e9e9ea", 10); }
  g.restore();
};
/** dust / debris puff (flat-with-outline), k 0..1 */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxSweatDrop = (p) => p.ell(300, 500, 32, 52, "#9fd4ff", 9);
