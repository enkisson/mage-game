// The skeleton of everybody in the game, the recorded movement it plays, and the reaching of arms and legs.
// A pose is where the hips are and how far every bone has turned away from the T-pose, seen from the bone before it.
import * as THREE from 'three';
import META from './motion.json';
import { V, clamp } from './shapes.js';
export const N = META.bones.length, PARENT = META.parent, REST = META.rest.map(p => V(...p)), OFF = REST.map((p, i) => PARENT[i] < 0 ? p.clone() : p.clone().sub(REST[PARENT[i]])), CLIPS = META.clips, BODY = META.body;
export const B = Object.fromEntries(META.bones.map((n, i) => [n, i])), FPS = META.fps, W = 76, BIG = 1.25; // BIG: people are a little larger than life, so that they can be seen from up there
const len = i => OFF[i].length();
export const SIZE = Object.fromEntries(Object.entries({ height: 1.92, stand: REST[0].y - .02, ankle: REST[B.footL].y, thigh: len(B.shinL), shin: len(B.footL), upper: len(B.foreL), fore: len(B.handL), hip: REST[B.thighL].x, shoulder: REST[B.armL].x, chest: REST[B.neck].y - REST[0].y, palm: .085 }).map(([k, v]) => [k, v * BIG]));
let DATA = null; export const loadMotion = b => { DATA = b; };
// the page carries every number of a recording in a row of its own, as the difference to the moment before, low bytes first: that packs best (see build.mjs)
export function unpackMotion(buf) { const u = new Uint8Array(buf), h = u.length / 2, F = new Int16Array(h), D = new Int16Array(h), L = Object.values(CLIPS), start = Math.min(...L.map(c => c.at)); for (let i = 0; i < h; i++) F[i] = u[i] | u[h + i] << 8; D.set(F.subarray(0, start)); let o = start; for (const c of L) for (let j = 0; j < W; j++) for (let i = 0, v = 0; i < c.n; i++) { v = v + F[o++] << 16 >> 16; D[c.at + i * W + j] = v; } loadMotion(D); } export const motionData = () => DATA;
// numbers of turned bones lie in one row, four for each
const mul = (o, k, a, i, b, j) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = ax * bw + aw * bx + ay * bz - az * by; o[k + 1] = ay * bw + aw * by + az * bx - ax * bz; o[k + 2] = az * bw + aw * bz + ax * by - ay * bx; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const mix = (o, k, b, j, w) => { let d = 0; for (let i = 0; i < 4; i++) d += o[k + i] * b[j + i]; const s = d < 0 ? -w : w, r = 1 - w; let l = 0; for (let i = 0; i < 4; i++) { const v = o[k + i] * r + b[j + i] * s; o[k + i] = v; l += v * v; } l = 1 / Math.sqrt(l || 1); for (let i = 0; i < 4; i++) o[k + i] *= l; };
const SWAP = META.bones.map(n => { const m = n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n; return B[m]; });
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), e0 = new THREE.Euler();

