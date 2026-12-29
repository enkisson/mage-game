// Sculpts the hero as one skin and bakes it to src/elf-skin.json.
// Usage: npx vite-node tools/elf-sculpt.ts [coarseness, 1 = final]
import { writeFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { zlibSync } from 'three/addons/libs/fflate.module.js';
import { ARM, BONE_INDEX, BoneName, FORE, J, UPPER, hand, mirror } from '../src/elf-rig';
import { clamp, lerp, smooth } from '../src/math';

const COARSE = Number(process.argv[2] ?? 1);
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
type Mat = 'skin' | 'hair' | 'tunic' | 'trim' | 'hose' | 'leather' | 'dark' | 'gold' | 'glove' | 'lip' | 'steel' | 'cloak' | 'sleeve';
interface Prim {
  kind: 'cone' | 'ell' | 'ring'; bone: number; mat: Mat; k: number; side: number; carve: boolean; stiff: number;
  a: Vector3; b: Vector3; ra: number; rb: number; f: Vector3 | null; fs: number;
  ux: Vector3; uy: Vector3; uz: Vector3; r: Vector3; lo: number[]; hi: number[];
}
const prims: Prim[] = [];
let SIDE = 0;
const X = V(1, 0, 0), Yv = V(0, 1, 0), Z = V(0, 0, 1);
function add(p: Partial<Prim> & { kind: Prim['kind']; bone: BoneName | number; mat: Mat }, reach: number, c: Vector3, c2 = c) {
  const q: Prim = { k: 0.02, side: SIDE, carve: false, stiff: 1, a: c, b: c2, ra: 0, rb: 0, f: null, fs: 1, ux: X, uy: Yv, uz: Z, r: V(1, 1, 1), lo: [], hi: [], ...p, bone: typeof p.bone === 'number' ? p.bone : BONE_INDEX[p.bone] };
  const m = reach + q.k + 0.01;
  q.lo = [Math.min(c.x, c2.x) - m, Math.min(c.y, c2.y) - m, Math.min(c.z, c2.z) - m]; q.hi = [Math.max(c.x, c2.x) + m, Math.max(c.y, c2.y) + m, Math.max(c.z, c2.z) + m];
  prims.push(q); return q;
}
/** A rounded limb between two points; `flat` squashes it along an axis. */
const cone = (bone: BoneName, a: Vector3, b: Vector3, ra: number, rb: number, mat: Mat = 'skin', k = 0.02, flat: [Vector3, number] | null = null) =>
  add({ kind: 'cone', bone, mat, k, ra, rb, f: flat ? flat[0].clone().normalize() : null, fs: flat ? flat[1] : 1 }, Math.max(ra, rb), a, b);
const ell = (bone: BoneName, c: Vector3, rx: number, ry: number, rz: number, mat: Mat = 'skin', k = 0.02, basis: Vector3[] | null = null) =>
  add({ kind: 'ell', bone, mat, k, r: V(rx, ry, rz), ...(basis ? { ux: basis[0], uy: basis[1], uz: basis[2] } : {}) }, Math.max(rx, ry, rz), c);
/** A ring round the axis `n`. */
const ring = (bone: BoneName, c: Vector3, n: Vector3, R: number, r: number, mat: Mat, k = 0.01, oval = 1) =>
  add({ kind: 'ring', bone, mat, k, uy: n.clone().normalize(), ra: R, rb: r, fs: oval }, R + r, c);
const d3 = V(0, 0, 0);
function dist(p: Prim, x: number, y: number, z: number) {
  if (p.kind === 'ell') {
    const px = x - p.a.x, py = y - p.a.y, pz = z - p.a.z;
    const lx = (px * p.ux.x + py * p.ux.y + pz * p.ux.z) / p.r.x, ly = (px * p.uy.x + py * p.uy.y + pz * p.uy.z) / p.r.y, lz = (px * p.uz.x + py * p.uz.y + pz * p.uz.z) / p.r.z;
    const k0 = Math.hypot(lx, ly, lz), k1 = Math.hypot(lx / p.r.x, ly / p.r.y, lz / p.r.z);
    return k1 < 1e-9 ? -Math.min(p.r.x, p.r.y, p.r.z) : (k0 * (k0 - 1)) / k1;
  }
  if (p.kind === 'ring') {
    const px = x - p.a.x, py = y - p.a.y, pz = z - p.a.z, h = px * p.uy.x + py * p.uy.y + pz * p.uy.z;
    // an oval ring: wider across the shoulders than front to back
    const rx = px - h * p.uy.x, rz = (pz - h * p.uy.z) / p.fs, ry = py - h * p.uy.y;
    return Math.hypot(Math.hypot(rx, ry, rz) - p.ra, h) - p.rb;
  }
  let px = x - p.a.x, py = y - p.a.y, pz = z - p.a.z, s = 1;
  d3.subVectors(p.b, p.a);
  let bx = d3.x, by = d3.y, bz = d3.z;
  if (p.f) {
    const g = 1 / p.fs - 1, h = (px * p.f.x + py * p.f.y + pz * p.f.z) * g, hb = (bx * p.f.x + by * p.f.y + bz * p.f.z) * g;
    px += p.f.x * h; py += p.f.y * h; pz += p.f.z * h; bx += p.f.x * hb; by += p.f.y * hb; bz += p.f.z * hb; s = p.fs;
  }
  const l2 = bx * bx + by * by + bz * bz, t = l2 > 1e-12 ? clamp((px * bx + py * by + pz * bz) / l2, 0, 1) : 0;
  return (Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(p.ra, p.rb, t)) * s;
}
const smin = (a: number, b: number, k: number) => { const q = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - q * q * k * 0.25; };
const inBox = (p: Prim, x: number, y: number, z: number) => x > p.lo[0] && x < p.hi[0] && y > p.lo[1] && y < p.hi[1] && z > p.lo[2] && z < p.hi[2];

// ---- the hero -------------------------------------------------------------------------------------
// Tall and spare, long pale hair drawn back from pointed ears, a short green tunic belted at the waist,
// a leather guard on the bow shoulder and a long bracer on the bow arm, soft tall boots.
const each = (fn: (s: number, n: 'L' | 'R') => void) => { for (const s of [1, -1]) { SIDE = s; fn(s, s > 0 ? 'L' : 'R'); } SIDE = 0; };
const B = (n: string) => n as BoneName;

// trunk
ell('pelvis', V(0, 0.955, -0.005), 0.15, 0.1, 0.108, 'hose', 0.04);
cone('pelvis', V(0, 1.03, 0), V(0, 0.9, 0.002), 0.132, 0.165, 'trim', 0.03, [Z, 0.72]);
each((s, n) => { for (const z of [0.062, -0.07]) cone(B('thigh' + n), V(s * 0.078, 0.94, z), V(s * 0.085, 0.62, z * 1.05), 0.074, 0.084, 'trim', 0.012, [Z, 0.16]); });
// a green sash under the belt, two pouches, and a sheathed blade on the left hip
ell('spine1', V(0, 1.068, 0), 0.14, 0.022, 0.1, 'cloak', 0.006);
ell('pelvis', V(0.135, 0.95, 0.06), 0.03, 0.036, 0.022, 'leather', 0.006); ell('pelvis', V(-0.1, 0.95, -0.1), 0.032, 0.036, 0.022, 'leather', 0.006);
cone('pelvis', V(0.175, 0.99, 0.0), V(0.2, 0.6, -0.26), 0.02, 0.012, 'dark', 0.004, [X, 0.5]);
cone('pelvis', V(0.172, 1.0, 0.01), V(0.16, 1.06, 0.1), 0.013, 0.012, 'leather', 0.003);
ell('pelvis', V(0.2, 0.6, -0.26), 0.01, 0.022, 0.018, 'gold', 0.003); ell('pelvis', V(0.173, 1.0, 0.008), 0.014, 0.024, 0.012, 'gold', 0.003);
ell('spine1', V(0, 1.12, 0), 0.126, 0.11, 0.09, 'tunic', 0.05);
ell('spine2', V(0, 1.265, 0.004), 0.152, 0.135, 0.102, 'tunic', 0.05);
ell('chest', V(0, 1.375, 0.014), 0.166, 0.09, 0.104, 'tunic', 0.05);
ell('chest', V(0, 1.4, -0.034), 0.15, 0.095, 0.078, 'tunic', 0.05);
cone('chest', V(-0.07, 1.452, -0.006), V(0.07, 1.452, -0.006), 0.056, 0.056, 'tunic', 0.04);
ell('spine1', V(0, 1.036, 0), 0.146, 0.027, 0.106, 'leather', 0.006);
ell('spine1', V(0, 1.036, 0.102), 0.024, 0.028, 0.012, 'gold', 0.004);
// a second belt hangs to the right hip and carries the quiver
cone('pelvis', V(0.14, 1.02, 0), V(-0.165, 0.94, 0), 0.02, 0.02, 'leather', 0.004, [Yv, 0.6]).k = 0.004;
ring('pelvis', V(0, 0.975, 0), V(0.26, 1, 0), 0.152, 0.012, 'leather', 0.006, 0.72);
// a brooch at the throat
ell('chest', V(0, 1.468, 0.062), 0.011, 0.014, 0.007, 'gold', 0.003);
cone('neck', V(0, 1.455, -0.01), V(0, 1.59, 0.004), 0.05, 0.043, 'skin', 0.03);
ring('chest', V(0, 1.5, -0.004), V(0, 1, 0.22), 0.054, 0.012, 'dark', 0.01);
// a short green cape over the shoulders, its hood lying on the back
ell('chest', V(0, 1.448, -0.012), 0.205, 0.05, 0.128, 'cloak', 0.03);
ell('chest', V(0, 1.4, 0.03), 0.15, 0.06, 0.1, 'cloak', 0.03, [X, V(0, 0.9, 0.44).normalize(), V(0, -0.44, 0.9).normalize()]);
ring('chest', V(0, 1.478, -0.012), V(0, 1, 0.3), 0.078, 0.027, 'cloak', 0.02, 1.05);
ell('chest', V(0, 1.45, -0.125), 0.105, 0.085, 0.06, 'cloak', 0.03);
ell('chest', V(0, 1.375, -0.14), 0.07, 0.06, 0.04, 'cloak', 0.03);

each((s, n) => {
  // arms
  const sh = mirror(J.shoulder, s), d = mirror(ARM, s), at = (t: number) => sh.clone().addScaledVector(d, t);
  cone(B('clavi' + n), V(s * 0.07, 1.452, -0.006), V(s * 0.165, 1.455, -0.004), 0.056, 0.054, 'cloak', 0.04);
  ell(B('arm' + n), at(0.02), 0.064, 0.064, 0.064, 'cloak', 0.03);
  cone(B('arm' + n), at(0.0), at(0.12), 0.066, 0.07, 'cloak', 0.02);
  cone(B('arm' + n), at(0.02), at(UPPER - 0.01), 0.052, 0.044, 'sleeve', 0.03);
  ell(B('fore' + n), at(UPPER), 0.044, 0.044, 0.044, 'sleeve', 0.02);
  cone(B('fore' + n), at(UPPER), at(UPPER + FORE - 0.015), 0.042, 0.029, 'sleeve', 0.02);
  // bracers: leather to the wrist, a steel plate along the outside
  cone(B('fore' + n), at(UPPER + 0.07), at(UPPER + FORE - 0.02), 0.043, 0.033, 'leather', 0.004);
  { const o = hand(s).n; cone(B('fore' + n), at(UPPER + 0.06).addScaledVector(o, -0.024), at(UPPER + FORE - 0.035).addScaledVector(o, -0.018), 0.034, 0.026, 'steel', 0.003, [o, 0.5]); }
  // hand
  const h = hand(s), basis = [h.w, h.d, h.n], hb = B('hand' + n);
  ell(hb, h.at(0.05, 0), 0.041, 0.05, 0.0145, 'glove', 0.012, basis);
  ell(hb, h.at(0.03, 0.02, 0.006), 0.02, 0.03, 0.014, 'glove', 0.01, basis);
  h.fingers.forEach((f, i) => {
    const m: Mat = s < 0 && i < 3 ? 'glove' : 'skin', mid = f.k.clone().addScaledVector(h.d, f.l1), tip = mid.clone().addScaledVector(h.d, f.l2).addScaledVector(h.n, 0.006);
    const r = i === 3 ? 0.0078 : 0.0092;
    cone(B((i ? 'rest' : 'index') + n + '1'), f.k.clone().addScaledVector(h.d, -0.012), mid, r, r * 0.92, m, 0.003);
    cone(B((i ? 'rest' : 'index') + n + '2'), mid, tip, r * 0.92, r * 0.74, m, 0.003);
  });
  const t = h.thumb, tm = t.k.clone().addScaledVector(t.d, t.l1);
  cone(B('thumb' + n + '1'), t.k, tm, 0.0115, 0.0098, 'skin', 0.006);
  cone(B('thumb' + n + '2'), tm, tm.clone().addScaledVector(t.d, t.l2), 0.0098, 0.0078, 'skin', 0.003);
  // legs
  const hip = mirror(J.hip, s), knee = mirror(J.knee, s), ankle = mirror(J.ankle, s);
  ell('pelvis', V(s * 0.082, 0.935, -0.034), 0.092, 0.1, 0.098, 'hose', 0.04);
  cone(B('thigh' + n), V(hip.x, hip.y - 0.02, 0), knee, 0.086, 0.056, 'hose', 0.03);
  ell(B('shin' + n), V(knee.x, knee.y, 0.014), 0.054, 0.058, 0.054, 'hose', 0.02);
  cone(B('shin' + n), knee, ankle, 0.052, 0.038, 'hose', 0.02);
  cone(B('shin' + n), V(knee.x, 0.445, 0.002), V(ankle.x, 0.1, -0.008), 0.061, 0.045, 'leather', 0.01);
  ell(B('shin' + n), V(knee.x, 0.36, -0.024), 0.051, 0.085, 0.056, 'leather', 0.03);
  ring(B('shin' + n), V(knee.x, 0.448, 0.002), V(0, 1, 0.12), 0.058, 0.014, 'dark', 0.008);
  ell(B('shin' + n), V(knee.x, 0.5, 0.05), 0.046, 0.062, 0.022, 'steel', 0.005);
  ell(B('shin' + n), V(knee.x, 0.435, 0.056), 0.036, 0.04, 0.016, 'steel', 0.004);
  ell(B('foot' + n), V(ankle.x, 0.046, 0.05), 0.045, 0.043, 0.105, 'leather', 0.02);
  ell(B('foot' + n), V(ankle.x, 0.05, -0.03), 0.04, 0.05, 0.046, 'leather', 0.02);
  cone(B('foot' + n), V(ankle.x, 0.034, 0.1), V(ankle.x, 0.03, 0.172), 0.036, 0.016, 'leather', 0.02, [Yv, 0.75]);
});
// the guard on the bow shoulder: three lames of steel
SIDE = 1;
ell('claviL', V(0.205, 1.497, 0), 0.085, 0.045, 0.086, 'steel', 0.012, [V(0.9, -0.44, 0).normalize(), V(0.44, 0.9, 0).normalize(), Z]);
ell('armL', V(0.25, 1.435, 0), 0.05, 0.062, 0.08, 'steel', 0.012, [V(0.77, -0.64, 0).normalize(), V(0.64, 0.77, 0).normalize(), Z]);
ell('armL', V(0.277, 1.375, 0), 0.042, 0.055, 0.072, 'steel', 0.012, [V(0.77, -0.64, 0).normalize(), V(0.64, 0.77, 0).normalize(), Z]);
SIDE = 0;

// head
const HY = 1.672;
ell('head', V(0, HY + 0.004, -0.008), 0.08, 0.104, 0.096, 'skin', 0.02);
ell('head', V(0, 1.63, 0.03), 0.055, 0.078, 0.066, 'skin', 0.03);
ell('head', V(0, 1.562, 0.06), 0.027, 0.024, 0.024, 'skin', 0.025);
cone('head', V(0, 1.672, 0.086), V(0, 1.63, 0.108), 0.009, 0.0105, 'skin', 0.012);
ell('head', V(0, 1.625, 0.106), 0.013, 0.009, 0.011, 'skin', 0.007);
ell('head', V(0, 1.6, 0.0855), 0.017, 0.0055, 0.009, 'lip', 0.007);
each((s) => {
  ell('head', V(s * 0.0295, 1.691, 0.08), 0.026, 0.0055, 0.012, 'skin', 0.012, [V(1, s * 0.12, 0).normalize(), V(-s * 0.12, 1, 0).normalize(), Z]);
  ell('head', V(s * 0.05, 1.64, 0.062), 0.022, 0.02, 0.02, 'skin', 0.025);
  ell('head', V(s * 0.04, 1.59, 0.026), 0.016, 0.026, 0.034, 'skin', 0.025);
  // long ears, swept back
  cone('head', V(s * 0.074, 1.655, -0.006), V(s * 0.1, 1.728, -0.052), 0.024, 0.007, 'skin', 0.01, [V(s * 0.85, -0.2, 0.5), 0.42]);
  add({ kind: 'ell', bone: 'head', mat: 'skin', k: 0.006, carve: true, r: V(0.0125, 0.005, 0.011) }, 0.02, V(s * 0.0295, 1.667, 0.0885));
  // hair: a lock in front of each ear
  cone('head', V(s * 0.07, 1.69, 0.025), V(s * 0.076, 1.56, 0.03), 0.009, 0.008, 'hair', 0.006);
  cone('chest', V(s * 0.076, 1.56, 0.03), V(s * 0.07, 1.4, 0.085), 0.008, 0.006, 'hair', 0.004);
  // a thin braid drawn back from each temple
  cone('head', V(s * 0.07, 1.712, 0.018), V(s * 0.086, 1.69, -0.05), 0.0075, 0.007, 'hair', 0.003);
  cone('head', V(s * 0.086, 1.69, -0.05), V(s * 0.03, 1.66, -0.125), 0.007, 0.006, 'hair', 0.003);
});
ell('head', V(0, 1.704, -0.022), 0.083, 0.094, 0.103, 'hair', 0.012);
ell('head', V(0, 1.66, -0.06), 0.082, 0.09, 0.07, 'hair', 0.02);
// the hair is drawn back from a low, even hairline
ell('head', V(0, 1.745, -0.004), 0.066, 0.042, 0.056, 'hair', 0.012);
cone('hair1', J.hair1.clone().setZ(-0.085), J.hair2, 0.06, 0.05, 'hair', 0.02, [Z, 0.55]);
cone('hair2', J.hair2, J.hair3, 0.05, 0.036, 'hair', 0.015, [Z, 0.6]);
cone('hair3', J.hair3, J.hairEnd, 0.036, 0.016, 'hair', 0.01, [Z, 0.7]);

// ---- the field -------------------------------------------------------------------------------------
function field(x: number, y: number, z: number, list: Prim[]) {
  let d = 1e9;
  for (const p of list) if (!p.carve && inBox(p, x, y, z)) { const e = dist(p, x, y, z); d = d > 1e8 ? e : smin(d, e, Math.min(p.k, 0.05)); }
  for (const p of list) if (p.carve && inBox(p, x, y, z)) d = -smin(-d, dist(p, x, y, z), p.k);
  return d;
}
const all = (x: number, y: number, z: number) => field(x, y, z, prims);

/** Surface nets: one point in every cell the skin passes through, joined across every edge it crosses. */
function mesh(lo: number[], hi: number[], h: number, list: Prim[], keep: (x: number, y: number, z: number) => boolean) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, f = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[i + nx * (j + ny * k)] = field(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h, list);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], tri: number[] = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map(([a, b, c]) => f[i + a + nx * (j + b + ny * (k + c))]);
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; m++; }
    if (!m) continue;
    id[i + nx * (j + ny * k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    const cx = (pos[a * 3] + pos[c * 3]) / 2, cy = (pos[a * 3 + 1] + pos[c * 3 + 1]) / 2, cz = (pos[a * 3 + 2] + pos[c * 3 + 2]) / 2;
    if (!keep(cx, cy, cz)) return;
    if (flip) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d);
  };
  const I = (i: number, j: number, k: number) => id[i + nx * (j + ny * k)];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = f[i + nx * (j + ny * k)] < 0;
    if (s !== f[i + 1 + nx * (j + ny * k)] < 0) quad(I(i, j - 1, k - 1), I(i, j, k - 1), I(i, j, k), I(i, j - 1, k), !s);
    if (s !== f[i + nx * (j + 1 + ny * k)] < 0) quad(I(i - 1, j, k - 1), I(i - 1, j, k), I(i, j, k), I(i, j, k - 1), !s);
    if (s !== f[i + nx * (j + ny * (k + 1))] < 0) quad(I(i - 1, j - 1, k), I(i, j - 1, k), I(i, j, k), I(i - 1, j, k), !s);
  }
  // only the points that are used
  const map = new Int32Array(pos.length / 3).fill(-1), P: number[] = [], T: number[] = [];
  for (const t of tri) { if (map[t] < 0) { map[t] = P.length / 3; P.push(pos[t * 3], pos[t * 3 + 1], pos[t * 3 + 2]); } T.push(map[t]); }
  return { P, T };
}

