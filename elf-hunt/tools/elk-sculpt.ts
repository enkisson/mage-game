// Sculpts the Elderhorn as one continuous skin and bakes it to src/elk-skin.json.
// Usage: npx vite-node tools/elk-sculpt.ts [coarseness, 1 = final]
import { writeFileSync } from 'node:fs';
import { zlibSync } from 'three/addons/libs/fflate.module.js';
import { CatmullRomCurve3, Matrix4, Quaternion, Vector3 } from 'three';
import { BONES, BONE_INDEX, BoneName, CROWN, HEAD_DIR, HEAD_SIZE, HEAD_UP, HEART as HEART_UP, J, JAW_REST, KNOTS, PALM, STUMP, TINES, TOES, girth, lift, neckShare, onHead, palmAt, snub, unlift, unsnub, wide as broad } from '../src/elk-rig';
import { clamp, fbm, lerp, noise, rng, smooth } from '../src/math';

const FINE = Number(process.argv[2] ?? 1);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Modelled in low coordinates; the finished skin is lifted onto its long legs at the end. */
const low = (v: Vector3) => V(v.x / broad(unlift(v.y)), unlift(v.y), v.z);
const h = (a: number, u: number, s: number) => { const v = onHead(a, u, s); return v.setY(unlift(v.y)); };
const HEART = low(HEART_UP), JAW = low(J.jaw);
type Mat = 'lip' | 'hide' | 'root' | 'bone' | 'hoof' | 'nose' | 'skin' | 'lock' | 'tongue';
interface Prim {
  kind: 'cone' | 'ell' | 'slab'; /** outline of a blade, in its own plane */ poly?: number[][]; bone: number; mat: Mat; k: number;
  ax: number; ay: number; az: number; bx: number; by: number; bz: number; ra: number; rb: number; l2: number;
  rx: number; ry: number; rz: number; m: number[] | null;
  /** thin along this direction */ flat: number[] | null;
  /** bark or hair relief: depth, width of a ridge, frame and distance along the grain */ amp: number; w: number; U: number[]; W: number[]; A: number[]; s0: number; seed: number;
  /** 0 at the root of a lock of hair, 1 at its tip */ t0: number; t1: number; tone: number; /** parts of one stem join without a bulge */ chain: number;
  lo: number[]; hi: number[]; /** 0 is the body; the logs of the wooden leg are solids of their own, so that they turn and never stretch */ part: number;
}
const prims: Prim[] = [], carve: Prim[] = [], late: Prim[] = [];
let PART = 0;
const blank = (bone: BoneName, mat: Mat, k: number): Prim => ({ part: PART, kind: 'cone', bone: BONE_INDEX[bone], mat, k, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, ra: 0, rb: 0, l2: 1, rx: 1, ry: 1, rz: 1, m: null, flat: null, amp: 0, w: 1, U: [1, 0, 0], W: [0, 0, 1], A: [0, 1, 0], s0: 0, seed: 0, t0: 0, t1: 0, tone: 0, chain: 0, lo: [0, 0, 0], hi: [0, 0, 0] });
function cone(bone: BoneName, a: Vector3, b: Vector3, ra: number, rb: number, k = 0.25, mat: Mat = 'hide', to = prims) {
  const r = Math.max(ra, rb), p = blank(bone, mat, k);
  Object.assign(p, { ax: a.x, ay: a.y, az: a.z, bx: b.x - a.x, by: b.y - a.y, bz: b.z - a.z, ra, rb, l2: Math.max(1e-6, a.distanceToSquared(b)),
    lo: [Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.min(a.z, b.z) - r], hi: [Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r, Math.max(a.z, b.z) + r] });
  const A = V(p.bx, p.by, p.bz).normalize();
  frame(p, A, V(Math.abs(A.x) > 0.8 ? 0 : 1, 0, Math.abs(A.x) > 0.8 ? 1 : 0), 0);
  to.push(p);
  return p;
}
function frame(p: Prim, A: Vector3, u: Vector3, s0: number) {
  const U = u.clone().addScaledVector(A, -u.dot(A)).normalize(), W = new Vector3().crossVectors(A, U);
  p.A = A.toArray(); p.U = U.toArray(); p.W = W.toArray(); p.s0 = s0;
  return U;
}
function ell(bone: BoneName, c: Vector3, rx: number, ry: number, rz: number, k = 0.4, mat: Mat = 'hide', q: Quaternion | null = null, to = prims) {
  const r = q ? Math.max(rx, ry, rz) : 0, p = blank(bone, mat, k);
  Object.assign(p, { kind: 'ell', ax: c.x, ay: c.y, az: c.z, rx, ry, rz, m: q ? new Matrix4().makeRotationFromQuaternion(q).elements.slice() : null, lo: [c.x - (r || rx), c.y - (r || ry), c.z - (r || rz)], hi: [c.x + (r || rx), c.y + (r || ry), c.z + (r || rz)] });
  to.push(p);
  return p;
}
const hash3 = (x: number, y: number, z: number) => { let v = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
function n3(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const l = (p: number, q: number, t: number) => p + (q - p) * t;
  return l(l(l(hash3(i, j, k), hash3(i + 1, j, k), a), l(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), a), b), l(l(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), a), l(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), a), b), c);
}
/** Plates of bark parted by deep creases that run with the grain. */
function relief(p: Prim, x: number, y: number, z: number) {
  const dx = x - p.ax, dy = y - p.ay, dz = z - p.az, s = p.s0 + dx * p.A[0] + dy * p.A[1] + dz * p.A[2];
  let u = dx * p.U[0] + dy * p.U[1] + dz * p.U[2], v = dx * p.W[0] + dy * p.W[1] + dz * p.W[2];
  const w = p.w, o = p.seed * 7.7, bend = (n3(u / w * 0.4 + o, v / w * 0.4, s / w * 0.35) - 0.5) * w * 1.6; u += bend; v -= bend;
  const c = 1 - Math.abs(n3(u / w + o, v / w + 3, s / (w * 8)) * 2 - 1), f = 1 - Math.abs(n3(u / w * 2.3 + 9, v / w * 2.3 + o, s / (w * 2.6)) * 2 - 1);
  return p.amp * (Math.pow(c, 2.2) * 1.25 + Math.pow(f, 3) * 0.22 - 0.4);
}
function dist(p: Prim, x: number, y: number, z: number) {
  let dx = x - p.ax, dy = y - p.ay, dz = z - p.az, d: number, thin = 1;
  if (p.flat) {
    const [fx, fy, fz, fs] = p.flat, n = dx * fx + dy * fy + dz * fz, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    thin = lerp(1, fs, Math.min(1, Math.abs(n) / Math.min(l, 0.6)));
    dx += fx * n * (fs - 1); dy += fy * n * (fs - 1); dz += fz * n * (fs - 1);
  }
  if (p.poly) {
    const u = dx * p.U[0] + dy * p.U[1] + dz * p.U[2], v = dx * p.A[0] + dy * p.A[1] + dz * p.A[2], q = p.poly, bow = (u * u + v * v) * 0.05, n = dx * p.W[0] + dy * p.W[1] + dz * p.W[2] - bow;
    let m = 1e9, sg = 1;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const ex = q[j][0] - q[i][0], ey = q[j][1] - q[i][1], wx = u - q[i][0], wy = v - q[i][1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
      m = Math.min(m, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      const c1 = v >= q[i][1], c2 = v < q[j][1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) sg = -sg;
    }
    const d2 = sg * Math.sqrt(m) - p.ra;
    d = smax(d2, Math.abs(n) - p.rb - 0.09 * clamp(-d2, 0, 0.9), 0.16);
  } else if (p.kind === 'cone') {
    const t = clamp((dx * p.bx + dy * p.by + dz * p.bz) / p.l2, 0, 1);
    dx -= p.bx * t; dy -= p.by * t; dz -= p.bz * t;
    d = Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.ra + (p.rb - p.ra) * t);
  } else {
    if (p.m) { const m = p.m, a = dx * m[0] + dy * m[1] + dz * m[2], b = dx * m[4] + dy * m[5] + dz * m[6], c = dx * m[8] + dy * m[9] + dz * m[10]; dx = a; dy = b; dz = c; }
    const a = dx / p.rx, b = dy / p.ry, c = dz / p.rz, k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-6) return -Math.min(p.rx, p.ry, p.rz);
    const a2 = a / p.rx, b2 = b / p.ry, c2 = c / p.rz;
    d = (k0 * (k0 - 1)) / Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
  }
  if (thin !== 1) d /= thin;
  if (p.amp && d < 0.2 && d > -0.3) d += relief(p, x, y, z);
  return d;
}
const smin = (a: number, b: number, k: number) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k * 0.25; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const spin = (a: number, x = 1, y = 0, z = 0) => new Quaternion().setFromAxisAngle(V(x, y, z).normalize(), a);
const r = rng(23);

