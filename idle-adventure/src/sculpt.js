// The colossus and the headland as mathematical sculptures: solid(p) is negative inside, positive outside.
// The models are made from this (tools/bake.mjs), and the hero finds every hold and foothold on it, so the two can never disagree.
import { clamp, lerp, smooth } from './shapes.js';
const { sqrt, abs, sin, cos, min, max, floor, hypot, exp, PI } = Math;
export const SCALE = 2; // sculpture units to world units

// ---- noise
const hash = (x, y, z) => { let h = x * 374761393 + y * 668265263 + z * 2147483647 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, z) { const i = floor(x), j = floor(y), k = floor(z); let a = x - i, b = y - j, c = z - k; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); c *= c * (3 - 2 * c); const h = (u, v, w) => hash(i + u, j + v, k + w);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), a), lerp(h(0, 1, 0), h(1, 1, 0), a), b), lerp(lerp(h(0, 0, 1), h(1, 0, 1), a), lerp(h(0, 1, 1), h(1, 1, 1), a), b), c) * 2 - 1; }
export const fbm = (x, y, z, n = 3) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 5; a *= .5; } return s; };

// ---- building blocks. Points are plain numbers for speed.
const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const carve = (a, b, k) => -join(-a, b, k); // a without b
// bone from a to b, thick ra at a and rb at b
const bone = (x, y, z, a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(ra, rb, t); };
const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hypot(a, b, d), g = hypot(a / r[0], b / r[1], d / r[2]); return g < 1e-6 ? -min(...r) : k * (k - 1) / g; };
// a frame turned by yaw, pitch, roll around c
const frame = (c, yaw = 0, pitch = 0, roll = 0) => { const a = cos(yaw), b = sin(yaw), d = cos(pitch), e = sin(pitch), f = cos(roll), g = sin(roll); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; let u = a * x - b * z, w = b * x + a * z, v = d * y + e * w; w = -e * y + d * w; return [f * u + g * v, -g * u + f * v, w]; }; };
const chain = (x, y, z, pts, rs, k) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) d = join(d, bone(x, y, z, pts[i], pts[i + 1], rs[i], rs[i + 1]), k); return d; };

// ---- the god. x to the viewer's right, y up, z towards the viewer; about 10 units tall on one knee
export const J = {
  hipA: [-.15, 3.55, .45], kneeA: [-1.95, 4.35, 2.15], ankleA: [-1.85, .62, 2.2], toeA: [-2.35, .2, 3.45], // the leg in front
  hipB: [1.35, 3.45, .1], kneeB: [1.75, .78, 1.05], ankleB: [2.75, .62, -1.75], toeB: [3.0, .3, -2.75],   // the knee on the ground
  waist: [.62, 4.6, .1], chest: [.5, 6.45, .15], neck: [.32, 7.85, .15], head: [.1, 9.0, .45],
  shoulderA: [-1.2, 7.25, .45], elbowA: [-2.7, 6.0, 1.6], wristA: [-3.75, 5.95, 3.35], tipA: [-4.35, 5.8, 4.65], // the arm that points
  shoulderB: [1.98, 7.3, -.1], elbowB: [3.62, 7.75, .15], wristB: [3.5, 9.75, .5], fistB: [3.45, 10.35, .6],    // the arm that holds the bolt
};
const face = frame(J.head, -.62, .1, .06), side = frame(J.chest, -.12, 0, .04);

