import { CatmullRomCurve3, Matrix4, Quaternion, Vector3 } from 'three';
import { clamp, smooth } from './math';

/**
 * The Elderhorn's skeleton at rest, standing square with its hooves on y = 0.
 * +z is ahead, +y is up, +x is the animal's left. Metres.
 * Every bone's matrix carries points straight from this resting space into the world, so the
 * sculpted skin, the solids you climb and the decorations all share one set of numbers.
 *
 * One tree has grown up through the animal. Its left foreleg is the trunk, standing on a root foot;
 * the trunk opens at the ribs, where the heart hangs; a stump stands broken on the shoulders; and
 * the bark runs on up the neck and half the face into one living bough. The right horn is still bone.
 */
export const BONES = [
  'loin', 'chest', 'pelvis', 'tail', 'neck0', 'neck1', 'neck2', 'neck3', 'head', 'jaw', 'earL', 'earR',
  'scapL', 'humL', 'radL', 'canL', 'hoofFL', 'scapR', 'humR', 'radR', 'canR', 'hoofFR',
  'femL', 'tibL', 'metL', 'hoofHL', 'femR', 'tibR', 'metR', 'hoofHR',
  'toe0', 'toe1', 'toe2', 'toe3', 'toe4',
  'log', 'ribA', 'ribB', 'stump',
] as const;
export type BoneName = (typeof BONES)[number];
export const BONE_INDEX = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;

/** The sculpture is modelled low; these stand it up on long legs (and bring a height back down). */
export const lift = (y: number) => (y < 5.3 ? y * 1.25 : y + 1.325);
export const unlift = (y: number) => (y < 6.625 ? y / 1.25 : y - 1.325);
/** Its body and stance are broader than they were modelled; the head is not. Takes a low height. */
export const wide = (y: number) => 1 + 0.3 * smooth(10, 8.4, y) - 0.08 * smooth(5.2, 3.6, y);
const V = (x: number, y: number, z: number) => new Vector3(x * wide(y), lift(y), z);
const D = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Any resting point given in the sculpture's own low coordinates. */
export const low = V;

/** Joint pivots, for the left side; the right is mirrored. */
export const J = {
  loin: V(0, 8.0, -0.8), chest: V(0, 8.0, 0.6), pelvis: V(0, 8.0, -2.0), tail: V(0, 8.3, -4.9),
  neck0: V(0, 7.4, 2.75), neck1: V(0, 8.2, 3.9), neck2: V(0, 9.7, 5.0), neck3: V(0, 11.0, 6.0), head: V(0, 11.9, 6.8), jaw: V(0, 11.42, 7.05), ear: V(0.55, 12.1, 6.9),
  scap: V(1.05, 8.9, 2.7), shoulder: V(1.45, 6.45, 3.9), elbow: V(1.42, 5.35, 2.65), carpus: V(1.38, 3.05, 2.95), fetF: V(1.36, 0.98, 2.85), hoofF: V(1.36, 0, 3.15),
  hip: V(0.98, 7.6, -3.4), stifle: V(1.4, 5.6, -2.45), hock: V(1.24, 3.85, -4.58), fetH: V(1.24, 1.0, -4.25), hoofH: V(1.24, 0, -3.95),
};
/** How the neck shares out its bending along its length: how far along it a point (in low coordinates) lies, and how much of it follows each bone. */
const SPINE = [[7.5, 2.6], [8.3, 4.0], [9.45, 5.0], [10.85, 6.0], [11.75, 6.75]], BENDS = [0.15, 1.6, 3.25, 4.95];
export function neckShare(y: number, z: number) {
  let best = 1e9, s = 0, run = 0;
  for (let i = 0; i < SPINE.length - 1; i++) {
    const [ay, az] = SPINE[i], by = SPINE[i + 1][0] - ay, bz = SPINE[i + 1][1] - az, l = Math.hypot(by, bz), t = clamp(((y - ay) * by + (z - az) * bz) / (l * l), i ? 0 : -9, i === SPINE.length - 2 ? 9 : 1), d = Math.hypot(y - ay - by * t, z - az - bz * t);
    if (d < best) { best = d; s = run + t * l; }
    run += l;
  }
  const w = BENDS.map((b) => smooth(b - 0.95, b + 0.95, s));
  return [1 - w[0], w[0] - w[1], w[1] - w[2], w[2] - w[3], w[3]]; // chest, neck0, neck1, neck2, neck3
}
export const mirror = (v: Vector3, side: number) => new Vector3(v.x * side, v.y, v.z);

