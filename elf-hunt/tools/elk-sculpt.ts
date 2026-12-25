// Sculpts the Elderhorn as one continuous skin and bakes it to src/elk-skin.json.
// Usage: npx vite-node tools/elk-sculpt.ts
import { writeFileSync } from 'node:fs';
import { Matrix4, Vector3, Quaternion } from 'three';
import { BONES, BONE_INDEX, BoneName, HEAD_DIR, HEAD_UP, lift } from '../src/elk-rig';
import { clamp, fbm, lerp, noise, smooth } from '../src/math';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
// modelled in low coordinates; the finished skin is lifted onto its long legs at the end
const onHead = (a: number, u: number, s: number) => V(s, 12.0, 6.9).addScaledVector(HEAD_DIR, a).addScaledVector(HEAD_UP, u);
type Mat = 'hide' | 'root' | 'hoof' | 'nose' | 'skin';
interface Prim {
  kind: 'cone' | 'ell'; bone: number; mat: Mat; k: number; cut: boolean;
  ax: number; ay: number; az: number; bx: number; by: number; bz: number; ra: number; rb: number; l2: number;
  rx: number; ry: number; rz: number; m: number[] | null;
  lo: number[]; hi: number[];
}
const prims: Prim[] = [], carve: Prim[] = [], late: Prim[] = [];
const base = (bone: BoneName, mat: Mat, k: number) => ({ bone: BONE_INDEX[bone], mat, k, cut: false, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, ra: 0, rb: 0, l2: 1, rx: 1, ry: 1, rz: 1, m: null as number[] | null, lo: [0, 0, 0], hi: [0, 0, 0] });
function cone(bone: BoneName, a: Vector3, b: Vector3, ra: number, rb: number, k = 0.25, mat: Mat = 'hide', to = prims) {
  const r = Math.max(ra, rb);
  to.push({ ...base(bone, mat, k), kind: 'cone', ax: a.x, ay: a.y, az: a.z, bx: b.x - a.x, by: b.y - a.y, bz: b.z - a.z, ra, rb, l2: Math.max(1e-6, a.distanceToSquared(b)),
    lo: [Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.min(a.z, b.z) - r], hi: [Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r, Math.max(a.z, b.z) + r] });
}
/** Ellipsoid; `rot` turns it: pass a quaternion, or nothing to keep it square. */
function ell(bone: BoneName, c: Vector3, rx: number, ry: number, rz: number, k = 0.4, mat: Mat = 'hide', q: Quaternion | null = null, to = prims) {
  const r = q ? Math.max(rx, ry, rz) : 0;
  const m = q ? new Matrix4().makeRotationFromQuaternion(q).elements.slice() : null;
  to.push({ ...base(bone, mat, k), kind: 'ell', ax: c.x, ay: c.y, az: c.z, rx, ry, rz, m, lo: [c.x - (r || rx), c.y - (r || ry), c.z - (r || rz)], hi: [c.x + (r || rx), c.y + (r || ry), c.z + (r || rz)] });
}
function dist(p: Prim, x: number, y: number, z: number) {
  let dx = x - p.ax, dy = y - p.ay, dz = z - p.az;
  if (p.kind === 'cone') {
    const t = clamp((dx * p.bx + dy * p.by + dz * p.bz) / p.l2, 0, 1);
    dx -= p.bx * t; dy -= p.by * t; dz -= p.bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.ra + (p.rb - p.ra) * t);
  }
  if (p.m) { const m = p.m, a = dx * m[0] + dy * m[1] + dz * m[2], b = dx * m[4] + dy * m[5] + dz * m[6], c = dx * m[8] + dy * m[9] + dz * m[10]; dx = a; dy = b; dz = c; }
  const a = dx / p.rx, b = dy / p.ry, c = dz / p.rz, k0 = Math.sqrt(a * a + b * b + c * c);
  if (k0 < 1e-6) return -Math.min(p.rx, p.ry, p.rz);
  const a2 = a / p.rx, b2 = b / p.ry, c2 = c / p.rz;
  return (k0 * (k0 - 1)) / Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
}
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