// ---- the elk ------------------------------------------------------------------------------------
ell('chest', V(0, 6.95, 2.35), 1.52, 2.25, 2.5, 0.5);
ell('chest', V(-0.05, 8.75, 1.95), 0.85, 1.35, 2.0, 0.8);
ell('chest', V(0, 5.8, 3.95), 1.06, 1.25, 1.2, 0.6);
ell('loin', V(0, 7.25, 0.1), 1.58, 1.74, 2.5, 0.6);
ell('loin', V(0, 7.42, -1.95), 1.42, 1.5, 1.95, 0.6);
ell('pelvis', V(0, 7.6, -3.5), 1.14, 1.2, 1.56, 0.5);
cone('loin', V(0, 8.75, 0.6), V(0, 8.42, -2.4), 0.45, 0.38, 0.6);
cone('pelvis', V(0, 8.44, -2.4), V(0, 8.22, -4.6), 0.34, 0.28, 0.45);
cone('tail', V(0, 8.2, -4.75), V(0, 8.08, -5.35), 0.27, 0.2, 0.22); cone('tail', V(0, 8.08, -5.35), V(0, 7.35, -5.62), 0.2, 0.09, 0.1); // the dock
for (const s of [1, -1]) {
  const L = s > 0 ? 'L' : 'R', B = (n: string) => (n + L) as BoneName, at = (x: number, y: number, z: number) => V(x * s, y, z);
  // shoulder and foreleg
  ell(B('scap'), at(1.08, 7.75, 3.15), 0.56, 1.6, 0.85, 0.4, 'hide', spin(0.42));
  ell(B('scap'), at(1.36, 6.55, 3.8), 0.52, 0.72, 0.62, 0.35);
  if (s < 0) {
  ell(B('hum'), at(1.36, 6.05, 2.95), 0.54, 0.85, 1.0, 0.4, 'hide', spin(-0.5));
  cone(B('rad'), at(1.42, 5.35, 2.68), at(1.38, 3.15, 2.95), 0.6, 0.32, 0.35);
  ell(B('rad'), at(1.5, 4.85, 3.02), 0.33, 0.9, 0.36, 0.16); ell(B('rad'), at(1.4, 4.75, 2.46), 0.28, 0.8, 0.3, 0.14);
  cone(B('rad'), at(1.4, 5.62, 2.12), at(1.4, 5.1, 2.3), 0.26, 0.2, 0.14); // the point of the elbow
  ell(B('can'), at(1.38, 3.16, 3.12), 0.3, 0.3, 0.22, 0.1);
  cone(B('hum'), at(1.38, 5.45, 2.25), at(1.38, 5.0, 2.35), 0.3, 0.16, 0.25);
  ell(B('can'), at(1.38, 3.04, 3.0), 0.31, 0.42, 0.36, 0.2);
  cone(B('can'), at(1.38, 2.9, 2.97), at(1.36, 1.05, 2.87), 0.26, 0.225, 0.16);
  cone(B('can'), at(1.38, 2.8, 2.64), at(1.36, 1.1, 2.55), 0.125, 0.155, 0.05);
  }
  // the point of the hip stands out under the hide, the flank falls hollow before it, and the pin bone ends the croup
  ell('pelvis', at(0.98, 8.52, -2.5), 0.34, 0.3, 0.5, 0.2); cone('pelvis', at(0.98, 8.5, -2.6), at(0.25, 8.72, -3.3), 0.24, 0.2, 0.3);
  ell('pelvis', at(0.52, 7.95, -4.95), 0.3, 0.3, 0.34, 0.24);
  ell('loin', at(1.7, 7.75, -1.7), 0.34, 0.55, 0.42, 0.4, 'hide', null, carve);
  ell('pelvis', at(0.92, 7.5, -3.75), 0.78, 1.2, 1.4, 0.55, 'hide', spin(0.22)); // the great muscle of the croup, over which the thigh slides
  cone('loin', at(1.2, 6.55, -1.35), at(1.32, 6.0, -2.25), 0.34, 0.24, 0.5); cone(B('fem'), at(1.32, 6.0, -2.25), at(1.2, 6.9, -2.3), 0.24, 0.42, 0.45); // the fold of skin from flank to knee
  // the thigh: a broad fan of muscle in front that narrows to the kneecap, and a long strap behind it, with a furrow between
  ell(B('fem'), at(1.1, 6.92, -3.3), 1.12, 1.74, 1.76, 0.42, 'hide', spin(0.3));
  ell(B('fem'), at(1.32, 6.2, -2.72), 0.62, 1.04, 0.8, 0.3, 'hide', spin(-0.32));
  ell(B('fem'), at(1.38, 7.2, -3.3), 0.3, 0.42, 0.36, 0.26); // the head of the thigh bone
  ell(B('tib'), at(1.43, 5.62, -2.2), 0.27, 0.36, 0.27, 0.14); cone(B('tib'), at(1.43, 5.5, -2.2), at(1.4, 5.05, -2.65), 0.17, 0.12, 0.14); // the kneecap and the cord below it
  cone(B('fem'), at(0.72, 7.95, -4.6), at(0.96, 6.75, -4.45), 0.46, 0.58, 0.42); cone(B('fem'), at(0.96, 6.75, -4.45), at(1.12, 5.6, -4.05), 0.58, 0.42, 0.36); cone(B('tib'), at(1.14, 5.95, -4.05), at(1.24, 4.95, -4.3), 0.31, 0.13, 0.24);
  cone(B('fem'), at(1.76, 7.35, -4.1), at(1.7, 5.75, -3.45), 0.1, 0.14, 0.24, 'hide', carve);
  cone(B('fem'), at(1.9, 6.9, -2.75), at(1.86, 5.95, -2.6), 0.07, 0.1, 0.24, 'hide', carve);
  // the shank: full below the knee, drawn in to bone and cord above the heel
  cone(B('tib'), at(1.36, 5.45, -2.85), at(1.23, 4.05, -4.35), 0.8, 0.25, 0.22);
  ell(B('tib'), at(1.44, 5.12, -3.24), 0.56, 0.86, 0.66, 0.2, 'hide', spin(0.82)); ell(B('tib'), at(1.18, 5.05, -3.55), 0.3, 0.8, 0.36, 0.18, 'hide', spin(0.75));
  cone(B('tib'), at(1.24, 5.5, -4.16), at(1.23, 4.6, -5.24), 0.23, 0.16, 0.12); // the great tendon, standing clear of the bone
  cone(B('tib'), at(1.5, 5.15, -4.0), at(1.46, 4.35, -4.66), 0.14, 0.14, 0.1, 'hide', carve); cone(B('tib'), at(0.97, 5.15, -4.0), at(1.0, 4.35, -4.66), 0.13, 0.13, 0.1, 'hide', carve);
  cone(B('tib'), at(1.235, 5.2, -3.85), at(1.23, 4.3, -4.7), 0.15, 0.13, 0.1); // the skin stretched between them
  // the hock and the point of the heel, then a long clean cannon with its cords behind
  ell(B('met'), at(1.23, 3.84, -4.53), 0.35, 0.5, 0.4, 0.14);
  cone(B('met'), at(1.23, 3.75, -4.74), at(1.23, 4.62, -5.26), 0.27, 0.16, 0.2);
  cone(B('met'), at(1.24, 3.6, -4.46), at(1.24, 2.2, -4.3), 0.39, 0.31, 0.14); cone(B('met'), at(1.24, 2.2, -4.3), at(1.24, 1.1, -4.2), 0.31, 0.33, 0.14);
  cone(B('met'), at(1.24, 3.9, -5.04), at(1.24, 2.2, -4.76), 0.17, 0.15, 0.05); cone(B('met'), at(1.24, 2.2, -4.76), at(1.24, 1.15, -4.6), 0.15, 0.18, 0.05); cone(B('met'), at(1.24, 3.7, -4.72), at(1.24, 1.3, -4.4), 0.13, 0.12, 0.06);
  for (const g of [0.24, -0.24]) cone(B('met'), at(1.24 + g, 3.4, -4.74), at(1.24 + g, 1.6, -4.5), 0.09, 0.07, 0.1, 'hide', carve);
  if (s > 0) for (const [pts, r0] of [[[[0.9, 8.75, -2.3], [1.75, 7.75, -3.05], [1.86, 6.75, -3.2], [1.72, 5.9, -2.75]], 0.17], [[[0.7, 8.6, -3.3], [1.5, 7.9, -4.15], [1.62, 6.9, -4.2], [1.42, 6.0, -4.1]], 0.13]] as [number[][], number][]) pts.slice(1).forEach((q, i) => { const p = pts[i]; cone(i ? B('fem') : 'pelvis', at(p[0], p[1], p[2]), at(q[0], q[1], q[2]), r0 * (1 - i * 0.27), r0 * (0.73 - i * 0.29), 0.09, 'root'); }); // the tree is still growing: two roots feel their way down the near thigh
  for (const [bone, f, can, x] of [[B('hoofF'), 2.85, B('can'), 1.36], [B('hoofH'), -4.25, B('met'), 1.24]] as [BoneName, number, BoneName, number][]) {
    if (s > 0 && f > 0) continue; // that leg stands on roots
    ell(can, at(x, 1.06, f - 0.06), 0.33, 0.31, 0.38, 0.12);
    cone(bone, at(x, 0.98, f + 0.02), at(x, 0.62, f + 0.2), 0.27, 0.36, 0.14);
    for (const t of [1, -1]) {
      // each toe: a tall steep wall with a hard worn edge, a flat sole, a cushion of a heel, and a rim of skin where the horn begins
      const wall = cone(bone, at(x + t * 0.25, 0.6, f + 0.16), at(x + t * 0.33, 0.13, f + 1.06), 0.37, 0.13, 0.05, 'hoof'); wall.flat = [s * 0.96, 0.1, 0.12, 1.1];
      cone(bone, at(x + t * 0.27, 0.16, f - 0.06), at(x + t * 0.34, 0.1, f + 1.1), 0.33, 0.12, 0.05, 'hoof');
      cone(bone, at(x + t * 0.23, 0.44, f - 0.06), at(x + t * 0.26, 0.14, f - 0.16), 0.28, 0.25, 0.08, 'hoof');
      cone(bone, at(x + t * 0.14, 0.86, f + 0.44), at(x + t * 0.46, 0.78, f + 0.08), 0.11, 0.11, 0.07);
      cone(can, at(x + t * 0.2, 0.95, f - 0.34), at(x + t * 0.26, 0.62, f - 0.52), 0.14, 0.08, 0.05, 'hoof');
    }
    cone(bone, at(x, -0.02, f + 1.3), at(x, 0.68, f + 0.6), 0.15, 0.05, 0.04, 'hoof', carve); cone(bone, at(x, -0.06, f - 0.3), at(x, 0.02, f + 1.2), 0.08, 0.1, 0.03, 'hoof', carve);
  }
}
// neck: deep and wide where it leaves the chest, drawn in under the jaw
const NECK = [V(0, 7.6, 3.6), V(0, 9.45, 5.0), V(0, 10.85, 6.0), V(0, 11.75, 6.75)], neckAt = new CatmullRomCurve3(NECK);
cone('neck1', NECK[0], NECK[1], 1.5, 0.94, 0.7);
cone('neck1', V(0, 6.7, 4.35), V(0, 8.7, 5.5), 0.98, 0.66, 0.6);
cone('neck2', NECK[1], NECK[2], 0.92, 0.66, 0.5);
cone('neck3', NECK[2], NECK[3], 0.66, 0.56, 0.4);
// head
const ears: (() => void)[] = [], EAR: Prim[] = [];
const S = HEAD_SIZE, face = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(V(1, 0, 0), HEAD_UP, HEAD_DIR));
const hell = (bone: BoneName, a: number, u: number, s: number, rs: number, ru: number, ra: number, k = 0.2, mat: Mat = 'hide', to = prims) => ell(bone, h(a, u, s), rs * S, ru * S, ra * S * (a > 1.3 ? 0.84 : 1), k, mat, face, to);
hell('head', 0.35, 0.02, 0, 0.55, 0.55, 0.72, 0.25);
hell('head', 0.95, 0.14, 0, 0.44, 0.38, 0.66, 0.25);
hell('head', 1.5, 0.05, 0, 0.36, 0.36, 1.1, 0.25);
cone('head', h(0.95, 0.35, 0), h(1.6, 0.19, 0), 0.26, 0.21, 0.2); cone('head', h(1.6, 0.19, 0), h(2.55, 0.23, 0), 0.21, 0.24, 0.2);
hell('head', 2.42, 0.05, 0, 0.37, 0.37, 0.52, 0.18);
hell('head', 2.72, -0.1, 0, 0.34, 0.26, 0.3, 0.12);
hell('head', 2.9, 0.14, 0, 0.25, 0.19, 0.12, 0.07, 'nose');
cone('head', h(2.92, 0.02, 0), h(2.93, -0.24, 0), 0.17, 0.13, 0.09, 'nose');
// the upper lip hangs over the lower like a soft hood
hell('head', 2.8, -0.27, 0, 0.27, 0.15, 0.2, 0.09, 'lip');
for (const s of [1, -1]) {
  // the great chewing muscle, a round plate on the cheek
  hell('head', 0.68, -0.27, s * 0.33, 0.21, 0.4, 0.47, 0.1); hell('head', 0.95, -0.14, s * 0.32, 0.17, 0.26, 0.42, 0.16);
  // a heavy brow, a rim of bone under the eye, and the ridge that runs from it down the cheek
  cone('head', h(0.58, 0.36, s * 0.32), h(0.92, 0.345, s * 0.49), 0.18, 0.145, 0.1); cone('head', h(0.92, 0.345, s * 0.49), h(1.36, 0.2, s * 0.44), 0.145, 0.08, 0.08);
  cone('head', h(0.72, -0.03, s * 0.49), h(1.06, -0.115, s * 0.51), 0.1, 0.085, 0.09); cone('head', h(1.06, -0.115, s * 0.51), h(1.4, 0.03, s * 0.43), 0.085, 0.06, 0.08);
  cone('head', h(1.12, -0.14, s * 0.48), h(2.0, -0.12, s * 0.32), 0.12, 0.06, 0.12);
  // the wing of the nostril curls round a deep comma
  hell('head', 2.72, 0.12, s * 0.24, 0.13, 0.15, 0.2, 0.08);
  cone('head', h(2.62, 0.26, s * 0.26), h(2.84, 0.24, s * 0.27), 0.05, 0.06, 0.06, 'nose'); cone('head', h(2.84, 0.24, s * 0.27), h(2.95, 0.08, s * 0.25), 0.06, 0.055, 0.05, 'nose'); cone('head', h(2.95, 0.08, s * 0.25), h(2.86, -0.03, s * 0.27), 0.055, 0.045, 0.05, 'nose');
  hell('head', 2.87, 0.09, s * 0.285, 0.085, 0.075, 0.09, 0.03, 'nose', carve);
  cone('head', h(2.85, 0.12, s * 0.33), h(2.68, 0.16, s * 0.37), 0.06, 0.028, 0.03, 'nose', carve);
  // upper lip: dark, and hanging a little over the lower one
  hell('head', 1.75, -0.17, s * 0.25, 0.085, 0.16, 0.75, 0.1);
  cone('head', h(1.22, -0.36, s * 0.3), h(1.7, -0.37, s * 0.29), 0.1, 0.11, 0.1, 'lip'); cone('head', h(1.7, -0.37, s * 0.29), h(2.1, -0.32, s * 0.28), 0.11, 0.08, 0.1, 'lip'); cone('head', h(2.1, -0.29, s * 0.28), h(2.64, -0.26, s * 0.245), 0.07, 0.075, 0.1, 'lip'); cone('head', h(2.64, -0.26, s * 0.245), h(2.86, -0.23, s * 0.08), 0.075, 0.07, 0.08, 'lip');
  // the socket, with a tear duct running out of its front corner
  hell('head', 1.03, 0.115, s * 0.58, 0.19, 0.15, 0.225, 0.05, 'lip', carve);
  cone('head', h(1.2, 0.07, s * 0.5), h(1.5, -0.02, s * 0.44), 0.045, 0.02, 0.04, 'lip', carve);
  cone('head', h(0.18, 0.4, s * 0.28), h(-0.1, 0.72, s * 0.37), 0.3, 0.27, 0.2, s > 0 ? 'root' : 'bone');
  { // the burr: a rough crown of knuckles where the horn breaks out of the skin
    const a = h(0.18, 0.4, s * 0.28), b = h(-0.1, 0.72, s * 0.37), ax = b.clone().sub(a).normalize(), e1 = new Vector3().crossVectors(ax, V(0, 0, 1)).normalize(), e2 = new Vector3().crossVectors(ax, e1), c = a.clone().lerp(b, 0.72);
    for (let i = 0; i < 11; i++) { const g = (i / 11) * 6.283 + (r() - 0.5) * 0.25, R = 0.3 + r() * 0.05, p0 = c.clone().addScaledVector(e1, Math.cos(g) * R).addScaledVector(e2, Math.sin(g) * R).addScaledVector(ax, (r() - 0.5) * 0.12), o = p0.clone().sub(c).normalize(); cone('head', p0, p0.clone().addScaledVector(o, 0.05 + r() * 0.07).addScaledVector(ax, 0.05 + r() * 0.09), 0.075 + r() * 0.035, 0.045, 0.045, s > 0 ? 'root' : 'bone'); }
  }
  if (s > 0) { cone('head', h(0.5, 0.44, 0.4), h(0.98, 0.36, 0.6), 0.15, 0.13, 0.08, 'root'); cone('head', h(0.98, 0.36, 0.6), h(1.42, 0.16, 0.52), 0.13, 0.05, 0.07, 'root'); cone('head', h(0.74, -0.06, 0.55), h(1.3, -0.09, 0.53), 0.09, 0.05, 0.06, 'root'); } // the ember looks out from under a brow of root
  const ear = (s > 0 ? 'earL' : 'earR') as BoneName, eq = new Quaternion().setFromRotationMatrix(earBasis(s)), mat: Mat = s > 0 ? 'root' : 'hide';
  ears.push(() => {
    cone(ear, h(0.05, 0.1, s * 0.46), h(-0.1, 0.2, s * 0.8), 0.17, 0.19, 0.12, mat);
    // a leaf of an ear: broad in the middle, drawn out to a point that bends back
    const B0 = earBasis(s), ax = new Vector3().setFromMatrixColumn(B0, 0), fw = new Vector3().setFromMatrixColumn(B0, 2), from = h(-0.1, 0.2, s * 0.72), R = [0.18, 0.3, 0.37, 0.35, 0.25, 0.13, 0.03], at = (i: number) => from.clone().addScaledVector(ax, (i / 6) * 1.72).addScaledVector(fw, -0.24 * Math.pow(i / 6, 2)).add(V(0, 0.1 * Math.pow(i / 6, 2), 0));
    for (let i = 0; i < 6; i++) { const p = cone(ear, at(i), at(i + 1), R[i], R[i + 1], 0.06, mat); p.flat = [...fw.toArray(), 1.9]; p.chain = 7000 + s; EAR.push(p); }
  });
  { const B0 = earBasis(s), ax = new Vector3().setFromMatrixColumn(B0, 0); ell(ear, h(-0.1, 0.2, s * 0.72).addScaledVector(ax, 0.68).addScaledVector(V(0, 0.25, 0.97), 0.13), 0.62, 0.23, 0.15, 0.05, 'skin', eq, carve); ell(ear, h(-0.1, 0.2, s * 0.72).addScaledVector(ax, 1.12).addScaledVector(V(0, 0.25, 0.97), 0.08), 0.36, 0.12, 0.1, 0.05, 'skin', eq, carve); }
}
function earBasis(s: number) {
  const x = V(s * 0.9, 0.24, -0.36).normalize(), z = V(0, 0.25, 0.97), y = new Vector3().crossVectors(z, x).normalize();
  z.crossVectors(x, y).normalize();
  return new Matrix4().makeBasis(x, y, z);
}
// the lower jaw, hanging open so that the mouth has an inside
const open = (v: Vector3) => v.sub(JAW).applyAxisAngle(V(1, 0, 0), JAW_REST).add(JAW), wide = face.clone().premultiply(spin(JAW_REST));
const chin = (): void => {
  const o = (a: number, u: number, q: number) => open(h(a, u, q)), J = (a: Vector3, b: Vector3, ra: number, rb: number, k: number, mat: Mat = 'hide') => cone('jaw', a, b, ra, rb, k, mat, late);
  for (const s of [1, -1]) {
    // the bone of the jaw: deep at the angle, drawn in to a slim bar, and rising again to the chin
    J(o(0.42, -0.42, s * 0.31), o(0.95, -0.56, s * 0.27), 0.24, 0.2, 0.14); J(o(0.95, -0.56, s * 0.27), o(1.7, -0.5, s * 0.17), 0.2, 0.13, 0.14); J(o(1.7, -0.5, s * 0.17), o(2.45, -0.42, s * 0.1), 0.13, 0.11, 0.12);
    // lower lip
    J(o(1.16, -0.36, s * 0.27), o(2.05, -0.29, s * 0.225), 0.09, 0.065, 0.06, 'lip'); J(o(2.05, -0.29, s * 0.225), o(2.5, -0.31, s * 0.16), 0.06, 0.065, 0.06, 'lip'); J(o(2.5, -0.31, s * 0.16), o(2.68, -0.33, 0), 0.065, 0.075, 0.08, 'lip');
    J(o(1.75, -0.4, s * 0.19), o(2.55, -0.37, s * 0.12), 0.1, 0.09, 0.07, 'lip');
    // cheek: skin that stretches from jaw to jaw, so that nothing shows through at the hinge
    for (let i = 0; i < 9; i++) {
      const t = i / 8, web: Mat = i > 4 ? 'lip' : 'hide', a = 0.46 + t * 1.24, up = h(a, -0.24 - t * 0.08, s * lerp(0.36, 0.28, t)), dn = o(a, -0.44, s * lerp(0.31, 0.22, t)), m = up.clone().lerp(dn, 0.5).add(V(s * 0.02, 0, 0)).addScaledVector(HEAD_DIR, -0.42 * t * t), w = lerp(0.18, 0.1, t);
      cone('head', up, m, w, w * 0.85, 0.12, web, late); J(m, dn, w * 0.85, w, 0.12, web);
    }
  }
  ell('jaw', o(2.44, -0.47, 0), 0.18 * S, 0.17 * S, 0.21 * S, 0.12, 'hide', wide, late); ell('jaw', o(0.7, -0.6, 0), 0.26 * S, 0.17 * S, 0.42 * S, 0.2, 'hide', wide, late);
  ell('jaw', o(1.6, -0.52, 0), 0.2 * S, 0.1 * S, 0.78 * S, 0.12, 'hide', wide, late);
  ell('jaw', o(1.85, -0.45, 0), 0.215 * S, 0.1 * S, 0.66 * S, 0.08, 'lip', wide, late);
  // a tongue with a groove; the teeth are set in later, too small to carve
  ell('jaw', o(1.75, -0.36, 0.06), 0.12 * S, 0.17 * S, 0.62 * S, 0.05, 'tongue', wide, late); ell('jaw', o(1.75, -0.36, -0.06), 0.12 * S, 0.17 * S, 0.62 * S, 0.05, 'tongue', wide, late);
  ell('jaw', o(2.32, -0.38, 0), 0.11 * S, 0.05 * S, 0.17 * S, 0.06, 'tongue', wide, late);
};
ell('head', h(1.98, -0.43, 0), 0.215 * S, 0.17 * S, 0.7 * S, 0.05, 'skin', face, carve);
cone('neck3', h(1.05, -0.32, 0), h(0.45, -0.36, 0), 0.2, 0.18, 0.06, 'skin', carve);

