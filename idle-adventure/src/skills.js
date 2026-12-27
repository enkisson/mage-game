// What the spear hero can do in a fight. Every skill leaves the hero on their feet, ready for the next one.
import * as THREE from 'three';
import { V, clamp, lerp, smooth } from './shapes.js';
import { B, CLIPS, REST } from './rig.js';
import { grasp, limbs, near, newAct, turn, yawOf } from './moves.js';
import { Foe, REACH, alert, beaten, shaft, strike } from './fight.js';

// a running lunge with the whole body behind the point
const THRUST = [[0, [-.3, -.18, -.3], [0, .02, 1], 1, 1, .5], [.14, [-.34, -.12, -.42], [.02, 0, 1], 1, 1, .5], [.36, [-.06, -.02, .5], [.02, -.02, 1], 1, 0, .5], [.62, [-.06, -.04, .46], [.02, -.02, 1], 1, 0, .5], [1, [-.3, -.2, .1], [0, .25, 1], .4, 0, .5]];
export const thrust = (p, f, o = {}) => { const T = strike(p, f, 'dash', { from: .2, hit: .5, till: 1.02, speed: 1.1, travel: 0, skid: 2.5, hold: shaft(THRUST), deep: .55, name: 'thrust', ...o }); beaten(f, T, 'stab', { after: .24 }); return T; };
// low cut across, step, and a turn that ends in a second cut
export const cut = (p, f, o = {}) => { const T = strike(p, f, 'cutA', { hit: .27, name: 'cut', reach: 1.2, ...o }); beaten(f, T, 'spin'); return T; };
export const whirl = (p, f, o = {}) => { const T = strike(p, f, 'cutC', { from: .3, hit: .69, till: 1.35, name: 'whirl', reach: 1.25, ...o }); beaten(f, T, 'spin'); return T; };
const high = (q, k) => { const w = smooth(.18, .48, k) * (1 - smooth(.6, .9, k)); q.turn(B.thighR, -.42 * w); q.turn(B.spine1, -.16 * w); q.turn(B.armR, .75 * w, 0, 0); };
export const kick = (p, f, o = {}) => { const T = strike(p, f, 'kick', { hit: .41, till: .8, name: 'kick', with: B.footR, deep: .12, speed: 1.15, mould: high, ...o }); beaten(f, T, 'fly'); p.stop(T); return T; };

// from a roof or a ledge down onto a guard, point first; the hero kneels where he stood and pulls the spear out
export const drop = (p, f, { high = 1.1, part = f.name, go = false, quiet = false, flip = 0 } = {}) => {
  const E = f.at, d = flat(p.at, E), back = d.clone().normalize(), at = E.clone().addScaledVector(back, -.55), y0 = p.at.y;
  p.jump([at.x, E.y, at.z], part, { high, name: 'plunge', go: true, flip, hold: plunging(back) });
  const T = p.time; p.events.push({ t: T, kind: 'hit', foe: f, heavy: true }); p.stop(T); if (!quiet) f.then(T - .5, q => q.act('look', { d: .48, fade: .2, part: 'post' })); f.then(T, q => { const b = back.clone().negate(); q.act('knock', { from: .1, d: .5, travel: .2, face: b.toArray(), fade: .06, part: 'beaten' }); }); f.burst(T + .5);
  p.act('ninjaLand', { name: 'pull', part, from: .1, till: .95, d: .95, fade: .07, go, hold: pulling(E) }); return T; };

// out of the bush behind a guard who walks by: one step, one stab
export const ambush = (p, f, o = {}) => { const T = strike(p, f, 'dash', { from: .2, hit: .5, till: .95, speed: 1, travel: 0, skid: 1, hold: shaft(THRUST), deep: .5, name: 'thrust', run: false, ...o }); beaten(f, T, 'ahead', { after: .38 }); return T; };