// a point of the head (right, up, forward) in sculpture units
export function headPoint(u, v, w) { const a = cos(-.62), b = sin(-.62), d = cos(.1), e = sin(.1), f = cos(.06), g = sin(.06), U = f * u - g * v, W = g * u + f * v, y = d * W - e * w, q = e * W + d * w; return [J.head[0] + a * U + b * q, J.head[1] + y, J.head[2] - b * U + a * q]; }
function legA(x, y, z) {
  if (x > 1.6 || y > 6) return 9;
  let d = bone(x, y, z, J.hipA, J.kneeA, 1.02, .66);
  d = join(d, egg(x, y, z, [-1.2, 4.35, 1.35], [.95, .75, 1.0]), .35);
  d = join(d, bone(x, y, z, [-1.95, 4.1, 2.1], J.ankleA, .6, .34), .3);
  d = join(d, egg(x, y, z, [-1.78, 2.75, 1.85], [.6, 1.05, .62]), .3);         // calf
  d = join(d, egg(x, y, z, [-1.98, 4.42, 2.55], [.46, .5, .3]), .2);           // kneecap
  d = join(d, bone(x, y, z, [-2.0, 3.7, 2.62], [-1.95, 1.2, 2.5], .16, .1), .3); // shin
  d = join(d, foot(x, y, z, J.ankleA, J.toeA), .22);
  return d;
}
function foot(x, y, z, a, t) {
  const dx = t[0] - a[0], dz = t[2] - a[2], l = hypot(dx, dz), ux = dx / l, uz = dz / l, f = (x - a[0]) * ux + (z - a[2]) * uz, s = (x - a[0]) * uz - (z - a[2]) * ux, v = y - t[1] + .2;
  if (f < -2 || f > 4 || abs(s) > 2 || v > 2) return 1.2;
  let d = bone(f, v, s, [-.22, .3, 0], [.95, .3, 0], .33, .34); d = join(d, bone(f, v, s, [.05, .7, 0], [1.0, .35, 0], .3, .24), .3); d = join(d, egg(f, v, s, [-.35, .26, 0], [.3, .28, .27]), .15);
  for (let i = 0; i < 5; i++) { const q = [-.44, -.14, .1, .32, .52][i], L = [1.62, 1.6, 1.5, 1.38, 1.24][i], r = [.2, .13, .125, .115, .11][i]; d = join(d, join(bone(f, v, s, [.85, .3, q * .72], [L - .16, .2, q], r * .8, r * .86), egg(f, v, s, [L, .16, q * 1.04], [r * 1.25, r * 1.1, r * 1.02]), .03), .025); }
  return max(d, -v);
}
function legB(x, y, z) {
  if (x < -.6 || y > 5.4) return 9;
  let d = bone(x, y, z, J.hipB, J.kneeB, .98, .64); d = join(d, bone(x, y, z, J.kneeB, J.ankleB, .56, .32), .28); d = join(d, egg(x, y, z, [2.1, .95, 0], [.62, .62, .95]), .3); d = join(d, egg(x, y, z, [1.72, .72, 1.42], [.45, .5, .32]), .2);
  d = join(d, bone(x, y, z, J.ankleB, J.toeB, .3, .22), .2); d = join(d, bone(x, y, z, J.toeB, [3.05, .75, -3.0], .3, .16), .15); return d;
}
function torso(x, y, z) {
  if (y < 2.4) return 9;
  let d = join(egg(x, y, z, [.62, 3.75, .1], [1.5, 1.05, 1.0]), egg(x, y, z, [.62, 4.95, .1], [1.18, 1.25, .84]), .5);
  d = join(d, egg(x, y, z, [.5, 6.5, .1], [1.62, 1.35, 1.0]), .55); d = join(d, bone(x, y, z, [-.95, 7.25, .2], [1.8, 7.3, -.05], .5, .52), .5);
  const [u, v, w] = side(x, y, z);
  d = join(d, bone(u, v, w, [-1.05, 1.0, -.1], [-.2, 1.35, -.15], .4, .26), .3); d = join(d, bone(u, v, w, [1.05, 1.0, -.1], [.2, 1.35, -.15], .4, .26), .3); // back to the neck
  for (const s of [-1, 1]) {
    d = join(d, egg(u, v, w, [s * .66, .32, .72], [.74, .52, .36]), .12);              // chest
    d = join(d, bone(u, v, w, [s * 1.32, .3, .05], [s * .98, -1.5, .15], .34, .26), .35); // flank
    for (let i = 0; i < 4; i++) d = join(d, egg(u, v, w, [s * .27, -.42 - i * .42, .84 - i * .03], [.29, .23, .17]), .07); // stomach
    for (let i = 0; i < 3; i++) d = join(d, egg(u, v, w, [s * (.98 - i * .04), -.28 - i * .32, .55], [.34, .13, .22]), .08); // ribs
  }
  d = join(d, bone(x, y, z, [.38, 7.5, .1], [.18, 8.45, .3], .52, .46), .3); // neck
  return d;
}
function armA(x, y, z) {
  if (x > .6 || y < 4 || y > 9) return 9;
  let d = egg(x, y, z, [-1.32, 7.12, .5], [.68, .66, .64]); d = join(d, bone(x, y, z, J.shoulderA, J.elbowA, .5, .36), .3); d = join(d, egg(x, y, z, [-1.95, 6.75, 1.08], [.5, .44, .52]), .25);
  d = join(d, bone(x, y, z, J.elbowA, J.wristA, .39, .24), .2); d = join(d, egg(x, y, z, [-2.98, 6.02, 2.05], [.4, .37, .58]), .2);
  // hand, palm down, fingers spread
  const [a, b] = [J.wristA, J.tipA], L = hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, f = (x - a[0]) * ux + (z - a[2]) * uz, s = (x - a[0]) * uz - (z - a[2]) * ux, v = y - a[1];
  d = join(d, egg(f, v, s, [.42, -.02, 0], [.52, .2, .4]), .15);
  const F = [[-.3, -.42, 1.18], [-.11, -.14, 1.42], [.1, .13, 1.4], [.29, .4, 1.2]]; for (const [s0, s1, l] of F) { const m = [.7 + (l - .7) * .52, .05, lerp(s0, s1, .6)]; d = join(d, bone(f, v, s, [.7, .03, s0], m, .125, .11), .06); d = join(d, bone(f, v, s, m, [l, -.05 - .06 * (l < 1.3), s1], .11, .085), .04); }
  d = join(d, bone(f, v, s, [.15, -.05, -.36], [.55, -.12, -.72], .14, .11), .1); d = join(d, bone(f, v, s, [.55, -.12, -.72], [.85, -.1, -.74], .11, .085), .04);
  return d;
}
function armB(x, y, z) {
  if (x < 1 || y < 5.6) return 9;
  let d = egg(x, y, z, [2.1, 7.2, -.08], [.7, .68, .66]); d = join(d, bone(x, y, z, J.shoulderB, J.elbowB, .52, .38), .3); d = join(d, egg(x, y, z, [2.95, 7.68, .1], [.56, .46, .46]), .22);
  d = join(d, bone(x, y, z, J.elbowB, J.wristB, .42, .25), .16); d = join(d, egg(x, y, z, [3.6, 8.4, .28], [.42, .62, .42]), .2);
  // the fist round the bolt: q goes along the shaft, p across it, away from the wrist when negative
  if (y < 9.2) return d; const at = (q, p, f) => [3.45 + .717 * q + .697 * p, 10.24 + .697 * q - .717 * p, .6 + f], rod = (a, b, r0, r1) => bone(x, y, z, a, b, r0, r1); let h = egg(x, y, z, at(0, .04, .02), [.38, .38, .32]);
  for (let i = 0; i < 4; i++) { const q = (i - 1.5) * .25, r = i === 0 ? .118 : .13, A = at(q, -.26, -.08), B = at(q, -.34, .24), C = at(q, -.1, .47), D = at(q * .94, .16, .42); h = join(h, join(join(rod(A, B, r, r), rod(B, C, r, r), .16), rod(C, D, r, r * .9), .16), .03); }
  { const A = at(-.3, .4, .06), B = at(-.12, .4, .36), C = at(.2, .3, .5); h = join(h, join(rod(A, B, .16, .14), rod(B, C, .14, .11), .04), .03); }
  return join(d, h, .14);
}
const head = (x, y, z) => { if (y < 7) return 9; const [d, m] = headOf(x, y, z); return join(d, m, .035); };
// skin and hair of the head, one by one
function headOf(x, y, z) {
  const [u, v, w] = face(x, y, z); let d = egg(u, v, w, [0, .28, -.06], [.72, .82, .82]); d = join(d, egg(u, v, w, [0, -.18, .22], [.52, .62, .52]), .25);
  d = join(d, bone(u, v, w, [-.36, .27, .66], [.36, .27, .66], .13, .13), .1);                // brow
  d = carve(d, egg(u, v, w, [-.25, .09, .76], [.19, .12, .17]), .07); d = carve(d, egg(u, v, w, [.25, .09, .76], [.19, .12, .17]), .07); d = join(d, egg(u, v, w, [-.25, .08, .62], [.12, .08, .1]), .03); d = join(d, egg(u, v, w, [.25, .08, .62], [.12, .08, .1]), .03);
  d = join(d, bone(u, v, w, [0, .24, .72], [0, -.13, .93], .075, .11), .06); d = join(d, egg(u, v, w, [-.36, -.12, .56], [.17, .13, .16]), .12); d = join(d, egg(u, v, w, [.36, -.12, .56], [.17, .13, .16]), .12); // nose, cheeks
  // beard and hair: masses cut by curling grooves
  const curl = (q, a) => (q > .3 ? 0 : a) * (abs(sin(u * 9 + sin(v * 8 + w * 3) * 1.3)) * 1.1 + abs(sin(v * 8 + sin(u * 9 + w * 6) * 1.5)) * .8 - 1.1);
  let b = egg(u, v, w, [0, -.68, .42], [.52, .62, .42]); b = join(b, bone(u, v, w, [-.52, -.1, .16], [-.28, -.72, .36], .2, .27), .15); b = join(b, bone(u, v, w, [.52, -.1, .16], [.28, -.72, .36], .2, .27), .15); b = join(b, bone(u, v, w, [-.26, -.27, .78], [0, -.2, .86], .07, .1), .06); b = join(b, bone(u, v, w, [.26, -.27, .78], [0, -.2, .86], .07, .1), .06); b = carve(b, bone(u, v, w, [-.15, -.33, .9], [.15, -.33, .9], .035, .035), .05);
  let h = egg(u, v, w, [0, .55, -.14], [.86, .72, .9]); h = join(h, egg(u, v, w, [0, .05, -.52], [.84, .95, .56]), .2); for (const s of [-1, 1]) h = join(h, bone(u, v, w, [s * .72, .4, .1], [s * .76, -.62, -.1], .22, .25), .15); h = max(h, -(egg(u, v, w, [0, .12, 1.0], [.62, .52, .55])));
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.7; h = join(h, egg(u, v, w, [sin(a) * .66, .66 - abs(a) * .1, cos(a) * .66 - .02], [.17, .15, .16]), .06); }
  return [d, join(b + curl(b, .055), h + curl(h, .06), .04)];
}
// Cloth: a swag round the hips, a fall between the legs, and a fold over the pointing arm
const folds = (a, b, n, depth) => depth * (abs(sin(a * n + sin(b * 1.7) * .9)) - .5 + .25 * sin(a * n * 2.3 + b * 2));
function robe(x, y, z) {
  if (y > 6.2 || y < .1) return 9; const lx = x - .62, lz = z - .1, a = Math.atan2(lx, lz), sag = y - 3.7 + .42 * lx - .22 * lz;
  let d = egg(x, y, z, [.62, 3.72 - .42 * lx * .6, .12], [1.74, .92, 1.28]) + folds(sag, a * 1.5, 7.5, .1);
  d = join(d, bone(x, y, z, J.hipA, [-1.35, 4.2, 1.62], 1.16, .84) + folds(x * .6 + z * .9 + y * .3, y, 6.5, .1), .22);                 // over the thigh
  d = join(d, bone(x, y, z, J.hipB, [1.72, 1.55, .9], 1.12, .78) + folds(sag * .8 + a * .8, y, 6, .1), .22);
  d = join(d, bone(x, y, z, [-.2, 3.3, 1.35], [.35, 1.0, .95], .5, .62) + folds(x * 1.1 + z * .3, y * .5, 7.5, .11), .25);                // falls between the legs
  const belt = chain(x, y, z, [[2.05, 4.75, .35], [1.1, 4.5, 1.05], [.1, 4.55, 1.12], [-.55, 4.7, .75]], [.26, .3, .28, .24], .15) + folds(y * 1.4 + x * .4, x, 6, .07); return join(d, belt, .14);
}
function shawl(x, y, z) {
  if (y < 1.6) return 9;
  let d = chain(x, y, z, [[1.55, 7.95, -.25], [1.3, 7.75, .55], [1.28, 6.9, .92]], [.4, .36, .26], .2) + folds(x * 1.7, y, 6, .07);                                  // on the shoulder
  if (x < .5) { let a = chain(x, y, z, [[-2.18, 6.8, 1.15], [-2.62, 6.32, 1.72], [-2.42, 5.7, 1.3]], [.42, .46, .34], .2) + folds(x + z, y, 6.5, .08);                  // over the arm
    a = join(a, chain(x, y, z, [[-2.62, 6.1, 1.62], [-2.68, 4.9, 1.42], [-2.66, 3.75, 1.36]], [.36, .34, .4], .2) + folds(x * 1.6 + z * 1.2, y * .4, 7, .09), .2);
    a = join(a, chain(x, y, z, [[-2.42, 6.2, 1.2], [-1.75, 5.35, .55], [-.75, 4.95, .2]], [.32, .34, .36], .2) + folds(y * 1.3 + x * .6, x, 6, .08), .2); d = min(d, a); }
  return d;
}
// Which parts stand at each building stage, and how high the work has come
export const STAGES = [
  { id: 'foot', tier: 1, top: 1.35, parts: 'A' }, { id: 'shin', tier: 3, top: 3.1, parts: 'A', cut: (x, y, z) => x > -1.3 && z < 1.76 ? 2.3 : 9 }, { id: 'knee', tier: 5, top: 5.6, parts: 'AB', cut: x => x > -.75 ? 2.3 : 9 },
  { id: 'lap', tier: 8, top: 4.75, parts: 'ABTR' }, { id: 'waist', tier: 10, top: 5.75, parts: 'ABTR' }, { id: 'chest', tier: 12, top: 7.3, parts: 'ABTRC' },
  { id: 'arm', tier: 15, top: 8.0, parts: 'ABTRCS' }, { id: 'head', tier: 18, top: 20, parts: 'ABTRCSH' }, { id: 'whole', tier: 20, top: 20, parts: 'ABTRCSHD' },
];
export function god(x, y, z, stage) {
  const P = stage.parts; let d = legA(x, y, z);
  if (P.includes('B')) d = join(d, legB(x, y, z), .15); if (P.includes('T')) d = join(d, torso(x, y, z), .3); if (P.includes('R')) d = join(d, robe(x, y, z), .05);
  if (P.includes('C')) { const s = egg(x, y, z, [2.1, 7.2, -.08], [.7, .68, .66]); d = join(d, s, .3); } if (P.includes('S')) { d = join(d, armA(x, y, z), .25); d = join(d, shawl(x, y, z), .05); } if (P.includes('D')) d = join(d, armB(x, y, z), .25); if (P.includes('H')) d = join(d, head(x, y, z), .08);
  const top = min(stage.top, stage.cut ? stage.cut(x, y, z) : 99); if (top < 15) { const t = y - top - .22 * noise(x * 1.6, 2, z * 1.6) - .1 * floor(noise(x * 3, 5, z * 3) * 2); d = max(d, t); }
  // age: pits and chips
  if (abs(d) < .3) d += .018 * fbm(x * 3.1, y * 3.1, z * 3.1, 3) + .02 * max(0, noise(x * 2.2 + 9, y * 2.2, z * 2.2) - .45);
  return d;
}