/** Blend parts together; the pieces of one stem are joined first, so that they do not swell at each joint. */
function blend(d: number, list: Prim[], x: number, y: number, z: number, m = 1e9) {
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (m < 1e8 && (x < p.lo[0] - m || x > p.hi[0] + m || y < p.lo[1] - m || y > p.hi[1] + m || z < p.lo[2] - m || z > p.hi[2] + m)) continue;
    let e = dist(p, x, y, z);
    while (p.chain && list[i + 1]?.chain === p.chain) e = Math.min(e, dist(list[++i], x, y, z));
    d = smin(d, e, p.k);
  }
  return d;
}
const solid = (x: number, y: number, z: number, list = prims) => blend(1e9, list, x, y, z, 1.2);
/** Slide a point onto the skin. */
function onSkin(p: Vector3, off = 0) {
  const e = 0.03;
  for (let i = 0; i < 24; i++) {
    let d = solid(p.x, p.y, p.z) - off; if (Math.abs(d) < 0.004) break; if (d > 5) d = 0.3;
    const g = V(solid(p.x + e, p.y, p.z) - solid(p.x - e, p.y, p.z), solid(p.x, p.y + e, p.z) - solid(p.x, p.y - e, p.z), solid(p.x, p.y, p.z + e) - solid(p.x, p.y, p.z - e));
    if (g.lengthSq() < 1e-9) break;
    p.addScaledVector(g.normalize(), -d * 0.8);
  }
  return p;
}
const outward = (p: Vector3) => { const e = 0.05; return V(solid(p.x + e, p.y, p.z) - solid(p.x - e, p.y, p.z), solid(p.x, p.y + e, p.z) - solid(p.x, p.y - e, p.z), solid(p.x, p.y, p.z + e) - solid(p.x, p.y, p.z - e)).normalize(); };
const boneNear = (p: Vector3): BoneName => {
  let b = 0, m = 1e9;
  for (const q of prims) if (q.mat !== 'lock') { const d = dist(q, p.x, p.y, p.z); if (d < m) { m = d; b = q.bone; } }
  return BONES[b];
};
/** Wood or horn that follows a line, its grain running unbroken from end to end. */
let grown = 0;
function grow(pts: Vector3[], rad: (t: number, i: number) => number, bone: BoneName | ((p: Vector3) => BoneName), o: { k?: number; mat?: Mat; to?: Prim[]; amp?: number; step?: number; flat?: Vector3; thin?: number } = {}) {
  const { k = 0.09, mat = 'root', to = prims, amp = 0.15, step = 0.32 } = o, seed = ++grown;
  const curve = new CatmullRomCurve3(pts, false, 'centripetal'), L = curve.getLength(), n = Math.max(2, Math.round(L / step));
  let U = V(1, 0.01, 0.02), a = curve.getPointAt(0);
  for (let i = 0; i < n; i++) {
    const b = curve.getPointAt((i + 1) / n), ra = rad(i / n, i), rb = rad((i + 1) / n, i + 1), p = cone(typeof bone === 'string' ? bone : bone(a.clone().lerp(b, 0.5)), a, b, ra, rb, k, mat, to);
    if (i === 0 && Math.abs(b.clone().sub(a).normalize().x) > 0.8) U = V(0.02, 0.01, 1);
    U = frame(p, b.clone().sub(a).normalize(), U, (i / n) * L);
    const fat = Math.max(ra, rb);
    p.amp = clamp(fat * amp, 0, 0.11); p.w = clamp(fat * 0.55, 0.09, 0.34); p.seed = seed; p.chain = seed;
    if (o.flat) p.flat = [...o.flat.toArray(), o.thin ?? 1.8];
    a = b;
  }
  return curve;
}
const knobbly = (ra: number, rb: number, seed: number, rough = 0.3, pow = 1) => (t: number, i: number) => lerp(ra, rb, Math.pow(t, pow)) * (1 - rough / 2 + noise(i * 0.8, seed * 3.7) * rough);
/** A root that creeps over the skin through the given places. */
let wig = 1;
function root(pts: Vector3[], ra: number, rb: number, wander = 0.12, o: { off?: number; into?: Vector3; fork?: boolean } = {}) {
  const { off = -0.05, into, fork = false } = o, to = prims;
  const seed = wig++ * 7.31, fine: Vector3[] = [], line = new CatmullRomCurve3(pts, false, 'centripetal'), n = Math.max(3, Math.round(line.getLength() / 0.42));
  for (let i = 0; i <= n; i++) {
    const p = line.getPointAt(i / n);
    p.x += (noise(i * 0.55, seed) - 0.5) * wander * 2; p.y += (noise(i * 0.6, seed + 9) - 0.5) * wander * 2; p.z += (noise(i * 0.5, seed + 17) - 0.5) * wander * 2;
    const t = i / n, thin = into || t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    fine.push(onSkin(p, off + 0.05 + lerp(ra, rb, t) * 0.62 * thin - 0.09 * (1 - thin)));
  }
  if (into) fine.push(into.clone());
  wood.push({ pts: fine, ra, rb, seed, to, sunk: !into });
  if (fork) for (const [at, way] of [[0.5, 1], [0.72, -1]]) {
    // side roots, thinner, that part from it at a sharp angle and go under
    const i = Math.round(n * at), a = fine[i], d = fine[Math.min(n, i + 1)].clone().sub(fine[i - 1]).normalize(), side = new Vector3().crossVectors(outward(a), d).multiplyScalar(way), L = lerp(1.1, 0.7, at) + ra;
    const side0 = [0, 0.33, 0.66, 1].map((t) => { const q = a.clone().addScaledVector(d, L * t).addScaledVector(side, L * 0.62 * Math.pow(t, 0.8)); return t ? onSkin(q, 0.06 - 0.12 * t) : q; });
    wood.push({ pts: side0, ra: lerp(ra, rb, at) * 0.72, rb: 0.05, seed: seed + at * 10, to, sunk: true });
  }
}
// gathered first, so that no root climbs over another while they are being laid
const wood: { pts: Vector3[]; ra: number; rb: number; seed: number; to: Prim[]; sunk: boolean }[] = [];

