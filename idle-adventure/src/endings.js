// The ways down from the lookout. Most runs end with the leap into the hay. Now and then a secret one: the eagle that has
// been circling the hero catches them in the air, or a great somersault ends in a landing that shakes the ground.
import * as THREE from 'three';
import { V, clamp, lerp, smooth, TAU } from './shapes.js';
import { B, BIG, REST, SIZE } from './rig.js';
import { ARMSET, GRAVITY, LEGS, Plan, limbs, local, turn, yawOf } from './moves.js';
import { Foe, alert, beaten } from './fight.js';
import { CRANES, craneAt, tipOf } from './decks.js';
import * as S from './skills.js';
import { LOWER as L } from './land.js';

// the same run up to here, free to go on in another way. Enemies are copied, because their rounds depend on how long the run is
export function fork(p) {
  const q = new Plan(p.place, p.at.toArray(), p.dir.toArray(), { size: p.size / BIG, gear: p.gear }), twin = new Map(); q.at.copy(p.at); q.dir.copy(p.dir);
  for (const k of ['time', 'moving', 'phase', 'last', 'grip', 'stage']) q[k] = p[k]; for (const k of ['moves', 'slows', 'throws']) q[k] = p[k].slice();
  q.foes = p.foes.map(f => { const n = Object.assign(Object.create(Object.getPrototypeOf(f)), f, { p: q, at: f.at.clone(), dir: f.dir.clone(), script: f.script.slice() }); twin.set(f, n); return n; }); q.events = p.events.map(e => e.foe ? { ...e, foe: twin.get(e.foe) } : e); return q; }

// which secret ways down there are: the lookout has to be high enough, and the crane still there
export const secretsAt = tier => [...(tier >= 3 ? ['landing'] : []), ...(tier >= 5 ? ['eagle'] : []), ...(tier >= 5 && craneAt(tier) ? ['crane'] : [])];

const LEVEL = 1.15; // how far he leans forward at the end of the leap when he reaches for something above him
// a leap with arms wide, flat on the air
// up: at the end the arms go up to something that is caught, the body lies level
function spread(p, dir, T, speed, up = false) {
  const h = SIZE.stand, q = turn(yawOf(dir)); p.sling('back'); p.act('ninjaUp', { name: 'ready', part: 'leap', d: .55, from: 0, till: .05, face: dir.toArray(), fade: .3, mould: (o, k) => { const c = smooth(0, .82, k) * (1 - .3 * smooth(.86, 1, k)); o.p.y -= .27 * c; o.p.z -= .05 * c; o.turn(B.spine1, .36 * c); o.turn(B.spine2, .25 * c); o.turn(B.head, -.3 * c); }, hold: o => p.settle(o, A.y, p.floor(A.y)) });
  const A = p.at.clone(), a = A.clone().addScaledVector(dir, .1).setY(A.y + h), v = Math.sqrt(2 * GRAVITY), feet = [0, 1].map(i => p.foot(A.x + dir.z * (i ? -.13 : .13), A.z - dir.x * (i ? -.13 : .13), A.y)), at = t => a.clone().addScaledVector(dir, speed * t).setY(a.y + v * t - GRAVITY * t * t / 2); p.mark('leap');
  p.add('leap', 'leap', T, (k, t, o) => { o.p.copy(at(t)); o.q.copy(q).multiply(turn(0, lerp(0, up ? LEVEL : 1.7, smooth(.02, .8, k)))); const f = Math.sin(t * 9) * .02, w = smooth(0, .3, k), g = up ? smooth(T - .42, T - .04, t) : 0; o.bend = -.3 * w * (1 - .7 * g); o.nod = -.5 * w; o.free = true; o.knees = .05; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; local(o, s * lerp(lerp(.45, .74, w), .15, g), lerp(lerp(.35, .56, w) + f, 1.06, g), lerp(.25, -.12, w) * (1 - g) + .22 * Math.sin(g * Math.PI), o.hands[i]); o.feet[i].copy(feet[i]).lerp(local(o, s * (.09 + .03 * i), -.84 + .12 * i, -.05 - .1 * i, V()), smooth(0, .12, k)); o.foot[i] = .95; } limbs(o); }, { fade: .12 }); p.moves.at(-1).leap = 7;
  return { P: at(T), v: dir.clone().multiplyScalar(speed).setY(v - GRAVITY * T) }; }