// ---- the animal ---------------------------------------------------------------------------------
ell('chest', V(0, 7.15, 2.5), 1.5, 2.3, 2.45, 0.5);
ell('chest', V(0, 8.75, 2.35), 0.72, 1.0, 1.9, 0.7);
ell('chest', V(0, 6.0, 3.95), 0.95, 1.25, 1.15, 0.6);
ell('loin', V(0, 7.2, 0.2), 1.62, 1.85, 2.5, 0.6);
ell('loin', V(0, 7.5, -1.9), 1.38, 1.4, 1.9, 0.6);
ell('pelvis', V(0, 7.75, -3.5), 1.3, 1.3, 1.6, 0.6);
cone('loin', V(0, 8.45, 1.0), V(0, 8.45, -2.4), 0.42, 0.4, 0.6);
cone('pelvis', V(0, 8.45, -2.4), V(0, 8.25, -4.5), 0.42, 0.34, 0.6);
cone('tail', V(0, 8.2, -4.8), V(0, 7.2, -5.55), 0.36, 0.16, 0.3);
for (const s of [1, -1]) {
  const L = s > 0 ? 'L' : 'R', B = (n: string) => (n + L) as BoneName, H = (n: 'F' | 'H') => ('hoof' + n + L) as BoneName;
  const at = (x: number, y: number, z: number) => V(x * s, y, z);
  // shoulder and foreleg
  ell(B('scap'), at(1.0, 7.75, 3.15), 0.56, 1.55, 0.85, 0.45, 'hide', new Quaternion().setFromAxisAngle(V(1, 0, 0), 0.38));
  ell(B('scap'), at(1.18, 6.6, 3.75), 0.55, 0.72, 0.66, 0.4);
  ell(B('hum'), at(1.22, 6.05, 2.95), 0.56, 0.85, 1.0, 0.45, 'hide', new Quaternion().setFromAxisAngle(V(1, 0, 0), -0.5));
  cone(B('rad'), at(1.25, 5.35, 2.7), at(1.2, 3.1, 2.95), 0.56, 0.27, 0.4);
  ell(B('rad'), at(1.31, 4.75, 2.92), 0.37, 0.95, 0.46, 0.35);
  ell(B('can'), at(1.2, 3.02, 3.0), 0.31, 0.42, 0.36, 0.2);
  cone(B('can'), at(1.2, 2.9, 2.97), at(1.2, 1.05, 2.87), 0.215, 0.195, 0.2);
  cone(B('can'), at(1.2, 2.8, 2.74), at(1.2, 1.1, 2.66), 0.12, 0.14, 0.14);
  // haunch and hind leg
  ell(B('fem'), at(1.02, 6.75, -3.35), 0.72, 1.6, 1.35, 0.5, 'hide', new Quaternion().setFromAxisAngle(V(1, 0, 0), 0.25));
  ell(B('fem'), at(1.25, 5.75, -2.7), 0.55, 0.85, 0.75, 0.45);
  cone(B('tib'), at(1.33, 5.55, -2.75), at(1.2, 3.6, -4.4), 0.62, 0.24, 0.4);
  ell(B('tib'), at(1.33, 4.95, -3.45), 0.42, 0.95, 0.55, 0.35, 'hide', new Quaternion().setFromAxisAngle(V(1, 0, 0), 0.75));
  ell(B('met'), at(1.2, 3.42, -4.45), 0.28, 0.44, 0.36, 0.2);
  cone(B('met'), at(1.2, 3.5, -4.55), at(1.2, 3.98, -4.86), 0.24, 0.17, 0.25);
  cone(B('tib'), at(1.22, 3.98, -4.84), at(1.25, 5.3, -3.9), 0.12, 0.25, 0.2);
  cone(B('met'), at(1.2, 3.3, -4.45), at(1.2, 1.1, -4.23), 0.225, 0.2, 0.2);
  cone(B('met'), at(1.2, 3.2, -4.7), at(1.2, 1.15, -4.42), 0.14, 0.17, 0.16);
  for (const [bone, f, can] of [[H('F'), 2.85, B('can')], [H('H'), -4.25, B('met')]] as [BoneName, number, BoneName][]) {
    ell(can, at(1.2, 1.02, f - 0.02), 0.265, 0.3, 0.31, 0.14);
    cone(bone, at(1.2, 0.95, f + 0.02), at(1.2, 0.5, f + 0.2), 0.25, 0.3, 0.14);
    for (const t of [1, -1]) {
      cone(bone, at(1.2 + t * 0.17, 0.42, f + 0.18), at(1.2 + t * 0.2, 0.2, f + 0.62), 0.27, 0.17, 0.05, 'hoof');
      cone(bone, at(1.2 + t * 0.19, 0.16, f + 0.12), at(1.2 + t * 0.21, 0.14, f + 0.6), 0.25, 0.16, 0.05, 'hoof');
      cone(can, at(1.2 + t * 0.17, 0.85, f - 0.3), at(1.2 + t * 0.2, 0.6, f - 0.42), 0.1, 0.06, 0.06, 'hoof');
    }
  }
}
// neck: deep below, crested above
cone('neck1', V(0, 7.6, 3.7), V(0, 9.5, 5.05), 1.36, 1.08, 0.7);
cone('neck1', V(0, 6.9, 4.3), V(0, 8.8, 5.5), 0.95, 0.75, 0.6);
cone('neck2', V(0, 9.5, 5.05), V(0, 10.9, 6.05), 1.05, 0.8, 0.5);
cone('neck3', V(0, 10.9, 6.05), V(0, 11.75, 6.75), 0.8, 0.66, 0.4);
// head
const h = onHead;
const face = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(V(1, 0, 0), HEAD_UP, HEAD_DIR));
ell('head', h(0.45, 0.0, 0), 0.6, 0.6, 0.88, 0.3, 'hide', face);
ell('head', h(1.45, 0.0, 0), 0.4, 0.44, 1.25, 0.35, 'hide', face);
cone('head', h(0.9, 0.26, 0), h(2.85, 0.1, 0), 0.27, 0.2, 0.3);
ell('head', h(2.75, -0.02, 0), 0.33, 0.29, 0.6, 0.25, 'hide', face);
ell('head', h(3.12, 0.06, 0), 0.3, 0.2, 0.24, 0.12, 'nose', face);
for (const s of [1, -1]) cone('head', h(2.95, 0.1, s * 0.2), h(3.18, 0.1, s * 0.2), 0.15, 0.13, 0.08, 'nose');
for (const s of [1, -1]) {
  ell('head', h(0.95, -0.25, s * 0.3), 0.24, 0.42, 0.62, 0.25, 'hide', face);
  cone('head', h(0.62, 0.4, s * 0.36), h(1.2, 0.3, s * 0.42), 0.17, 0.09, 0.16);
  cone('head', h(1.25, -0.02, s * 0.44), h(2.1, -0.08, s * 0.25), 0.1, 0.06, 0.2);
  cone('head', h(0.2, 0.42, s * 0.28), h(-0.02, 0.85, s * 0.42), 0.27, 0.29, 0.2, 'root');
  cone('jaw', h(0.55, -0.62, s * 0.3), h(2.5, -0.38, s * 0.12), 0.2, 0.15, 0.2);
  const ear = (s > 0 ? 'earL' : 'earR') as BoneName;
  const eq = new Quaternion().setFromRotationMatrix(earBasis(s));
  cone(ear, h(0.05, 0.12, s * 0.5), h(-0.1, 0.25, s * 0.85), 0.17, 0.2, 0.12);
  ell(ear, h(-0.3, 0.42, s * 1.32), 0.68, 0.29, 0.13, 0.12, 'hide', eq);
  ell(ear, h(-0.3, 0.42, s * 1.36).addScaledVector(V(0, 0.25, 0.97), 0.13), 0.56, 0.19, 0.12, 0.05, 'skin', eq, carve);
  ell('head', h(1.0, 0.13, s * 0.62), 0.2, 0.19, 0.28, 0.08, 'skin', face, carve);
  ell('head', h(3.27, 0.1, s * 0.24), 0.08, 0.075, 0.13, 0.05, 'nose', face, carve);
}
function earBasis(s: number) {
  const x = V(s * 0.86, 0.36, -0.36).normalize(), z = V(0, 0.25, 0.97), y = new Vector3().crossVectors(z, x).normalize();
  z.crossVectors(x, y).normalize();
  return new Matrix4().makeBasis(x, y, z);
}
cone('jaw', h(2.4, -0.4, 0), h(2.86, -0.3, 0), 0.19, 0.15, 0.15);
ell('jaw', h(1.4, -0.5, 0), 0.24, 0.18, 1.0, 0.2, 'hide', face);
// the mouth line
cone('head', h(3.2, -0.2, 0.0), h(2.0, -0.3, 0.42), 0.035, 0.03, 0.05, 'skin', carve);
cone('head', h(3.2, -0.2, 0.0), h(2.0, -0.3, -0.42), 0.035, 0.03, 0.05, 'skin', carve);
// the open ribs: a window straight through the body
const HEART = V(0, 7.15, 0.35);
const window_ = { ...base('loin', 'skin', 0.35), kind: 'ell' as const, ax: 0, ay: 7.12, az: 0.35, rx: 3.2, ry: 1.12, rz: 1.5, lo: [0, 0, 0], hi: [0, 0, 0] } as Prim;
carve.push(window_);