// throws the spear at a far guard; it goes on into the ground behind him. Then a long leap to it
export const spearAt = (p, f, { via, part = f.name } = {}) => {
  const d = flat(p.at, f.at).normalize(), T0 = .3, rel = .73; p.act('throw', { name: 'throw', part, from: .3, till: 1.05, speed: 1.15, face: d.toArray(), fade: .16 }); const m = p.moves.at(-1), t = m.t + (rel - .3) / 1.15, E = f.at.clone().addScaledVector(d, 1.5); E.y = p.place.ground(E.x, E.z, f.at.y + .6) + 1.3; const w = { t, E, dir: d.clone().add(V(0, -.9, 0)).normalize(), speed: 26 }; p.throws.push(w); const far = p.at.distanceTo(E) / w.speed, hit = t + far * .86;
  // from the moment it leaves the hand the spear has its own way
  const end = m.t + m.d; m.d = t - m.t; const fn = m.fn, full = end - m.t; m.fn = (k, u, o) => fn(u / full, u, o); p.moves.push({ ...m, t, d: end - t, gear: 'free', fade: .001, fn: (k, u, o) => fn((u + t - m.t) / full, u + t - m.t, o) }); p.gear = 'free'; p.events.push({ t: hit, kind: 'hit', foe: f }); beaten(f, hit, 'spin', { dir: d.toArray() }); return { T: hit, E, d }; };
// leaps to where the spear stands and takes it along
export const fetch = (p, w, { part = 'spear', high = 2.2, flip = 1 } = {}) => { const at = w.E.clone().addScaledVector(w.d, -.75); p.jump([at.x, w.E.y - 1, at.z], part, { high, flip, name: 'leap', go: true }); p.act('ninjaLand', { name: 'pull', part, from: .1, till: .9, d: .6, fade: .08, hold: (o, k) => { const q = p.loose(p.time + 1e3, { p: V(), q: new THREE.Quaternion() }); const dir = V(0, 0, 1).applyQuaternion(q.q); grasp(o, 1, q.p, dir, smooth(.15, .7, k)); } }); p.sling('hand'); return p; };
const flat = (a, b) => V(b.x - a.x, 0, b.z - a.z);

// sees the one beside them go down: starts back half a step, shield up
export const flinch = (p, f, t, far = .5) => { const d = flat(p.at, f.at).normalize(), to = f.at.clone().addScaledVector(d, far); to.y = p.place.ground(to.x, to.z, f.at.y + .6); if (to.y < f.at.y - .4) to.copy(f.at); f.at.copy(to); return f.then(t, q => q.act('dodgeB', { d: .36, to: [to.x, to.z], skid: true, face: d.clone().negate().toArray(), fade: .08, part: 'post' })); };
// a guard stabs, the hero turns the point aside and answers
export const parry = (p, f, { via, part = f.name, answer = cut } = {}) => {
  const d = flat(p.at, f.at), n = d.clone().normalize(), S = f.at.clone().addScaledVector(n, -2.75); p.run([...(via || []), [S.x, S.z]], part, { go: false }); const t = p.time, turnTo = n.toArray(); alert(f, Math.max(t - .75, (f.script.at(-1)?.[0] ?? -99) + .3)); f.then(t - .28, q => q.act('stab1', { from: .1, till: 1.1, d: .8, part: 'stab', fade: .1, face: n.clone().negate().toArray() })); p.act('parry', { name: 'parry', part, from: .05, till: .7, d: .5, face: turnTo, fade: .1 }); p.events.push({ t: t + .06, kind: 'clash', foe: f }); return answer(p, f, { run: false }); };

// slides in under the guard's spear and takes his legs away
// down on one side three steps before, past the feet with the speed of the run, and up again behind him
export const slide = (p, f, { lane = .5, part = f.name } = {}) => {
  const n = flat(p.at, f.at).normalize(), side = V(n.z, 0, -n.x), at = a => { const q = f.at.clone().addScaledVector(n, a).addScaledVector(side, lane); return [q.x, q.z, q.y]; }, face = n.toArray(); p.run([at(-3.3)], part, { go: true, speed: 7.6 });
  p.act('slideIn', { name: 'slide', part, from: 0, till: .83, d: .42, to: at(-.75), face, skid: 'even', fade: .1, go: true }); const T = p.time - .03; p.events.push({ t: T, kind: 'hit', foe: f, heavy: true }); beaten(f, T, 'down', { after: .5 }); p.act('slide', { name: 'slide', part, d: .24, to: at(.6), face, skid: 'even', fade: .06, go: true }); p.act('slideOut', { name: 'slide', part, d: .46, to: at(2.3), face, skid: 'even', fade: .1, go: true }); return T; };