const NECK = 1.5, hands = [1, -1].map((s) => hand(s)), past = (h: ReturnType<typeof hand>, x: number, y: number, z: number) => (Math.hypot(x - h.W.x, y - h.W.y, z - h.W.z) > 0.3 ? -1 : (x - h.W.x) * h.d.x + (y - h.W.y) * h.d.y + (z - h.W.z) * h.d.z);
const hb = 0.0095 * COARSE, hh = 0.0046 * COARSE, hf = 0.0027 * COARSE;
const near = (lo: number[], hi: number[]) => prims.filter((p) => p.lo[0] < hi[0] && p.hi[0] > lo[0] && p.lo[1] < hi[1] && p.hi[1] > lo[1] && p.lo[2] < hi[2] && p.hi[2] > lo[2]);
const parts = [
  mesh([-0.72, -0.02, -0.3], [0.72, NECK + 0.06, 0.3], hb, prims, (x, y, z) => y < NECK + hb && past(hands[0], x, y, z) < hb && past(hands[1], x, y, z) < hb),
  (() => { const lo = [-0.2, NECK - 0.04, -0.24], hi = [0.2, 1.84, 0.18]; return mesh(lo, hi, hh, near(lo, hi), (_x, y) => y > NECK - hh * 0.5); })(),
  ...hands.map((h) => { const c = h.at(0.09, 0), lo = [c.x - 0.14, c.y - 0.14, c.z - 0.13], hi = [c.x + 0.14, c.y + 0.14, c.z + 0.13]; return mesh(lo, hi, hf, near(lo, hi), (x, y, z) => past(h, x, y, z) > -hf * 0.5 && Math.sign(x) === Math.sign(h.W.x)); }),
];

