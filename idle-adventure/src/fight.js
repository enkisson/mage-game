// Fights. Hero and guards each have their own list of moves; a strike is placed so that the weapon really meets the enemy.
import * as THREE from 'three';
import { V, clamp, lerp, smooth } from './shapes.js';
import { B, BIG, CLIPS, Pose, REST } from './rig.js';
import { land } from './land.js';
import { Plan, grasp, lunge, lungeRate, near, yawOf } from './moves.js';
const v0 = V(), v1 = V(), q0 = new THREE.Quaternion(), flat = (a, b) => V(b.x - a.x, 0, b.z - a.z);
export const REACH = { spear: 1.5, dory: 1.4, hammer: .86, sword: .6 };

// The shaft led by hand: keys [k, grip, direction, share of the right hand, share of the left hand, how far the left hand is in front], seen from the chest
export const shaft = keys => (o, k, t, { yaw }) => {
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= k) i++; const A = keys[i], C = keys[Math.min(i + 1, keys.length - 1)], w = C === A ? 0 : smooth(0, 1, (k - A[0]) / (C[0] - A[0])), c = Math.cos(yaw), s = Math.sin(yaw), f = j => lerp(A[j] ?? 0, C[j] ?? 0, w), place = (x, y, z) => V(x * c + z * s, y, z * c - x * s);
  const g = place(...[0, 1, 2].map(j => lerp(A[1][j], C[1][j], w) * o.size)).add(o.rig.at(B.spine3, v0)), d = place(...[0, 1, 2].map(j => lerp(A[2][j], C[2][j], w))).normalize(); if (f(3) > .01) grasp(o, 1, g, d, f(3)); if (f(4) > .01) grasp(o, 0, g.clone().addScaledVector(d, f(5) * o.size), d, f(4)); };

// An enemy: comes from `from`, waits at `post` looking along `face`, and is beaten when the script says so
export class Foe {
  constructor(p, { kit = 'guard', right = 'dory', left = 'shield', size = 1, post, face = [0, 0, 1], y, from = null, born = 0, wait = 'idle', patrol = null, name = kit, stance = 'guard', gait, march = 2.9, still = false }) {
    Object.assign(this, { p, kit, right, left, size, still, wait, patrol, born, name, from, stance, gait, march }); this.at = V(post[0], 0, post[1]); this.at.y = p.place.ground(post[0], post[1], y ?? 2); if (this.at.y < -50) throw new Error(`${name} has no ground under the post ${post.join(', ')}`); this.dir = V(...face).setY(0).normalize(); this.post = this.at.clone(); this.script = []; this.end = null; p.foes.push(this); }
  // from this moment of the run on he does what fn says. at: where he has to stand by then
  then(t, fn) { this.script.push([t, fn]); return this; }
  // sees the hero and runs at them: from time t on along the points; he has arrived when he is needed
  charge(t, points, speed = 4.6) { this.then(t, f => f.run(points.map(q => [q[0], q[1], q[2] ?? f.at.y + .01]), 'charge', { speed })); const [x, z, y] = points.at(-1); this.at.set(x, this.p.place.ground(x, z, y ?? this.at.y + 1), z); return this; }
  // bursts into coins. push: which way they fly
  burst(t, push = null, n = 26) { this.end = t; this.p.events.push({ t, kind: 'coins', foe: this, push, n }); return this; }
  finish(T) {
    this.T = T; const born = this.born, here = t => ((t - born) % T + T) % T, first = this.script.length ? here(this.script[0][0]) : T, post = this.post, a = this.from ? this.from[0] : [post.x - this.dir.x * .01, post.z - this.dir.z * .01], f = this.f = new Plan(this.p.place, [a[0], a[2] ?? (this.from ? land(a[0], a[1]) : post.y), a[1]], this.dir.toArray(), { size: this.size, gear: 'none' });
    if (this.from) { if (f.at.y < -50) throw new Error(`${this.name} starts below the ground at ${a.join(', ')}`); f.run([...this.from.slice(1), [post.x, post.z, post.y]], 'march', { speed: this.march, ...(this.gait ? { gait: this.gait } : {}) }); if (f.time > first) throw new Error(`${this.name} comes back too late (${f.time.toFixed(1)} s, wanted after ${first.toFixed(1)} s)`); } f.at.copy(post); f.moving = false; const look = this.dir.toArray();
    if (this.patrol) { const Q = V(this.patrol[0], 0, this.patrol[1]), l = Q.distanceTo(V(post.x, 0, post.z)), leg = l / 1.5 + .4, n = Math.max(0, Math.floor((first - f.time) / (2 * leg + 2.4))), rest = n ? (first - f.time - n * 2 * leg) / (2 * n) : 0, far = flat(post, Q).normalize(); for (let i = 0; i < n; i++) { f.act('look', { d: rest, part: 'post', fade: .4, face: look }); f.run([[Q.x, Q.z]], 'post', { speed: 1.5 }); f.act(this.wait, { d: rest, part: 'post', fade: .4, face: far.toArray() }); f.run([[post.x, post.z, post.y]], 'post', { speed: 1.5 }); } }
    if (first > f.time) f.act(this.wait, { d: first - f.time, part: 'post', fade: this.still ? .9 : .4, face: look, ...(this.still ? { from: .4, speed: 1e-6 } : {}) });
    for (const [t, fn] of this.script) { const w = here(t), m = f.moves.at(-1); if (f.time > w + .02 && w > m.t + .05) { if (m.name === 'run' && f.time > w + .2) throw new Error(`${this.name} is still running ${(f.time - w).toFixed(1)} s after he should have arrived`); const d = m.d, was = m.fn; m.fn = (k, u, o) => was(clamp(u / d), u, o); m.d = w - m.t; f.time = w; } f.until(w, this.stance, { fade: .2 }); fn(f); } f.act_.gear = 'none'; f.finish(true); this.last = this.end === null ? T : here(this.end); if (this.end !== null && this.last > f.time + .02) { /* he stays as he is until he bursts */ } return this; }
  // is he there at this time of the run, and how does he stand
  pose(t, o) { const u = ((t - this.born) % this.T + this.T) % this.T; if (u >= this.last) return null; return this.f.pose(Math.min(u, this.f.time - 1e-3), o); }
}