// A flight along points, worked out in small steps: where the grip is, which way is up for someone hanging there, and where it goes
function flight(P, v0, points, { cruise = 14.5, end = 9.5 } = {}) {
  const c = new THREE.CatmullRomCurve3([P, P.clone().addScaledVector(v0, .16), ...points], false, 'centripetal'); c.arcLengthDivisions = 600; const Len = c.getLength(), dt = 1 / 60, G = []; let s = 0, v = v0.length(); while (s < Len && G.length < 1500) { G.push(c.getPointAt(Math.min(1, s / Len))); const want = Len - s < 16 ? lerp(end, cruise, clamp((Len - s) / 16)) : cruise; v += clamp(want - v, -9 * dt, 7 * dt); s += v * dt; } G.push(c.getPointAt(1));
  const n = G.length, g = i => G[clamp(i, 0, n - 1)], vel = G.map((_, i) => { const a = clamp(i - 3, 0, n - 1), b = clamp(i + 3, 0, n - 1); return g(b).clone().sub(g(a)).divideScalar((b - a) * dt); }), raw = G.map((_, i) => { const a = clamp(i - 8, 0, n - 1), b = clamp(i + 8, 0, n - 1); return vel[b].clone().sub(vel[a]).divideScalar((b - a) * dt).multiplyScalar(.8).add(V(0, GRAVITY, 0)).normalize(); }), up = raw.map((_, i) => { const u = V(); for (let j = -14; j <= 14; j++) u.add(raw[clamp(i + j, 0, n - 1)]); return u.normalize(); });
  const pick = (A, t, out) => { const q = clamp(t / dt, 0, n - 1.001), i = Math.floor(q); return out.lerpVectors(A[i], A[i + 1], q - i); }; return { T: (n - 1) * dt, at: (t, o = V()) => pick(G, t, o), up: (t, o = V()) => pick(up, t, o).normalize(), vel: (t, o = V()) => pick(vel, t, o) }; }
const m4 = new THREE.Matrix4(), facing = (way, up, out = new THREE.Quaternion()) => { const z = way.clone().normalize(), x = up.clone().cross(z).normalize(); return out.setFromRotationMatrix(m4.makeBasis(x, z.clone().cross(x), z)); };