// ---- the tree that has grown through it ---------------------------------------------------------
const L_ = (x: number, y: number, z: number) => V(x, y, z);
{
  // face: roots run from the living bough down over the left cheek and ring the eye
  root([h(-0.1, 0.5, 0.36), h(0.5, 0.5, 0.26), h(1.1, 0.42, 0.17), h(1.9, 0.33, 0.12), h(2.65, 0.24, 0.1)], 0.2, 0.05, 0.03);
  root([h(0.0, 0.45, 0.45), h(0.55, 0.4, 0.46), h(1.05, 0.32, 0.5), h(1.5, 0.12, 0.42), h(2.3, 0.05, 0.32)], 0.18, 0.045, 0.02);
  root([h(0.05, 0.2, 0.52), h(0.55, -0.06, 0.56), h(1.05, -0.12, 0.54), h(1.6, -0.12, 0.42), h(2.5, -0.06, 0.32)], 0.17, 0.045, 0.02);
  root([h(-0.1, 0.1, 0.5), h(0.3, -0.35, 0.5), h(0.8, -0.52, 0.42), h(1.2, -0.42, 0.36)], 0.16, 0.05, 0.04);
  root([h(-0.1, 0.6, 0.2), h(0.4, 0.56, -0.02), h(0.95, 0.46, -0.1), h(1.4, 0.36, -0.12)], 0.13, 0.04, 0.04);
  // strands braided down the neck beside the great bough
  root([h(-0.2, 0.3, 0.3), L_(0.45, 11.3, 5.5), L_(0.55, 10.4, 4.4), L_(0.75, 9.7, 3.4)], 0.24, 0.32, 0.1, { into: L_(0.6, 9.5, 2.3) });
  root([h(0.0, -0.2, 0.5), L_(0.75, 10.8, 6.2), L_(0.95, 9.7, 5.5), L_(1.15, 8.5, 4.7), L_(1.35, 7.6, 4.1)], 0.18, 0.32, 0.12, { into: L_(1.2, 7.4, 2.9) });
  root([L_(0.6, 11.0, 6.5), L_(0.55, 9.6, 6.1), L_(0.75, 8.2, 5.6), L_(1.0, 7.0, 4.9), L_(1.3, 6.2, 4.2)], 0.1, 0.26, 0.14, { into: L_(1.42, 6.3, 3.0) });
  // more of them, woven over one another, so that the whole root of the neck is held in a net of wood
  root([L_(0.75, 10.5, 6.15), L_(1.05, 9.35, 5.2), L_(1.25, 8.4, 4.3)], 0.07, 0.25, 0.1, { into: L_(1.05, 8.1, 2.7) });
  root([L_(0.5, 9.0, 6.0), L_(0.85, 7.9, 5.4), L_(1.15, 7.0, 4.6), L_(1.35, 6.8, 4.0)], 0.06, 0.25, 0.12, { into: L_(1.35, 6.9, 2.9) });
  root([L_(1.05, 9.5, 5.2), L_(0.95, 8.6, 5.5), L_(1.0, 7.5, 5.05), L_(1.2, 6.5, 4.35)], 0.05, 0.17, 0.08, { into: L_(1.4, 6.0, 3.0) });
  root([L_(0.35, 7.6, 5.75), L_(0.75, 7.0, 5.2), L_(1.1, 5.9, 4.4)], 0.05, 0.19, 0.1, { into: L_(1.4, 5.9, 3.0) });
  // roots of the broken trunk, gripping the back like a hand
  root([L_(-0.35, 9.9, 2.6), L_(-0.9, 9.1, 3.1), L_(-1.35, 8.1, 3.3), L_(-1.65, 7.0, 3.3), L_(-1.7, 6.0, 2.9)], 0.3, 0.08, 0.12, { fork: true });
  root([L_(-0.5, 9.8, 1.9), L_(-1.1, 8.9, 1.5), L_(-1.55, 7.7, 1.2), L_(-1.6, 6.6, 0.7), L_(-1.3, 5.6, 0.4)], 0.34, 0.09, 0.14, { fork: true });
  root([L_(-0.3, 9.7, 0.8), L_(-0.7, 8.9, -0.3), L_(-1.25, 8.0, -0.9), L_(-1.5, 7.0, -1.2), L_(-1.3, 6.1, -1.7)], 0.3, 0.07, 0.14, { fork: true });
  root([L_(0.1, 9.6, 0.5), L_(0.05, 8.85, -1.0), L_(-0.25, 8.75, -2.4), L_(-0.7, 8.4, -3.6), L_(-1.15, 7.6, -4.2), L_(-1.15, 7.0, -4.5)], 0.36, 0.05, 0.14, { fork: true });
  root([L_(0.6, 9.3, 0.7), L_(0.8, 8.8, -0.8), L_(0.95, 8.6, -2.2), L_(1.3, 7.95, -3.1), L_(1.65, 6.9, -3.5), L_(1.72, 5.9, -3.3)], 0.62, 0.13, 0.12, { fork: true });
  root([L_(0.95, 8.7, -1.3), L_(1.3, 7.8, -2.0), L_(1.4, 6.8, -2.3), L_(1.5, 6.2, -2.0)], 0.22, 0.05, 0.12, { fork: true });
  root([L_(1.35, 8.0, -3.1), L_(1.32, 7.5, -4.1), L_(1.05, 6.8, -4.75)], 0.26, 0.05, 0.1, { fork: true });
  // under the belly, from the bole to the far flank
  root([L_(1.5, 5.9, 1.6), L_(1.0, 5.4, 0.4), L_(0.3, 5.3, -0.8), L_(-0.6, 5.7, -1.7)], 0.26, 0.08, 0.14);
  root([L_(1.3, 5.6, 2.0), L_(0.6, 4.95, 1.6), L_(-0.3, 4.75, 1.8), L_(-1.1, 5.2, 2.4)], 0.24, 0.08, 0.12);
  root([L_(1.5, 5.8, -0.6), L_(1.4, 6.0, -1.7), L_(1.5, 5.7, -2.5)], 0.2, 0.08, 0.1);
}
// the trunk: root foot, bole of a foreleg, shoulder, and the broken stump standing on the withers
const bole = (pts: [number, number, number, number, BoneName][], k = 0.14) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay, az, ar, b] = pts[i], [bx, by, bz, br] = pts[i + 1], A = V(ax, ay, az), Bv = V(bx, by, bz), n = Math.max(1, Math.round(A.distanceTo(Bv) / 0.5)), ax1 = Bv.clone().sub(A).normalize();
    let s0 = 0; for (let j = 0; j < i; j++) s0 += V(...(pts[j].slice(0, 3) as [number, number, number])).distanceTo(V(...(pts[j + 1].slice(0, 3) as [number, number, number])));
    for (let j = 0; j < n; j++) {
      const p = cone(b, A.clone().lerp(Bv, j / n), A.clone().lerp(Bv, (j + 1) / n), lerp(ar, br, j / n), lerp(ar, br, (j + 1) / n), k, 'root');
      frame(p, ax1, V(1, 0, 0.02), s0 + (j / n) * A.distanceTo(Bv)); p.amp = 0.12; p.w = 0.32; p.seed = 5; p.chain = 9999;
    }
  }
};
bole([[1.41, 5.95, 2.86, 0.86, 'scapL'], [1.4, 6.45, 2.96, 0.95, 'scapL'], [1.12, 7.6, 2.75, 1.02, 'chest'], [0.72, 8.8, 2.3, 1.08, 'stump'], [0.44, 9.8, 1.9, 1.0, 'stump'], [0.32, 10.9, 1.5, 0.94, 'stump'], [0.3, 11.2, 1.42, 0.92, 'stump']]);
{
  // bark splits over a joint into long plates; each belongs to one log and stands away when the other turns
  const plates = (bone: BoneName, at: Vector3, R: number, n: number, up: number, down: number, from: number, wide0 = 0.3) => {
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * 6.283 + (r() - 0.5) * 0.35, o = V(Math.cos(a), 0, Math.sin(a)), L = down * lerp(0.6, 1.2, r()), w = wide0 * lerp(0.75, 1.25, r());
      const q = (y: number, k: number) => at.clone().addScaledVector(o, R * k).add(V(0, y, 0));
      grow([q(up, 0.86), q(up * 0.4, 1.0), q(-L * 0.35, 1.07), q(-L * 0.75, 1.1), q(-L, 1.16)], (t) => w * (t < 0.3 ? lerp(0.12, 1, Math.sin(t * 5.2)) : lerp(1, 0.16, Math.pow((t - 0.3) / 0.7, 1.5))), bone, { k: 0.12, amp: 0.2, step: 0.16, flat: o, thin: 1.9 });
    }
  };
  plates('scapL', V(1.41, 6.25, 2.9), 0.9, 9, 0.5, 0.95, 0.2);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 0.18 + 0.5 * Math.sqrt(i / 9), c = V(1.41 + Math.cos(a) * R, 5.75, 2.86 + Math.sin(a) * R), L = lerp(0.5, 0.95, r()); grow([c, c.clone().add(V(Math.cos(a) * 0.08, -L * 0.55, Math.sin(a) * 0.08)), c.clone().add(V(Math.cos(a) * 0.05 + 0.05, -L, Math.sin(a) * 0.12))], (t) => lerp(0.2, 0.035, t), 'scapL', { k: 0.1, amp: 0.2, step: 0.2 }); }
  // vines that never let go of it, across the joint
  for (const [a, tw] of [[0.1, 0.5], [1.15, -0.4], [2.5, 0.6], [4.0, -0.5], [5.2, 0.45]]) grow([0, 0.2, 0.42, 0.62, 0.82, 1].map((t) => { const g = a + tw * t, R = lerp(0.98, 0.8, t) + 0.1 * Math.sin(t * Math.PI); return V(1.41 + Math.cos(g) * R, lerp(6.75, 3.95, t), lerp(2.95, 2.72, t) + Math.sin(g) * R * (t > 0.9 ? 0.75 : 1)); }), knobbly(0.17, 0.05, a * 9, 0.2), (p) => (p.y > 5.95 ? 'scapL' : p.y > 5.35 ? 'log' : 'radL'), { k: 0.1, amp: 0.2, step: 0.2 });
  PART = 1;
  bole([[1.42, 5.3, 2.66, 0.7, 'log'], [1.4, 6.2, 2.86, 0.72, 'log'], [1.37, 6.75, 2.86, 0.5, 'log']]);
  PART = 2;
  bole([[1.39, 2.98, 2.95, 0.56, 'radL'], [1.42, 3.5, 2.93, 0.58, 'radL'], [1.42, 4.3, 2.78, 0.55, 'radL'], [1.42, 5.35, 2.65, 0.74, 'radL']]);
  { const p = ell('radL', V(1.42, 5.35, 2.65), 0.86, 0.8, 0.88, 0.14, 'root'); p.amp = 0.1; p.w = 0.24; p.seed = 11; frame(p, V(0.2, 0.3, 0.93).normalize(), V(1, 0, 0), 0); }
  plates('radL', V(1.42, 5.1, 2.68), 0.7, 8, 0.45, 1.1, 0.6, 0.24);
  PART = 3;
  // roots wind down the shin, from under the burl into the toes, so that knee, shin and foot are one growth
  for (const [a, tw, r0] of [[0.75, 1.0, 0.21], [2.0, 0.8, 0.17], [3.1, 1.15, 0.2], [4.3, 0.9, 0.18], [5.5, 1.1, 0.22]]) grow([0, 0.22, 0.45, 0.68, 0.86, 1].map((t) => { const g = a + tw * t, R = 0.47 - 0.13 * Math.sin(Math.min(1, t * 1.35) * Math.PI) + Math.pow(t, 3) * 0.55; return V(1.41 + Math.cos(g) * R, lerp(3.02, 0.42, t), 2.93 + Math.sin(g) * R); }), (t, i) => r0 * smooth(-0.12, 0.2, t) * (1 - 0.3 * Math.sin(t * Math.PI)) * (0.88 + 0.24 * noise(i * 0.8, a * 7)), (p) => (p.y > 0.85 ? 'canL' : 'hoofFL'), { k: 0.07, amp: 0.2, step: 0.2 });
  bole([[1.42, 0.5, 2.98, 0.64, 'hoofFL'], [1.42, 1.0, 2.94, 0.47, 'canL'], [1.4, 1.9, 2.9, 0.38, 'canL'], [1.4, 2.6, 2.93, 0.45, 'canL'], [1.39, 3.05, 2.95, 0.46, 'canL']]);
  PART = 0;
}
// bark spreads from the bole back over the ribs, round the hollow
for (const [c, rx, ry, rz] of [[V(0.42, 7.1, 0.6), 1.36, 1.8, 1.75], [V(0.4, 6.9, -0.6), 1.28, 1.45, 1.1], [V(0.62, 8.3, 0.9), 0.95, 0.9, 1.2]] as [Vector3, number, number, number][]) { const p = ell('loin', c, rx, ry, rz, 0.16, 'root'); frame(p, V(0, 1, 0), V(0, 0, 1), 0); p.amp = 0.1; p.w = 0.32; p.seed = 6; }
// the tree snapped in a storm: broad shards torn up along the grain, one great one at the back, the front broken low
[[-1.6, 2.7, 0.58], [-1.05, 1.5, 0.46], [-2.2, 1.9, 0.5], [-0.5, 0.8, 0.44], [-2.85, 1.05, 0.46], [0.05, 1.3, 0.42], [0.6, 0.4, 0.42], [1.15, 0.8, 0.38], [1.7, 0.25, 0.42], [2.25, 0.62, 0.38], [2.8, 0.4, 0.42]].forEach(([a, tall, w], i) => {
  const c = V(Math.cos(a) * 0.78 + 0.3, 11.0, Math.sin(a) * 0.78 + 1.42), lean = (r() - 0.5) * 0.22 * tall, side = V(-Math.sin(a), 0, Math.cos(a));
  grow([c.clone().add(V(0, -0.8, 0.25)), c.clone().add(V(Math.cos(a) * 0.05, tall * 0.45, Math.sin(a) * 0.05 - tall * 0.08)).addScaledVector(side, lean * 0.3), c.clone().add(V(Math.cos(a) * 0.1, tall, Math.sin(a) * 0.1 - tall * 0.2)).addScaledVector(side, lean)], (t) => 0.062 + w * Math.pow(1 - t, 0.85), 'stump', { k: 0.07, amp: 0.16, step: 0.16, flat: V(Math.cos(a), 0, Math.sin(a)), thin: 1.55 + (i % 3) * 0.15, to: late });
});
// toes that take hold of the ground
PART = 3;
TOES.forEach((t, i) => {
  const a = low(t.a), b = low(t.b), d = b.clone().sub(a), side = V(-d.z, 0, d.x).normalize(), bone = ('toe' + i) as BoneName;
  const mid = (q: number, y: number, s = 0) => a.clone().addScaledVector(d, q).setY(y).addScaledVector(side, s);
  grow([V(1.42, 0.85, 2.95), mid(0.08, 0.62), mid(0.45, 0.36, 0.08), mid(0.8, 0.17, -0.05), b.clone().setY(0.05)], knobbly(0.4, 0.08, i, 0.25, 0.8), bone, { k: 0.12, amp: 0.16 });
  for (const s of [1, -1]) grow([mid(0.35 + r() * 0.15, 0.3), mid(0.7, 0.16, s * 0.35), mid(1.0, 0.03, s * (0.5 + r() * 0.25))], knobbly(0.17, 0.04, i + s, 0.2), bone, { k: 0.08 });
});
PART = 0;
// the great bough climbs the side of the neck and becomes the crown
const main = CROWN[0].pts.map(low);
grow([L_(0.95, 8.4, 2.6), L_(1.08, 9.15, 3.7), L_(0.98, 10.1, 4.75), L_(0.78, 11.1, 5.75), L_(0.55, 11.95, 6.6), main[0].clone().lerp(main[1], 0.35)], (t) => lerp(0.74, 0.44, Math.pow(t, 0.7)), (p) => (p.y < 8.9 ? 'chest' : p.y < 9.8 ? 'neck1' : p.y < 11 ? 'neck2' : p.y < 11.9 ? 'neck3' : 'head'), { k: 0.14, amp: 0.13 });
for (const w of wood) { const fat = knobbly(w.ra, w.rb, w.seed, 0.22); grow(w.pts, (t, i) => (w.sunk ? Math.max(0.028, fat(t, i) * (t < 0.62 ? 1 : 1 - 0.9 * Math.pow((t - 0.62) / 0.38, 1.3))) : fat(t, i)), boneNear, { k: 0.12, to: w.to, amp: 0.2 }); }
// crown: living boughs from the left, and one broad horn of bone
CROWN.forEach((b, i) => {
  const pts = b.pts.map(low), jig = (v: Vector3, j: number) => (j && !b.bone ? v.add(V((r() - 0.5) * 0.2, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2)) : v);
  const flare = (t: number) => (i === 0 || i === 8 ? 1 + 0.55 * Math.exp(-t * 14) : i > 11 ? 0.8 + 0.5 * Math.exp(-Math.pow((t - 0.34) / 0.2, 2)) : 1);
  const palm = b.bone && b.ra >= 0.18 ? V(0.42, -0.42, 0.8).normalize() : undefined;
  grow(pts.map(jig), (t, j) => girth(b, t) * flare(t) * (b.bone ? 1 : 0.9 + noise(j * 0.7, i * 3.1) * 0.24), 'head', { k: b.bone ? 0.16 : 0.12, mat: b.bone ? 'bone' : 'root', amp: b.bone ? 0.07 : 0.17, step: b.ra > 0.2 ? 0.3 : 0.36, flat: palm, thin: b.ra > 0.25 ? 1.35 : 1.15 });
});
{
  // the palm itself: one broad blade of bone that the tines stand on
  const { at: o, U, A, W } = PALM;
  const p = blank('head', 'bone', 0.2);
  Object.assign(p, { kind: 'slab', ax: o.x, ay: o.y, az: o.z, ra: 0.14, rb: 0.14, lo: [-6.4, 13.3, 3.6], hi: [-1.6, 18.6, 7.8], U: U.toArray(), A: A.toArray(), W: W.toArray(), amp: 0.035, w: 0.22, seed: 77 });
  // the rim draws out into each point and dips between them, like the web between fingers
  const tines = [[0.3, -0.45], ...TINES.map((t) => { const [a, b] = t.rim, [c, d] = t.out[0]; return [lerp(a, c, 0.45), lerp(b, d, 0.45)]; }), [-0.2, -0.5]], dips = tines.slice(1).map((q, i) => { const e = tines[i], m = [(q[0] + e[0]) / 2, (q[1] + e[1]) / 2], o = [0.05, 1.45], k = i === 0 || i === 6 ? 0.8 : 0.74; return [lerp(o[0], m[0], k), lerp(o[1], m[1], k)]; }), rim: number[][] = [];
  tines.forEach((q, i) => { rim.push(q); if (!dips[i]) return; const e = tines[i + 1], c = [0, 1].map((j) => 2 * dips[i][j] - (q[j] + e[j]) / 2); for (let t = 1; t < 6; t++) { const u = t / 6; rim.push([0, 1].map((j) => (1 - u) * (1 - u) * q[j] + 2 * u * (1 - u) * c[j] + u * u * e[j])); } });
  p.poly = rim;
  for (const f of [1, -1]) TINES.forEach(({ rim: [a, b] }, i) => { let was = palmAt(0.02, 0.05, f * 0.1); for (let t = 1; t <= 6; t++) { const u = t / 6, at = palmAt(a * u * (1 - 0.25 * (1 - u)), lerp(0.05, b, Math.pow(u, 0.9)), f * 0.1 * (1 - u * 0.7)); cone('head', was, at, lerp(0.15, 0.035, (t - 1) / 6), lerp(0.15, 0.035, u), 0.12, 'bone').seed = 90 + i; was = at; } });
  prims.push(p);
  // burr where horn meets skull
  const base0 = low(CROWN[8].pts[0]), ax = low(CROWN[8].pts[1]).sub(base0).normalize(), u = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), w = new Vector3().crossVectors(ax, u);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, q = (g: number, R: number) => base0.clone().addScaledVector(ax, 0.16 + Math.sin(i * 2.1) * 0.03).addScaledVector(u, Math.cos(g) * R).addScaledVector(w, Math.sin(g) * R); cone('head', q(a, 0.47), q(a + 0.5, 0.47), 0.1 + r() * 0.05, 0.1, 0.07, 'bone'); }
}
// knots on the knees: burls of wood swollen round the amber
for (const [side, front] of [[1, true], [-1, true], [1, false], [-1, false]] as [number, boolean][]) {
  const K = front ? (side > 0 ? KNOTS.trunk : KNOTS.front) : KNOTS.hind, trunk = front && side > 0, bone = ((front ? 'rad' : 'met') + (side > 0 ? 'L' : 'R')) as BoneName, up2 = ((front ? 'rad' : 'tib') + (side > 0 ? 'L' : 'R')) as BoneName;
  PART = trunk ? 2 : 0;
  const c = low(K.at); c.x *= side; const d = K.dir.clone(); d.x *= side;
  const u = V(0, 1, 0).addScaledVector(d, -d.y).normalize(), w = new Vector3().crossVectors(d, u), back = c.clone().addScaledVector(d, -K.r * 0.9);
  ell(bone, back, K.r * (trunk ? 1.25 : 0.85), K.r * (trunk ? 1.5 : 1.25), K.r * (trunk ? 1.25 : 0.85), 0.2, 'root');
  // the wood runs out along the bone above and below, narrowing like the scar round a graft
  if (!trunk) {
    const x = (q: number) => q * side, down = front ? V(x(1.4), 1.75, 3.02) : V(x(1.27), 2.45, -4.42), upto = front ? V(x(1.46), 4.55, 2.98) : V(x(1.34), 4.95, -3.75);
    cone(bone, back, down, K.r * 0.62, 0.1, 0.3, 'root').amp = 0.12; cone(up2, back.clone().add(V(0, 0.15, 0)), upto, K.r * 0.74, 0.12, 0.24, 'root').amp = 0.12;
  }
  const ring = (g: number, R: number, o: number) => c.clone().addScaledVector(d, o).addScaledVector(u, Math.cos(g) * R * 1.12).addScaledVector(w, Math.sin(g) * R);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, b = ((i + 1) / 11) * 6.283, f = (q: number) => 1 + 0.16 * Math.sin(q * 3 + side) + 0.08 * Math.sin(q * 7); cone(bone, ring(a, K.r * 1.12 * f(a), -0.06), ring(b, K.r * 1.12 * f(b), -0.06), K.r * (0.34 + 0.09 * Math.sin(i * 1.7)), K.r * (0.34 + 0.09 * Math.sin(i * 1.7 + 1.7)), 0.07, 'root', late); }
  ell(bone, c.clone().addScaledVector(d, K.r * 0.35), K.r * 0.95, K.r * 1.08, K.r * 0.95, 0.05, 'skin', null, carve);
  // roots that bind it on, up and down the leg
  for (let i = 0; i < 7; i++) {
    const a = 0.35 + i * 0.9, s = Math.cos(a) > 0 ? 1 : -1, p0 = ring(a, K.r * 1.2, -0.12), len = lerp(0.7, 1.35, r()) * (trunk && s < 0 ? 0.55 : !trunk && s < 0 ? 1.45 : 1); // below the burl they run far down the shin, so that it ends in fingers and not in a sleeve
    grow([p0, onSkin(p0.clone().add(V((r() - 0.5) * 0.3, s * len * 0.5, (r() - 0.5) * 0.3)), 0), onSkin(p0.clone().add(V((r() - 0.5) * 0.4, s * len, (r() - 0.5) * 0.35)), -0.03)], (t) => lerp(K.r * 0.32, 0.03, t), trunk || (s > 0 && len > 0.8) ? up2 : bone, { k: 0.08, to: late, amp: 0.15 });
  }
  PART = 0;
}
// the hollow: a wound in the trunk that never closed, dark inside, with the heart hanging in it
const hollow = ell('loin', V(1.35, 7.05, 0.0), 1.5, 1.5, 1.12, 0.12, 'skin', null, carve);
const flue = [cone('chest', V(0.55, 7.7, 0.55), V(0.42, 9.3, 1.7), 0.52, 0.55, 0.2, 'skin', carve), cone('chest', V(0.42, 9.3, 1.7), V(0.3, 12.9, 1.0), 0.55, 0.72, 0.2, 'skin', carve)];
{
  const rim = (g: number, k = 1) => { const w = k * (1 + 0.13 * Math.sin(g * 3 + 0.6) + 0.07 * Math.sin(g * 5 + 2)); const y = 7.05 + Math.cos(g - 0.22) * 1.5 * w, z = Math.sin(g) * 1.12 * w;
    // only as far out as the skin there: the nearest skin itself may lie round a corner, and the ring would fold across the hole
    let x = 2.6; while (x > 1.1 && solid(x, y, z) > 0) x -= 0.02; return V(x, y, z); };
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, f = (g: number) => 0.2 + 0.07 * Math.sin(g * 2 + 1) + 0.05 * Math.sin(g * 5); const p = cone('loin', rim(a, 1.04), rim(((i + 1) / 18) * 6.283, 1.04), f(a), f(((i + 1) / 18) * 6.283), 0.12, 'root', late); p.amp = 0.03; p.w = 0.1; p.seed = 8; }
  // ribs of root arch across it; the middle ones have broken away
  for (const [z, lean, r0, whole] of [[-0.62, -0.1, 0.115, 1], [-0.2, 0.05, 0.1, 0.2], [0.72, 0.12, 0.115, 1], [0.3, 0.1, 0.09, 0.15]] as number[][]) {
    const pts = [V(1.25, 8.5, z * 0.75), V(1.78, 7.95, z), V(1.95, 7.1, z + lean), V(1.75, 6.2, z + lean * 0.5), V(1.02, 5.38, z * 0.8)], c = new CatmullRomCurve3(pts), cut = whole;
    grow(Array.from({ length: 6 }, (_, i) => c.getPointAt((i / 5) * cut)), (t) => (cut < 1 ? lerp(r0 * 1.3, 0.025, t * t) : r0 * (1.25 - Math.sin(t * Math.PI) * 0.4)), cut < 1 ? 'loin' : z > 0 ? 'ribA' : 'ribB', { k: 0.09, to: late, amp: 0.2 });
  }
  // roots that hold the heart
  for (let i = 0; i < 9; i++) {
    if (Math.cos(i * 0.698 + 0.3) > -0.3) continue; // none in front, where they would hide it
    const a = i * 0.698 + 0.3, up = i % 3 !== 2, from = V(0.35 + Math.cos(a) * 0.9, up ? 8.35 : 5.95, 0.1 + Math.sin(a) * 0.95), to = HEART.clone().add(V(Math.cos(a) * 0.3 - 0.12, up ? 0.42 : -0.5, Math.sin(a) * 0.32));
    grow([from, from.clone().lerp(to, 0.5).add(V(Math.cos(a + 1) * 0.18 - 0.1, 0, Math.sin(a + 1) * 0.18)), to], (t) => lerp(0.17, 0.06, t), 'loin', { k: 0.08, to: late, amp: 0.15 });
  }
}

