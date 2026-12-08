// puppet.js — 2.5D people for the riso print.
// A person is a skeleton in metres (seat origin, x = their right, y = up, z = forward). Bodies are lofted
// cross-sections and capsules, heads are ellipsoids with features living ON the surface, so a turn of the
// head foreshortens and occludes correctly. Everything is projected through one camera, depth-sorted per
// part, and printed with riso.js (F / O / S / hatch).

// ---------- camera ----------
const CAM = { pos: [0, 1.55, 0], look: .1, f: 1000, cx: 540, cy: 760 };
function toCam(p) { const x = p[0] - CAM.pos[0], y = p[1] - CAM.pos[1], z = p[2] - CAM.pos[2], c = Math.cos(CAM.look), s = Math.sin(CAM.look); return [x, y * c + z * s, -y * s + z * c]; }
function P3(p) { const q = toCam(p), z = Math.max(.05, q[2]); return [CAM.cx + CAM.f * q[0] / z, CAM.cy - CAM.f * q[1] / z, z]; }
const pxr = (r, z) => r * CAM.f / z;

// ---------- vectors ----------
const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)] };
const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const rotZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
const facing = (n, p) => v3.dot(n, v3.sub(CAM.pos, p)) > 0;

// ---------- 2D hull ----------
function hull(pts) {
  if (pts.length < 3) return pts;
  const P = pts.map(p => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const avgZ = ps => ps.reduce((s, p) => s + p[2], 0) / ps.length;

// ---------- a person ----------
// cfg: skin, hair, hairInk, top {inks, kind}, pants, shoes, extras
// pose: pos, hip, chest, lean, head {yaw, pitch, roll}, armL/armR {el, wr, hand, handTurn}, face {mouth, shape, eyes, brows}, standing
function person(cfg, pose, name, t = 0, only = 'all') {
  const parts = [];
  const pos = pose.pos;
  const hipF = p => v3.add(pos, rotY(p, pose.hip));
  // torso frame: yaw blends hip → chest with height, lean pivots at the pelvis
  const torsoF = (p, kOverride) => {
    const k = kOverride ?? clamp(p[1] / .55);
    let q = [p[0], p[1] - .05, p[2]]; q = rotX(q, (pose.lean || 0) * k); q = [q[0], q[1] + .05, q[2]];
    return v3.add(pos, rotY(q, lerp(pose.hip, pose.chest, k)));
  };
  const chestF = p => torsoF(p, 1);
  const top = cfg.top, bulk = top.bulk || 0;
  // ---- legs (seated unless standing)
  if (!pose.standing) for (const sd of [-1, 1]) {
    const hp = hipF([sd * .09, .08, .02]), kn = hipF([sd * .1 + (pose.knees || 0) * sd, .1, .44]), an = hipF([sd * .1, -.37, .5]), to = hipF([sd * .1, -.43, .62]);
    const H = P3(hp), K = P3(kn), A = P3(an), T = P3(to);
    const pants = cfg.pants;
    parts.push({ leg: 1, z: (H[2] + K[2]) / 2, fn: () => F(capsule(H, K, pxr(.075 + bulk * .2, H[2]), pxr(.06, K[2])), pants, { seed: name + 'th' + sd }) });
    parts.push({ leg: 1, z: (K[2] + A[2]) / 2 + .001, fn: () => F(capsule(K, A, pxr(.055, K[2]), pxr(.045, A[2])), pants, { seed: name + 'sh' + sd }) });
    parts.push({ leg: 1, z: (A[2] + T[2]) / 2 + .002, fn: () => F(capsule(A, T, pxr(.045, A[2]), pxr(.04, T[2])), cfg.shoes, { seed: name + 'ft' + sd }) });
  }
  // ---- torso: lofted cross-sections → silhouette hull
  const secs = [[.04, .17, .12], [.18, .15, .105], [.3, .145, .1], [.44, .17, .11], [.55, .195, .1], [.6, .16, .085], [.655, .065, .055]];
  const tpts = [], front = [];
  for (const [y, rx, rz] of secs) for (let i = 0; i < 18; i++) { const a = TAU * i / 18, p = torsoF([Math.cos(a) * (rx + bulk), y, Math.sin(a) * (rz + bulk * .8)]); tpts.push(P3(p)); }
  const TP = hull(tpts), tz = avgZ(tpts);
  const chestN = v3.sub(chestF([0, .45, 1]), chestF([0, .45, 0]));
  const frontVis = facing(chestN, chestF([0, .45, .1]));
  parts.push({ z: tz, fn: () => {
    if (cfg.top.kind === 'kurta') { const lap = []; for (const sd of [-1, 1]) for (const zz of [0, .2, .38]) lap.push(P3(hipF([sd * .17, .1, zz]))); for (let i = 0; i < 12; i++) { const a = TAU * i / 12; lap.push(P3(torsoF([Math.cos(a) * .17, .04, Math.sin(a) * .12]))); } F(hull(lap), top.inks, { seed: name + 'lap' }); }
    F(TP, top.inks, { seed: name + 'torso', lw: 3.2 });
    // form shading: the half turned away from the TV/tube light
    const sh = []; for (const [y, rx, rz] of secs.slice(0, 6)) for (let i = 0; i < 18; i++) { const a = TAU * i / 18, n = [Math.cos(a), 0, Math.sin(a)], p = torsoF([n[0] * (rx + bulk), y, n[2] * (rz + bulk)]); const nw = v3.norm(v3.sub(p, torsoF([0, y, 0]))); if (v3.dot(nw, LIGHT) < -.05) sh.push(P3(p)); }
    if (sh.length > 2) hatchClip(hull(sh), TP, 'B', .55);
    garment(cfg, pose, name, torsoF, chestF, frontVis, TP);
  } });
  // ---- arms
  for (const [sd, A] of [[-1, pose.armL], [1, pose.armR]]) {
    if (!A) continue;
    const sh = chestF([sd * .185, .565, -.005]), el = chestF([A.el[0] * sd, A.el[1], A.el[2]]), wr = chestF([A.wr[0] * sd, A.wr[1], A.wr[2]]);
    const S0 = P3(sh), E = P3(el), Wr = P3(wr);
    const sleeve = top.sleeve ?? 1;           // 1 = full, .5 = to the elbow, .2 = short
    const r = (cfg.armR || .045) + bulk * .5;
    parts.push({ z: (S0[2] + E[2]) / 2 - .002, fn: () => { F(capsule(S0, E, pxr(r + .005, S0[2]), pxr(r - .004, E[2])), sleeve >= .2 ? top.inks : cfg.skin, { seed: name + 'ua' + sd }); if (sleeve < .5) F(capsule(S0, mid(S0, E, sleeve * 2 + .2), pxr(r + .012, S0[2]), pxr(r + .006, E[2])), top.inks, { seed: name + 'cf' + sd }); } });
    parts.push({ z: (E[2] + Wr[2]) / 2 - .003, fn: () => {
      const fullSleeve = sleeve >= 1;
      F(capsule(E, Wr, pxr(r - .004, E[2]), pxr(r - .014, Wr[2])), fullSleeve ? top.inks : cfg.skin, { seed: name + 'fa' + sd });
      if (sleeve >= .5 && sleeve < 1) F(capsule(E, mid(E, Wr, .25), pxr(r + .002, E[2]), pxr(r, E[2])), top.inks, { seed: name + 'rl' + sd });
      hand2(Wr, Math.atan2(Wr[1] - E[1], Wr[0] - E[0]), A.hand || 'relaxed', cfg.skin, name + 'h' + sd, pxr(.1, Wr[2]) / 60, sd * (A.mirror ? -1 : 1), A);
    } });
  }
  // ---- neck + head
  const H = pose.head;
  const neckBase = chestF([0, .62, .0]);
  const hc = v3.add(chestF([0, .74, .02]), rotY(rotX([0, .07, 0], H.pitch || 0), H.yaw));
  const headF = p => v3.add(hc, rotY(rotX(rotZ(p, H.roll || 0), H.pitch || 0), H.yaw));
  const headN = p => v3.norm(rotY(rotX(rotZ(p, H.roll || 0), H.pitch || 0), H.yaw));
  const HC = P3(hc);
  parts.push({ z: HC[2] + .004, fn: () => { const NB = P3(neckBase), NT = P3(headF([0, -.05, -.01])); F(capsule(NB, NT, pxr(.052, NB[2]), pxr(.048, NT[2])), cfg.skin, { seed: name + 'neck' }); hatchClip(capsule(NB, NT, pxr(.05, NB[2]), pxr(.046, NT[2])), null, 'B', .45); } });
  if (cfg.hair === 'long') parts.push({ z: P3(headF([0, -.1, -.09]))[2], fn: () => { const pts = []; for (let i = 0; i < 14; i++) { const a = TAU * i / 14; for (const y of [.06, -.08, -.22, -.32]) pts.push(P3(headF([Math.cos(a) * (.095 + (y < 0 ? .02 : 0)), y, Math.sin(a) * .07 - .045]))); } F(hull(pts), cfg.hairInk, { seed: name + 'hairback', lw: 3 }); } });
  if (cfg.hair === 'bun') parts.push({ z: P3(headF([0, .08, -.12]))[2], fn: () => { const B0 = P3(headF([0, .085, -.118])); F(ell(B0[0], B0[1], pxr(.05, B0[2]), pxr(.044, B0[2]), 24), cfg.hairInk, { seed: name + 'bun', lw: 3 }); const Sc = P3(headF([0, .07, -.088])); S(ell(Sc[0], Sc[1], pxr(.034, Sc[2]), pxr(.012, Sc[2]), 16), 4, name + 'scr', 'R', 1, true); } });
  parts.push({ z: HC[2], fn: () => head(cfg, pose, name, headF, headN, t) });
  parts.sort((a, b) => b.z - a.z);
  for (const p of parts) if (only === 'all' || (only === 'legs') === !!p.leg) p.fn();
}

// hatch a polygon in blue, optionally clipped to another
function hatchClip(P, clipP, ink = 'B', tint = .5, gap = 6) {
  const c = layer[ink]; c.save(); c.setTransform(...XF);
  if (clipP) c.clip(path(clipP)); c.clip(path(P));
  c.strokeStyle = `rgba(0,0,0,${tint})`; c.lineWidth = 1.7; c.beginPath();
  const b = P.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  for (let d = b[0] - (b[3] - b[1]); d < b[2] + 10; d += gap) { c.moveTo(d, b[3]); c.lineTo(d + (b[3] - b[1]), b[1]); }
  c.stroke(); c.restore();
}
let LIGHT = v3.norm([.25, .55, 1]);

// ---------- head ----------
const HR = [.078, .112, .098];
function headPt(lat, lon, s = 1) {          // ellipsoid surface, narrowed toward the chin
  const cy = Math.sin(lat), cr = Math.cos(lat);
  const narrow = lat < 0 ? 1 - .3 * Math.pow(-cy, 1.6) : 1;
  return [Math.sin(lon) * cr * HR[0] * s * narrow, cy * HR[1] * s, Math.cos(lon) * cr * HR[2] * s * (lat < 0 ? 1 - .12 * Math.pow(-cy, 2) : 1)];
}
function head(cfg, pose, name, headF, headN, t) {
  const fc = pose.face || {};
  const pts = [], vis = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j < 20; j++) { const lat = -Math.PI / 2 + Math.PI * i / 10, lon = TAU * j / 20, p = headPt(lat, lon); pts.push(P3(headF(p))); }
  for (const p of [[0, -.112, .06], [.05, -.085, .03], [-.05, -.085, .03], [0, -.016, .118], [0, .02, .104]]) pts.push(P3(headF(p)));
  const HP = hull(pts);
  const seen = (p) => facing(headN([p[0] / HR[0] ** 2, p[1] / HR[1] ** 2, p[2] / HR[2] ** 2]), headF(p));
  // ears
  for (const sd of [-1, 1]) { const ep = [sd * .077, -.005, -.006]; if (facing(headN([sd, 0, -.1]), headF(ep))) { const E = P3(headF(ep)), E2 = P3(headF([sd * .08, -.005, -.03])); F(ell(E[0], E[1], Math.max(pxr(.012, E[2]), Math.abs(E2[0] - E[0]) * 1.4), pxr(.03, E[2]), 16), cfg.skin, { seed: name + 'ear' + sd, lw: 2.6 }); if (cfg.earrings) { const J = P3(headF([sd * .077, -.04, -.004])); F(ell(J[0], J[1] + pxr(.012, J[2]), pxr(.009, J[2]), pxr(.013, J[2]), 12), { Y: 1, R: .25 }, { lw: 1.8, seed: name + 'jh' + sd }); } } }
  F(HP, cfg.skin, { seed: name + 'head', lw: 3.2 });
  // shading: the side away from the light
  const sh = []; for (let i = 0; i <= 10; i++) for (let j = 0; j < 20; j++) { const lat = -Math.PI / 2 + Math.PI * i / 10, lon = TAU * j / 20, p = headPt(lat, lon); if (v3.dot(headN([p[0] / HR[0] ** 2, p[1] / HR[1] ** 2, p[2] / HR[2] ** 2]), LIGHT) < -.02) sh.push(P3(headF(p))); }
  if (sh.length > 2) hatchClip(hull(sh), HP, 'B', .55, 5.5);
  // blush + stubble
  for (const sd of [-1, 1]) { const cp = [sd * .045, -.03, .075]; if (seen(cp)) { const C = P3(headF(cp)); O(ell(C[0], C[1], pxr(.018, C[2]), pxr(.011, C[2]), 14), 'R', .3); } }
  if (cfg.stubble) { const sp = []; for (let i = 0; i <= 4; i++) for (let j = 0; j < 20; j++) { const lat = -Math.PI / 2 + .9 * i / 4, lon = TAU * j / 20, p = headPt(lat, lon, 1.0); if (Math.cos(lon) > -.1 && seen(p)) sp.push(P3(headF(p))); } if (sp.length > 2) { const hp2 = hull(sp); const c = layer.B; c.save(); c.setTransform(...XF); c.clip(path(HP)); c.fillStyle = `rgba(0,0,0,${cfg.stubble})`; c.fill(path(hp2)); c.restore(); } }
  // eyes, brows
  const blink = fc.blink || 0;
  for (const sd of [-1, 1]) {
    const e = [sd * .032, .012, .087]; if (!seen(e)) continue;
    const L = P3(headF([sd * .032 - .014, .012, .086])), R = P3(headF([sd * .032 + .014, .013, .086])), C = P3(headF(e));
    const w = Math.hypot(R[0] - L[0], R[1] - L[1]) / 2, ang = Math.atan2(R[1] - L[1], R[0] - L[0]);
    const open = (fc.eyes === 'closed' ? 0 : fc.eyes === 'squint' ? .45 : fc.eyes === 'wide' ? 1.25 : 1) * (1 - blink);
    if (open < .15) S([L, mid(L, R, .5).map((v, i) => i ? v + pxr(.004, C[2]) : v), R], 3, name + 'ec' + sd);
    else { F(ell(C[0], C[1], Math.max(1.5, w * .8), pxr(.0085, C[2]) * open, 16, ang), { K: 1 }, { line: false }); const hl = pxr(.0028, C[2]); F(ell(C[0] - w * .25, C[1] - pxr(.003, C[2]), hl, hl, 8), {}, { line: false }); }
    const by = .042 + (fc.brows || 0) * .01, inner = sd * .016, outer = sd * .05;
    const bi = [inner, by - (fc.brows < 0 ? fc.brows * .006 : 0) + (fc.brows > 0 ? .004 : 0), .093], bo = [outer, by + (fc.brows < 0 ? .004 : 0), .08];
    const bm = [(bi[0] + bo[0]) / 2, (bi[1] + bo[1]) / 2 + .004, (bi[2] + bo[2]) / 2 + .006];
    if (seen(bo) || seen(bi)) S([P3(headF(bi)), P3(headF(bm)), P3(headF(bo))], pxr(.0075, C[2]), name + 'br' + sd);
  }
  if (cfg.glasses) { const lens = []; for (const sd of [-1, 1]) { const e = [sd * .033, .012, .095]; if (!seen([sd * .033, .012, .087])) continue; const q = [[-.02, -.015], [.02, -.015], [.02, .015], [-.02, .015]].map(([dx, dy]) => P3(headF([e[0] + dx, e[1] + dy, e[2] + (sd * dx > 0 ? -.006 : 0)]))); lens.push(q); }
    lens.forEach((q, i) => { O(q, 'B', .14); S(catmull(q, true, 3), 3.2, name + 'gl' + i, 'K', 1, true, .5); });
    if (lens.length === 2) S([P3(headF([-.013, .018, .098])), P3(headF([.013, .018, .098]))], 3, name + 'gb');
    for (const sd of [-1, 1]) if (facing(headN([sd, 0, 0]), headF([sd * .077, .01, 0]))) S([P3(headF([sd * .052, .018, .09])), P3(headF([sd * .08, .012, .0])), P3(headF([sd * .078, -.004, -.03]))], 3, name + 'arm' + sd); }
  // nose
  const nb = [0, .018, .1], nt = [0, -.017, .118], nbase = [0, -.03, .104];
  if (seen([0, -.01, .098])) { const yawSide = v3.dot(headN([1, 0, 0]), v3.norm(v3.sub(CAM.pos, headF(nt)))) > 0 ? 1 : -1;
    S([P3(headF([yawSide * .006, .014, .101])), P3(headF(nt)), P3(headF([-yawSide * .012, -.032, .1]))], 3, name + 'nose');
    const ns = P3(headF([yawSide * .016, -.03, .095])); O(ell(ns[0], ns[1], pxr(.004, ns[2]), pxr(.003, ns[2]), 8), 'K', .8); }
  // moustache
  if (cfg.moustache && seen([0, -.042, .1])) { const m = [[-.032, -.05, .086], [-.012, -.038, .104], [.012, -.038, .104], [.032, -.05, .086], [.012, -.046, .102], [-.012, -.046, .102]].map(p => P3(headF(p))); F(catmull(m), { K: .9 }, { lw: 2, seed: name + 'mo' }); }
  // mouth: corners + an open lower lip
  if (seen([0, -.055, .095])) {
    const open = clamp(fc.mouth || 0), shape = fc.shape || 'talk', wide = shape === 'laugh' ? 1.3 : shape === 'shout' ? 1.05 : shape === 'smile' ? 1.15 : .9;
    const cl = [-.024 * wide, -.056 + (shape === 'smile' || shape === 'laugh' ? .004 : 0), .088], cr = [.024 * wide, cl[1], .088];
    const ut = [0, -.052, .101], lb = [0, -.06 - open * .03, .097 - open * .008];
    if (open < .08) { const sm = shape === 'smile' ? .006 : shape === 'smirk' ? .003 : 0; S([P3(headF(cl)), P3(headF([0, -.058 - sm * .5, .099])), P3(headF([cr[0], cr[1] + (shape === 'smirk' ? .008 : 0), cr[2]]))], pxr(.006, P3(hcOf(headF))[2]), name + 'mline'); }
    else {
      const M = [cl, [-.012 * wide, -.05, .099], ut, [.012 * wide, -.05, .099], cr, [.014 * wide, lb[1] + .004, lb[2]], lb, [-.014 * wide, lb[1] + .004, lb[2]]].map(p => P3(headF(p)));
      const mp = catmull(M, true, 2); F(mp, { K: .95, R: .15 }, { lw: 2.6, seed: name + 'mouth' });
      const TN = P3(headF([0, lb[1] + .006, lb[2] - .004])); const c = layer.R; c.save(); c.setTransform(...XF); c.clip(path(mp)); c.fillStyle = 'rgba(0,0,0,.85)'; c.beginPath(); c.ellipse(TN[0], TN[1], pxr(.016 * wide, TN[2]), pxr(.009, TN[2]), 0, 0, TAU); c.fill(); c.restore();
      if (shape !== 'o') { const T0 = P3(headF([0, -.054, .1])); each(cc => { cc.save(); cc.clip(path(mp)); cc.globalCompositeOperation = 'destination-out'; cc.beginPath(); cc.ellipse(T0[0], T0[1], pxr(.02 * wide, T0[2]), pxr(.0045, T0[2]), 0, 0, TAU); cc.fill(); cc.restore(); }); }
    }
  }
  if (cfg.bindi && seen([0, .03, .098])) { const Bi = P3(headF([0, .032, .099])); F(ell(Bi[0], Bi[1], pxr(.0045, Bi[2]), pxr(.0045, Bi[2]), 10), { R: 1 }, { line: false }); }
  // hair: visible patches of a slightly larger scalp, one hull per region
  hair(cfg, name, headF, headN, HP);
}
const hcOf = headF => headF([0, 0, 0]);
function hairRegion(cfg) {
  const hs = cfg.hair;
  if (hs === 'receding') return [[(p) => p[1] > -.035 && p[1] < .055 && p[0] > .04 && p[2] < .04], [(p) => p[1] > -.035 && p[1] < .055 && p[0] < -.04 && p[2] < .04], [(p) => p[2] < -.03 && p[1] > -.05 && p[1] < .06]];
  if (hs === 'long') return [[(p) => p[1] > .035], [(p) => p[2] < -.02 && p[1] > -.01], [(p) => p[2] < -.04 && p[1] > -.1], [(p) => p[0] > .055 && p[1] > -.1 && p[2] < .05], [(p) => p[0] < -.055 && p[1] > -.1 && p[2] < .05]];
  if (hs === 'bun') return [[(p) => p[1] > .035], [(p) => p[2] < -.02 && p[1] > -.01], [(p) => p[2] < -.045 && p[1] > -.075], [(p) => p[0] > .045 && p[1] > .01 && p[2] < .05], [(p) => p[0] < -.045 && p[1] > .01 && p[2] < .05]];
  if (hs === 'capBack') return [[(p) => p[1] > .03], [(p) => p[2] < -.02 && p[1] > .0], [(p) => p[2] < -.045 && p[1] > -.06]];
  // short hair as overlapping patches, so no hull chord ever cuts across an ear or a cheek
  return [[(p) => p[1] > (p[2] > .05 ? .048 : .03)], [(p) => p[2] < -.02 && p[1] > -.005], [(p) => p[2] < -.045 && p[1] > -.085],
          [(p) => p[0] > .045 && p[1] > .012 && p[2] < .045], [(p) => p[0] < -.045 && p[1] > .012 && p[2] < .045]];
}
function hair(cfg, name, headF, headN, HP) {
  const regs = hairRegion(cfg), ink = cfg.hair === 'capBack' ? cfg.capInk : cfg.hairInk, all = [];
  regs.forEach(([test], ri) => {
    const vis = [];
    for (let i = 0; i <= 14; i++) for (let j = 0; j < 28; j++) {
      const lat = -Math.PI / 2 + Math.PI * i / 14, lon = TAU * j / 28, base = headPt(lat, lon, 1), p = headPt(lat, lon, cfg.hair === 'capBack' ? 1.08 : 1.07);
      if (!test(base)) continue;
      const n = headN([base[0] / HR[0] ** 2, base[1] / HR[1] ** 2, base[2] / HR[2] ** 2]);
      if (!facing(n, headF(p))) continue;
      let q = p;
      if (cfg.hair === 'quiff' && base[1] > .05 && base[2] > -.02) q = [p[0], p[1] + .018 * (base[2] + .02) / .1, p[2]];
      vis.push(P3(headF(q)));
    }
    if (vis.length > 4) { const h = hull(vis); F(h, ink, { line: false }); all.push(...vis); }
  });
  if (all.length > 4) { const outline = hull(all); const c = layer.K; c.save(); c.setTransform(...XF); c.clip(path(HP), 'evenodd'); c.restore(); S(outline, 3, name + 'hairline', 'K', 1, true); }
  if (cfg.hair === 'capBack') { // bill pointing backward + the snap strap
    const bill = [[-.06, .035, -.08], [.06, .035, -.08], [.055, .03, -.17], [-.055, .03, -.17]].map(p => P3(headF(p)));
    if (bill.length) F(bill, cfg.capInk, { seed: name + 'bill', lw: 2.6 });
    const sn = [0, .05, -.105]; if (facing(headN([0, 0, -1]), headF(sn))) { const Sn = P3(headF(sn)); F(ell(Sn[0], Sn[1], pxr(.02, Sn[2]), pxr(.01, Sn[2]), 14), {}, { lw: 2, seed: name + 'snap' }); }
  }
}

// ---------- hands (screen space, scaled to the wrist's depth) ----------
function hand2(c, dir, kind, sk, name, s, side = 1, A = {}) {
  const ca = Math.cos(dir), sa = Math.sin(dir), P = (x, y) => [c[0] + (x * ca - y * sa * side) * s, c[1] + (x * sa + y * ca * side) * s];
  const lw = Math.max(1.6, 2.6 * Math.min(1.3, s));
  const finger = (x0, y0, ang, len, r0, r1, nm) => F(capsule(P(x0, y0), P(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len), r0 * s, r1 * s), sk, { seed: nm, lw });
  if (kind === 'point') { F(catmull([P(0, -12), P(20, -14), P(28, -2), P(24, 12), P(4, 13), P(-3, 0)]), sk, { seed: name, lw }); finger(22, -8, -.06, 32, 6, 5, name + 'i'); S([P(8, -4), P(20, 6)], 1.8 * s, name + 'k'); finger(6, 10, .7, 16, 5.5, 5, name + 't'); }
  else if (kind === 'open') { F(catmull([P(0, -13), P(24, -16), P(32, 0), P(24, 16), P(0, 13)]), sk, { seed: name, lw }); for (let i = 0; i < 4; i++) finger(24, -11 + i * 7, -.35 + i * .23, 26 - Math.abs(i - 1.5) * 3, 5, 4.4, name + i); finger(8, 11, .9, 22, 5.5, 4.8, name + 'th'); }
  else if (kind === 'flat') { F(catmull([P(0, -11), P(40, -13), P(56, -4), P(52, 10), P(4, 12)]), sk, { seed: name, lw }); for (let i = 0; i < 3; i++) S([P(30, -6 + i * 6), P(52, -5 + i * 6)], 1.4 * s, name + i, 'K', .7); }
  else if (kind === 'glass') {
    F(ell(...P(14, 0), 18 * s, 15 * s, 18, dir), sk, { seed: name, lw });
    const g = [P(6, -30), P(26, -30), P(23, 8), P(9, 8)]; const gl = [[c[0] - 11 * s, c[1] - 34 * s], [c[0] + 11 * s, c[1] - 34 * s], [c[0] + 8 * s, c[1] + 4 * s], [c[0] - 8 * s, c[1] + 4 * s]].map(([x, y]) => [x + 14 * s * ca, y + 14 * s * sa]);
    F(gl, { B: .1 }, { seed: name + 'gls', lw: 2 * Math.min(1.2, s) });
    const tea = gl.map(([x, y], i) => i < 2 ? [x + (i ? -1 : 1) * 1.5 * s, y + 12 * s] : [x, y]); F(tea, { Y: .62, R: .5, B: .14 }, { line: false });
    finger(10, 10, .3, 20, 5, 4.5, name + 'gf');
  }
  else if (kind === 'chin') { F(ell(...P(16, 0), 17 * s, 15 * s, 18, dir), sk, { seed: name, lw }); finger(22, -6, -.9, 16, 4.8, 4.3, name + 'cf'); }
  else { // relaxed fist / loose hand
    F(catmull([P(0, -12), P(22, -14), P(30, 0), P(24, 13), P(2, 12)]), sk, { seed: name, lw });
    for (let i = 0; i < 3; i++) S([P(16, -8 + i * 7), P(28, -7 + i * 7)], 1.4 * s, name + 'k' + i, 'K', .75);
  }
}

// ---------- garments ----------
function garment(cfg, pose, name, torsoF, chestF, frontVis, TP) {
  const k = cfg.top.kind, c = layer.B;
  const onFront = (p) => P3(chestF(p));
  if (k === 'check') {
    const lc = layer.B; lc.save(); lc.setTransform(...XF); lc.clip(path(TP)); lc.strokeStyle = 'rgba(0,0,0,.7)';
    const b = TP.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9]), g = Math.max(10, (b[2] - b[0]) / 7);
    lc.lineWidth = g * .22; lc.beginPath(); for (let x = b[0] - g; x < b[2] + g; x += g) { lc.moveTo(x, b[1] - 10); lc.lineTo(x + g * .3, b[3] + 10); } for (let y = b[1]; y < b[3] + g; y += g) { lc.moveTo(b[0] - 10, y); lc.lineTo(b[2] + 10, y - g * .15); } lc.stroke(); lc.restore();
  }
  if (frontVis) {
    if (k === 'check') { S([onFront([0, .6, .115]), onFront([0, .3, .118]), onFront([0, .06, .13])], 2.2, name + 'plk'); for (let i = 0; i < 4; i++) { const B = onFront([.006, .54 - i * .12, .12]); F(ell(B[0], B[1], 3, 3, 8), {}, { line: false }); }
      for (const sd of [-1, 1]) F([onFront([sd * .06, .64, .02]), onFront([sd * .005, .6, .11]), onFront([sd * .05, .56, .11])], cfg.top.inks, { seed: name + 'col' + sd, lw: 2.2 });
      if (cfg.lanyard) { S([onFront([-.06, .62, .06]), onFront([-.02, .45, .12]), onFront([-.004, .38, .125])], 4, name + 'ly1', 'B'); S([onFront([.06, .62, .06]), onFront([.02, .45, .12]), onFront([.004, .38, .125])], 4, name + 'ly2', 'B');
        const card = [[-.03, .38, .128], [.03, .38, .128], [.03, .3, .13], [-.03, .3, .13]].map(onFront); F(card, {}, { seed: name + 'card', lw: 2.2 }); O(card.map((p, i) => mid(p, card[(i + 2) % 4], i < 2 ? .25 : .25)), 'B', .55); } }
    if (k === 'kurta') { for (let i = 0; i < 16; i++) { const x = (i % 4 - 1.5) * .05, y = .48 - Math.floor(i / 4) * .09; const D = onFront([x, y, .118]); F(ell(D[0], D[1], 3, 3, 8), { Y: 1 }, { line: false }); }
      const nk = [[-.04, .63, .07], [0, .54, .115], [.04, .63, .07]].map(onFront); F(catmull([...nk, onFront([0, .62, .1])]), cfg.skin, { seed: name + 'nk', lw: 2.2 }); }
    if (k === 'hoodie') { S([onFront([-.035, .6, .12]), onFront([-.04, .42, .14])], 3, name + 'ds1'); S([onFront([.035, .6, .12]), onFront([.04, .42, .14])], 3, name + 'ds2');
      F([onFront([-.1, .24, .13]), onFront([.1, .24, .13]), onFront([.12, .1, .14]), onFront([-.12, .1, .14])], cfg.top.inks, { seed: name + 'pk', lw: 2.2 }); }
    if (k === 'tee') { const nk = [[-.06, .64, .05], [0, .59, .1], [.06, .64, .05]].map(onFront); S(catmull(nk, false), 3, name + 'tnk'); }
    if (k === 'vest') { const nk = [[-.07, .64, .04], [0, .5, .11], [.07, .64, .04]].map(onFront); F(catmull([...nk, onFront([0, .64, .08])]), cfg.skin, { seed: name + 'vnk', lw: 2.2 }); }
    if (k === 'denim') { for (const sd of [-1, 1]) { F([onFront([sd * .02, .62, .1]), onFront([sd * .1, .62, .08]), onFront([sd * .04, .5, .12])], cfg.top.inks, { seed: name + 'lap' + sd, lw: 2.2 }); S([onFront([sd * .17, .44, .09]), onFront([sd * .05, .44, .12])], 2.4, name + 'yk' + sd, 'Y', .9); } S([onFront([0, .6, .12]), onFront([0, .05, .13])], 2.4, name + 'zip'); const tee = [[-.04, .62, .1], [.04, .62, .1], [.04, .3, .12], [-.04, .3, .12]].map(onFront); F(tee, {}, { lw: 1.6, seed: name + 'teeU' }); }
  } else {
    if (k === 'hoodie') { const hd = [[-.12, .62, -.04], [.12, .62, -.04], [.1, .5, -.12], [-.1, .5, -.12]].map(p => P3(chestF(p))); F(catmull(hd), cfg.top.inks, { seed: name + 'hood', lw: 2.6 }); }
    if (k === 'denim') { S([P3(chestF([-.17, .44, -.09])), P3(chestF([.17, .44, -.09]))], 2.4, name + 'yb', 'Y', .9); S([P3(chestF([0, .44, -.1])), P3(chestF([0, .05, -.12]))], 2.4, name + 'sb', 'Y', .9); }
  }
  if (k === 'vest' && cfg.gamcha) { const gm = [[-.2, .6, -.02], [-.12, .64, .04], [-.14, .62, .1], [-.15, .2, .12], [-.2, .2, .1]].map(p => P3(chestF(p))); F(catmull(gm), { R: .85 }, { seed: name + 'gm', lw: 2.4 }); }
}