// ---- the duel at the feet of the statue. C: the middle, u: from the captain towards the hero, w: to the open side. About ten seconds
export function captain(p, C, u, { from = null, born = 0, size = 1.4, kit = 'captain', coins = 90, still = false, bubble = false } = {}) {
  const U = V(...u).normalize(), W = V(U.z, 0, -U.x), at = (a, b = 0) => { const q = V(C[0], 0, C[1]).addScaledVector(U, a).addScaledVector(W, b); return [q.x, q.z]; }, G = V(C[0], p.place.ground(C[0], C[1], p.at.y + 1), C[1]), S = size * 1.25, K = S / 1.75, to = U.toArray(), fro = U.clone().negate().toArray(), face = K > 1.2 ? -.45 : .1;
  const f = new Foe(p, { kit, right: 'hammer', left: null, size, still, post: at(0), face: to, y: G.y + .5, wait: 'bigReady', stance: 'bigReady', name: 'captain', from, born, gait: 'bigWalk', march: 2.6 * Math.sqrt(K) }), slam = 2.2 * S;
  p.run([at(slam + .35)], 'captain', { speed: 5.4 }); p.dir.set(...fro); const t0 = p.time + (still ? .9 : 0); f.then(t0 - (still ? .75 : .5), q => q.act('bigFlex', { from: .2, till: 1.5, speed: still ? .95 : 1.15, face: to, fade: still ? .5 : .25, part: 'captain' })); if (still) p.mark('wake', t0 - .75 - p.time, { foe: f });
  // the hammer comes down where the hero stood
  p.act('ready', { d: 1.05 + t0 - p.time, name: 'ready', part: 'captain', face: fro, fade: .22, mould: (q, k, t) => { const w = Math.min(1, t * 2, (1 - k) * 5), s = Math.sin(t * 3.4) * w; q.p.x += .07 * s; q.p.y -= .07 * w + .02 * Math.cos(t * 6.8) * w; q.turn(B.spine1, .12 * w, -.1 * s); q.turn(B.spine3, 0, -.14 * s); q.turn(B.head, 0, .18 * s); } }); const t1 = t0 + .66; f.then(t1, q => q.act('bigSlam', { from: .2, till: 1.95, fade: .16, face: to, part: 'captain' })); p.mark('slam', t1 + .8 - p.time, { at: V(...at(slam)).setY(G.y), size: 1.6 * K });
  p.roll(at(1.75 * K, 2.0 * K), 'captain', { d: .62, face: V(...fro).multiplyScalar(.9).addScaledVector(W, .55).toArray(), name: 'dodge' }); f.at.set(at(.2)[0], G.y, at(.2)[1]);
  const low = q => { q.p.y -= .13; q.turn(B.spine1, .3); q.turn(B.spine2, .15); }, c1 = strike(p, f, 'cutA', { hit: .27, name: 'cut', reach: .9, run: false, skid: 0, deep: face, part: 'captain', mould: low }), c2 = strike(p, f, 'cutB', { hit: .28, name: 'cut', reach: .9, run: false, skid: 0, deep: face, part: 'captain', from: .02 }); p.events.slice(-2).forEach(e => { e.spark = true; });
  p.stop(c1, .05); p.stop(c2, .07); f.then(c1 + .02, q => q.act('bigHit', { d: .48, fade: .46, part: 'captain' })); f.then(c2 + .02, q => q.act('bigHit', { from: .05, d: .48, fade: .22, part: 'captain' }));
  // the wide swing goes under the backflip
  const t2 = c2 + .5, side = flat(f.at, p.at).normalize(); f.then(t2, q => q.act('bigSwing', { from: .18, till: 1.25, d: .95, fade: .12, face: side.toArray(), part: 'captain' })); p.until(t2 + .02, 'ready', { fade: .2, part: 'captain', face: fro, mould: (q, k) => { q.p.y -= .2 * k * k; q.turn(B.spine1, .3 * k * k); } }); p.mark('swing', .22, { foe: f }); const back = at(K > 1.2 ? slam + .5 : 4.9, .3); p.jump([back[0], G.y, back[1]], 'captain', { high: 1.5 * Math.sqrt(K), flip: -1, name: 'backflip', wind: false, land: .4, back: true });
  if (bubble) return slowed(p, f, { at, G, S, to, fro, U, slam, t2, coins });
  // second blow: the hero is already in the air, steps on the bent back and goes up
  const step = 1.0 * K, t3 = Math.max(p.time - .2, t2 + .95), a2 = at(step); f.then(t3, q => q.act('bigSlam', { from: .2, till: 2.6, speed: 1.06, to: [a2[0], a2[1]], warp: [0, .3], fade: .16, face: to, part: 'captain' })); const boom = t3 + .8 / 1.06; p.mark('slam', boom - p.time, { at: V(...at(step + slam)).setY(G.y), size: 1.6 * K }); p.until(boom - .92, 'ready', { fade: .15, part: 'captain', face: fro }); p.run([at(step + .94 * S + 1.5 * K)], 'captain', { go: true, speed: 5.6 });
  const bk = at(step + .94 * S); p.jump([bk[0], G.y, bk[1]], 'captain', { high: .6, y: G.y + .79 * S, go: true, wind: false, name: 'step up' }); p.act('ninjaLand', { from: .06, till: .26, d: .16, fade: .07, name: 'step up', part: 'captain', y: p.at.y, settle: false, go: true, carry: .8, hold: closer(p) });
  // down on him from above: he is slammed on his back, the hero stands on his chest
  f.at.set(a2[0], G.y, a2[1]); const end = at(.03 * S), feet = at(step + .55 * S), stand = closer(p, .45), out = pulling(V(end[0], G.y, end[1]).addScaledVector(U, -.42)); p.slow(.44, .4, .3); p.jump([end[0], G.y, end[1]], 'captain', { high: 2.7, y: G.y + .53 * S, go: true, wind: false, name: 'plunge', twist: 1, hold: plunging(null, (...x) => goal(...x)) }); const T = p.time, goal = spot(f, T - .19, B.neck, .1 * S);
  f.then(T - .62, q => q.act('look', { from: .3, d: .4, fade: .16, face: to, part: 'captain', mould: aloft })); p.events.push({ t: T - .17, kind: 'hit', foe: f, heavy: true, point: goal }); p.stop(T - .17, .1); f.then(T - .18, q => q.act('bigFall', { from: .7, till: 1.6, d: .6, to: feet, warp: [0, .4], fade: .1, face: to, part: 'beaten' }));
  p.act('ninjaLand', { name: 'pull', part: 'captain', from: .1, till: .34, d: .6, fade: .07, y: p.at.y, settle: false, travel: 0, go: true, hold: (o, ...x) => { stand(o, ...x); out(o, ...x); } }); f.burst(p.time + .1, null, coins); const land = at(.45 * S); p.jump([land[0], G.y, land[1]], 'captain', { high: .06, wind: false, name: 'let go', land: .4, back: true }); return f; }