// ---- hair in heavy locks: long blades laid over each other like shingles, added to the skin afterwards
const woodNear = (p: Vector3) => { let d = 1e9; for (const q of prims) if (q.mat === 'root') d = Math.min(d, dist(q, p.x, p.y, p.z)); return d; };
// the ears are made now, so that the hair can keep clear of them, and joined on afterwards
const before = prims.length; ears.forEach((f) => f()); const held = prims.splice(before);
interface Lock { pts: Vector3[]; out: Vector3[]; fat: number; tone: number; bone: BoneName | null }
const locks: Lock[] = [];
function lock(p0: Vector3, dir: Vector3, len: number, fat: number, o: { bone?: BoneName; tone?: number; out?: number; sag?: number; lay?: number; thin?: boolean; brow?: boolean } = {}) {
  if (woodNear(p0) < fat * 0.3) return;
  { const q = p0.clone().sub(h(0, 0, 0)), al = q.dot(HEAD_DIR) / S; if (!o.brow && al > 0.12 && q.dot(HEAD_UP) / S > -1.1 && p0.y > 9.6) return; } // none on the cheek
  if (p0.x > 0.78 && p0.z > 1.5 && p0.y < 8.6 && p0.y > 4) return; // that side is a tree: no hair on the bole
  const n = 8, lay = o.lay ?? 0.03, pts = [onSkin(p0.clone(), lay - 0.16)], outs = [outward(pts[0])], d = dir.clone().normalize(), curl = (r() - 0.5) * 0.5;
  for (let i = 1; i <= n; i++) {
    const t = i / n, p = pts[i - 1].clone().addScaledVector(d, len / n), g = outward(p), side = new Vector3().crossVectors(g, d);
    d.addScaledVector(g, -d.dot(g) * 0.75).addScaledVector(side, curl * Math.sin(t * 5) * 0.3).add(V(0, -(o.sag ?? 0.1), 0)).normalize();
    onSkin(p, lay + (o.out ?? 0.2) * t * t + 0.1 * Math.sin(t * Math.PI)); p.y = Math.max(p.y, 0.05); pts.push(p); outs.push(g);
  }
  const tone = o.tone ?? r();
  if (pts.some((p, i) => p.y > p0.y + 1.2 || solid(p.x, p.y, p.z) > 0.8 || (i > 0 && p.distanceTo(pts[i - 1]) > (len / n) * 2.5 + 0.2))) return; // slid off the body
  { const u = p0.y > 4.5 ? outs.findIndex((g, i) => i > 3 && g.y < -0.62) : -1; if (u > 0) pts.length = outs.length = u; } // it does not creep on under the belly
  if (pts.some((p) => EAR.some((e) => dist(e, p.x, p.y, p.z) < 0.22))) return; // nothing hangs across an ear
  locks.push({ pts, out: outs, fat, tone, bone: o.bone ?? null });
  // finer strands slip out on either side
  if (!o.thin) for (const s of [1, -1]) if (r() < 0.75) lock(p0.clone().add(V((r() - 0.5) * fat, -r() * len * 0.3, s * fat * 0.7)), dir.clone().add(V((r() - 0.5) * 0.4, 0, s * 0.18)), len * lerp(0.7, 1.05, r()), fat * lerp(0.3, 0.5, r()), { ...o, tone: clamp(tone + (r() - 0.5) * 0.5, 0, 1), out: (o.out ?? 0.2) * 1.3, thin: true });
}
{
  const F = V(0, -0.62, 0.78);
  const ruff = (t: number, n: number, from: number, to: number, len: number, fat: number) => {
    for (let i = 0; i < n; i++) {
      const g = lerp(from, to, (i + (r() - 0.5) * 0.35) / (n - 1)), c = t < 0 ? NECK[0].clone().add(V(0, t * 1.5, t * 0.5)) : neckAt.getPointAt(clamp(t + (r() - 0.5) * 0.05, 0, 1));
      const edge = smooth(to - 0.75, to + 0.1, g); if (t > 0 && r() < edge * 0.45) continue;
      const p = c.clone().addScaledVector(F, Math.cos(g) * lerp(2.2, 0.95, smooth(0.55, 0.85, t))).add(V(Math.sin(g) * 2.2, 0, 0)); if (solid(p.x, p.y, p.z) < 0) continue;
      const nk = neckAt.getTangentAt(clamp(t, 0, 1));
      const keel = t < 0.3 ? lerp(1.32, 0.78, smooth(0.1, 1.7, Math.abs(g + 0.25))) : 1;
      lock(onSkin(p), V(Math.sin(g) * 0.12, -0.86, 0).addScaledVector(nk, -0.32), len * keel * lerp(t < 0.1 ? 0.6 : 0.8, 1.22, r()) * lerp(1, 0.45 + 0.4 * r(), edge), fat * lerp(0.75, 1.2, r()) * lerp(1, 0.6, edge), { out: 0.24, tone: r() });
    }
  };
  // in tiers, each lying over the one below; laid from the bottom up
  const row = (t: number, n: number, from: number, to: number, len: number, fat: number) => ruff(t, n, from, to, len, fat);
  row(-0.5, 9, -2.2, -0.55, 1.2, 0.3); row(-0.34, 10, -2.3, -0.35, 1.4, 0.3); row(-0.18, 11, -2.3, -0.05, 1.6, 0.32); row(-0.05, 11, -2.5, 0.4, 1.7, 0.32); row(0.08, 12, -2.6, 1.05, 1.8, 0.34); row(0.24, 12, -2.7, 1.35, 1.8, 0.34);
  row(0.4, 12, -2.8, 1.35, 1.7, 0.32); row(0.55, 13, -2.9, 1.3, 1.55, 0.29); row(0.7, 12, -2.9, 1.3, 1.35, 0.26); row(0.84, 11, -2.9, 1.25, 1.1, 0.22); row(0.96, 8, -2.4, 1.2, 0.85, 0.18);
  // the crest, swept back over the withers on the side the tree has left bare
  for (let i = 0; i < 9; i++) { const t = i / 8, c = neckAt.getPointAt(1 - t * 0.95); lock(onSkin(c.clone().add(V(-0.32 - t * 0.35, 1.2, -1.2))), V(-0.42, -0.42, -0.8), lerp(0.9, 1.8, t), lerp(0.2, 0.36, t), { out: 0.34, tone: r() }); }
  // a forelock between the horns
  for (let i = 0; i < 6; i++) { const s = lerp(-0.3, 0.16, i / 5); lock(onSkin(h(0.1 + (i % 2) * 0.12, 0.75, s)), HEAD_DIR.clone().add(V(s * 0.5, 0.05, 0)), lerp(0.7, 1.05, r()), 0.17, { out: 0.1, tone: 0.4 + r() * 0.5, sag: 0.02, brow: true, bone: 'head' }); }
  // a beard under the jaw, longest at the throat; it hangs free of the skin
  for (let i = 0; i < 11; i++) {
    const u = i / 10, q = ((i % 3) - 1) * 0.13 + (r() - 0.5) * 0.06, len = lerp(1.25, 0.5, u) * lerp(0.8, 1.15, r()), a0 = open(h(lerp(0.75, 2.15, u), lerp(-0.55, -0.5, u), q)), away = V(q * 0.8, 0.1, 1).normalize();
    const pts = Array.from({ length: 9 }, (_, j) => a0.clone().add(V(q * 0.5 * (j / 8), -len * (j / 8), -0.16 * len * (j / 8) ** 2)));
    locks.push({ pts, out: pts.map(() => away.clone()), fat: lerp(0.24, 0.13, u), tone: 0.45 + r() * 0.5, bone: 'jaw' });
  }
  // short soft hair up the throat, so that beard and mane are one coat
  for (let i = 0; i < 9; i++) for (const q of [-0.62, -0.3, 0.02, 0.32]) { const t = lerp(0.6, 0.98, i / 8), c = neckAt.getPointAt(t); lock(onSkin(c.clone().add(V(q + (r() - 0.5) * 0.14, -0.62, 0.72))), V(q * 0.25, -1, -0.12), lerp(1.1, 0.6, i / 8) * lerp(0.8, 1.2, r()), lerp(0.2, 0.13, i / 8), { out: 0.07, tone: 0.45 + r() * 0.5, thin: true, brow: true }); }
  // cape over the right shoulder
  for (let i = 0; i < 7; i++) lock(onSkin(V(-1.2 - i * 0.03, 9.1 - i * 0.12, 3.4 - i * 0.42)), V(-0.35, -1, -0.12 - i * 0.03), lerp(1.8, 1.3, i / 6), 0.36, { out: 0.2, tone: 0.5 + r() * 0.5 });
  // a short plume of a tail
  for (let i = 0; i < 15; i++) { const u = Math.floor(i / 3) / 4, q = (i % 3) - 1; lock(onSkin(V(q * 0.2, lerp(7.4, 8.3, u), lerp(-5.8, -5.5, u))), V(q * 0.22, -0.86, -0.46), lerp(0.85, 1.3, r()), lerp(0.2, 0.13, u), { bone: 'tail', out: 0.16, tone: 0.55 + r() * 0.4, sag: 0.12, thin: true }); }
  for (let i = 0; i < 9; i++) lock(onSkin(V(-1.4 + (r() - 0.5) * 0.4, lerp(5.9, 4.5, i / 8), 2.05 + (i / 8) * 0.25)), V((r() - 0.5) * 0.2, -1, -0.25), lerp(0.95, 0.6, i / 8) * lerp(0.8, 1.2, r()), 0.2, { bone: 'radR', out: 0.18, tone: 0.35 + r() * 0.4, thin: true });
  // feathering over the hooves: it starts high and thin down the back of the leg, and spills over the hoof
  for (const [x, z, bone, thick] of [[-1.36, 2.85, 'canR', 0.8], [1.24, -4.25, 'metL', 1.1], [-1.24, -4.25, 'metR', 0.95]] as [number, number, BoneName, number][]) for (const [y, n, len] of [[2.7, 7, 1.15], [2.35, 11, 1.1], [2.0, 15, 0.95], [1.72, 18, 0.78], [1.45, 18, 0.55]]) for (let i = 0; i < n; i++) {
    const spread = y > 2.5 ? 0.9 : y > 2 ? 1.5 : 3.14, a = -Math.PI / 2 + ((i + 0.5 + (r() - 0.5) * 0.7) / n - 0.5) * 2 * spread, back = 0.5 - 0.5 * Math.sin(a);
    lock(onSkin(V(x + Math.cos(a) * 0.5, y + (r() - 0.5) * 0.3, z + Math.sin(a) * 0.5)), V(Math.cos(a) * 0.14, -1, Math.sin(a) * 0.14 - 0.08), len * thick * lerp(0.55, 1.2, back) * lerp(0.65, 1.25, r()), lerp(0.08, 0.15, r()) * (y > 2.4 ? 0.8 : 1), { bone, out: (y > 2 ? 0.0 : 0.02) + r() * (y > 2 ? 0.03 : 0.08), tone: 0.6 + r() * 0.4, sag: 0.22, thin: true });
  }
}