function eagle(p, seek) {
  const K = p.size, h = p.at.y, dir = V(h > 18 ? -.62 : -.5, 0, 1).normalize(), arm = 1.06 * K, { P, v } = spread(p, dir, .9, h > 18 ? 7.4 : 6.2, true), grip = P.clone().addScaledVector(dir, Math.sin(LEVEL) * arm).add(V(0, Math.cos(LEVEL) * arm, 0));
  // out over the water on the left, round behind the statue (close enough to stay on an upright screen), over the stairs and back along the path
  const y1 = Math.max(6, grip.y - 4.5), y2 = Math.max(9, y1 - .5), w = p.stage.tier >= 15 ? 12.4 : 10.4, near = grip.x > -4 ? [[Math.min(-.55 * w, grip.x - 5), y1 - .6, 12]] : [], F = flight(grip, v, [...near, [-.84 * w, y1, 7.4], [-.95 * w, y1 + .6, -1.6], [-.74 * w, y2 + .6, -11.5], [0, y2 + 1, -16], [.8 * w, y2 + .6, -11.5], [1.06 * w, y2 - .6, -1.6], [.9 * w, 6.4, 7.6], [.62 * w, 2.6, 14.6], [1.4, L + 5.1, 18.2], [-.6, L + 4.5, 18.4]].map(q => V(...q)));
  const t0 = p.time; p.slow(-.03, .55, .25); p.mark('caught'); const U = V(), W = V(), H = V(), side = V(), q0 = facing(v.clone().setY(v.y * .35), F.up(0)), z0 = V(0, 0, 1).applyQuaternion(q0), a0 = LEVEL - Math.atan2(-z0.y, Math.hypot(z0.x, z0.z)) - .3; /* the legs swing down under the eagle, past the middle, and back */
  p.add('glide', 'eagle', F.T, (k, t, o) => { F.at(t, H); F.up(t, U); F.vel(t, W); const out = smooth(.94, 1, k), swing = Math.sin(t * 3.1) * .05 * smooth(1, 3, t) + a0 * Math.exp(-t * 1.05) * Math.cos(t * 3.9); facing(W.clone().setY(W.y * .35), U, o.q); side.set(1, 0, 0).applyQuaternion(o.q); o.q.multiply(turn(0, .3 + swing - .5 * out, Math.sin(t * 2.3) * .04)); o.p.copy(H).add(V(0, -arm, 0).applyQuaternion(o.q)); o.bend = .06 - .2 * swing; o.nod = -.3; o.look = .35 * Math.sin(t * .9); o.free = true; o.knees = .1;
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; o.hands[i].copy(H).addScaledVector(side, s * .15 * K); local(o, s * .1, -.76 + .12 * i + .14 * Math.sin(t * 2.6 + i * 2) * .4 - .1 * out, -.14 - .16 * i + .45 * out - .3 * clamp(swing) , o.feet[i]); o.foot[i] = .9 - out; } limbs(o); }, { fade: .3 });
  // the eagle: comes down from behind, carries, and flies on. The world lets it leave its circle for this
  // its talons come from behind and above, over his back, and close round his hands
  const J = V(), J2 = V(), come = (t, out) => { const s = -t; return out.copy(grip).addScaledVector(v, t).add(J.set(0, -GRAVITY * t * t / 2 + 1.35 * smooth(0, .32, s) + 1.5 * s * s, 0)).addScaledVector(dir, -9.5 * s * s / (s + .16)); }, last = F.vel(F.T).clone(), end = F.at(F.T).clone(); p.eagle = { from: t0 - 1.35, grab: t0, till: t0 + F.T, at(T, out) { const t = T - t0; if (t < 0) { come(t, out.p); out.v.copy(out.p).sub(come(t - .02, J2)).multiplyScalar(50); out.u.set(0, 1, 0).lerp(F.up(0, J), smooth(-.4, 0, t)); } else if (t <= F.T) { F.at(t, out.p); F.vel(t, out.v); F.up(t, out.u); } else { const u = t - F.T; out.p.copy(end).addScaledVector(last, u).add(J.set(0, 3.4 * u * u, 0)); out.v.copy(last).setY(last.y + 6.8 * u); out.u.copy(F.up(F.T, J)).lerp(V(0, 1, 0), smooth(0, .6, u)); } { const g = smooth(-.55, -.12, t) * (1 - smooth(.45, 1.3, t)), y = out.v.y; out.v.y = lerp(y, .04 * Math.hypot(out.v.x, out.v.z), g); J.copy(V(0, 1, 0)).lerp(out.u, 1 - .7 * g); facing(out.v, J, out.q); out.v.y = y; } /* it spreads its wings and brakes to take hold */ return out; } };
  p.at.copy(p.act_.p.copy(end).add(V(0, -arm - SIZE.stand, 0))); p.dir.copy(last).setY(0).normalize(); p.moving = true; p.sling('hand'); S.drop(p, seek(), { high: .25, go: true, quiet: true }); return p; }

