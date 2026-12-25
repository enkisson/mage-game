import { Matrix4, Quaternion, Vector3 } from 'three';

/**
 * The Elderhorn's skeleton at rest, standing square with its hooves on y = 0.
 * +z is ahead, +y is up, +x is the animal's left. Metres.
 * Every bone's matrix carries points straight from this resting space into the world, so the
 * sculpted skin, the solids you climb and the decorations all share one set of numbers.
 */
export const BONES = [
  'loin', 'chest', 'pelvis', 'tail', 'neck1', 'neck2', 'neck3', 'head', 'jaw', 'earL', 'earR',
  'scapL', 'humL', 'radL', 'canL', 'hoofFL', 'scapR', 'humR', 'radR', 'canR', 'hoofFR',
  'femL', 'tibL', 'metL', 'hoofHL', 'femR', 'tibR', 'metR', 'hoofHR',
] as const;
export type BoneName = (typeof BONES)[number];
export const BONE_INDEX = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;

/** The sculpture is modelled low; these stand it up on long legs (and bring a height back down). */
export const lift = (y: number) => (y < 5.3 ? y * 1.16 : y + 0.848);
export const unlift = (y: number) => (y < 6.148 ? y / 1.16 : y - 0.848);
const V = (x: number, y: number, z: number) => new Vector3(x, lift(y), z);
const D = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Joint pivots, for the left side; the right is mirrored. */
export const J = {
  loin: V(0, 8.0, -0.8), chest: V(0, 8.0, 0.6), pelvis: V(0, 8.0, -2.0), tail: V(0, 8.3, -4.9),
  neck1: V(0, 7.9, 3.6), neck2: V(0, 9.7, 5.0), neck3: V(0, 11.0, 6.0), head: V(0, 11.9, 6.8), jaw: V(0, 11.35, 7.2), ear: V(0.5, 12.05, 6.95),
  scap: V(0.95, 8.9, 2.7), shoulder: V(1.3, 6.45, 3.9), elbow: V(1.25, 5.35, 2.65), carpus: V(1.2, 3.05, 2.95), fetF: V(1.2, 0.98, 2.85), hoofF: V(1.2, 0, 3.15),
  hip: V(0.95, 7.6, -3.4), stifle: V(1.35, 5.6, -2.45), hock: V(1.2, 3.45, -4.5), fetH: V(1.2, 1.0, -4.25), hoofH: V(1.2, 0, -3.95),
};
export const mirror = (v: Vector3, side: number) => new Vector3(v.x * side, v.y, v.z);

/** Head space: a = metres from the poll toward the nose, u = up off the face, s = to the left. */
export const HEAD_DIR = D(0, -0.5, 0.866), HEAD_UP = D(0, 0.866, 0.5), POLL = V(0, 12.0, 6.9);
export const onHead = (a: number, u: number, s: number) => POLL.clone().addScaledVector(HEAD_DIR, a).addScaledVector(HEAD_UP, u).add(D(s, 0, 0));

/** The crown: living boughs that sweep up, out and back. Left side, resting space. */
export interface Bough { pts: Vector3[]; ra: number; rb: number; solid: boolean }
const B = (ra: number, rb: number, solid: boolean, ...p: [number, number, number][]): Bough => ({ pts: p.map((q) => V(...q)), ra, rb, solid });
export const CROWN: Bough[] = [
  B(0.36, 0.11, true, [0.42, 12.55, 7.0], [1.05, 13.4, 6.1], [2.2, 14.5, 5.0], [3.45, 15.9, 4.3], [4.15, 17.4, 4.3], [4.2, 18.7, 5.0]),
  B(0.2, 0.05, false, [0.55, 12.8, 6.9], [0.95, 13.0, 8.0], [1.2, 13.5, 9.1], [1.15, 14.4, 9.8]),
  B(0.2, 0.05, false, [1.1, 13.5, 6.0], [1.9, 13.8, 7.1], [2.5, 14.6, 8.0], [2.6, 15.6, 8.4]),
  B(0.22, 0.05, true, [2.15, 14.45, 5.05], [3.2, 14.8, 5.9], [4.3, 15.6, 6.5], [4.8, 16.7, 6.8]),
  B(0.22, 0.05, true, [2.9, 15.2, 4.55], [2.7, 16.6, 3.6], [2.3, 18.0, 3.2], [2.4, 19.2, 3.7]),
  B(0.16, 0.05, false, [3.5, 16.0, 4.3], [4.7, 16.6, 3.6], [5.3, 17.6, 3.3]),
  B(0.14, 0.04, false, [1.5, 13.9, 5.6], [1.2, 15.1, 4.7], [1.0, 16.4, 4.5]),
];

/** Turn about a resting-space pivot. */
export function about(p: Vector3, q: Quaternion, out: Matrix4, s = 1) {
  out.makeRotationFromQuaternion(q);
  if (s !== 1) out.scale(tmp.set(s, s, s));
  tmp.copy(p).applyMatrix4(out);
  return out.setPosition(p.x - tmp.x, p.y - tmp.y, p.z - tmp.z);
}
const tmp = new Vector3();
const d0 = new Vector3(), s0 = new Vector3(), n0 = new Vector3(), d1 = new Vector3(), s1 = new Vector3(), n1 = new Vector3();
const M0 = new Matrix4(), M1 = new Matrix4();
/** Matrix that lays the resting segment a-b along A-B, keeping its outer side toward `side`. */
export function segment(a: Vector3, b: Vector3, A: Vector3, Bw: Vector3, side: Vector3, out: Matrix4) {
  d0.subVectors(b, a).normalize(); s0.set(1, 0, 0).addScaledVector(d0, -d0.x).normalize(); n0.crossVectors(d0, s0);
  d1.subVectors(Bw, A).normalize(); s1.copy(side).addScaledVector(d1, -side.dot(d1)).normalize(); n1.crossVectors(d1, s1);
  M0.makeBasis(d0, s0, n0).transpose(); M1.makeBasis(d1, s1, n1);
  out.multiplyMatrices(M1, M0);
  tmp.copy(a).applyMatrix4(out);
  return out.setPosition(A.x - tmp.x, A.y - tmp.y, A.z - tmp.z);
}
/** Any resting point given in the sculpture's own low coordinates. */
export const low = V;
export const HEART = V(0, 7.15, 0.35);
