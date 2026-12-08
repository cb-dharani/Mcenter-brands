// riso.js — a risograph print, simulated. Spot inks on cream stock: each ink is a coverage layer,
// screened (grain-touch or halftone), mottled, mis-registered, multiplied onto paper.
// API: F (fill w/ knockout + inked outline), O (overprint), S (hand line), hatch, glow, vgrad, txt, knockText, print().
const W = 1080, H = 1920, TAU = Math.PI * 2;
const out = document.getElementById('out'), octx = out.getContext('2d');
window.RISO = true;

// ---------- inks ----------
const INKS = {
  K: { rgb: [38, 40, 58],   reg: [0, 0],   screen: 'grain', pitch: 0 },   // riso black (blue-black)
  B: { rgb: [52, 88, 178],  reg: [3, -2],  screen: 'dot',   pitch: 7, ang: 0.26 },  // medium blue
  R: { rgb: [234, 94, 62],  reg: [-2, 2],  screen: 'grain', pitch: 0 },   // bright red / coral
  Y: { rgb: [247, 186, 58], reg: [2, 3],   screen: 'grain', pitch: 0 },   // sunflower
  T: { rgb: [40, 150, 140], reg: [-3, -1], screen: 'grain', pitch: 0 },   // teal
};
const KEYS = Object.keys(INKS);
const PAPER = [243, 233, 212];
const layer = {};
for (const k of KEYS) { const c = document.createElement('canvas'); c.width = W; c.height = H; layer[k] = c.getContext('2d', { willReadFrequently: true }); }

// ---------- seeded noise ----------
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const hash1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash1(i) * (1 - u) + hash1(i + 1) * u) * 2 - 1; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a));
const eOut = k => 1 - Math.pow(1 - clamp(k), 3);
const eIO = k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const eBack = (k, s = 1.8) => { k = clamp(k) - 1; return 1 + (s + 1) * k * k * k + s * k * k; };

// ---------- screens (precomputed once: a print's plates don't change) ----------
const N = W * H;
const THR = {}, MOT = new Float32Array(N), PAPERTEX = new Float32Array(N);
function buildScreens() {
  const r = mulberry32(1851);
  // grain threshold: 2px clumps of white noise, lightly smoothed, so tints print as stipple
  const g = new Float32Array((W / 2 + 2) * (H / 2 + 2)); for (let i = 0; i < g.length; i++) g[i] = r();
  const gw = W / 2 + 2;
  for (const k of KEYS) {
    const t = new Float32Array(N), ink = INKS[k], off = Math.floor(r() * 997);
    if (ink.screen === 'dot') {
      const p = ink.pitch, ca = Math.cos(ink.ang), sa = Math.sin(ink.ang);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = (x * ca + y * sa) / p, v = (-x * sa + y * ca) / p;
        const fu = u - Math.floor(u) - .5, fv = v - Math.floor(v) - .5;
        t[y * W + x] = clamp(Math.PI * (fu * fu + fv * fv) * 1.02);
      }
    } else {
      const ox = r() * 400, oy = r() * 400;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const ign = (52.9829189 * ((.06711056 * (x + ox) + .00583715 * (y + oy)) % 1)) % 1;
        const cl = g[(((y >> 1) * gw + (x >> 1)) + off) % g.length];
        t[y * W + x] = ign * .82 + cl * .18;
      }
    }
    THR[k] = t;
  }
  // mottle (uneven ink lay-down) and paper fibre
  const lo = (x, y, s, seed) => { const xi = Math.floor(x / s), yi = Math.floor(y / s), fx = x / s - xi, fy = y / s - yi;
    const h = (a, b) => hash1(a * 57.13 + b * 131.7 + seed); const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    MOT[i] = lo(x, y, 46, 3) * .55 + lo(x, y, 13, 9) * .3 + lo(x, y, 4, 17) * .15;
    PAPERTEX[i] = .965 + lo(x, y * .25, 3, 23) * .035 + (r() < .004 ? -.05 : 0);
  }
}