for (const e of held) prims.push(e);
chin();

// ---- which bones a place on the skin follows: whichever parts lie nearest pull hardest, and all that hangs on the neck shares its bend
const NECKS = ['chest', 'neck0', 'neck1', 'neck2', 'neck3'].map((b) => BONE_INDEX[b as BoneName]);
function follow(list: Prim[], ds: number[], best: number, stiff: number, y: number, z: number) {
  const pull = new Map<number, number>(); let neck = 0;
  list.forEach((p, i) => { const w = Math.exp(-(ds[i] - best) * stiff); if (NECKS.includes(p.bone) && p.chain !== 9999) neck = Math.max(neck, w); else if (w > (pull.get(p.bone) ?? 0)) pull.set(p.bone, w); });
  if (neck > 0) neckShare(y, z).forEach((v, i) => { if (v > 0.001) pull.set(NECKS[i], Math.max(pull.get(NECKS[i]) ?? 0, neck * v)); });
  const top = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4);
  return { top, sum: top.reduce((a, b) => a + b[1], 0) };
}

// ---- turning it into a skin ---------------------------------------------------------------------
type Near = [Prim[], Prim[], Prim[]];
function field(x: number, y: number, z: number, near: Prim[], cuts: Prim[], add: Prim[]) {
  let d = blend(1e9, near, x, y, z);
  for (const p of cuts) d = smax(d, -dist(p, x, y, z), p.k);
  d = blend(d, add, x, y, z);
  return Math.max(d, 0.02 - y);
}
const touching = (list: Prim[], lo: number[], hi: number[], m: number) => list.filter((p) => p.lo[0] < hi[0] + m && p.hi[0] > lo[0] - m && p.lo[1] < hi[1] + m && p.hi[1] > lo[1] - m && p.lo[2] < hi[2] + m && p.hi[2] > lo[2] - m);
interface Skin { pos: number[]; idx: number[]; near: Near[]; part: number }
/** Surface nets over blocks, keeping only the blocks the skin passes through. */
function mesh(lo: number[], hi: number[], h0: number, keep: (x: number, y: number, z: number) => boolean, part = 0) {
  const mine = (l: Prim[]) => l.filter((p) => p.part === part), A0 = mine(prims), A1 = part ? carve : mine(carve), A2 = mine(late);
  const out: Skin = { pos: [], idx: [], near: [], part }, n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h0));
  const BL = 8, vert = new Map<number, number>(), key = (i: number, j: number, k: number) => (i * (n[1] + 2) + j) * (n[2] + 2) + k, vals = new Map<number, number>(), blocks: { b: number[]; q: Near }[] = [];
  for (let bi = 0; bi < n[0]; bi += BL) for (let bj = 0; bj < n[1]; bj += BL) for (let bk = 0; bk < n[2]; bk += BL) {
    const a = [lo[0] + bi * h0, lo[1] + bj * h0, lo[2] + bk * h0], b = a.map((v) => v + BL * h0);
    const q: Near = [touching(A0, a, b, 0.5), touching(A1, a, b, 0.3), touching(A2, a, b, 0.2)];
    if (!q[0].length && !q[2].length) continue;
    const c = a.map((v, i) => (v + b[i]) / 2);
    if (Math.abs(field(c[0], c[1], c[2], ...q)) > BL * h0 * 1.5 && q[2].length === 0) continue;
    blocks.push({ b: [bi, bj, bk], q });
  }
  const at = (i: number, j: number, k: number, q: Near) => {
    const K = key(i, j, k); let v = vals.get(K);
    if (v === undefined) { v = field(lo[0] + i * h0, lo[1] + j * h0, lo[2] + k * h0, ...q); vals.set(K, v); }
    return v;
  };
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = new Array(8);
  for (const { b, q } of blocks) for (let i = b[0]; i < Math.min(n[0], b[0] + BL); i++) for (let j = b[1]; j < Math.min(n[1], b[1] + BL); j++) for (let k = b[2]; k < Math.min(n[2], b[2] + BL); k++) {
    let mask = 0;
    for (let o = 0; o < 8; o++) { c[o] = at(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2), q); if (c[o] < 0) mask |= 1 << o; }
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [e, f] of E) if ((c[e] < 0) !== (c[f] < 0)) { const t = c[e] / (c[e] - c[f]); x += lerp(e & 1, f & 1, t); y += lerp((e >> 1) & 1, (f >> 1) & 1, t); z += lerp(e >> 2, f >> 2, t); m++; }
    vert.set(key(i, j, k), out.pos.length / 3); out.near.push(q);
    out.pos.push(lo[0] + (i + x / m) * h0, lo[1] + (j + y / m) * h0, lo[2] + (k + z / m) * h0);
  }
  for (const { b, q } of blocks) for (let i = Math.max(1, b[0]); i < Math.min(n[0], b[0] + BL); i++) for (let j = Math.max(1, b[1]); j < Math.min(n[1], b[1] + BL); j++) for (let k = Math.max(1, b[2]); k < Math.min(n[2], b[2] + BL); k++) {
    const v0 = at(i, j, k, q);
    for (let ax = 0; ax < 3; ax++) {
      const v1 = at(i + (ax === 0 ? 1 : 0), j + (ax === 1 ? 1 : 0), k + (ax === 2 ? 1 : 0), q);
      if ((v0 < 0) === (v1 < 0)) continue;
      const u = (ax + 1) % 3, w = (ax + 2) % 3, id = (du: number, dw: number) => { const o = [i, j, k]; o[u] -= du; o[w] -= dw; return vert.get(key(o[0], o[1], o[2])); };
      const A = id(1, 1), B = id(0, 1), C = id(0, 0), D = id(1, 0);
      if (A === undefined || B === undefined || C === undefined || D === undefined) continue;
      if (!keep(out.pos[C * 3], out.pos[C * 3 + 1], out.pos[C * 3 + 2])) continue;
      if (v0 < 0) out.idx.push(A, B, C, A, C, D); else out.idx.push(A, C, B, A, D, C);
    }
  }
  return out;
}