export class Pose {
  constructor() { this.p = V(); this.q = new Float32Array(N * 4); this.rest(); }
  rest() { this.q.fill(0); for (let i = 3; i < N * 4; i += 4) this.q[i] = 1; this.p.copy(REST[0]); return this; }
  copy(a) { this.p.copy(a.p); this.q.set(a.q); return this; }
  // moves this pose towards another one; `mask` gives every bone its own share
  blend(a, w, mask) { if (w <= 0) return this; for (let i = 0; i < N; i++) { const k = mask ? w * mask[i] : w; if (k > 0) mix(this.q, i * 4, a.q, i * 4, Math.min(1, k)); } if (!mask || mask[0]) this.p.lerp(a.p, mask ? w * mask[0] : w); return this; }
  // how fast every bone turns (as turning vectors) on the way from an earlier pose `a`, h seconds ago
  speed(a, h) { const out = new Float32Array(N * 3); for (let i = 0; i < N; i++) { q0.fromArray(this.q, i * 4).multiply(q1.fromArray(a.q, i * 4).invert()); if (q0.w < 0) q0.set(-q0.x, -q0.y, -q0.z, -q0.w); const s = Math.hypot(q0.x, q0.y, q0.z), k = s < 1e-5 ? 2 / h : Math.min(18, 2 * Math.atan2(s, q0.w) / h) / s; out[i * 3] = q0.x * k; out[i * 3 + 1] = q0.y * k; out[i * 3 + 2] = q0.z * k; } return out; }
  // pose `a`, carried on for t seconds at those speeds
  drift(a, v, t) { this.p.copy(a.p); for (let i = 0; i < N; i++) { const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2], l = Math.hypot(x, y, z), s = l < 1e-5 ? 0 : Math.sin(l * t / 2) / l; Q[0] = x * s; Q[1] = y * s; Q[2] = z * s; Q[3] = Math.cos(l * t / 2); mul(this.q, i * 4, Q, 0, a.q, i * 4); } return this; }
  // turns one bone further (in the frame of the bone before it: x bends forward, y turns left, z leans)
  turn(i, x, y = 0, z = 0) { q0.setFromEuler(e0.set(x, y, z, 'YXZ')); Q[0] = q0.x; Q[1] = q0.y; Q[2] = q0.z; Q[3] = q0.w; mul(T, 0, Q, 0, this.q, i * 4); this.q.set(T, i * 4); return this; }
  set(i, q) { this.q[i * 4] = q.x; this.q[i * 4 + 1] = q.y; this.q[i * 4 + 2] = q.z; this.q[i * 4 + 3] = q.w; return this; }
  // puts a recorded pose, which stands at nought and looks along z, somewhere in the world
  place(at, yaw = 0, size = 1) { const c = Math.cos(yaw), s = Math.sin(yaw), { x, y, z } = this.p; this.p.set(at.x + (x * c + z * s) * size, at.y + y * size, at.z + (z * c - x * s) * size); Q[0] = 0; Q[1] = Math.sin(yaw / 2); Q[2] = 0; Q[3] = Math.cos(yaw / 2); mul(T, 0, Q, 0, this.q, 0); this.q.set(T, 0); return this; }
}
const Q = new Float32Array(4), T = new Float32Array(4), tmp = new Pose();
export const UPPER = META.bones.map((_, i) => i === 0 ? 0 : i === 1 ? .5 : i < 14 ? 1 : 0), ARMS = META.bones.map((_, i) => i > 5 && i < 14 ? 1 : 0), RIGHT = META.bones.map((n, i) => i > 9 && i < 14 ? 1 : 0), LEFT = META.bones.map((n, i) => i > 5 && i < 10 ? 1 : 0);

// reads a recording at time t. Returns which feet are down; `root` gets how far the whole body has travelled
export function sample(name, t, o, { mirror = false, root = null } = {}) {
  const c = CLIPS[name]; if (!c) throw new Error('no recording ' + name); let f = c.loop ? ((t / c.d) % 1 + 1) % 1 * (c.n - 1) : clamp(t / c.d) * (c.n - 1), i = Math.min(c.n - 2, Math.floor(f)); f -= i; const a = c.at + i * W, b = a + W, q = o.q;
  for (let k = 0; k < N; k++) { const g = mirror ? SWAP[k] : k; let m = 0; for (let j = 0; j < 3; j++) { const s = mirror && j ? -1 : 1, x = DATA[a + g * 3 + j] / 32767, y = DATA[b + g * 3 + j] / 32767; Q[j] = x * s; T[j] = y * s; } Q[3] = Math.sqrt(Math.max(0, 1 - Q[0] ** 2 - Q[1] ** 2 - Q[2] ** 2)); T[3] = Math.sqrt(Math.max(0, 1 - T[0] ** 2 - T[1] ** 2 - T[2] ** 2)); mix(Q, 0, T, 0, f); q.set(Q, k * 4); }
  const h = j => (DATA[a + 69 + j] * (1 - f) + DATA[b + 69 + j] * f) / 4000; o.p.set(mirror ? -h(0) : h(0), h(1), h(2)); if (root) { root.x = mirror ? -h(3) : h(3); root.z = h(4); root.yaw = mirror ? -h(5) : h(5); } const bits = DATA[f < .5 ? a + 75 : b + 75]; return mirror ? (bits & 1) << 1 | bits >> 1 : bits;
}