const solid = (x: number, y: number, z: number, near = prims) => {
  let d = 1e9;
  for (const p of near) d = smin(d, dist(p, x, y, z), p.k);
  return d;
};
/** Slide a point onto the uncarved skin. */
function onSkin(p: Vector3, off = 0) {
  const e = 0.02;
  for (let i = 0; i < 24; i++) {
    const d = solid(p.x, p.y, p.z) - off;
    const g = V(solid(p.x + e, p.y, p.z) - solid(p.x - e, p.y, p.z), solid(p.x, p.y + e, p.z) - solid(p.x, p.y - e, p.z), solid(p.x, p.y, p.z + e) - solid(p.x, p.y, p.z - e)).normalize();
    p.addScaledVector(g, -d * 0.8);
  }
  return p;
}
const boneNear = (p: Vector3): BoneName => {
  let b = 0, m = 1e9;
  for (const q of prims) if (q.mat !== 'root') { const d = dist(q, p.x, p.y, p.z); if (d < m) { m = d; b = q.bone; } }
  return BONES[b];
};
/** A root that creeps over the skin through the given waypoints. */
let wig = 1;
function root(pts: Vector3[], ra: number, rb: number, wander = 0.14, off = -0.04) {
  const seed = wig++ * 7.31, fine: Vector3[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += pts[i].distanceTo(pts[i - 1]);
  const n = Math.max(3, Math.round(total / 0.3));
  for (let i = 0; i <= n; i++) {
    let d = (i / n) * total, k = 1;
    while (k < pts.length - 1 && d > pts[k].distanceTo(pts[k - 1])) d -= pts[k].distanceTo(pts[k - 1]), k++;
    const p = pts[k - 1].clone().lerp(pts[k], clamp(d / pts[k].distanceTo(pts[k - 1]), 0, 1));
    p.x += (noise(i * 0.55, seed) - 0.5) * wander * 2; p.y += (noise(i * 0.6, seed + 9) - 0.5) * wander * 2; p.z += (noise(i * 0.5, seed + 17) - 0.5) * wander * 2;
    fine.push(onSkin(p, off));
  }
  for (let i = 0; i < n; i++) {
    const a = lerp(ra, rb, i / n) * (0.85 + noise(i * 0.8, seed + 31) * 0.35), b = lerp(ra, rb, (i + 1) / n) * (0.85 + noise((i + 1) * 0.8, seed + 31) * 0.35);
    cone(boneNear(fine[i]), fine[i], fine[i + 1], a, b, 0.07, 'root', late);
  }
}
for (const s of [1, -1]) {
  const at = (x: number, y: number, z: number) => V(x * s, y, z), j = s > 0 ? 0 : 1;
  // over the brow and down the face like a mask
  root([h(0.1, 0.62, s * 0.34), h(0.7, 0.55, s * 0.2), h(1.3, 0.42, s * 0.1), h(2.1, 0.33, s * 0.07)], 0.19, 0.06, 0.05);
  root([h(0.1, 0.55, s * 0.45), h(0.6, 0.5, s * 0.46), h(1.25, 0.34, s * 0.42), h(1.95, 0.02, s * 0.36)], 0.16, 0.045, 0.04);
  root([h(0.0, 0.5, s * 0.5), h(0.35, 0.0, s * 0.62), h(1.0, -0.4, s * 0.48)], 0.13, 0.045, 0.05);
  // down the neck
  root([h(-0.05, 0.6, s * 0.35), at(0.55, 11.6, 5.9), at(0.9, 10.2, 4.8), at(1.05, 8.9, 3.4), at(0.95, 8.7, 1.8), at(0.8, 8.55, 0.4)], 0.3, 0.17, 0.16);
  root([h(-0.05, 0.5, s * 0.4), at(0.8, 11.0, 6.0), at(1.05, 9.5, 5.2), at(1.35, 8.0, 4.2), at(1.5, 7.2, 3.2), at(1.6, 6.3, 2.2), at(1.4, 5.6, 1.0)], 0.26, 0.12, 0.18);
  root([at(1.0, 9.4, 5.2), at(0.9, 8.2, 5.7), at(0.8, 6.8, 5.2), at(1.2, 5.9, 4.2)], 0.17, 0.07, 0.16);
  root([at(1.4, 7.6, 3.6), at(1.5, 6.4, 3.7), at(1.5, 5.2, 3.0), at(1.4, 4.2, 3.2), at(1.35, 3.3, 3.15)], 0.17, 0.07, 0.1);
  // along the back to the haunch and down it
  root([at(0.75, 8.65, 1.0), at(0.8, 8.6, -1.0), at(0.95, 8.4, -2.8), at(1.4, 7.6, -3.7), at(1.7, 6.4, -3.4), at(1.6, 5.2, -3.1), at(1.35, 4.0, -4.0)], 0.23, 0.08, 0.18);
  root([at(0.85, 8.55, -1.5), at(1.3, 7.6, -2.0), at(1.35, 6.8, -2.6), at(1.5, 6.0, -2.2)], 0.14, 0.06, 0.14);
  // ribs of root across the window
  const zs = j ? [-0.95, -0.42, 0.22, 0.8, 1.42] : [-1.0, -0.35, 0.18, 0.85, 1.4];
  zs.forEach((z, i) => {
    const lean = (noise(i * 2.2, s * 3 + 5) - 0.5) * 0.7;
    root([at(0.55, 8.75, z + 0.35), at(1.35, 8.3, z + 0.22), at(1.75, 7.2, z + lean * 0.4), at(1.45, 5.95, z - 0.15 + lean), at(0.55, 5.35, z - 0.35 + lean)], 0.18, 0.11, 0.07, -0.1);
  });
  root([at(1.6, 7.9, 1.7), at(1.75, 7.2, 0.5), at(1.6, 6.5, -1.0)], 0.07, 0.05, 0.1, -0.1);
  // a girdle under the belly
  root([at(1.45, 5.95, 1.2), at(1.1, 5.55, 0.0), at(1.0, 5.9, -1.6), at(1.2, 6.6, -2.6)], 0.15, 0.07, 0.12);
  // burls that ring the knee and the hock, where the amber sits
  for (const [bone, x, y, z] of [[s > 0 ? 'canL' : 'canR', 1.2, 3.02, 3.0], [s > 0 ? 'metL' : 'metR', 1.2, 3.45, -4.48]] as [BoneName, number, number, number][]) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283, b = ((i + 1) / 9) * 6.283, X = x + 0.25;
      cone(bone, at(X + 0.04 * Math.sin(i * 2), y + Math.cos(a) * 0.27, z + Math.sin(a) * 0.27), at(X + 0.04 * Math.sin(i * 2 + 2), y + Math.cos(b) * 0.27, z + Math.sin(b) * 0.27), 0.09 + 0.025 * Math.sin(i * 1.7), 0.09, 0.1, 'root', late);
    }
    for (let i = 0; i < 4; i++) {
      const a = 0.6 + i * 1.5;
      cone(bone, at(x + 0.21, y + Math.cos(a) * 0.3, z + Math.sin(a) * 0.3), at(x + 0.02, y + Math.cos(a) * 0.95, z + Math.sin(a) * 0.32), 0.1, 0.035, 0.08, 'root', late);
    }
  }
}
// roots that hold the heart
for (let i = 0; i < 7; i++) {
  const a = i * 0.9 + 0.2, top = i % 3 !== 2, y = top ? 8.35 : 5.95;
  const p = [V(Math.cos(a) * 0.7, y, 0.35 + Math.sin(a) * 1.15), V(Math.cos(a + 0.5) * 0.4, lerp(y, HEART.y, 0.5), 0.35 + Math.sin(a + 0.5) * 0.65), V(Math.cos(a) * 0.36, HEART.y + (top ? 0.32 : -0.34), HEART.z + Math.sin(a) * 0.36)];
  cone('loin', p[0], p[1], 0.13, 0.08, 0.08, 'root', late); cone('loin', p[1], p[2], 0.08, 0.05, 0.08, 'root', late);
}