// looks up, the hammer half raised
const aloft = (q, k) => { const w = smooth(0, .55, k); q.turn(B.spine2, -.22 * w); q.turn(B.neck, -.25 * w); q.turn(B.head, -.4 * w); q.turn(B.armR, -.8 * w); q.turn(B.armL, -.6 * w); q.turn(B.foreR, -.35 * w); q.turn(B.foreL, -.35 * w); };
// the last trick: time slows down inside a grey bubble. The hero slides through between the giant's legs, takes his knees from behind and comes down on his neck
function slowed(p, f, { at, G, S, to, fro, U, slam, t2, coins }) {
  const t3 = Math.max(p.time + .05, t2 + .95); p.until(t3, 'ready', { fade: .15, part: 'captain', face: fro }); f.at.set(at(.2)[0], G.y, at(.2)[1]); const mid = V(at(.2)[0], G.y + .95 * S, at(.2)[1]);
  p.act('shove', { name: 'bubble', part: 'captain', from: 0, till: .6, d: .62, face: fro, fade: .12, travel: 0, carry: .4 }); const t4 = t3 + .2; f.then(t3 - .1, q => q.act('bigSlam', { from: .2, till: .42, d: .3, fade: .16, face: to, part: 'captain' }));
  const pop = { t: t4, kind: 'bubble', at: mid, r: 1.5 * S, d: 3 }; p.events.push(pop); f.then(t4, q => q.act('bigSlam', { from: .42, till: .8, d: 4, fade: .05, face: to, part: 'captain' }));
  p.run([at(1.35 * S)], 'captain', { go: true, speed: 7.4 }); const far = at(-.8 * S), half = at(.25 * S); p.act('slideIn', { name: 'slide', part: 'captain', from: 0, till: .83, d: .4, to: half, face: fro, skid: 'even', fade: .1, go: true }); p.act('slideOut', { name: 'slide', part: 'captain', d: .42, to: far, face: fro, skid: 'even', fade: .08 });
  const knee = { hit: .27, name: 'cut', reach: .95, run: false, skid: 0, deep: -.3, part: 'captain' }, c1 = strike(p, f, 'cutA', { ...knee, fade: .16 }), c2 = strike(p, f, 'cutB', { ...knee, hit: .28, from: .02 }); p.events.slice(-2).forEach(e => { e.spark = true; }); pop.d = c2 + .1 - t4;
  // back to normal speed: down on both knees
  f.then(c2 + .06, q => q.act('kneel', { from: .25, till: 1.25, d: .62, fade: .18, face: to, travel: 0, part: 'captain' })); p.mark('slam', c2 + .5 - p.time, { at: G.clone().setX(at(.5)[0]).setZ(at(.5)[1]), size: 1.5 }); f.then(c2 + .68, q => q.act('kneel', { from: 1.25, till: 1.6, d: 2, fade: .05, face: to, travel: 0, part: 'captain' }));
  p.until(c2 + .3, 'ready', { fade: .14, part: 'captain', face: to }); const top = at(.18 * S), out = pulling(V(top[0], G.y + 1.015 * S, top[1]).addScaledVector(U, .5)), stand = closer(p, .45); p.slow(.42, .4, .3); p.jump([top[0], G.y, top[1]], 'captain', { high: 2.4, y: G.y + 1.015 * S, go: true, name: 'plunge', twist: 1, hold: plunging(null, (...x) => goal(...x)) }); const T = p.time, goal = spot(f, T - .06, B.spine3, .1 * S); p.events.push({ t: T - .05, kind: 'hit', foe: f, heavy: true, point: goal }); p.stop(T - .05, .12);
  p.act('ninjaLand', { name: 'pull', part: 'captain', from: .1, till: .34, d: .5, fade: .07, y: p.at.y, settle: false, travel: 0, go: true, hold: (o, ...x) => { stand(o, ...x); out(o, ...x); } }); f.burst(p.time + .1, null, coins); const land = at(.35 * S); p.jump([land[0], G.y, land[1]], 'captain', { high: .06, wind: false, name: 'let go', land: .5 }); return f; }