// ---- colour, shading and which bones each place follows ---------------------------------------------
const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const mixc = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1));
const COL: Record<Mat, number[]> = { skin: hex('#e3bb98'), hair: hex('#5e4830'), tunic: hex('#6b4731'), trim: hex('#75613c'), hose: hex('#3f3c2d'), leather: hex('#4a3a2c'), dark: hex('#36271b'), gold: hex('#a89056'), glove: hex('#49341f'), lip: hex('#b98572'), steel: hex('#7f858a'), cloak: hex('#3f5a39'), sleeve: hex('#7a673f') };
const pos: number[] = [], nor: number[] = [], col: number[] = [], bi: number[] = [], bw: number[] = [], idx: number[] = [];
const n3 = (x: number, y: number, z: number) => Math.sin(x * 37.1 + y * 11.3) * Math.sin(y * 29.7 + z * 17.9) * Math.sin(z * 41.3 + x * 7.7);
function vertex(x: number, y: number, z: number) {
  const e = 0.0015, n = V(all(x + e, y, z) - all(x - e, y, z), all(x, y + e, z) - all(x, y - e, z), all(x, y, z + e) - all(x, y, z - e)).normalize();
  // what it is made of: the part whose own surface lies nearest
  let best: Prim | null = null, bd = 1e9; const ds: [Prim, number][] = [];
  for (const p of prims) if (!p.carve && inBox(p, x, y, z)) { const d = dist(p, x, y, z); ds.push([p, d]); if (d < bd) { bd = d; best = p; } }
  const m = best!.mat; let c = COL[m].slice();
  if (m === 'tunic') {
    // a jerkin of studded leather: crossed straps, a row of buckles, rivets along the seams
    const strap = Math.min(Math.abs(y - 1.3 + x * 0.9), Math.abs(y - 1.3 - x * 0.9));
    if (z > 0) {
      if (strap < 0.014) c = COL.dark.slice();
      if (Math.abs(x) < 0.03 && Math.abs(((y - 1.1) % 0.075) - 0.03) < 0.008 && y > 1.09 && y < 1.4) c = Math.abs(x) < 0.01 ? COL.gold.slice() : COL.dark.slice();
    }
    const gx = ((x + 1) % 0.045) - 0.0225, gy = ((y + 1) % 0.045) - 0.0225;
    if (Math.hypot(gx, gy) < 0.0048) c = hex('#8f8a80');
    c = mixc(c, COL.dark, 0.25 * (0.5 + 0.5 * n3(x * 0.7, y * 0.5, z)));
  }
  if (m === 'trim' || m === 'sleeve' || m === 'cloak') c = mixc(c, COL.dark, 0.22 * (0.5 + 0.5 * n3(x * 0.6, y * 0.3, z * 0.6)));
  if (m === 'steel') c = mixc(c, hex('#5e6468'), 0.18 * (0.5 + 0.5 * n3(x * 0.3, y * 0.3, z * 0.3)) + 0.35 * smooth(0.3, -0.5, n.y));
  if (m === 'skin' && y > 1.55) {
    // brows, a shadow in the eye sockets, a little colour in the cheeks
    const bx = Math.abs(x) - 0.0295;
    if (z > 0.07 && Math.abs(y - 1.6915 - Math.abs(x) * 0.12) < 0.0035 && Math.abs(bx) < 0.02) c = hex('#3f2f20');
    c = mixc(c, hex('#a87862'), 0.4 * smooth(0.02, 0.006, Math.hypot(bx, (y - 1.668) * 1.4)) * smooth(0.07, 0.08, z));
    c = mixc(c, hex('#e09a84'), 0.3 * smooth(0.03, 0.01, Math.hypot(Math.abs(x) - 0.045, y - 1.63)) * smooth(0.04, 0.06, z));
  }
  if (m === 'hair') c = mixc(c, hex('#3d2e1f'), (0.5 + 0.5 * Math.sin(x * 190 + Math.sin(y * 23) * 1.3 + z * 60)) * 0.8);
  // shadow gathered in folds and under overhangs, and a little weight of colour toward the ground
  const ao = clamp(0.35 + 0.65 * (all(x + n.x * 0.03, y + n.y * 0.03, z + n.z * 0.03) / 0.03), 0.3, 1) * clamp(0.5 + 0.5 * (all(x + n.x * 0.1, y + n.y * 0.1 + 0.02, z + n.z * 0.1) / 0.1), 0.55, 1);
  // bones: the parts lying nearest pull hardest; a part on one side never pulls the other
  const R = y > NECK ? 0.03 : Math.abs(x) > 0.42 ? 0.012 : 0.045, w = new Map<number, number>();
  for (const [p, d] of ds) { if (p.side && p.side * x < -0.004) continue; const k = Math.max(0, 1 - (d - bd) / R); if (k > 0) w.set(p.bone, Math.max(w.get(p.bone) ?? 0, k * k)); }
  const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, t) => s + t[1], 0);
  pos.push(x, y, z); nor.push(n.x, n.y, n.z); col.push(c[0], c[1], c[2], ao);
  let left = 255;
  for (let i = 0; i < 4; i++) { const q = i < top.length ? (i === top.length - 1 ? left : Math.round((top[i][1] / sum) * 255)) : 0; bi.push(top[i]?.[0] ?? 0); bw.push(Math.min(q, left)); left -= Math.min(q, left); }
}
for (const part of parts) { const o = pos.length / 3; for (let i = 0; i < part.P.length; i += 3) vertex(part.P[i], part.P[i + 1], part.P[i + 2]); for (const t of part.T) idx.push(o + t); }
// eyes: set into the sockets, grey as rain
each((s) => {
  const c = V(s * 0.0295, 1.667, 0.0775), r = 0.0098, o = pos.length / 3, A = 10, Bn = 8;
  for (let j = 0; j <= Bn; j++) for (let i = 0; i <= A; i++) {
    const th = (j / Bn) * Math.PI, ph = (i / A) * Math.PI * 2, n = V(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)), look = Math.acos(clamp(n.z, -1, 1));
    let k = look < 0.2 ? hex('#1c1a18') : look < 0.55 ? hex('#6c8a66') : hex('#e2dccf');
    // the lid's shadow lies over the top of the eye
    k = mixc(k, hex('#3a2a26'), 0.75 * smooth(0.15, 0.5, n.y));
    pos.push(c.x + n.x * r, c.y + n.y * r * 0.82, c.z + n.z * r); nor.push(n.x, n.y, n.z); col.push(k[0], k[1], k[2], 0.9); bi.push(BONE_INDEX.head, 0, 0, 0); bw.push(255, 0, 0, 0);
  }
  for (let j = 0; j < Bn; j++) for (let i = 0; i < A; i++) { const a = o + j * (A + 1) + i, b = a + A + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
});