// ---------- the print: screen, mottle, register, multiply ----------
const OUTIMG = octx.createImageData(W, H);
function print() {
  const data = {};
  for (const k of KEYS) data[k] = layer[k].getImageData(0, 0, W, H).data;
  const o = OUTIMG.data;
  for (let i = 0; i < N; i++) { o[i * 4] = PAPER[0] * PAPERTEX[i]; o[i * 4 + 1] = PAPER[1] * PAPERTEX[i]; o[i * 4 + 2] = PAPER[2] * PAPERTEX[i]; o[i * 4 + 3] = 255; }
  for (const k of KEYS) {
    const ink = INKS[k], d = data[k], thr = THR[k], [dx, dy] = ink.reg;
    const fr = 1 - ink.rgb[0] / 255, fg = 1 - ink.rgb[1] / 255, fb = 1 - ink.rgb[2] / 255;
    for (let y = 0; y < H; y++) {
      const sy = y - dy; if (sy < 0 || sy >= H) continue;
      for (let x = 0; x < W; x++) {
        const sx = x - dx; if (sx < 0 || sx >= W) continue;
        const a = d[(sy * W + sx) * 4 + 3]; if (a === 0) continue;
        const i = y * W + x, c = a / 255;
        let cov;
        if (c > .93) cov = 1;
        else { const t = thr[i], e = .07; cov = clamp((c - t + e) / (2 * e)); }
        if (cov === 0) continue;
        cov *= 1 - .2 * MOT[i];
        const j = i * 4;
        o[j] *= 1 - cov * fr; o[j + 1] *= 1 - cov * fg; o[j + 2] *= 1 - cov * fb;
      }
    }
  }
  octx.putImageData(OUTIMG, 0, 0);
}