// both feet on the narrow back of somebody
const closer = (p, by = .4) => (o, k) => { const f = [B.footL, B.footR].map(b => o.rig.at(b)), w = by * smooth(0, .3, k), x = (f[0].x + f[1].x) / 2, z = (f[0].z + f[1].z) / 2; f.forEach(q => { q.x = lerp(q.x, x, w); q.z = lerp(q.z, z, w); }); p.legs(o, f); };
// a bone of the enemy at time t of the run, known once his moves are written
const spot = (f, t, bone, ahead = 0) => { let at = null; return () => { if (at || !f.f) return at; const q = f.pose(t, newAct(f.f.size)); if (!q) return null; at = q.rig.at(bone, V()); if (ahead) at.addScaledVector(V(0, 0, 1).applyQuaternion(q.rig.spin(bone, new THREE.Quaternion())), ahead); return at; }; };
const plunging = (_, aim) => (o, k, t, { now }) => { const s = o.size, w = smooth(.02, .42, k), c = Math.cos(now), n = Math.sin(now), back = V(n, 0, c), lift = smooth(.05, .4, k) * (1 - smooth(.72, 1, k)), g = o.rig.at(B.spine3).add(V(0, lerp(-.05, .42, lift) * s, 0)).addScaledVector(back, .34 * s), dir = V(n, lerp(0, -2.6, smooth(.1, .55, k)), c).normalize(), goal = aim?.(); if (goal) dir.lerp(goal.clone().sub(g).normalize(), smooth(.45, .8, k)).normalize(); if (w < 1) { const old = V(0, 0, 1).applyQuaternion(o.rig.spin(B.tool, new THREE.Quaternion())), over = 1 - Math.abs(2 * w - 1); dir.copy(old.multiplyScalar(1 - w).addScaledVector(dir, w).add(V(0, .55 * over, 0)).normalize()); g.lerp(o.rig.at(B.handR, V()), 1 - w); } grasp(o, 1, g, dir, smooth(0, .3, w)); grasp(o, 0, g.clone().addScaledVector(dir, .42 * s), dir, smooth(.25, 1, w)); };
const pulling = E => (o, k, t, { yaw }) => { const s = o.size, c = Math.cos(yaw), n = Math.sin(yaw), out = smooth(.42, .8, k), w = 1 - smooth(.78, 1, k), g = V(E.x, o.rig.at(0).y + lerp(-.05, .25, out) * s, E.z).addScaledVector(V(n, 0, c), -.12 * s), dir = V(n * .3, -1, c * .3).normalize().lerp(V(n, .1, c), smooth(.5, 1, k)).normalize(); grasp(o, 1, g, dir, w); grasp(o, 0, g.clone().addScaledVector(dir, .4 * s), dir, w * (1 - out)); };