/** Head space: a = along the face from the poll toward the nose, u = up off the face, s = to the left. */
export const HEAD_DIR = D(0, -0.5, 0.866), HEAD_UP = D(0, 0.866, 0.5), POLL = V(0, 12.0, 6.9), HEAD_SIZE = 1.26;
/** An elk's muzzle is short: everything in front of the eyes is drawn in. */
const SNUB = 0.8; export const snub = (a: number) => (a > 1.15 ? 1.15 + (a - 1.15) * SNUB : a), unsnub = (a: number) => (a > 1.15 ? 1.15 + (a - 1.15) / SNUB : a);
export const onHead = (a: number, u: number, s: number) => POLL.clone().addScaledVector(HEAD_DIR, snub(a) * HEAD_SIZE).addScaledVector(HEAD_UP, u * HEAD_SIZE).add(D(s * HEAD_SIZE, 0, 0));
/** The mouth is sculpted open this far, in radians, so that it has an inside; at rest it is held shut. */
export const JAW_REST = 0.36;

/** The heart of amber hangs in a hollow of the trunk, behind the left shoulder. */
export const HEART = V(0.98, 7.0, 0.05);
/** Two of the root ribs over the hollow are hinged at their ends: when it goes down they swing aside like gates. */
export const RIBS = [{ bone: 'ribA', a: V(1.25, 8.5, 0.52), b: V(1.2, 5.6, 0.55), way: 1 }, { bone: 'ribB', a: V(1.25, 8.5, -0.48), b: V(1.2, 5.6, -0.52), way: -1 }] as const;
/** The old trunk stands broken on the shoulders. It is hollow right down to the heart. */
export const STUMP = { base: V(0.42, 8.7, 1.9), rim: V(0.3, 11.5, 1.35), r: 0.95 };

/** The leg that is a trunk does not bend: one log runs from the elbow up into the shoulder and slides there, turning in burls of wood. */
export const LOG = { top: V(1.35, 7.3, 2.85) };

/** The root foot: five toes that clutch when it is lifted and spread to take hold of the ground. */
export const TOES: { a: Vector3; b: Vector3 }[] = [
  [[1.2, 0.62, 3.3], [0.82, 0.03, 4.7]], [[1.62, 0.62, 3.25], [2.3, 0.03, 4.55]], [[1.78, 0.62, 2.9], [3.0, 0.03, 2.75]], [[1.42, 0.62, 2.6], [1.7, 0.03, 1.25]], [[1.1, 0.62, 2.75], [0.3, 0.03, 1.95]],
].map(([a, b]) => ({ a: V(a[0], a[1], a[2]), b: V(b[0], b[1], b[2]) }));

/** The amber in each knee, for the left side: where its face is and which way it looks. */
export const KNOTS = {
  front: { at: V(1.7, 3.08, 3.34), dir: D(0.64, 0.05, 0.77).normalize(), r: 0.36 },
  hind: { at: V(1.52, 3.92, -4.62), dir: D(0.96, 0.08, -0.2).normalize(), r: 0.42 },
  trunk: { at: V(1.9, 3.12, 3.51), dir: D(0.66, 0.04, 0.75).normalize(), r: 0.44 },
};
export const knotOf = (front: boolean, side: number) => (front ? (side > 0 ? KNOTS.trunk : KNOTS.front) : KNOTS.hind);