// ---------- geometry ----------
function catmull(P, closed = true, step = 5) {
  const out = [], n = P.length, g = i => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    const steps = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let s = 0; s < steps; s++) { const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
  }
  if (!closed) out.push(P[n - 1]);
  return out;
}
function densify(P, closed = true, step = 5) { const out = []; const n = P.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P[i], b = P[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(d / step)); for (let s = 0; s < k; s++) out.push([lerp(a[0], b[0], s / k), lerp(a[1], b[1], s / k)]); } if (!closed) out.push(P[n - 1]); return out; }
function wob(P, seed, amp = 1.3, closed = true) {          // the hand: a stable wobble along the normal
  const d = densify(P, closed, 4), n = d.length, s = (typeof seed === 'string' ? hashStr(seed) : seed) % 9973;
  return d.map((p, i) => { const a = d[(i - 1 + n) % n], b = d[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    const w = noise1(s + i * .09) * amp + noise1(s * 3 + i * .5) * amp * .35; return [p[0] - ty / l * w, p[1] + tx / l * w]; });
}
function ell(cx, cy, rx, ry, n = 40, rot = 0) { const p = []; for (let i = 0; i < n; i++) { const a = TAU * i / n, x = rx * Math.cos(a), y = ry * Math.sin(a); p.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } return p; }
function rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function rrect(x, y, w, h, r) { const p = []; for (const [cx, cy, a0] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
function capsule(a, b, ra, rb, n = 10) {                   // tapered limb segment
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx), p = [];
  for (let i = 0; i <= n; i++) { const t = ang - Math.PI / 2 + Math.PI * i / n; p.push([b[0] + Math.cos(t) * rb, b[1] + Math.sin(t) * rb]); }
  for (let i = 0; i <= n; i++) { const t = ang + Math.PI / 2 + Math.PI * i / n; p.push([a[0] + Math.cos(t) * ra, a[1] + Math.sin(t) * ra]); }
  return p;
}
const path = (P, closed = true) => { const p = new Path2D(); P.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (closed) p.closePath(); return p; };
const mid = (a, b, k = .5) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

// ---------- printing ops ----------
let XF = [1, 0, 0, 1, 0, 0];
function place(s, ax, ay, tx, ty, fn) { const prev = XF; XF = [s, 0, 0, s, tx - ax * s, ty - ay * s]; fn(); XF = prev; }
function each(fn) { for (const k of KEYS) { const c = layer[k]; c.save(); c.setTransform(...XF); fn(c, k); c.restore(); } }
// fill a shape: knock every ink out under it, then lay this shape's inks
function F(P, inks = {}, o = {}) {
  const p = P instanceof Path2D ? P : path(o.smooth ? catmull(P) : P);
  each((c, k) => { c.globalCompositeOperation = 'destination-out'; c.fill(p); c.globalCompositeOperation = 'source-over'; if (inks[k]) { c.fillStyle = `rgba(0,0,0,${inks[k]})`; c.fill(p); } });
  if (o.line !== false && !(P instanceof Path2D)) S(o.smooth ? catmull(P) : P, o.lw || 3, o.seed || hashStr(JSON.stringify(P[0]) + P.length), 'K', 1, true, o.amp);
}
// overprint without knockout (glows, shadows, tints)
function O(P, ink, tint, o = {}) { const p = P instanceof Path2D ? P : path(o.smooth ? catmull(P) : P); const c = layer[ink]; c.save(); c.setTransform(...XF); c.fillStyle = `rgba(0,0,0,${tint})`; c.fill(p); c.restore(); }
// hand-drawn line in one ink
function S(P, w, seed, ink = 'K', tint = 1, closed = false, amp = 1.3) {
  const q = wob(P, seed, amp, closed), c = layer[ink]; c.save(); c.setTransform(...XF);
  c.lineWidth = w * (ink === 'K' && w >= 2.4 ? 1.22 : 1); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = `rgba(0,0,0,${tint})`; c.stroke(path(q, closed)); c.restore();
}
function hatch(P, ink, ang, gap, w, tint, box = [-200, -200, W + 400, H + 400]) {
  const p = P instanceof Path2D ? P : path(P); const c = layer[ink]; c.save(); c.setTransform(...XF); c.clip(p);
  c.strokeStyle = `rgba(0,0,0,${tint})`; c.lineWidth = w; c.beginPath();
  const ca = Math.cos(ang), sa = Math.sin(ang), L = 3000;
  for (let d = -L; d < L; d += gap) { const cx = 540 + -sa * d, cy = 960 + ca * d; c.moveTo(cx - ca * L, cy - sa * L); c.lineTo(cx + ca * L, cy + sa * L); }
  c.stroke(); c.restore();
}
function glow(cx, cy, r, ink, tint, clipP = null) { const c = layer[ink]; c.save(); c.setTransform(...XF); if (clipP) c.clip(clipP instanceof Path2D ? clipP : path(clipP));
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(0,0,0,${tint})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(cx - r, cy - r, 2 * r, 2 * r); c.restore(); }
function vgrad(P, ink, y0, y1, a0, a1) { const c = layer[ink]; c.save(); c.setTransform(...XF); c.clip(path(P)); const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, `rgba(0,0,0,${a1})`); c.fillStyle = g; c.fillRect(-500, -500, W + 1000, H + 1000); c.restore(); }
function txt(str, x, y, size, ink, tint = 1, o = {}) { const c = layer[ink]; c.save(); c.setTransform(...XF); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.font = `${o.w || 800} ${size}px JBM`; c.textAlign = o.align || 'left'; c.fillStyle = `rgba(0,0,0,${tint})`; c.letterSpacing = o.ls || '0px'; c.fillText(str, 0, 0); c.restore(); }
function knockText(str, x, y, size, o = {}) { each(c => { c.translate(x, y); if (o.rot) c.rotate(o.rot); c.font = `${o.w || 700} ${size}px JBM`; c.textAlign = o.align || 'left'; c.letterSpacing = o.ls || '0px'; c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fillText(str, 0, 0); }); }

