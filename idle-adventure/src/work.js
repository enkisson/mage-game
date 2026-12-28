// The work on the statue. Every small upgrade carves a little more of its newest part out of the rough stone, from the bottom up;
// at some stages the next part is already growing. Once the god is whole, the same line polishes him, then turns his robe and beard to gold, then lets the lightning into the stone.
// Masons hang on ropes where the work is.
import * as THREE from 'three';
import { Shape, V, clamp, lerp, smooth } from './shapes.js';
import { U } from './look.js';
import { SCALE, STAGES, touch } from './sculpt.js';
import { stageAt } from './route.js';
import { land } from './land.js';
import { BIG } from './rig.js';
import { steps } from './economy.js';
import { PAINT } from './things.js';
const { sin, cos, PI, abs, hypot } = Math;
// stages where the next part can already grow because the hero does not come near it: which way it spreads, from where, how far before its own tier, and all the way
export const GROW = { knee: { to: 'lap', way: [0, 1, 0], b: 7.2, end: 11 }, chest: { to: 'arm', way: [-1, 0, 0], b: 5.4, end: 10.8 }, head: { to: 'whole', way: [0, 1, 0], b: 22, end: 25, from: .12 } };
const CREW = 3, HALF = .55; // from: when the next part starts, as a share of the whole stage

// Heights that split a kind of stone (new: what this stage adds, all, cloth, hair) into equal shares of what the player sees, so that every tap shows as much as the one before
const cuts = {}, SHARES = 24;
export function height(L, id, kind, k) { const Q = cuts[id + kind] ??= (() => { const y = []; for (const g of L) { const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.mark; for (let i = 0; i < P.count; i++) { if (N.getZ(i) * .85 + N.getY(i) * .5 < .12) continue; /* only what faces the player */ if (kind === 'new' && K.getX(i) < .5 || kind === 'cloth' && K.getZ(i) < .15 || kind === 'hair' && K.getW(i) < .5) continue; y.push(P.getY(i) * SCALE); } } y.sort((a, b) => a - b); return Array.from({ length: SHARES + 1 }, (_, i) => y[Math.min(y.length - 1, Math.floor(i / SHARES * y.length))] ?? 0); })(); const u = clamp(k) * SHARES, i = Math.min(SHARES - 1, Math.floor(u)); return lerp(Q[i], Q[i + 1], u - i); }

// how far the next part has grown: equal shares of its own stone, so that it moves on with every tap from the first one on
const ways = {};
export function reach(gods, G, k) { const Q = ways[G.to] ??= (() => { const g = gods[G.to].geometry, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.mark, d = []; for (let i = 0; i < P.count; i++) { if (K.getX(i) < .5 || N.getZ(i) * .85 + N.getY(i) * .5 < .12) continue; const x = (P.getX(i) * G.way[0] + P.getY(i) * G.way[1] + P.getZ(i) * G.way[2]) * SCALE; if (x < G.b) d.push(x); } d.sort((a, b) => a - b); const at = u => d[Math.min(d.length - 1, Math.floor(u * d.length))]; return Array.from({ length: SHARES + 1 }, (_, i) => i ? at(i / SHARES) + .2 : at(.002) - .4); })(), u = clamp(k) * SHARES, i = Math.min(SHARES - 1, Math.floor(u)); return lerp(Q[i], Q[i + 1], u - i); }

// what has to be seen at this point of the bar. at: the height for a share of some kind of stone
export function state(tier, n, at) {
  const s = stageAt(tier), next = STAGES[STAGES.indexOf(s) + 1], in_ = (a, b) => clamp((tier - a + n / steps(tier)) / (b - a));
  if (next) { const p = in_(s.tier, next.tier), G = GROW[s.id], H = G?.from ?? HALF; return { stage: s, raw: 1, k: G ? clamp(p / H) : p, grow: G && p > H ? (p - H) / (1 - H) : 0, G, polish: -9, hem: -9, veins: 40, beard: 40 }; }
  return { stage: s, raw: 0, k: 1, grow: 0, polish: tier >= 22 ? 40 : at('all', in_(20, 22)) + .3, hem: tier < 22 ? -9 : tier >= 27 ? 40 : at('cloth', lerp(.06, .87, in_(22, 27))) + .2, beard: tier < 27 ? 40 : tier >= 28 ? -9 : at('hair', 1 - lerp(.03, 1, in_(27, 28))) - .2, veins: tier < 28 ? 40 : tier >= 30 ? -99 : at('all', 1 - lerp(.44, 1, in_(28, 30))) - .3 };
}