const t0 = Date.now();
// body, head and crown are meshed at different fineness; they meet on exactly the same surface
const cutAt = (y: number, z: number) => (y - 10.6) * 0.75 + (z - 5.9) * 0.66, TOP = 13.1;
const parts = [
  mesh([-3.0, -0.1, -7.0], [3.6, 13.6, 7.8], 0.072 * FINE, (_x, y, z) => cutAt(y, z) < 0.08),
  mesh([-2.9, 8.6, 4.4], [2.9, 13.4, 11.0], 0.046 * FINE, (_x, y, z) => cutAt(y, z) > 0 && y < TOP + 0.05),
  mesh([-6.6, 12.9, 2.3], [6.2, 20.4, 10.0], 0.062 * FINE, (_x, y) => y > TOP),
  mesh([0.1, 4.0, 1.4], [2.7, 8.4, 4.2], 0.07 * FINE, () => true, 1),
  mesh([0.0, 2.0, 1.2], [2.8, 6.6, 4.3], 0.06 * FINE, () => true, 2),
  mesh([-0.8, -0.1, 0.4], [3.6, 3.8, 5.4], 0.062 * FINE, () => true, 3),
];
console.log('meshed', ((Date.now() - t0) / 1000).toFixed(1) + 's', parts.map((p) => p.pos.length / 3).join(' '));
const P: number[] = [], N: number[] = [], C: number[] = [], X: number[] = [], F: number[] = [], SI: number[] = [], SW: number[] = [], IDX: number[] = [];
const col = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const mixc = (a: number[], b: number[], t: number) => { const k = clamp(t, 0, 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const RUST = col('#8f5a38'), UMBER = col('#66432f'), GOLDEN = col('#bd8f58'), SOOT = col('#4f3426'), CREAM = col('#ead9b6'), SILVER = col('#cdbfa2'), SHADE = col('#7d6a55');
const WOOD = col('#84705a'), WOODD = col('#38281d'), PALE = col('#dad6c6'), HEARTWOOD = col('#552710'), BONE = col('#f1ebdb'), BONED = col('#77654f'), HOOF = col('#4a3a30'), NOSE = col('#4a3832'), PINK = col('#4a221d'), TONGUE = col('#a35a50'), LIP = col('#4a342b'), SOCKET = col('#4b2c1f'), EARIN = col('#7d4f3c'), PIT = col('#1d110e'), HOAR = col('#d9cfbb');
const bark0 = BONE_INDEX.earL, bark1 = BONE_INDEX.earR;
const poll = h(0, 0, 0);
for (const part of parts) {
  const map = new Map<number, number>();
  for (const v of part.idx) if (!map.has(v)) {
    map.set(v, P.length / 3);
    const x = part.pos[v * 3], y = part.pos[v * 3 + 1], z = part.pos[v * 3 + 2], q = part.near[v], e = 0.014;
    const f = (a: number, b: number, c: number) => field(a, b, c, ...q);
    const n = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
    let ao = 1;
    const own = (l: Prim[]) => (part.part ? l.filter((p) => p.part === part.part) : l), wide: Near = [own(touching(prims, [x, y, z], [x, y, z], 0.9)), touching(carve, [x, y, z], [x, y, z], 0.9), own(touching(late, [x, y, z], [x, y, z], 0.9))];
    for (const [d, w] of [[0.07, 0.3], [0.22, 0.32], [0.6, 0.38]]) ao -= w * clamp(1 - field(x + n.x * d, y + n.y * d, z + n.z * d, ...wide) / d, 0, 1);
    // what it is made of, and which bones it follows: whichever parts lie nearest pull hardest
    const near: Record<Mat, number> = { hide: 1e9, root: 1e9, bone: 1e9, hoof: 1e9, nose: 1e9, skin: 1e9, lock: 1e9, tongue: 1e9, lip: 1e9 }, all = [...q[0], ...q[2]], ds = all.map((p) => dist(p, x, y, z));
    let best = 1e9, grainOf: Prim | null = null, gd = 1e9;
    all.forEach((p, i) => { const d = ds[i]; best = Math.min(best, d); if (d < near[p.mat]) { near[p.mat] = d; } if ((p.mat === 'root' || p.mat === 'bone') && p.kind === 'cone' && d < gd) { gd = d; grainOf = p; } });
    const stiff = lerp(5.5, 15, smooth(0.12, 0.0, near.root - Math.min(near.hide, near.bone)) * smooth(5.8, 4.8, y));
    const { top, sum } = follow(all, ds, best, stiff, y, z);
    const soft = Math.min(near.hide, near.lock), over = (d: number, w: number) => smooth(w, 0, d - Math.min(best, 0) * 0 - Math.max(0, best));
    let bark = near.root < 0.09 ? smooth(0.035, -0.02, near.root - Math.min(soft, near.bone)) : 0;
    if (near.root < 0.02) bark = Math.max(bark, smooth(0.03, 0.0, near.root));
    const bone = near.bone < 0.05 || (x < -1.2 && y > 12.4 && near.bone < 0.5) ? smooth(0.03, -0.01, near.bone - Math.min(soft, near.root)) : 0;
    const hoof = over(near.hoof, 0.05), nose = over(near.nose, 0.05), tongue = over(near.tongue, 0.04), lip = over(near.lip, 0.045);
    // inside the hollow and the flue
    let cave = 0; for (const p of [hollow, ...flue]) cave = Math.max(cave, smooth(0.16, 0.02, dist(p, x, y, z)));
    if (near.root < 0.03 && q[2].some((p) => p.mat === 'root' && dist(p, x, y, z) < 0.03)) cave *= 0.35;
    let skinD = 1e9, darkD = 1e9; for (const p of q[1]) if (p !== hollow && !flue.includes(p)) if (p.mat === 'nose' || p.mat === 'lip') darkD = Math.min(darkD, Math.abs(dist(p, x, y, z))); else skinD = Math.min(skinD, Math.abs(dist(p, x, y, z)));
    const inner = smooth(0.05, 0.01, skinD) * (1 - tongue) * (1 - bone), pit = smooth(0.06, 0.012, darkD);
    const hair = 0;
    // colour: russet body, dark legs, pale mane, darker mask
    const drift = fbm(x * 0.7 + z * 0.45 + 4, y * 0.6 + z * 0.3), patch = fbm(z * 1.3 + 8, y * 1.3 + x);
    let c = mixc(RUST, UMBER, smooth(7.2, 5.2, y + (drift - 0.5) * 1.6));
    c = mixc(c, GOLDEN, smooth(0.42, 0.72, drift) * 0.75 * smooth(6.2, 8.2, y) + smooth(0.55, 0.75, patch) * 0.25);
    c = mixc(c, SOOT, smooth(5.0, 3.4, y + (drift - 0.5)) * 0.85);
    // light and shadow painted into the coat: furrows between the muscles are dark and cool, swells and backs of the forms catch the sun
    if (y < 9.6 && bark < 0.5) {
      const o = 0.34, deep = clamp((o - field(x + n.x * o, y + n.y * o, z + n.z * o, ...q)) / 0.2, 0, 1), swell = clamp((field(x - n.x * o, y - n.y * o, z - n.z * o, ...q) + o) / 0.16, 0, 1);
      c = mixc(c, [0.2, 0.115, 0.1], deep * 0.78); c = mixc(c, [0.76, 0.5, 0.3], swell * 0.42 * smooth(-0.35, 0.5, n.y + 0.25)); c = mixc(c, [0.27, 0.15, 0.115], smooth(-0.05, -0.75, n.y) * 0.6);
      c = mixc(c, [0.78, 0.56, 0.36], smooth(0.45, 0.95, n.y) * smooth(-0.6, -2.2, z) * 0.34);
    }
    const neck = smooth(3.4, 4.9, z + (y - 8) * 0.2 + (drift - 0.5)) * smooth(5.0, 6.2, y);
    c = mixc(c, SHADE, neck * 0.85);
    c = mixc(c, CREAM, smooth(-4.5, -5.0, z) * smooth(6.4, 7.3, y) * 0.9);
    const a = V(x, y, z).sub(poll), al = unsnub(a.dot(HEAD_DIR) / S), au = a.dot(HEAD_UP) / S;
    if (al > -0.5 && y > 9.6 && y < 13.2 && hair < 0.5) {
      let m = mixc(SHADE, UMBER, smooth(-0.1, 0.5, al));
      m = mixc(m, CREAM, smooth(0.3, 0.12, Math.abs(x) + (drift - 0.5) * 0.1) * smooth(0.55, 1.5, al) * smooth(0.0, 0.22, au) * 0.8);
      const ex = al - 1.03, ey = au - 0.11, ring = Math.hypot(ex * 0.8, ey);
      // age has silvered the brow, the rings of the eyes and the muzzle; a dark line runs from the eye like a tear
      m = mixc(m, HOAR, smooth(0.5, 0.3, ring) * smooth(0.12, 0.24, ring) * (0.75 + (drift - 0.5)) * smooth(0.16, 0.3, Math.abs(x) / S));
      m = mixc(m, SOCKET, smooth(0.28, 0.18, ring) * 0.9);
      m = mixc(m, SOOT, smooth(0.09, 0.03, Math.abs(ey + 0.05 + ex * 0.3)) * smooth(0.1, 0.3, ex) * smooth(1.2, 0.7, ex) * 0.85);
      m = mixc(m, HOAR, smooth(1.85, 2.7, al + (drift - 0.5) * 0.9 - au * 0.5) * 0.62);
      m = mixc(m, CREAM, smooth(-0.3, -0.5, au) * smooth(3, 1.4, al) * 0.6);
      c = mixc(c, m, smooth(-0.5, 0.0, al) * smooth(9.6, 11.2, y));
    }
    const along = unsnub(V(x, y, z).sub(poll).dot(HEAD_DIR) / S), orbit = smooth(1.7, 1.35, along) * smooth(0.5, 0.7, along) * smooth(-0.25, -0.12, V(x, y, z).sub(h(1.03, 0.11, 0)).dot(HEAD_UP) / S);
    c = mixc(c, along < 0.4 ? mixc(EARIN, CREAM, smooth(0.45, 0.75, fbm(x * 5 + z * 3, y * 2)) * 0.5) : mixc(PIT, PINK, smooth(0.06, 0.26, near.lip) * smooth(1.5, 1.9, along)), inner * (1 - bark * 0.6)); c = mixc(c, NOSE, nose); c = mixc(c, LIP, lip); c = mixc(c, mixc(PIT, SOCKET, orbit), pit * (1 - bark * 0.5)); c = mixc(c, TONGUE, tongue);
    // horn: dark at the top, worn pale at the edge, with a ring for every winter
    c = mixc(c, mixc(mixc(NOSE, HOOF, smooth(0.62, 0.16, y)), PALE, (0.5 + 0.5 * Math.sin((y - z * 0.18) * 62 + drift * 4)) * 0.2 + smooth(0.12, 0.0, y) * 0.5), hoof);
    // wood: pale on the ridges, dark in the creases, silver toward the living bough
    const bole0 = x > 0.5 ? smooth(5.6, 6.6, y) * smooth(11.4, 10.2, y) * smooth(1.2, 1.8, z) * smooth(4.6, 4.0, z) * smooth(0.5, 1.0, x) : 0;
    const rel = grainOf ? clamp((relief(grainOf, x, y, z) / Math.max(0.01, (grainOf as Prim).amp) + 0.4) / 1.1, 0, 1) : 0.3;
    let w = mixc(mixc(WOOD, PALE, smooth(10.4, 13.4, y) * 0.75 + (drift - 0.4) * 0.4), WOODD, smooth(0.3, 0.8, rel) * 0.3);
    // years of sun have silvered every plane that faces the sky; below, it stays dark and wet
    w = mixc(w, PALE, smooth(0.0, 0.6, n.y + (drift - 0.5) * 0.3) * (1 - smooth(0.35, 0.8, rel)) * lerp(0.28, 0.5, smooth(6.0, 8.6, y))); w = mixc(w, WOODD, smooth(0.0, -0.55, n.y) * 0.8);
    // the great forms before the small ones: one silvered top plane where the sky falls on it, one quiet dark beneath
    if (bark > 0.05 && y < 13 && y > 1.2) {
      const e = 0.55, gx = field(x + e, y, z, ...q) - field(x - e, y, z, ...q), gy = field(x, y + e, z, ...q) - field(x, y - e, z, ...q), gz = field(x, y, z + e, ...q) - field(x, y, z - e, ...q), up = gy / (Math.hypot(gx, gy, gz) || 1) + gz * 0.1;
      w = mixc(w, WOODD, smooth(0.06, -0.4, up) * 0.6); w = mixc(w, PALE, smooth(0.1, 0.62, up) * (1 - smooth(0.45, 0.95, rel) * 0.4) * smooth(4.5, 7.5, y) * 0.8);
    }
    // where stump, bole and shoulder run together the trunk keeps one straight grain, with dark furrows in it
    if (bole0 > 0) { const g = Math.atan2(z - 2.85, x - 0.9), v = noise(g * 5.5 + noise(y * 0.7, 3) * 1.6, y * 0.32 + 9), fine = noise(g * 17, y * 0.9); w = mixc(w, WOOD, bole0 * 0.5); w = mixc(w, WOODD, bole0 * clamp(smooth(0.5, 0.3, v) * 0.85 + smooth(0.45, 0.2, fine) * 0.4, 0, 0.9)); w = mixc(w, PALE, bole0 * smooth(0.6, 0.8, v) * 0.35); }
    w = mixc(w, HEARTWOOD, smooth(12.2, 11.2, y) * smooth(10.9, 11.4, y) * smooth(2.4, 1.2, Math.abs(z - 1.3)) * 0.16);
    cave *= smooth(11.7, 10.9, y);
    c = mixc(c, w, bark);
    c = mixc(c, mixc(mixc(BONE, BONED, Math.min(0.6, smooth(14.4, 12.6, y) * 0.45 + smooth(0.3, 0.9, rel) * 0.35)), BONED, smooth(0.5, 0.85, drift) * 0.2), bone);
    // the rim of the palm is stained dark, so that the pale blade is drawn clear of whatever stands behind it
    if (bone > 0 && x < -1.7 && y > 13.2) c = mixc(c, WOODD, bone * smooth(0.75, 0.35, Math.abs(n.dot(PALM.W))) * 0.62);
    c = mixc(c, HEARTWOOD, cave * 0.85);
    // moss lies on everything that faces the sky
    const mossy = clamp(smooth(0.15, 0.8, n.y) * bark * (0.45 + drift) * smooth(12.2, 11.0, y) + smooth(0.45, 0.95, n.y) * smooth(7.6, 8.6, y) * smooth(4.4, 2.8, z) * smooth(-5.2, -3.6, z) * (drift - 0.12) * (1 - hair) + bark * smooth(-0.3, 0.7, n.y) * smooth(2.2, 0.6, y) * 0.2, 0, 1) * (1 - cave) * (1 - bone) * (al > 0.2 && y > 9.6 ? 0.2 : 1) * (z < -3 && y < 5 ? 0.25 : 1) * lerp(1, smooth(0.42, 0.62, drift), smooth(8.0, 9.0, y) * 0.75);
    const plain = 1 - Math.max(bark, bone, hoof, nose, inner, cave, tongue, lip, pit), onEar = top[0][0] === bark0 || top[0][0] === bark1;
    const legs = smooth(5.6, 4.3, y), onHeadNow = al > 0.05 && z > 6.7 && y > 9;
    const fur = onEar ? 0.03 : onHeadNow ? 0.06 : clamp(lerp(0.24, 0.09, legs) + hair * lerp(0.35, 0.2, legs) + smooth(4.7, 5.4, z) * smooth(8, 7, y) * 0.3, 0, 1);
    const glow = clamp(smooth(2.6, 0.3, Math.hypot(x - HEART.x, y - HEART.y, (z - HEART.z) * 0.9)) * (0.3 + cave * 0.7) + cave * smooth(12.6, 8, y), 0, 1);
    // which way hair and grain lie
    const g = grainOf as Prim | null, fl = V(0, 0, 0);
    if (Math.max(bark, bone) > 0.4 && g) { fl.fromArray(g.A); if (bole0 > 0) { if (fl.y > 0) fl.negate(); fl.lerp(V(0, -1, 0.06), bole0); } }
    else if (onHeadNow) fl.copy(HEAD_DIR).negate().add(V(Math.sign(x) * 0.25, -0.15, 0));
    else { const nk = smooth(3.0, 4.6, z) * smooth(6.4, 7.2, y); fl.set(0, lerp(-0.42 - legs, -1, nk), lerp(-0.9 + legs * 0.8, -0.28, nk)); }
    fl.addScaledVector(n, -fl.dot(n)).normalize();
    if (y < 5.3) { n.y /= 1.25; n.normalize(); }
    const b0 = BONES[top[0][0]], broader = b0 === 'jaw' || b0 === 'head' ? 1 : broad(y);
    n.x /= broader; n.normalize(); fl.x *= broader; fl.normalize();
    // where a rib is rooted in the rim it is stained like the rim, so that when it springs open no black stub is left
    if (b0 === 'ribA' || b0 === 'ribB') { const end = Math.max(smooth(7.7, 8.2, y), smooth(6.35, 5.9, y)); c = mixc(c, [0.3, 0.19, 0.12], end * 0.75); ao = lerp(ao, Math.max(ao, 0.7), end); }
    P.push(x * broader, lift(y), z); N.push(n.x, n.y, n.z); F.push(fl.x, fl.y, fl.z, bone);
    C.push(...c.map((q2) => Math.round(clamp(q2, 0, 1) * 255)), Math.round(clamp(ao, 0.1, 1) * 255));
    X.push(Math.round(bark * 255), Math.round(glow * 255), Math.round(clamp(fur * plain * smooth(0.02, 0.22, near.root) * smooth(1.95, 2.25, Math.hypot(x - HEART.x, y - HEART.y, z - HEART.z)), 0, 1) * 255), Math.round(mossy * 255));
    let left = 255; const w4 = [0, 0, 0, 0], i4 = [0, 0, 0, 0];
    top.forEach(([b, w2], i) => { i4[i] = b; w4[i] = Math.round((w2 / sum) * 255); left -= w4[i]; });
    w4[0] += left; SI.push(...i4); SW.push(...w4);
  }
  for (const v of part.idx) IDX.push(map.get(v)!);
}
// where hide and bark meet, the border is drawn soft, or it would follow the edges of the triangles
{
  const nv = P.length / 3, near: number[][] = Array.from({ length: nv }, () => []); for (let i = 0; i < IDX.length; i += 3) for (let k = 0; k < 3; k++) near[IDX[i + k]].push(IDX[i + ((k + 1) % 3)], IDX[i + ((k + 2) % 3)]);
  for (let t = 0; t < 5; t++) { const x = X.slice(), c = C.slice(); for (let i = 0; i < nv; i++) { const q = near[i]; if (!q.length || F[i * 4 + 3] > 0) continue; let lo = 255, hi = 0, a = 0; for (const j of q) { lo = Math.min(lo, x[j * 4]); hi = Math.max(hi, x[j * 4]); a += x[j * 4]; } if (hi - lo < 25) continue; X[i * 4] = Math.round((x[i * 4] + a / q.length) / 2); for (let k = 0; k < 3; k++) { let b = 0; for (const j of q) b += c[j * 4 + k]; C[i * 4 + k] = Math.round(c[i * 4 + k] * 0.6 + (b / q.length) * 0.4); } } }
}
// the locks of hair, each a swept blade with a raised spine
for (const l of locks) {
  const m = l.pts.length, K = 8, first = P.length / 3, w: number[][] = [], frames = l.pts.map((p, i) => {
    const t = l.pts[Math.min(m - 1, i + 1)].clone().sub(l.pts[Math.max(0, i - 1)]).normalize(), o = l.out[i].clone().addScaledVector(t, -l.out[i].dot(t)).normalize();
    return { p, t, o, s: new Vector3().crossVectors(t, o) };
  });
  for (let i = 0; i < m; i++) {
    const { p, t, o, s } = frames[i], u = i / (m - 1), wide = l.fat * (0.16 + 0.96 * Math.sin(Math.min(1, u * 2.1 + 0.04) * Math.PI * 0.5)) * Math.pow(Math.max(0, 1 - Math.pow(u, 2.4)), 0.7);
    // bones: as the skin beneath
    let pull = new Map<number, number>();
    if (l.bone) pull.set(BONE_INDEX[l.bone], 1);
    else { let best = 1e9; const near: [Prim, number][] = []; for (const q of prims) if (q.mat !== 'root' && p.x > q.lo[0] - 1.5 && p.x < q.hi[0] + 1.5 && p.y > q.lo[1] - 1.5 && p.y < q.hi[1] + 1.5 && p.z > q.lo[2] - 1.5 && p.z < q.hi[2] + 1.5) { const d = dist(q, p.x, p.y, p.z); best = Math.min(best, d); near.push([q, d]); } pull = new Map(follow(near.map((n) => n[0]), near.map((n) => n[1]), best, 5.5, p.y, p.z).top); }
    const top = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0), si = [0, 0, 0, 0], sw = [0, 0, 0, 0]; let left = 255;
    top.forEach(([b, v], j) => { si[j] = b; sw[j] = Math.round((v / sum) * 255); left -= sw[j]; }); sw[0] += left; w.push(sw);
    const pale = l.bone === 'tail' ? smooth(-0.9, 0.25, u) : (l.bone ?? '').startsWith('can') || (l.bone ?? '').startsWith('met') ? smooth(-0.35, 0.3, u + (l.tone - 0.7) * 0.4) : smooth(1.9, 3.3, p.z + (p.y - 8) * 0.3);
    for (let j = 0; j < K; j++) {
      const g = (j / K) * 6.283, cx = Math.cos(g), up = Math.sin(g), top2 = up > 0 ? 0.46 * Math.pow(up, 1.3) : 0.12 * up;
      const q = p.clone().addScaledVector(s, cx * wide).addScaledVector(o, top2 * wide), n = o.clone().multiplyScalar(up > 0 ? 0.55 + up : -1).addScaledVector(s, cx * 0.95).normalize();
      const edge = 1 - Math.pow(Math.abs(cx), 2) * 0.35, tip = clamp(u + (up > 0 ? 0.08 : -0.2), 0, 1);
      const locky = mixc(mixc(SHADE, SILVER, smooth(0.0, 0.35, tip)), CREAM, smooth(0.15, 0.8, tip) * (0.62 + l.tone * 0.38)), dark = mixc(UMBER, mixc(RUST, GOLDEN, l.tone), smooth(0.05, 0.8, tip) * 0.85), c = mixc(dark, locky, pale);
      let y = q.y; if (y < 5.3) { n.y /= 1.25; n.normalize(); } const br = l.bone === 'head' ? 1 : broad(y); q.x *= br; n.x /= br; n.normalize(); y = lift(y);
      const f = t.clone().addScaledVector(n, -t.dot(n)).normalize();
      P.push(q.x, y, q.z); N.push(n.x, n.y, n.z); F.push(f.x, f.y, f.z, l.bone === 'head' ? 0 : -u); // how loosely it hangs
      C.push(...c.map((v) => Math.round(clamp(v * edge, 0, 1) * 255)), Math.round(clamp(lerp(0.55, 1, smooth(0.0, 0.4, u)) * (up < 0 ? 0.6 : 1), 0.1, 1) * 255));
      X.push(0, 0, Math.round(255 * (0.36 + 0.12 * u)), 0); SI.push(...si); SW.push(...sw);
      if (i) { const a = first + (i - 1) * K + j, b = first + (i - 1) * K + ((j + 1) % K); IDX.push(a, a + K, b, b, a + K, b + K); }
    }
  }
}
// packed: each channel on its own, as differences, so that it squeezes small
const nv = P.length / 3, lo = [-7, -0.2, -7.2], span = 28.5, chunks: Uint8Array[] = [];
const plane16 = (a: number[]) => { const o = new Uint8Array(a.length * 2); let was = 0; a.forEach((v, i) => { const d = (v - was) & 0xffff; was = v; o[i] = d & 255; o[a.length + i] = d >> 8; }); chunks.push(o); };
const plane8 = (a: number[], s: number) => { for (let c = 0; c < s; c++) { const o = new Uint8Array(a.length / s); let was = 0; for (let i = 0; i < o.length; i++) { const v = a[i * s + c] & 255; o[i] = (v - was) & 255; was = v; } chunks.push(o); } };
for (let c = 0; c < 3; c++) plane16(Array.from({ length: nv }, (_, i) => Math.round(clamp((P[i * 3 + c] - lo[c]) / span, 0, 1) * 65535)));
plane8(N.map((v) => Math.round(v * 127)), 3); plane8(F.map((v) => Math.round(v * 127)), 4); plane8(C, 4); plane8(X, 4); plane8(SI, 4); plane8(SW, 4);
{ const o = new Uint8Array(IDX.length * 3); let was = 0; IDX.forEach((v, i) => { const d = (v - was) & 0xffffff; was = v; o[i] = d & 255; o[IDX.length + i] = (d >> 8) & 255; o[IDX.length * 2 + i] = d >> 16; }); chunks.push(o); }
const raw = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0)); let off = 0; for (const c of chunks) { raw.set(c, off); off += c.length; }
const packed = zlibSync(raw, { level: 9 });
writeFileSync(new URL('../src/elk-skin.json', import.meta.url), JSON.stringify({ lo, span, count: nv, tris: IDX.length / 3, data: Buffer.from(packed).toString('base64') }));
console.log('locks', locks.length, 'verts', nv, 'triangles', IDX.length / 3, ((Date.now() - t0) / 1000).toFixed(1) + 's', 'parts', prims.length, carve.length, late.length, 'packed', (packed.length / 1e6).toFixed(2) + ' MB');
void STUMP;