// what a spot of the surface is: how deep in the cloth (0 at its hem), how deep in hair or beard, and whether this stage brought it
export function kind(x, y, z, stage) {
  const P = stage.parts; let cloth = 9, skin = legA(x, y, z), hair = 0; if (P.includes('R')) cloth = robe(x, y, z); if (P.includes('S')) { cloth = min(cloth, shawl(x, y, z)); skin = min(skin, armA(x, y, z)); }
  if (P.includes('B')) skin = min(skin, legB(x, y, z)); if (P.includes('T')) skin = min(skin, torso(x, y, z)); if (P.includes('D')) skin = min(skin, armB(x, y, z)); if (P.includes('H') && y > 7) { const [d, m] = headOf(x, y, z); if (d < skin) hair = clamp(.5 + (d - m) * 9); }
  const i = STAGES.indexOf(stage), old = i ? god(x, y, z, STAGES[i - 1]) : 1; return [old > .035 ? 1 : 0, clamp((skin - cloth) / .32), hair]; }

// The way up the mountain, in world units. The rock is cut to fit it and the hero walks on it: stairs in front, a ledge back to the left,
// a ladder, a second ledge to the right, and stairs round the corner to the statue's feet
export const FOOT = -14.8, LEDGES = [-9.8, -4.9], STAIRS = [[[-6.4, FOOT, 21], [-4.6, FOOT + .2, 20.2], [0, -12.2, 19.7], [4.2, -9.9, 18.7], [5.6, -9.8, 16.6]], [[8.2, -4.9, 12.4], [9.3, -4.7, 11.6], [9.7, -2.9, 8.4], [8.8, -.9, 5.2], [7, 0, 3.6], [5, 0, 3.9]]];
export const LADDER = { x: -6.9, z: 11.5, n: [-.55, .835], y0: LEDGES[0], y1: LEDGES[1] };
export const LYING = [9.2, FOOT + 1.85, 18.6]; // where his head lies in the grass until it is raised
export const PATHS = [{ y: LEDGES[0], p: [[5.6, 16.6], [3, 15.7], [-1, 15.4], [-5, 14.8], [-7.6, 12.8]] }, { y: LEDGES[1], p: [[-6.1, 10.3], [-2, 11.8], [3, 12.1], [6, 12.1], [8.2, 12.2]] }];
// the guards live in the mountain: a cave behind each ledge, with a bend, so that nobody sees them appear
export const CAVES = [{ y: LEDGES[0], z: 14, h: 3.1, w: 1.45, p: [[-2.2, 9], [1.5, 9.3], [1.5, 15.4]] }, { y: LEDGES[1], z: 10.5, h: 3.75, w: 1.6, p: [[-3.7, 5], [-1, 5.4], [-1, 11.8]] }];
const nearLine = (P, x, z) => { let best = 1e9, y = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n = a.length - 1, dx = b[0] - a[0], dz = b[n] - a[n], t = clamp(((x - a[0]) * dx + (z - a[n]) * dz) / (dx * dx + dz * dz)), d = hypot(x - a[0] - dx * t, z - a[n] - dz * t); if (d < best) { best = d; y = lerp(a[1], b[1], t); } } return [best, y]; };
export function onStairs(x, z) { const a = nearLine(STAIRS[0], x, z), b = nearLine(STAIRS[1], x, z); return a[0] < b[0] ? a : b; }
// how far from the nearest ledge path
export const onLedge = (x, z) => min(...PATHS.map(q => nearLine(q.p, x, z)[0]));
// ---- the mountain, asked for in half units like the god: flat on top around y = 0, two ledges in front, sheer faces between them
export const LOW = FOOT / SCALE; // height of the path below
const CRAGS = [[-14.8, 5.4, 2, -6.2], [-13, -2.4, 2.2, -3.2], [-14.2, 9.6, 1.8, -10.6], [11.9, 12.6, 1.5, -11.4], [-9.4, -8.6, 2.2, 3.4], [-6.2, -10.6, 2, 1.8], [8.8, -8.8, 2.2, 4.4], [7, -10.2, 2.4, 2.6], [10.4, 13.4, 1.5, -8.6], [-11.4, 16.4, 1.6, -12.2], [2.6, -9.8, 3, -.9], [8.6, -6, 2.4, -1.6]]; // broken pillars of rock that keep it from looking like a cake
const crag = ([cx, cz, r, top], X, Y, Z, n) => { const o = hypot(X - cx, Z - cz); if (o > r + 6 || Y > top + 4) return 3; const a = Math.atan2(Z - cz, X - cx), s = Math.PI / 3, q = (a + cx) / s, face = .93 / Math.cos((q - floor(q) - .5) * s), lean = noise(cx, 3, cz); return max((o / face - r * (1 + min(.34, .06 * (top - Y)))) / SCALE + n * .35, (Y - top + .34 * ((X - cx) * lean + (Z - cz) * .8)) / SCALE + n * .3); };
const FACET = Math.PI / 11, FLAT = Math.cos(FACET / 2) * 1.004;
export function cliff(x, y, z) {
  const X = x * SCALE, Y = y * SCALE, Z = z * SCALE; if (y > .4) { let d = y - .12; for (const c of CRAGS) if (c[3] > 0) d = min(d, crag(c, X, Y, Z, fbm(x * .35, y * .5, z * .35, 3))); return d; } const wide = hypot(X, Z - 3); if (wide > 26) return (wide - 23) / SCALE;
  const n = fbm(x * .35, y * .5, z * .35, 3), step = .098 * floor(y / .9 + n * 1.5), block = abs(noise(floor(x * .8 + n), floor(y * 1.1), floor(z * .8 - n))) * .28 - .12, swell = 1.5 * fbm(x * .19 + 7, y * .13, z * .19 + 3, 2), rough = n * .3 + swell * .35 * smooth(-.2, -1.6, y), ring = (cx, cz, rx, rz, k) => { const u = (X - cx) / rx, v = (Z - cz) / rz, a = Math.atan2(v, u) / FACET + .5 * noise(7, Y * .02, cx), i = floor(a), t = (a - i - .5) * FACET, tall = Y / 2.7 + 1.7 * noise(i * 3.1, 8, cx), l = floor(tall), up = tall - l; return (hypot(u, v) * Math.cos(t) / FLAT - 1) * k + .62 * noise(i * 5.3, l * 3.7, cx) + .5 * noise(i * 2.3 + 40, 6, cx) * (t / FACET) - .18 * (up - .5) + rough; }, slab = (() => { const a = Math.atan2(Z - 1, X) / .36, i = floor(a), t = a - i - .5, tall = Y / 2.45 + noise(i * 3.7, 5, 1), l = floor(tall); return .34 * noise(i * 4.1, l * 5.3, 2) + .42 * noise(i * 2.9, 3, 7) * t - .02 - .14 * (tall - l - .5); })(); /* big flat faces, column by column, each with a set-back shelf */
  let d = max(ring(.2, .6, 9.2, 9.8, 4.4), y + .02 - .06 * n * smooth(1.5, 4, hypot(x + .2, z - .8)) - min(0, 1.3 * noise(x * .55, 2, z * .55) + .12) * smooth(3.7, 4.7, hypot(x + .2, z - .6)));
  for (let i = 0; i < 2; i++) { const { y: h, p } = PATHS[i], f = nearLine(p, X, Z)[0], lump = .1 * (n + .4 * noise(x * 1.3, 4, z * 1.3)) * smooth(1.2, 2.4, f) + min(.16, 1.5 * noise(x * .62, 9 + i * 5, z * .62) - .1) * smooth(1.5, 3, f), side = i ? ring(0, 1.4, 11.6, 12, 5.6) : ring(X > 0 ? 0 : 0, 2, X > 0 ? 12.4 : 14.2, 15.8, 6.6); d = min(d, max(min(side, (f - 1.95) / SCALE + slab), (Y - h) / SCALE - lump)); }
  for (const c of CRAGS) d = min(d, crag(c, X, Y, Z, n));
  const crack = max(0, .1 - abs(noise(x * .55 + 3, y * .16, z * .55))) * 3; d += crack * smooth(-.1, -.5, y) * 0 * (abs(Y - LEDGES[0] + .5) < 1 || abs(Y - LEDGES[1] + .5) < 1 ? 0 : 1);
  for (const { y: h, p } of PATHS) if (Y > h - .4 && Y < h + 4) { const f = nearLine(p, X, Z)[0]; d = max(d, -max(f - 1.45, h - Y, Y - h - 3.6) / SCALE); } // room for the hero on the ledges
  for (const { y: h, h: up, w, p } of CAVES) if (Y > h - 1 && Y < h + up + 1) { const f = nearLine(p, X, Z)[0]; if (f < w + 1) d = max(d, -max(f - w * (1 - .3 * smooth(.45, 1, (Y - h) / up)), h - Y, Y - h - up) / SCALE); }
  for (const P of STAIRS) { const [f, h] = nearLine(P, X, Z); if (f < 5) { d = min(d, max(f - 1.62 + slab * 1.1, Y - h + .14) / SCALE); const y0 = P[0][1], y1 = P.at(-1)[1], bed = .14 * min(smooth(.15, .4, h - y0), smooth(.05, .3, y1 - h)); /* room for the slabs, but none where the way is still level */ d = max(d, -max(f - 1.5, h - bed - Y) / SCALE); } }
  { const { x: a, z: b, n: [p, q], y0, y1 } = LADDER, v = (X - a) * p + (Z - b) * q, u = abs((X - a) * q - (Z - b) * p); if (u < 5 && abs(v) < 5) { d = min(d, max(u - 1.5, abs(v + 1) - 1, Y - y1) / SCALE); d = max(d, -max(u - 1.25, -v, v - 2.2, y0 - Y, Y - y1 - 3.4) / SCALE); } } // a flat face behind the ladder
  return max(d, LOW - 1.6 - y);
}
// where feet have trodden the grass away on the mountain: 0 in the middle of the way, 1 in the grass
export const trodden = (x, y, z) => { const X = x * SCALE, Y = y * SCALE, Z = z * SCALE; let f = 9; for (const { y: h, p } of PATHS) if (abs(Y - h) < 1) f = min(f, nearLine(p, X, Z)[0]); for (const P of STAIRS) { const [a, h] = nearLine(P, X, Z); if (abs(Y - h) < 1) f = min(f, a - .3); } if (abs(Y) < 1) f = min(f, nearLine([[5, 0, 3.9], [2.6, 0, 6.2], [-1.2, 0, 6.4]], X, Z)[0]); return clamp((f + .35 * noise(X * .9, 3, Z * .9)) / 1.9); };
export const solid = (x, y, z, stage) => min(god(x, y, z, stage), cliff(x, y, z));

// ---- the same sculpture for the hero, in world units
export function touch(stage) {
  const f = (x, y, z) => solid(x / SCALE, y / SCALE, z / SCALE, stage) * SCALE, e = .04;
  const normal = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  return { f, normal,
    // nearest point on the surface
    snap(p) { let [x, y, z] = p; for (let i = 0; i < 12; i++) { const d = f(x, y, z); if (abs(d) < .004) break; const n = normal(x, y, z), k = clamp(d, -.6, .6) * .8; x -= n[0] * k; y -= n[1] * k; z -= n[2] * k; } return [x, y, z]; },
    // height of the surface under a point
    under(x, y, z) { for (let i = 0; i < 90; i++) { const d = f(x, y, z); if (d < .006) return y; y -= max(.006, d * .7); if (y < FOOT - 1.5) break; } return -99; } };
}