export class Work {
  constructor(world) {
    this.w = world; this.heat = 0; this.t = 0; this.to = null; this.crew = []; this.spots = {};
    const skin = '#b87a50', s = new Shape(5), a = new Shape(6), p = new Shape(7), r = new Shape(8), one = g => { const m = new THREE.InstancedMesh(g.geometry(), world.M.prop, CREW * 2); m.count = 0; m.frustumCulled = false; m.castShadow = true; world.scene.add(m); return m; };
    // a mason: bare arms, linen tunic, leather apron, a cloth round the head. z looks at the stone
    for (const x of [-1, 1]) { s.turned([[.02, .07], [.45, .09], [.86, .11]].map(([y, q]) => [y, q, q, x * .11, 0]), 6, skin, 'skin'); s.box(.13, .1, .26, '#5a3420', 'cloth', [x * .11, 0, .05]); } s.turned([[.62, .27], [.98, .19], [1.42, .25], [1.5, .1]], 9, i => i ? '#efe3c8' : '#d8c39a', 'cloth'); s.box(.34, .62, .06, '#8a5a34', 'cloth', [0, .66, .2]); s.turned([[.96, .215], [1.03, .215]], 9, '#6b4226', 'cloth'); s.ball(.195, skin, 'skin', [0, 1.69, .01]); s.ball(.21, '#d23428', 'cloth', [0, 1.77, -.03], { squash: [1.02, .7, 1.05] }); s.tube([[0, 1.68, -.15], [.03, 1.55, -.24], [.05, 1.42, -.22]], k => .05 * (1 - k * .6), 5, '#c23a2c', 'cloth');
    s.bar([-.24, 1.4, 0], [-.26, 1.2, .3], .1, skin, 'skin'); s.bar([-.26, 1.2, .3], [-.1, 1.32, .58], .085, skin, 'skin'); s.bar([-.12, 1.32, .5], [0, 1.33, .86], .045, '#59616b', 'bronze'); // the left hand holds the chisel
    // the right arm with the hammer, turning in the shoulder
    a.bar([0, 0, 0], [.1, -.2, .26], .1, skin, 'skin'); a.bar([.1, -.2, .26], [-.12, -.02, .5], .085, skin, 'skin'); a.bar([-.12, -.2, .5], [-.12, .26, .5], .05, PAINT.W3, 'wood'); a.box(.13, .15, .3, '#7b8089', 'bronze', [-.12, .22, .5]);
    p.box(2.1, .1, .8, '#a87a4c', 'wood', [0, -.1, -.05]); for (const x of [-.75, .75]) p.box(.12, .12, .95, PAINT.W2, 'wood', [x, -.2, -.05]); p.cyl(.16, .2, .26, 8, '#8a5f3d', 'wood', [.78, 0, -.15]);
    r.cyl(.035, .035, 1, 5, '#d9c08a', 'cloth'); const b = new Shape(9); b.box(.2, .2, 1, PAINT.W2, 'wood', [0, -.1, .5]);
    this.body = one(s); this.arm = one(a); this.plank = one(p); this.rope = one(r); this.beam = one(b);
  }
  // now: without any show, right after loading
  set(tier, n, now) {
    const w = this.w, id = stageAt(tier).id, g = id === 'head' || id === 'whole' ? [w.gods[id].geometry, w.face.geometry] : [w.gods[id].geometry], T = this.to = state(tier, n, (kind, k) => height(g, id, kind, k)); this.tier = tier; T.line = T.raw ? height(g, id, 'new', lerp(.08, 1, T.k)) + .5 * smooth(.8, 1, T.k) : 99; const G = T.G, next = G && w.gods[G.to], cut = w.M.stonegrow.cut;
    if (!w.shows.list.length || now) { this.stand(); if (T.raw && (now || this.id !== T.stage.id)) U.line.value = T.line; } this.id = T.stage.id; if (next && T.grow && !now && !next.visible) { cut.set(...G.way, reach(w.gods, G, 0)); this.stand(); }
    if (now) this.jump(); return T; }
  // which models are seen while nothing else is going on
  stand() { const w = this.w, T = this.to, G = T.grow ? T.G : null; for (const k in w.gods) { const g = w.gods[k], on = k === T.stage.id, up = G?.to === k; g.visible = on || up; g.material = up ? w.M.stonegrow : w.M.god; g.customDepthMaterial = up ? w.M.stonegrow.shade : w.M.god.shade; } if (G) w.M.stonegrow.cut.set(...G.way, w.M.stonegrow.cut.w); U.raw.value = T.raw; }
  jump() { const T = this.to; U.line.value = T.line; U.polish.value = T.polish; U.hem.value = T.hem; U.beard.value = T.beard; U.awakeY.value = T.veins; if (T.grow) this.w.M.stonegrow.cut.w = reach(this.w.gods, T.G, T.grow); this.heat = 0; this.crew = []; this.where = null; }
  // points of the statue where work goes on: new stone (or any, once he is whole) at the height of the line. free: only well away from the hero's way
  points(free) {
    const T = this.to, w = this.w, up = T.grow > 0, id = up ? T.G.to : T.stage.id, g = w.gods[id].geometry, P = g.attributes.position, N = g.attributes.normal, K = g.attributes.mark, out = [], c = w.M.stonegrow.cut, line = this.line(), key = id + free + up + (line * 2 | 0); if (this.key === key) return this.near; this.key = key;
    for (let down = .5; down < 6 && out.length < (free ? 60 : 1); down += free ? 1.8 : 9) for (let i = out.length = 0; i < P.count; i += 2) /* nothing free at the line: a little below it, the finished stone still gets its last touch */ { if (T.raw && K.getX(i) < .55 || free && K.getY(i) < .97) continue; const x = P.getX(i) * SCALE, y = P.getY(i) * SCALE, z = P.getZ(i) * SCALE, h = up ? c.x * x + c.y * y + c.z * z : y; if ((free ? h > line + .5 || h < line - down : abs(h - line) > .5) || abs(N.getY(i)) > .55 || !free && N.getZ(i) < .1) continue; out.push(i); } this.near = { g, out }; return this.near; }
  line() { const T = this.to; return T.raw ? T.grow ? this.w.M.stonegrow.cut.w : U.line.value : this.tier < 22 ? U.polish.value : this.to.beard > 39 ? U.hem.value : this.tier < 28 ? U.beard.value : U.awakeY.value; }
  spot(i, g, out = V()) { const P = g.attributes.position; return out.set(P.getX(i), P.getY(i), P.getZ(i)).multiplyScalar(SCALE); }
  // one small upgrade: the line glows and moves on, dust and chips fly
  tap() { const w = this.w; this.heat = 1; w.alive.pop(this.to.raw && !this.to.grow ? this.to.line : this.line(), .11); this.burst = 3; for (const m of this.crew) m.fast = 1; if (w.t < (this.quiet || 0)) return; this.quiet = w.t + .05; const { g, out } = this.points(false); if (!out.length) return; const gold = this.tier > 21, v = V();
    for (let k = 0; k < (gold ? 1 : 3); k++) { const p = this.spot(out[Math.floor(w.rand() * out.length)], g, v); if (gold) w.fx.hit(p.clone().add(V(0, 0, .4)), .55, 3); else { w.puff(p, 1.25); if (!k) w.fx.hit(p.clone().add(V(0, .2, .5)), .85, 7); for (let j = 0; j < 3; j++) w.fx.chips.add(p.clone(), V((w.rand() - .5) * 4, 1 + w.rand() * 2.6, 1.5 + w.rand() * 2.6), this.floor(p), .55 + w.rand() * .6); } } }
  floor(p) { return Math.max(p.z < 9 ? 0 : -99, land(p.x, p.z)); }
  update(dt) {
    const w = this.w, T = this.to; if (!T) return; this.t += dt; this.heat *= Math.exp(-dt * 2.4); U.heat.value = this.heat; if (w.shows.list.length) { this.busy = true; if (this.crew.length) this.crew = []; this.draw(); return; } if (this.busy) { this.busy = false; this.stand(); this.key = this.where = null; }
    const e = Math.min(1, dt * 7), go = (u, x) => { const d = x - u.value; u.value = abs(d) < .004 ? x : u.value + d * e; }; go(U.line, T.line); go(U.polish, T.polish); go(U.hem, T.hem); go(U.beard, T.beard); if (this.tier < 30) go(U.awakeY, T.veins); if (T.grow) { const c = w.M.stonegrow.cut; c.w += (reach(w.gods, T.G, T.grow) - c.w) * e; } w.M.stonegrow.hot.value = this.heat;
    this.men(dt); this.draw(); }
  // where the masons hang: on free stone at the height of the line, apart from each other, and as near as possible to where they were
  men(dt) {
    if (this.tier < 2 || this.tier >= 26) { this.crew = []; return; } const line = this.line(); this.look = (this.look || 0) - dt; if (this.look < 0) { this.look = .4; const old = this.crew, key = this.to.stage.id + (this.to.grow > 0); if (this.where !== key || abs(line - this.last) > (old.length ? 1.1 : .35)) { this.where = key; this.last = line; this.place(old); } }
    for (const m of this.crew) { const G = m.goal; m.in = Math.min(1, m.in + dt * 2.2); for (const k of ['x', 'y', 'z', 'top', 'reach']) m[k] += (G[k] - m[k]) * Math.min(1, dt * 1.6); let d = G.a - m.a; d -= Math.round(d / 2 / PI) * 2 * PI; m.a += d * Math.min(1, dt * 1.6);
      m.fast = Math.max(0, m.fast - dt * .8); m.beat += dt * (1.15 + 1.9 * m.fast); if (m.beat > 1) { m.beat -= 1; const c = cos(m.a), s = sin(m.a), p = V(m.x + s * 1.02 * BIG, m.y + 1.33 * BIG, m.z + c * 1.02 * BIG); w_chip(this, p, s, c); } } }
  place(old) {
    const { g, out } = this.points(true), N = g.attributes.normal, f = this.w.plan && touchOf(this.to), v = V(), all = []; for (const i of out) { const nx = N.getX(i), nz = N.getZ(i), l = hypot(nx, nz); if (nz < -.35 * l) continue; this.spot(i, g, v); all.push({ x: v.x, y: v.y, z: v.z, nx: nx / l, nz: nz / l }); }
    const got = []; for (let n = 0; n < CREW && all.length; n++) { const o = old[n]; let best = null, score = -1e9; for (let k = 0; k < 90; k++) { const q = all[Math.floor(this.w.rand() * all.length)], apart = Math.min(9, ...got.map(m => hypot(m.x - q.x, m.z - q.z))), s = (apart < 2.7 ? -50 : 0) + q.nz * 2 - (o ? hypot(o.goal.px - q.x, o.goal.pz - q.z) * .8 : 0); if (s > score) { const G = this.hang(q, f); if (G) { score = s; best = G; } } } if (!best || score < -25) break; got.push(best); }
    this.crew = got.map((G, n) => { const o = old[n]; return o && hypot(o.x - G.x, o.z - G.z) < 3.5 ? Object.assign(o, { goal: G }) : { ...G, goal: G, in: 0, beat: n * .37, fast: 0 }; }); }
  // the plank below this point: on the ground if that is near, otherwise on two ropes from beams in the stone above. Nothing may be in the way
  hang(q, f) {
    const way = this.way(), off = 1.0 * BIG, x = q.x + q.nx * off, z = q.z + q.nz * off, a = Math.atan2(-q.nx, -q.nz), g = Math.max(this.floor({ x, z }), f.under(x, q.y + 1, z)), clear = (y, top) => { for (let h = y + .4; h < top; h += .5) for (const s of [-1, 0, 1]) if (f.f(x + cos(a) * s * 1.1, h, z - sin(a) * s * 1.1) < (h > y + 3 ? .05 : .25)) return false; return true; }, deep = (y, max) => { let d = 0; while (d < max) { const r = f.f(x - q.nx * d, y, z - q.nz * d); if (r < .02) return d + .5; d += Math.max(.05, r * .8); } return 0; }, out = (y, top, reach) => ({ x, y, z, a, top, reach, px: q.x, pz: q.z, y0: q.y });
    let y = q.y - 1.33 * BIG; if (way(x, y + 1.5, z)) return null; if (y < g + .9) { y = g + .1; return q.y - y > .5 && y - (q.y - 1.33 * BIG) < 1.3 && clear(y, y + 2.6) ? out(y, 0, 0) : null; }
    for (const h of [5.2, 4.4, 3.7, 3.1]) { const top = y + h; if (way(x, top, z) || way(q.x, top, q.z)) continue; const r = deep(top, 3.2); if (r && clear(y, top)) return out(y, top, r); }
    const r = deep(y - .3, 3); return r && clear(y, y + 2.7) ? out(y, y - .1, r) : null; } /* or on two beams in the stone under his feet */
  // is the hero's way close to this place? (from the marks of the stage he runs on)
  way() { const id = this.to.stage.id, S = this.ways ??= {}, R = 1.1, at = (x, y, z) => Math.floor(x / R) + ',' + Math.floor(y / R) + ',' + Math.floor(z / R); if (!S[id]) { const g = this.w.gods[id].geometry, P = g.attributes.position, K = g.attributes.mark, C = S[id] = new Map(); for (let i = 0; i < P.count; i += 2) if (K.getY(i) < .3) { const p = [P.getX(i) * SCALE, P.getY(i) * SCALE, P.getZ(i) * SCALE], k = at(...p); if (!C.has(k)) C.set(k, []); C.get(k).push(p); } }
    const C = S[id]; return (x, y, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const p of C.get(at(x + i * R, y + j * R, z + k * R)) || []) if (hypot(p[0] - x, p[1] - y, p[2] - z) < R) return true; return false; }; }
  draw() {
    const m = this.m4 ??= new THREE.Matrix4(), t = this.t4 ??= new THREE.Matrix4(), q = this.q4 ??= new THREE.Quaternion(), Y = V(0, 1, 0), one = V(); let n = 0, b = 0, r = 0;
    for (const c of this.crew) { const k = smooth(0, 1, c.in) * BIG, hang = c.top > 0, s = hang && c.top > c.y + 1 ? .035 * sin(this.t * .9 + n * 2) : 0; q.setFromAxisAngle(Y, c.a); const at = V(c.x + s, c.y, c.z + s * .5); m.compose(at, q, one.setScalar(k)); this.body.setMatrixAt(n, m);
      const u = c.beat, hit = u < .55 ? -1.05 * smooth(0, .5, u) : lerp(-1.05, .1, clamp((u - .55) / .16) ** 2) - (u > .71 ? .1 * smooth(.71, 1, u) : 0); t.makeRotationX(hit).setPosition(.24, 1.38, 0); this.arm.setMatrixAt(n, t.premultiply(m)); n++;
      if (hang) { this.plank.setMatrixAt(b, m); const low = c.top < c.y + 1; for (const x of [-.85, .85]) { const px = at.x + cos(c.a) * x * k, pz = at.z - sin(c.a) * x * k; m.compose(V(px, c.y - .1, pz), q, one.set(k / BIG, low ? .001 : c.top - c.y + .1, k / BIG)); this.rope.setMatrixAt(r, m); m.compose(V(px - sin(c.a) * (low ? .5 : .15), c.top, pz - cos(c.a) * (low ? .5 : .15)), q, one.set(1, 1, (c.reach + (low ? .5 : 0)) * k / BIG)); this.beam.setMatrixAt(r++, m); } b++; } }
    for (const [M, k] of [[this.body, n], [this.arm, n], [this.plank, b], [this.rope, r], [this.beam, r]]) { M.count = k; if (k) M.instanceMatrix.needsUpdate = true; } }
}
const w_chip = (W, p, s, c) => { const w = W.w; if (W.to.raw || W.tier < 22) { w.fx.chips.add(p, V(-s * 1.6 + (w.rand() - .5) * 1.6, 1.4 + w.rand(), -c * 1.6 + (w.rand() - .5) * 1.6), W.floor(p), .4 + w.rand() * .3); if (w.rand() < .5) w.puff(p, .7); } };
const T_ = {}, touchOf = to => { const id = to.grow ? to.G.to : to.stage.id; return T_[id] ??= touch(STAGES.find(s => s.id === id)); };
