import { Vector3 } from 'three';

/**
 * The hero's skeleton at rest: standing, feet on y = 0, arms held a little out from his sides.
 * +z is ahead, +y is up, +x is his left. Metres. The names and the layout are the usual ones for a
 * human figure, so ready-made motion can be laid onto it bone for bone.
 */
export const BONES = [
  'pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head', 'hair1', 'hair2', 'hair3',
  'claviL', 'armL', 'foreL', 'handL', 'thumbL1', 'thumbL2', 'indexL1', 'indexL2', 'restL1', 'restL2',
  'claviR', 'armR', 'foreR', 'handR', 'thumbR1', 'thumbR2', 'indexR1', 'indexR2', 'restR1', 'restR2',
  'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR',
] as const;
export type BoneName = (typeof BONES)[number];
export const BONE_INDEX = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const UPPER = 0.29, FORE = 0.27, THIGH = 0.43, SHIN = 0.415;
/** The way the left arm hangs at rest. */
export const ARM = V(0.643, -0.766, 0);
/** Pivots, for the left side; the right is mirrored in x. */
export const J = {
  pelvis: V(0, 0.97, 0), spine1: V(0, 1.08, 0), spine2: V(0, 1.21, 0), chest: V(0, 1.34, 0), neck: V(0, 1.5, -0.005), head: V(0, 1.585, 0), skull: V(0, 1.67, 0),
  hair1: V(0, 1.62, -0.08), hair2: V(0, 1.5, -0.11), hair3: V(0, 1.38, -0.125), hairEnd: V(0, 1.24, -0.13),
  clavi: V(0.025, 1.455, 0), shoulder: V(0.185, 1.455, 0), elbow: V(0.185, 1.455, 0).addScaledVector(ARM, UPPER), wrist: V(0.185, 1.455, 0).addScaledVector(ARM, UPPER + FORE),
  hip: V(0.09, 0.93, 0), knee: V(0.09, 0.5, 0.005), ankle: V(0.09, 0.085, -0.01), toe: V(0.09, 0.03, 0.15),
};
export const mirror = (v: Vector3, s: number) => V(v.x * s, v.y, v.z);

/** The hand at rest: `d` runs down the arm to the fingertips, `w` across the palm toward the thumb, `n` out of the palm. */
export function hand(s: number) {
  const d = mirror(ARM, s), w = V(0, 0, 1), n = V(-0.766 * s, -0.643, 0), W = mirror(J.wrist, s);
  const at = (a: number, b: number, c = 0) => W.clone().addScaledVector(d, a).addScaledVector(w, b).addScaledVector(n, c);
  const td = d.clone().multiplyScalar(0.5).addScaledVector(w, 0.8).addScaledVector(n, 0.25).normalize(), tb = at(0.028, 0.03, 0.006);
  return {
    d, w, n, W, at,
    /** Knuckle, first length and second length of each finger, index first. */
    fingers: [[0.029, 0.04, 0.047], [0.0095, 0.043, 0.051], [-0.0095, 0.04, 0.047], [-0.028, 0.032, 0.038]].map(([z, l1, l2]) => ({ k: at(0.09 - Math.abs(z) * 0.22, z), l1, l2 })),
    thumb: { k: tb, d: td, l1: 0.04, l2: 0.033, axis: td.clone().cross(n).normalize() },
    /** Where the two joints of the grouped fingers turn. */
    rest1: at(0.088, -0.0095), rest2: at(0.129, -0.0095),
  };
}