// ---- packed: each channel on its own, as differences, so that it squeezes small
const n = pos.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
pos.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
const out: number[] = [], put = (...as: number[][]) => { for (const a of as) for (const v of a) out.push(v); };
for (let c = 0; c < 3; c++) { const q = Array.from({ length: n }, (_, i) => Math.round(((pos[i * 3 + c] - lo[c]) / span) * 65535)); let w = 0; const dlt = q.map((v) => { const e = (v - w) & 0xffff; w = v; return e; }); put(dlt.map((v) => v & 255), dlt.map((v) => v >> 8)); }
const bytes = (a: number[], s: number, f: (v: number) => number) => { for (let c = 0; c < s; c++) { let w = 0; for (let i = 0; i < n; i++) { const v = f(a[i * s + c]) & 255; out.push((v - w) & 255); w = v; } } };
bytes(nor, 3, (v) => Math.round(v * 127)); bytes(col, 4, (v) => Math.round(clamp(v, 0, 1) * 255)); bytes(bi, 4, (v) => v); bytes(bw, 4, (v) => v);
{ let w = 0; const dlt = idx.map((v) => { const e = (v - w) & 0xffffff; w = v; return e; }); put(dlt.map((v) => v & 255), dlt.map((v) => (v >> 8) & 255), dlt.map((v) => v >> 16)); }
const data = Buffer.from(zlibSync(Uint8Array.from(out), { level: 9 })).toString('base64');
if (COARSE === 1 || process.argv[3]) writeFileSync(new URL('../src/elf-skin.json', import.meta.url), JSON.stringify({ count: n, tris: idx.length / 3, lo, span, data }));
console.log(`${n} points, ${idx.length / 3} triangles, ${(data.length / 1024) | 0} KB`, parts.map((p) => p.T.length / 3).join(' + '));