// Somersaults all the way down, one knee and one fist on the ground, and a wave that knocks the guard over
function landing(p, seek) {
  const h = p.at.y - L, E = V(-7.5, L, 18.3), foe = seek(); p.sling('back'); p.mark('leap', .25); p.jump(E.toArray(), 'leap', { high: 1.3, flip: h > 22 ? 3 : h > 12 ? 2 : 1, spot: .8, name: 'somersault', wind: true, go: true }); E.y = p.at.y; p.dir.set(.86, 0, .5).normalize(); const T = p.time, R = [ARMSET[1], ARMSET[0]], to = V(), pole = V();
  p.slow(.02, .6, .2); p.mark('slam', 0, { at: E.clone(), size: 1.2 }); p.mark('landed'); beaten(foe, T + .06, 'fly', { dir: [1, 0, -.1] });
  const fist = w => (o, k, t, { yaw }) => { const r = o.rig, s = o.size, c = Math.cos(yaw), n = Math.sin(yaw), u = w(k); if (u <= 0) return; const set = (i, x, y, z, px, py, pz, g) => { const [a, b, d] = R[i], hand = r.at(d, V()); to.set(p.at.x + (x * c + z * n) * s, p.at.y + y * s, p.at.z + (z * c - x * n) * s); hand.lerp(to, g); r.reach(a, b, d, hand, pole.set(px * c + pz * n, py, pz * c - px * n), SIZE.palm / BIG); r.put(d, r.spin(b)); r.follow(d); }; set(0, -.16, .07, .42, -.5, .2, -.6, u); set(1, .72, .92, -.42, .3, -.5, -.6, u); };
  p.act('ninjaLand', { name: 'landed', part: 'hay', from: .12, till: .2, d: .95, fade: .06, face: p.dir.toArray(), travel: 0, mould: (o, k) => { const w = smooth(0, .1, k); o.p.y -= .1 * w; o.turn(B.spine1, .28 * w); o.turn(B.spine2, .2 * w); o.turn(B.head, lerp(.3, -.55, smooth(.45, .9, k))); }, hold: fist(k => smooth(0, .06, k)) });
  p.act('ninjaLand', { name: 'rise', part: 'hay', from: .2, till: .92, d: .55, fade: .2, travel: 0, hold: fist(k => 1 - smooth(0, .3, k)) }); p.sling('hand'); return p; }

// Onto the stone that hangs from the crane. The arm turns, the stone swings out, round behind the statue, and lets the hero go right above a guard on the road
// before the leap, where the arm waits, how far the stone is above the lookout; then how fast the arm turns, how far the stone
// is let down and when to jump. These three were searched for, so that the swing throws the hero just as far as the guard stands
export const BLOCK = { knee: [null, 3.72, -.5, .85, 0, 3.9], lap: [null, 3.9, .7, .85, .75, 4.1], waist: [null, 3.85, 1.2, .6, 0, 5.7],
  chest: [p => p.run([[-.4, .8, 14.6], [-1.2, .6, 14.4]], 'chest', { speed: 3.6 }), 3.6, .2, .65, .75, 4.85], arm: [null, 3.6, .2, .7, .75, 4.35], head: [null, 3.45, -7.4, .6, 1.5, 5.35] };
const GRAV = 13; export const swingOf = (c, { a0, L0, L1, W, push, off = 9, T }) => { // the stone as a weight on a rope whose upper end moves
  const dt = 1 / 120, tip = tipOf(c, a0), q = tip.clone().add(V(0, -L0, 0)), o = q.clone().addScaledVector(push, -dt), n = V(), P = []; let a = a0; for (let i = 0; i * dt <= T; i++) { const t = i * dt, w = W * smooth(.1, 1.5, t) * (1 - smooth(off - .1, off + 1.5, t)); a -= w * dt; tipOf(c, a, tip); const L = lerp(L0, L1, smooth(.6, 3.2, t)); P.push({ a, L, q: q.clone(), u: tip.clone().sub(q).normalize() }); n.copy(q).multiplyScalar(2 - .0012).addScaledVector(o, -1 + .0012); n.y -= GRAV * dt * dt; n.sub(tip).setLength(L).add(tip); o.copy(q); q.copy(n); } return P; };