/** The broad palm of the bone horn: a dished blade. `palmAt(a, b, w)` is a point a across it, b up it and w off its face, in sculpting space. */
const PO = new Vector3(-3.0, 14.3, 5.75), PA = new Vector3(-0.36, 0.9, -0.2).normalize(), PN = new Vector3(-0.3, 0.05, 0.95), PW = PN.addScaledVector(PA, -PN.dot(PA)).normalize(), PU = new Vector3().crossVectors(PW, PA).normalize();
if (PU.x > 0) PU.negate();
export const PALM = { at: PO, U: PU, A: PA, W: PW };
export const palmAt = (a: number, b: number, w = 0) => PO.clone().addScaledVector(PU, a).addScaledVector(PA, b).addScaledVector(PW, (a * a + b * b) * 0.05 + w);
/** Where the horn's points leave the rim of the palm (across, up), and how each one runs on from there (across, up, off the face). */
export const TINES: { rim: [number, number]; out: [number, number, number][]; ra: number; rb: number; solid: boolean }[] = [
  { rim: [1.3, 0.6], out: [[1.75, 0.95, -0.35], [2.05, 1.45, -0.75]], ra: 0.2, rb: 0.11, solid: false },
  { rim: [1.45, 1.95], out: [[1.95, 2.6, -0.5], [2.05, 3.8, -1.05]], ra: 0.21, rb: 0.05, solid: true },
  { rim: [0.95, 3.15], out: [[1.25, 4.05, -0.35], [1.0, 5.35, -0.8]], ra: 0.2, rb: 0.05, solid: false },
  { rim: [0.05, 3.5], out: [[0.05, 4.5, 0.15], [-0.35, 5.7, -0.05]], ra: 0.2, rb: 0.05, solid: false },
  { rim: [-0.85, 2.85], out: [[-1.3, 3.6, 0.65], [-1.45, 4.7, 1.0]], ra: 0.2, rb: 0.05, solid: false },
  { rim: [-1.2, 1.4], out: [[-1.65, 1.85, 1.0], [-1.7, 2.9, 1.8]], ra: 0.19, rb: 0.05, solid: false },
];

/** What grows from its head: living boughs from the left of the skull, one great palmed horn from the right. */
export interface Bough { curve: CatmullRomCurve3; ra: number; rb: number; solid: boolean; bone: boolean; pts: Vector3[] }
const B = (bone: boolean, ra: number, rb: number, solid: boolean, ...p: [number, number, number][]): Bough => {
  const pts = p.map((q) => V(...q));
  return { pts, curve: new CatmullRomCurve3(pts, false, 'centripetal'), ra, rb, solid, bone };
};
export const CROWN: Bough[] = [
  // the living bough: up, out, and bowed back over the head like a tree on a windy ridge
  B(false, 0.42, 0.1, true, [0.42, 12.45, 7.0], [0.95, 13.3, 6.55], [1.9, 14.3, 5.8], [2.85, 15.6, 5.3], [3.25, 17.1, 5.4], [2.75, 18.5, 5.8], [1.7, 19.4, 6.1]),
  B(false, 0.23, 0.06, false, [1.2, 13.58, 6.35], [1.7, 14.0, 7.5], [2.3, 14.7, 8.6], [2.4, 15.9, 9.3]),
  B(false, 0.25, 0.06, true, [1.95, 14.35, 5.78], [3.3, 14.85, 6.1], [4.5, 15.7, 6.5], [5.1, 17.0, 6.5]),
  B(false, 0.23, 0.06, true, [2.8, 15.5, 5.32], [3.3, 16.4, 4.2], [3.4, 17.8, 3.3], [3.8, 19.0, 3.1]),
  B(false, 0.2, 0.05, false, [3.22, 16.9, 5.35], [2.2, 17.25, 4.95], [1.0, 17.7, 4.85], [-0.2, 18.6, 5.1]),
  B(false, 0.17, 0.055, false, [0.72, 12.95, 6.78], [0.85, 13.25, 7.9], [1.1, 13.95, 8.8]),
  B(false, 0.17, 0.05, false, [2.15, 14.6, 5.65], [1.5, 15.5, 5.35], [0.6, 16.2, 5.6], [-0.1, 17.1, 6.0]),
  B(false, 0.16, 0.05, false, [3.3, 14.85, 6.1], [4.5, 14.9, 5.1], [5.4, 15.4, 4.3]),
  // the horn of bone, broad as a table, where the elves have hung their lanterns
  B(true, 0.34, 0.3, true, [-0.42, 12.45, 7.0], [-1.15, 12.95, 6.8], [-2.1, 13.45, 6.3], [-3.0, 14.3, 5.75]),
  B(true, 0.3, 0.22, true, [-3.0, 14.3, 5.75], [-3.65, 15.6, 5.4], [-4.15, 17.0, 5.15]),
  B(true, 0.18, 0.05, false, [-0.62, 12.6, 7.0], [-0.82, 12.8, 8.15], [-1.0, 13.55, 9.15]),
  B(true, 0.17, 0.05, false, [-1.8, 13.3, 6.5], [-2.05, 13.6, 7.7], [-2.15, 14.5, 8.7]),
  // its points run out from deep inside the palm, over the rim, and on
  ...TINES.map((t) => B(true, t.ra, t.rb, t.solid, ...[[t.rim[0] * 0.45, t.rim[1] * 0.62 + 0.3, 0] as [number, number, number], [t.rim[0], t.rim[1], 0] as [number, number, number], ...t.out].map((q) => palmAt(...(q as [number, number, number])).toArray() as [number, number, number]))),
];
/** How thick a bough is a fraction t along it. */
export const girth = (b: Bough, t: number) => b.ra + (b.rb - b.ra) * Math.pow(t, 0.8);