const tip = (o, L) => { const r = o.rig; r.spin(B.tool, q0); return r.at(B.tool, V()).add(v1.set(0, 0, L * o.size).applyQuaternion(q0)); }, limb = (o, b) => o.rig.at(b, V());
// The hero attacks: runs up along `via`, and the weapon (or foot, or shield) meets `foe` after `hit` seconds of the recording.
// deep: how far the point goes in. beside: aims past him by so much. Returns the moment of the hit
export function strike(p, foe, clip, { hit, from = 0, till, speed = 1, via = null, run = true, reach = REACH.spear, with: bone = null, deep = .25, beside = 0, height, pace, part = foe.name, name = clip, hold, mould, skid, fade = .12, go = false, mirror, carry, air, face, gait, travel } = {}) {
  const target = foe.at.clone(), k = (hit - from) / ((till ?? CLIPS[clip].d) - from), size = p.size, measure = opt => { const keep = { at: p.at.clone(), dir: p.dir.clone(), time: p.time, moving: p.moving, n: p.moves.length, e: p.events.length }; p.act(clip, opt); const m = p.moves.at(-1), o = p.act_; p.play(m, k, k * m.d, o); const at = bone === null ? tip(o, reach) : limb(o, bone); p.moves.length = keep.n; p.events.length = keep.e; p.at.copy(keep.at); p.dir.copy(keep.dir); p.time = keep.time; p.moving = keep.moving; return at; };
  // where the weapon is at the hit, seen from the start of the movement
  const base = { from, till, speed, part, name, hold, mould, fade, mirror, carry, air, travel }, start = p.at.clone(), way0 = flat(via ? V(via.at(-1)[0], 0, via.at(-1)[1]) : p.at, target).normalize(), probe = measure({ ...base, face: way0.toArray() }).sub(start), ahead = probe.dot(way0), over = V(way0.z, 0, -way0.x), off = probe.dot(over);
  const slide = skid ?? (p.moving ? .6 : run ? .3 : 0), D = Math.sqrt(Math.max(.04, ahead * ahead - (off - beside) ** 2 * 0)) - deep + slide; let S; if (run && (S = target.clone().addScaledVector(way0, -D).addScaledVector(over, -(off - beside)), via || flat(p.at, S).dot(way0) > .35)) { p.run([...(via || []), [S.x, S.z, target.y]], part, { go: true, ...(pace ? { speed: pace } : {}), ...(gait ? { gait } : {}) }); }
  const goal = target.clone().addScaledVector(way0, deep).addScaledVector(over, beside), yawTo = (() => { const d = flat(p.at, goal), a = yawOf(d) - Math.atan2(off, Math.max(.3, ahead)); return a; })(), F = [Math.sin(yawTo), 0, Math.cos(yawTo)]; let to = null, opt; const c = CLIPS[clip];
  for (let i = 0; i < 4; i++) { opt = { ...base, face: F, skid: slide > 0, warp: [0, k], go, ...(to ? { to } : {}) }; const at = measure(opt), miss = goal.clone().sub(at).setY(0); if (!to) { const keep = { at: p.at.clone(), dir: p.dir.clone(), time: p.time, moving: p.moving, n: p.moves.length }; p.act(clip, opt); to = [p.at.x, p.at.z, p.at.y]; p.moves.length = keep.n; p.at.copy(keep.at); p.dir.copy(keep.dir); p.time = keep.time; p.moving = keep.moving; } const w = slide > 0 ? lunge(k * ((till ?? c.d) - from) / speed, p.moving ? lungeRate(Math.hypot(to[0] - p.at.x, to[1] - p.at.z)) : 0) : 1; to = [to[0] + miss.x / Math.max(.3, w), to[1] + miss.z / Math.max(.3, w), to[2]]; }
  const T = p.time + k * ((till ?? c.d) - from) / speed; p.act(clip, { ...opt, to }); if (face) p.dir.set(...face).normalize(); p.events.push({ t: T, kind: 'hit', foe, height }); return T; }