function crane(p) {
  const K = p.size, c = craneAt(p.stage.tier), [edge, a0, up, W, low, D] = BLOCK[p.stage.id]; edge?.(p); const L0 = tipOf(c, a0).y - p.at.y - up, stone = tipOf(c, a0).add(V(0, -L0, 0)), dir = stone.clone().sub(p.at).setY(0).normalize();
  p.sling('back'); p.mark('leap', .2); p.jump(stone.clone().add(V(Math.cos(a0), 0, -Math.sin(a0)).multiplyScalar(.32 * K)).toArray(), 'leap', { y: stone.y, high: .9, wind: true, go: true, spot: .8 });
  const post = [14.9, -2.7], push = dir.clone().multiplyScalar(1.6).setY(-1);
  const P = swingOf(c, { a0, L0, L1: L0 + low, W, push, off: D, T: D + 3 }), t0 = p.time, pick = (t, out) => { const k = clamp(t * 120, 0, P.length - 1.001), i = Math.floor(k), A = P[i], C = P[i + 1], w = k - i; out.a = lerp(A.a, C.a, w); out.L = lerp(A.L, C.L, w); out.q.lerpVectors(A.q, C.q, w); out.u.lerpVectors(A.u, C.u, w).normalize(); return out; }, now = { q: V(), u: V() }, x = V(), z = V();
  p.crane = { t0, off: t0 + D, a0, L0, end: t0 + D + 3, at: (T, out) => pick(T - t0, out) };
  p.mark('landed'); p.add('swing', 'crane', D, (k, t, o) => { pick(t, now); const { a, q, u } = now, sink = .22 * smooth(0, .12, t) * (1 - smooth(.15, .7, t)), out = smooth(.5, 1.6, t), gather = smooth(D - .4, D, t); z.set(Math.sin(a), 0, Math.cos(a)); x.copy(u).cross(z).normalize(); z.copy(x).cross(u); o.q.setFromRotationMatrix(m4.makeBasis(x, u, z)).multiply(turn(0, .12 - .1 * out + .5 * gather, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -.3 * out * (1 - gather)));
    const on = (l, h, f, v = V()) => v.copy(q).addScaledVector(x, l * K).addScaledVector(u, h * K).addScaledVector(z, f * K); on(.3 + .16 * out, .84 - sink - .3 * gather, -.06, o.p); o.bend = .1 + sink + .4 * gather; o.nod = -.15; o.look = -.3 * out * Math.sin(t * 1.3); o.free = true; o.knees = .12; on(0, 1.42 - sink * .5, .04, o.hands[1]); const wave = Math.sin(t * 5) * .03; local(o, lerp(.35, .72, out * (1 - gather)), lerp(.2, .52, out * (1 - gather)) + wave, .12 - .3 * gather, o.hands[0]);
    on(.5, .06, -.12, o.feet[0]); on(.14, .06, .16, o.feet[1]); o.foot[0] = o.foot[1] = 0; limbs(o); }, { fade: .2 });
  const last = P[Math.min(P.length - 1, Math.round(D * 120))], vel = last.q.clone().sub(P[Math.round(D * 120) - 3].q); p.at.copy(last.q); p.dir.copy(vel).setY(0).normalize(); p.moving = true; p.sling('hand'); p.slow(.05, .5, .3);
  // the two on the road. Where there is a village they came back from between the houses; for them others take over later
  const homes = p.foes.filter(f => f.name === 'road'), far = [[31, 11], [22, 10.4], [15.4, 12.6], [12.9, 5.4]], from = homes.length ? [[[18.3, -5.2, -4.2], [16.2, -5.1]], [[18.1, .75, -4.2], [15.6, .9]]] : [far, far], [v, w] = [[post, [-.3, 0, 1]], [[13.7, 3.4], [0, 0, -1]]].map(([post, face], i) => new Foe(p, { post, face, y: -1, name: 'road', from: from[i], born: Math.max(30, p.time - (homes.length ? 16 : 24)) + i * 1.5 }));
  S.drop(p, v, { go: true, high: .8 }); const T = S.kick(p, w, { beside: -.45 }); alert(w, T - .7); homes.forEach((f, i) => { f.born = p.time + i * .8; }); return p.run([[12.9, 5.4], [11.8, 8.6], [11.8, 10.8], [12.8, 12.7], [15.8, 12.7], [22, 10.4], [28, 10.8]], 'way on', { go: true }); }

export const SECRET = { eagle, landing, crane };