// ---- turning it into a skin ---------------------------------------------------------------------
const all = [...prims, ...late];
function field(x: number, y: number, z: number, near: Prim[], cuts: Prim[], add: Prim[]) {
  let d = 1e9;
  for (const p of near) d = smin(d, dist(p, x, y, z), p.k);
  for (const p of cuts) d = smax(d, -dist(p, x, y, z), p.k);
  for (const p of add) d = smin(d, dist(p, x, y, z), p.k);
  return Math.max(d, 0.02 - y);
}
const touching = (list: Prim[], lo: number[], hi: number[], m: number) => list.filter((p) => p === window_ || (p.lo[0] < hi[0] + m && p.hi[0] > lo[0] - m && p.lo[1] < hi[1] + m && p.hi[1] > lo[1] - m && p.lo[2] < hi[2] + m && p.hi[2] > lo[2] - m));

interface Skin { pos: number[]; idx: number[]; near: Map<number, [Prim[], Prim[], Prim[]]>; cell: number[] }
/** Surface nets over blocks, keeping only the blocks the skin passes through. */
function mesh(lo: number[], hi: number[], h0: number, keep: (x: number, y: number, z: number) => boolean) {
  const out: Skin = { pos: [], idx: [], near: new Map(), cell: [] }, n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h0));
  const BL = 8, vert = new Map<number, number>(), key = (i: number, j: number, k: number) => (i * (n[1] + 2) + j) * (n[2] + 2) + k;
  const vals = new Map<number, number>();
  const blocks: { b: number[]; q: [Prim[], Prim[], Prim[]] }[] = [];
  for (let bi = 0; bi < n[0]; bi += BL) for (let bj = 0; bj < n[1]; bj += BL) for (let bk = 0; bk < n[2]; bk += BL) {
    const a = [lo[0] + bi * h0, lo[1] + bj * h0, lo[2] + bk * h0], b = a.map((v) => v + BL * h0), m = 0.75;
    const q: [Prim[], Prim[], Prim[]] = [touching(prims, a, b, m), touching(carve, a, b, 0.4), touching(late, a, b, 0.2)];
    if (!q[0].length && !q[2].length) continue;
    const c = a.map((v, i) => (v + b[i]) / 2);
    if (Math.abs(field(c[0], c[1], c[2], q[0].length ? q[0] : [], q[1], q[2])) > BL * h0 * 1.6 && q[2].length === 0) continue;
    blocks.push({ b: [bi, bj, bk], q });
  }
  const at = (i: number, j: number, k: number, q: [Prim[], Prim[], Prim[]]) => {
    const K = key(i, j, k); let v = vals.get(K);
    if (v === undefined) { v = field(lo[0] + i * h0, lo[1] + j * h0, lo[2] + k * h0, ...q); vals.set(K, v); }
    return v;
  };
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (const { b, q } of blocks) for (let i = b[0]; i < Math.min(n[0], b[0] + BL); i++) for (let j = b[1]; j < Math.min(n[1], b[1] + BL); j++) for (let k = b[2]; k < Math.min(n[2], b[2] + BL); k++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((o) => at(i + (o & 1), j + ((o >> 1) & 1), k + (o >> 2), q));
    let mask = 0; c.forEach((v, o) => { if (v < 0) mask |= 1 << o; });
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [e, f] of E) if ((c[e] < 0) !== (c[f] < 0)) {
      const t = c[e] / (c[e] - c[f]);
      x += lerp(e & 1, f & 1, t); y += lerp((e >> 1) & 1, (f >> 1) & 1, t); z += lerp(e >> 2, f >> 2, t); m++;
    }
    vert.set(key(i, j, k), out.pos.length / 3);
    out.near.set(out.pos.length / 3, q);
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
// the head is meshed finer; the two meet in the neck on exactly the same surface
const cutAt = (y: number, z: number) => (y - 10.6) * 0.75 + (z - 5.9) * 0.66;
const parts = [
  mesh([-2.6, -0.1, -6.1], [2.6, 12.5, 7.6], 0.092, (_x, y, z) => cutAt(y, z) < 0.1),
  mesh([-2.3, 9.0, 4.6], [2.3, 13.7, 10.4], 0.05, (_x, y, z) => cutAt(y, z) > 0),
];
const P: number[] = [], N: number[] = [], C: number[] = [], X: number[] = [], SI: number[] = [], SW: number[] = [], IDX: number[] = [];
const col = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const mixc = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], clamp(t, 0, 1)));
const RUST = col('#96552c'), UMBER = col('#573524'), ASH = col('#ddd1b8'), SOOT = col('#4a3327'), NOSE = col('#30241e'), SILVER = col('#cfc6b2'), WOOD = col('#94806a'), WOODD = col('#54432f'), HOOF = col('#5b4a3a'), PINK = col('#4a3128'), GOLDEN = col('#b5793f');
for (const part of parts) {
  const map = new Map<number, number>();
  for (const v of part.idx) if (!map.has(v)) {
    map.set(v, P.length / 3);
    const x = part.pos[v * 3], y = part.pos[v * 3 + 1], z = part.pos[v * 3 + 2], q = part.near.get(v)!, e = 0.012;
    const f = (a: number, b: number, c: number) => field(a, b, c, ...q);
    const n = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
    let ao = 1;
    for (const [d, w] of [[0.12, 0.35], [0.3, 0.35], [0.7, 0.35]]) {
      const o = field(x + n.x * d, y + n.y * d, z + n.z * d, touching(prims, [x, y, z], [x, y, z], 1.4), touching(carve, [x, y, z], [x, y, z], 1.2), touching(late, [x, y, z], [x, y, z], 1.0));
      ao -= w * clamp(1 - o / d, 0, 1);
    }
    // bones: whichever parts lie nearest pull hardest
    const pull = new Map<number, number>(); let best = 1e9;
    for (const p of [...q[0], ...q[2]]) best = Math.min(best, dist(p, x, y, z));
    for (const p of [...q[0], ...q[2]]) { const w = Math.exp(-(dist(p, x, y, z) - best) * 7); if (w > (pull.get(p.bone) ?? 0)) pull.set(p.bone, w); }
    const top = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, b) => a + b[1], 0);
    // what it is made of
    let rootD = 1e9, hideD = 1e9, hoofD = 1e9, noseD = 1e9;
    for (const p of [...q[0], ...q[2]]) { const d = dist(p, x, y, z); if (p.mat === 'root') rootD = Math.min(rootD, d); else if (p.mat === 'hoof') hoofD = Math.min(hoofD, d); else if (p.mat === 'nose') noseD = Math.min(noseD, d); else hideD = Math.min(hideD, d); }
    const cave = smooth(0.3, -0.12, dist(window_, x, y, z)) * (Math.abs(x) < 1.75 ? 1 : 0);
    const bark = smooth(0.07, 0.0, rootD - Math.min(0.02, 0)), hoof = smooth(0.05, 0, hoofD), nose = smooth(0.06, 0, noseD);
    let skinD = 1e9; for (const p of q[1]) if (p !== window_ && p.mat === 'skin') skinD = Math.min(skinD, Math.abs(dist(p, x, y, z)));
    const inner = smooth(0.06, 0.01, skinD);
    // colour: russet body, soot legs and belly, ashen neck and face
    const drift = fbm(x * 0.8 + z * 0.5 + 4, y * 0.7 + z * 0.3);
    let c = mixc(RUST, UMBER, smooth(7.0, 5.2, y + (drift - 0.5) * 1.4));
    c = mixc(c, GOLDEN, smooth(0.45, 0.8, drift) * 0.55 * smooth(6, 8, y));
    c = mixc(c, SOOT, smooth(4.9, 3.4, y + (drift - 0.5)) * 0.95);
    const neck = smooth(3.7, 5.2, z + (y - 8) * 0.25 + (drift - 0.5) * 1.1) * smooth(5.4, 6.6, y);
    c = mixc(c, ASH, neck * 0.88);
    const a = V(x, y, z).sub(onHead(0, 0, 0)), al = a.dot(HEAD_DIR), au = a.dot(HEAD_UP);
    if (al > -0.4 && y > 9.6) { c = mixc(c, UMBER, smooth(0.0, 0.6, al) * 0.85); c = mixc(c, ASH, smooth(0.32, 0.12, Math.abs(x)) * smooth(0.6, 1.4, al) * smooth(-0.1, 0.15, au) * 0.85); c = mixc(c, SOOT, smooth(2.2, 2.9, al) * 0.6); c = mixc(c, ASH, smooth(-0.32, -0.52, au) * smooth(3, 1.8, al) * 0.7); }
    c = mixc(c, ASH, smooth(-4.35, -4.9, z) * smooth(6.6, 7.4, y) * 0.92);
    c = mixc(c, PINK, inner); c = mixc(c, NOSE, nose); const sock = smooth(0.75, 1.0, y) * smooth(1.95, 1.35, y + (drift - 0.5) * 0.6);
    c = mixc(c, ASH, sock * 0.8 * (1 - hoof)); c = mixc(c, mixc(HOOF, NOSE, smooth(0.1, 0.5, y) * 0.6), hoof);
    const far = V(x, y, z).distanceTo(onHead(0, 0.4, 0));
    c = mixc(c, mixc(mixc(WOODD, WOOD, smooth(-0.2, 0.7, n.y) * 0.6 + drift * 0.5), SILVER, smooth(7.5, 1.5, far) * 0.85), bark);
    c = mixc(c, col('#5a2c10'), cave * (1 - bark));
    const mossy = clamp(smooth(0.25, 0.85, n.y) * smooth(6.8, 8.3, y) * smooth(5.6, 3.8, z) * (0.5 + drift) + bark * smooth(0.1, 0.8, n.y) * 0.7 * (y > 6 && y < 11.6 ? 1 : 0), 0, 1) * (1 - cave);
    const body = 1 - Math.max(bark, hoof, nose, inner, cave);
    const legs = smooth(5.6, 4.3, y);
    const mane = neck * smooth(11.9, 11.1, y + (z - 6.8) * 0.4) ;
    const ruff = Math.max(mane, smooth(4.6, 5.3, z) * smooth(8, 7, y));
    const onEar = top[0][0] === BONE_INDEX.earL || top[0][0] === BONE_INDEX.earR;
    const fur = onEar ? 0 : al > 0.1 && z > 6.9 && y > 9 ? 0.06 : clamp(0.24 * (1 - legs) + 0.07 * legs + sock * 0.5 * (1 - hoof) + ruff * 0.76 + smooth(6.2, 5.6, y) * smooth(4.9, 5.5, y) * 0.2 * (z < 2 ? 1 : 0), 0, 1);
    const glow = clamp(smooth(2.4, 0.2, Math.hypot(y - HEART.y, (z - HEART.z) * 0.85)) * (0.25 + cave * 0.75), 0, 1);
    if (y < 5.3) { n.y /= 1.16; n.normalize(); }
    P.push(x, lift(y), z); N.push(n.x, n.y, n.z);
    C.push(...c.map((v) => Math.round(clamp(v, 0, 1) * 255)), Math.round(clamp(ao, 0.12, 1) * 255));
    X.push(Math.round(bark * 255), Math.round(glow * 255), Math.round(fur * body * 255), Math.round(mossy * 255));
    let left = 255; const w4 = [0, 0, 0, 0], i4 = [0, 0, 0, 0];
    top.forEach(([b, w], i) => { i4[i] = b; w4[i] = Math.round((w / sum) * 255); left -= w4[i]; });
    w4[0] += left; SI.push(...i4); SW.push(...w4);
  }
  for (const v of part.idx) IDX.push(map.get(v)!);
}
const nv = P.length / 3;
const lo = [-3, -0.2, -6.5], span = 20;
const qp = new Uint16Array(nv * 3); P.forEach((v, i) => { qp[i] = Math.round(((v - lo[i % 3]) / span) * 65535); });
const qn = new Int8Array(N.map((v) => Math.round(v * 127)));
const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
writeFileSync(new URL('../src/elk-skin.json', import.meta.url), JSON.stringify({ lo, span, count: nv, pos: b64(qp), nor: b64(qn), col: b64(new Uint8Array(C)), ext: b64(new Uint8Array(X)), si: b64(new Uint8Array(SI)), sw: b64(new Uint8Array(SW)), idx: b64(new Uint32Array(IDX)) }));
console.log('verts', nv, 'triangles', IDX.length / 3, ((Date.now() - t0) / 1000).toFixed(1) + 's', 'prims', all.length);