// how the beaten enemy goes: thrown back, knocked over, or doubled up. Coins come out while he is still in the air or falling
// he sees the hero coming: turns and raises his shield
// early: so long before that he already looks up
export const alert = (foe, t, early = .5, clip = 'guard') => (early && !foe.script.length ? foe.then(t - early, f => f.act('look', { from: .2, d: early, face: flat(f.at, foe.p.ghost(t)).toArray(), fade: .22, part: 'post' })) : foe).then(t, f => { const d = flat(f.at, foe.p.ghost(t)); f.act(clip, { d: .32, face: d.toArray(), fade: .22 }); });
export function beaten(foe, T, how = 'stab', { dir, after, face, coins = 26 } = {}) {
  const d = dir ? V(...dir).setY(0).normalize() : flat(foe.p.at, foe.at).normalize(), back = d.clone().negate().toArray(), far = foe.at.z < -20 ? 1.9 : 1.3;
  if (how === 'fly') { foe.then(T, f => { if (f.dir.dot(d) > .2) { const x = f.at.x + d.x * 2.1, z = f.at.z + d.z * 2.1; f.act('hitB', { from: .02, d: .62, face: d.toArray(), to: [x, z], skid: true, fade: .08, part: 'beaten' }); return; } f.dir.set(...back); f.act('knock', { from: .06, d: .62, face: back, fade: .05, part: 'beaten' }); }); return foe.burst(T + (after ?? .34), d.clone().multiplyScalar(7), coins); }
  if (how === 'ahead') { foe.then(T, f => f.act('fallB', { from: .1, d: .7, travel: far, fade: .06, face: d.toArray(), part: 'beaten' })); return foe.burst(T + (after ?? .36), d.clone().multiplyScalar(2.2 * far), coins); }
  if (how === 'down') { foe.then(T, f => f.act('fall', { from: .25, till: 1.5, d: .7, fade: .06, part: 'beaten', ...(face ? { face, to: [f.at.x + face[0] * .5, f.at.z + face[2] * .5], warp: [0, .5] } : {}) })); return foe.burst(T + (after ?? .42), null, coins); }
  if (how === 'spin') { foe.then(T, f => f.act('fallA', { d: .7, travel: far, fade: .05, part: 'beaten' })); return foe.burst(T + (after ?? .36), d.clone().multiplyScalar(2.2 * far), coins); }
  foe.then(T, f => f.act('hitChest', { d: .34, fade: .04, part: 'beaten' })); return foe.burst(T + (after ?? .26), null, coins); }