// one body in the world: positions and turns of all bones
export class Rig {
  constructor(size = 1) { this.size = size; this.x = new Float32Array(N * 3); this.w = new Float32Array(N * 4); }
  solve(o, from = 0) { const { x, w, size } = this; for (let i = from; i < N; i++) { const p = PARENT[i], k = i * 4; if (p < 0) { x[0] = o.p.x; x[1] = o.p.y; x[2] = o.p.z; for (let j = 0; j < 4; j++) w[j] = o.q[j]; continue; } mul(w, k, w, p * 4, o.q, k); this.hang(i); } return this; }
  hang(i) { const p = PARENT[i], { x, w } = this; v0.copy(OFF[i]).multiplyScalar(this.size).applyQuaternion(q0.fromArray(w, p * 4)); x[i * 3] = x[p * 3] + v0.x; x[i * 3 + 1] = x[p * 3 + 1] + v0.y; x[i * 3 + 2] = x[p * 3 + 2] + v0.z; }
  at(i, out = V()) { return out.fromArray(this.x, i * 3); }
  spin(i, out = new THREE.Quaternion()) { return out.fromArray(this.w, i * 4); }
  // a point fixed to a bone, given in the T-pose
  point(i, p, out = V()) { return out.copy(p).sub(REST[i]).multiplyScalar(this.size).applyQuaternion(q0.fromArray(this.w, i * 4)).add(v0.fromArray(this.x, i * 3)); }
  // the limb a-b-c puts c on `goal`, the joint b towards `pole` (a direction). far: extra length of the last piece (a palm). Returns what is missing
  reach(a, b, c, goal, pole, far = 0) {
    const s = this.size, l0 = len(b) * s, l1 = (len(c) + far) * s, A = this.at(a, v1), d = v2.copy(goal).sub(A), full = d.length(), l = clamp(full, Math.abs(l0 - l1) + .02, (l0 + l1) * .9985); d.normalize(); const side = v3.copy(pole).addScaledVector(d, -pole.dot(d)); if (side.lengthSq() < 1e-8) side.set(0, 0, 1).addScaledVector(d, -d.z); side.normalize();
    const k = clamp((l0 * l0 + l * l - l1 * l1) / (2 * l0 * l), -1, 1), ax = V().crossVectors(d, side), K = v4.copy(d).multiplyScalar(l0 * k).addScaledVector(side, l0 * Math.sqrt(1 - k * k)); this.aim(a, b, K, ax); this.hang(b); const E = v4.copy(A).addScaledVector(d, l).sub(this.at(b, v0)); this.aim(b, c, E, ax); this.hang(c); return full - (l0 + l1); }
  // turns bone i so that the one after it lies along `to`; the limb bends about the axis `ax`, the same for both bones, so that a tightly folded knee does not turn inside out
  aim(i, next, to, ax) { const arm = next < 14, y = OFF[next], F = arm ? this.fa ??= V(0, 0, 1) : this.fl ??= V(0, 0, 1); // elbows bend back, knees forward
    const d = V().copy(to).normalize(), z = V().crossVectors(ax, d).multiplyScalar(arm ? -1 : 1).normalize(); const from = frame(V().copy(y).normalize(), F), goal = frame(d, z); q1.copy(goal).multiply(from.invert()); this.w[i * 4] = q1.x; this.w[i * 4 + 1] = q1.y; this.w[i * 4 + 2] = q1.z; this.w[i * 4 + 3] = q1.w; }
  put(i, q) { this.w[i * 4] = q.x; this.w[i * 4 + 1] = q.y; this.w[i * 4 + 2] = q.z; this.w[i * 4 + 3] = q.w; return this; }
  // hand or foot (and what hangs on it) keeps the turn it had in the recording
  follow(i) { this.hang(i); for (let k = i + 1; k < N && PARENT[k] >= i; k++) this.hang(k); }
  // back to a pose, so that it can be blended again
  save(o) { o.p.fromArray(this.x); for (let i = N - 1; i >= 0; i--) { const p = PARENT[i]; if (p < 0) { o.q.set(this.w.subarray(0, 4)); continue; } q0.fromArray(this.w, p * 4).invert(); Q[0] = q0.x; Q[1] = q0.y; Q[2] = q0.z; Q[3] = q0.w; mul(o.q, i * 4, Q, 0, this.w, i * 4); } return o; }
  // for the graphics card
  matrices(m) { const s = this.size; for (let i = 0; i < N; i++) { const k = i * 4, x = this.w[k], y = this.w[k + 1], z = this.w[k + 2], w = this.w[k + 3], o = i * 16, r = REST[i]; const a = (1 - 2 * (y * y + z * z)) * s, b = 2 * (x * y + w * z) * s, c = 2 * (x * z - w * y) * s, d = 2 * (x * y - w * z) * s, e = (1 - 2 * (x * x + z * z)) * s, f = 2 * (y * z + w * x) * s, g = 2 * (x * z + w * y) * s, h = 2 * (y * z - w * x) * s, j = (1 - 2 * (x * x + y * y)) * s; m[o] = a; m[o + 1] = b; m[o + 2] = c; m[o + 3] = 0; m[o + 4] = d; m[o + 5] = e; m[o + 6] = f; m[o + 7] = 0; m[o + 8] = g; m[o + 9] = h; m[o + 10] = j; m[o + 11] = 0; m[o + 12] = this.x[i * 3] - (a * r.x + d * r.y + g * r.z); m[o + 13] = this.x[i * 3 + 1] - (b * r.x + e * r.y + h * r.z); m[o + 14] = this.x[i * 3 + 2] - (c * r.x + f * r.y + j * r.z); m[o + 15] = 1; } return m; }
}
const fm = new THREE.Matrix4(); function frame(y, z) { const x = V().crossVectors(y, z).normalize(), k = V().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(fm.makeBasis(x, y, k)); }