/** The crown bends like a loaded tree: `lag` is how far, in metres, a bough 8 m from the skull trails behind. */
const bough = (p: Vector3) => { const k = clamp((p.distanceTo(POLL) - 0.9) / 7.1, 0, 1.25), h = clamp((p.y - POLL.y - 0.4) / 1.6, 0, 1); return k * k * h; };
export const flex = (p: Vector3, lag: Vector3, out: Vector3) => { const k = bough(p); return out.copy(p).addScaledVector(lag, k); };
export const FLEX_GLSL = `vec3 flexed(vec3 p, vec3 lag){ vec3 d = p - vec3(${[POLL.x, POLL.y, POLL.z].map((v) => v.toFixed(3)).join(', ')}); float k = clamp((length(d) - .9) / 7.1, 0., 1.25); return p + lag * k * k * clamp((d.y - .4) / 1.6, 0., 1.); }`;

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
/** Thicken everything round the line from a to b, and leave its length alone. */
export function spread(a: Vector3, b: Vector3, by: number, out: Matrix4) {
  const d = d0.subVectors(b, a).normalize(), k = 1 - by, e = [d.x, d.y, d.z], c = [a.x, a.y, a.z], m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? by : 0) + k * e[i] * e[j])), t = m.map((q, i) => c[i] - q[0] * c[0] - q[1] * c[1] - q[2] * c[2]);
  return out.set(m[0][0], m[0][1], m[0][2], t[0], m[1][0], m[1][1], m[1][2], t[1], m[2][0], m[2][1], m[2][2], t[2], 0, 0, 0, 1);
}
export function segment(a: Vector3, b: Vector3, A: Vector3, Bw: Vector3, side: Vector3, out: Matrix4) {
  d0.subVectors(b, a).normalize(); s0.set(1, 0, 0).addScaledVector(d0, -d0.x).normalize(); n0.crossVectors(d0, s0);
  d1.subVectors(Bw, A).normalize(); s1.copy(side).addScaledVector(d1, -side.dot(d1)).normalize(); n1.crossVectors(d1, s1);
  M0.makeBasis(d0, s0, n0).transpose(); M1.makeBasis(d1, s1, n1);
  out.multiplyMatrices(M1, M0);
  tmp.copy(a).applyMatrix4(out);
  return out.setPosition(A.x - tmp.x, A.y - tmp.y, A.z - tmp.z);
}