export const LAB = {
  captain: p => { p.moving = true; captain(p, [0, 0], [0, 0, -1]); p.run([[0, 9]], 'on', {}); },
  giant: p => { p.moving = true; captain(p, [0, 0], [0, 0, -1], { kit: 'bronze', size: 2, still: true, coins: 150 }); p.run([[0, 9]], 'on', {}); },
  bubble: p => { p.moving = true; captain(p, [0, 0], [0, 0, -1], { kit: 'bronze', size: 2, still: true, bubble: true, coins: 150 }); p.run([[0, 9]], 'on', {}); },
  thrust: p => { p.moving = true; const f = new Foe(p, { post: [0, 2], face: [0, 0, -1] }); const T = thrust(p, f); alert(f, T - .6); p.run([[0, 9]], 'on', {}); },
  cuts: p => { p.moving = true; const a = new Foe(p, { post: [0, -4], face: [0, 0, -1] }), b = new Foe(p, { post: [1.4, -.4], face: [0, 0, -1] }); cut(p, a); whirl(p, b, { run: false }); p.run([[0, 9]], 'on', {}); },
  kick: p => { p.moving = true; const a = new Foe(p, { post: [0, -4], face: [0, 0, -1] }); kick(p, a); p.run([[0, 9]], 'on', {}); },
  drop: { ground: (x, z, y) => z < -6 && y > 3 ? 4 : 0, boxes: [[0, 0, -10, 4, 4, 8]], do: p => { p.at.y = 4; p.moving = true; const a = new Foe(p, { post: [0, -3], face: [0, 0, 1] }); p.run([[0, -6.4, 4]], 'roof', { go: true }); drop(p, a); p.run([[0, 9]], 'on', {}); } },
  spear: p => { p.moving = true; const a = new Foe(p, { post: [0, 3], face: [0, 0, -1] }); p.run([[0, -8]], 'on', {}); const w = spearAt(p, a); p.run([[0, -3]], 'on', { go: true }); fetch(p, w); p.run([[0, 12]], 'on', {}); },
  parry: p => { p.moving = true; const a = new Foe(p, { post: [0, -4], face: [0, 0, -1] }); parry(p, a); p.run([[0, 9]], 'on', {}); },
};
