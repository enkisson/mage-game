// Where the hero goes, and who stands in the way. All points are rough: moves.js puts hands and feet on real ground and stone, fight.js the weapon on the enemy.
import { V } from './shapes.js';
import { touch, STAGES } from './sculpt.js';
import { land, stepAt, LOWER, NEXT, SEA } from './land.js';
import { Plan } from './moves.js';
import { Foe, alert } from './fight.js';
import * as S from './skills.js';
import { SECRET, fork } from './endings.js';
import { decksAt, block, postBase, shipAt, ridge, HOUSES, POST, ROPE, SHIP, PIER } from './decks.js';
export const HAY = [-8.3, LOWER + 1.35, 16.0], CRATE = { x: -2.6, z: 17.1, w: 1.5, d: .9, h: .95 }, BARRIER = { x: 14.1, z: -21.6 }; // a second box lies across the road behind the hill until the village is built
export const stageAt = tier => STAGES.filter(s => s.tier <= tier).at(-1);
// the run grows in steps: a first guard · two · the ship, harbour and camp · rope and village · the captain · a bronze giant in his place · the bubble
export const PHASES = [1, 2, 5, 7, 10, 24, 30], phaseAt = tier => PHASES.findLastIndex(t => t <= tier), wayAt = tier => stageAt(tier).id + phaseAt(tier);
const cache = {}, stones = {};
export function place(stage, tier = 1) {
  return cache[wayAt(tier) + stage.id] ??= (() => {
    const t = stones[stage.id] ??= touch(stage), V3 = p => p.isVector3 ? [p.x, p.y, p.z] : p, deck = decksAt(tier);
    return {
      ground(x, z, y) {
        let g = -99; if (Math.abs(x) < 13 && z > -11 && z < 13) { let s = y; for (let i = 0; i < 20 && t.f(x, s, z) < .01; i++) s += .1; g = t.under(x, s, z); }
        const a = land(x, z), b = stepAt(x, z), c = deck(x, z, y); if (a > g && a < y + 1) g = a; if (b > g && b < y + .6) g = b; return c > g ? c : g; },
      snap: p => t.snap(V3(p)), normal: t.normal, free: p => t.f(p.x, p.y, p.z), f: t.f };
  })();
}
const UP = {
  // climbs from the instep to the top of what stands. Each returns with the hero on the highest spot
  foot: p => p.climb([[-3.45, 1.95, 5.05], [-3.5, 2.3, 4.95]], 'ankle').topout([-3.7, 2.6, 4.2], 'ankle'),
  shin: p => p.climb([[-3.85, 2.2, 5.2], [-3.9, 4, 5.3], [-3.9, 5.7, 5.4]], 'shin').topout([-3.8, 6.1, 4.4], 'shin'),
  knee: p => p.climb([[-3.85, 2.2, 5.2], [-3.9, 4.5, 5.3], [-3.95, 6.8, 5.5], [-3.95, 8.6, 5.9], [-3.95, 9.35, 5.75]], 'shin').topout([-3.85, 9.9, 4.5], 'knee'),
};
const thigh = p => UP.knee(p).run([[-3.0, 3.6, 9.8], [-1.6, 2.7, 9.6]], 'thigh', { speed: 3.6 });
Object.assign(UP, {
  lap: p => thigh(p).run([[-.4, 1.9, 9.4], [.6, 1.2, 9.4]], 'lap', { speed: 3.2 }),
  waist: p => thigh(p).climb([[-.2, 10.2, 2.0], [.2, 10.9, 1.8]], 'waist').topout([.9, 11.4, .6], 'waist'),
  chest: p => thigh(p).climb([[-.1, 10.3, 2.0], [.5, 11.4, 1.9], [.8, 12.8, 2.2], [.9, 14, 2.2]], 'chest', { slip: .55 }).topout([1.0, 14.5, .9], 'chest'),
  arm: p => thigh(p).climb([[-.1, 10.3, 2.0], [.1, 11.4, 1.9], [-.4, 12.8, 2.4], [-1.3, 13.9, 2.3], [-2.0, 14.7, 1.9]], 'chest', { slip: .55 }).topout([-2.1, 15.2, .6], 'shoulder'),
});
UP.head = p => UP.arm(p).climb([[-1.3, 16.5, .1], [-1.6, 17.6, .1], [-1.7, 18.9, .1], [-1.2, 20.0, .2]], 'hair').topout([.2, 20.6, .6], 'crown');
UP.whole = p => UP.chestB(p).run([[4.6, .2, 15.9], [5.75, .8, 16.1]], 'arm', { speed: 3 }).climb([[7.04, 16.96, 1.67], [6.59, 17.91, 1.76], [7.3, 19.0, 2.3], [7.2, 20.0, 2.6], [7.05, 20.9, 2.2]], 'fist').topout([6.91, 21.4, 1.62], 'fist');
UP.chestB = p => thigh(p).climb([[-.1, 10.3, 2.0], [.8, 11.4, 1.9], [1.6, 12.8, 2.3], [2.04, 14.15, 2.25], [3.29, 15.16, 1.57]], 'chest', { slip: .55 }).topout([3.55, 15.49, .23], 'shoulder');
const ARM = p => p.run([[-3.2, 1.2, 14.8], [-4.2, 2.2, 14], [-5.3, 3.3, 13], [-6.4, 4.9, 12.7], [-7.4, 6.6, 12.4], [-7.9, 7.6, 12.2]], 'long arm', { speed: 4.2, arms: 'wide' });
const DOWN = {
  lap: p => p.run([[-1.6, 2.7, 9.6], [-3.0, 3.6, 9.8], [-3.9, 4.8, 9.9]], 'thigh', { speed: 4.2 }),
  arm: ARM, head: p => ARM(p.jump([-2.7, 14.9, 1.0], 'shoulder', { high: .8 })),
};
export { UP, thigh };

// ---- the way in
const L = LOWER, EAST = [[31, 11], [22, 10.4], [15.4, 12.6], [10.4, 15.9], [6.4, 17.0]], STAIRS = [[6.6, 15.1, -6.2], [9.0, 12.2, -4.9], [9.5, 8.6, -2.9], [8.6, 5.4, -.9], [7.0, 4.6, 0]], CLIFF = [[8.9, 13.2, -5.2], ...STAIRS.slice(1)];
const foe = (p, name, x, z, y, face, o = {}) => new Foe(p, { post: [x, z], y, face, name, ...o });
// by ship to the pier, where the first guard looks the other way; then along the shore behind the statue, and the second one turns round too late right where the hero comes out again
function harbour(p, rank) {
  const stand = (t, o) => { shipAt(t, o); o.x += SHIP.stand * SHIP.s; o.y += SEA + SHIP.deck * SHIP.s; return o; }; p.dir.set(1, 0, 0);
  p.ride(stand, .7, 'idle', 'ship', { hold: (o, k) => p.plant(o, 1), mould: (q, k, t) => q.turn(1, .05 * Math.sin(t * 1.3)) }); p.ride(stand, .35, 'crouch', 'ship', {});
  const back = [[25.4, -35.4], [23, -31.6], [16.6, -32.6]], a = foe(p, 'pier', -8.4, -29.5, PIER.y + .4, [1, 0, .1], { from: [...back, [8.4, -34.2], [2.6, -33.2], [-2.9, -30.7], [-5.2, -29.7]], born: 38 }), b = foe(p, 'shore', 17.9, -32.1, 0, [.9, 0, .4], { from: back.slice(0, 2), born: 44 });
  p.jump([-11, PIER.y, -29.5], 'pier', { high: .9, go: true, wind: false }); (rank > 6 ? S.kick : S.thrust)(p, a, { pace: 7 });
  p.run([[-6.7, -29.6, PIER.y]], 'pier', { go: true, speed: 7.4 }).jump([-2.9, L, -30.7], 'shore', { high: .5, go: true }); const T = S.cut(p, b, { via: [[2.6, -33.4], [8.4, -34.4]], pace: 9 }); alert(b, T - .5, .3); return p; }
// through the bushes to the camp gate: one from behind, one with a throw, the third comes running
function camp(p) {
   p.run([[19.3, -31]], 'bush', { speed: 2.6, gait: 'sneak', rest: 'crouch' });
  const yard = [[23.6, -37.2], [24.8, -34.6]], a = foe(p, 'camp', 22.7, -31.1, 0, [1, 0, .12], { from: [...yard, [24.4, -31.4]], born: 38, patrol: [24.9, -30.6] }), b = foe(p, 'camp', 26.9, -30.8, 0, [-.2, 0, 1], { from: [...yard, [26.6, -32.6]], born: 41 }), c = foe(p, 'camp', 25.2, -35.6, 0, [-.2, 0, 1], { from: [[23, -38], [24, -36.8]], born: 44, wait: 'guard' });
  p.act('crouch', { name: 'hide', part: 'bush', d: 1.3, face: [1, 0, -.05], fade: .3 }); S.ambush(p, a); const w = S.spearAt(p, b); p.run([[24.4, -31.2]], 'camp', { go: true }); S.fetch(p, w); c.charge(p.time - 1.6, [[24.4, -34.8], [25.1, -33.2]]); S.parry(p, c); return p; }
// up the post, down the rope, over the roofs, and from the last eave onto the guard below
function village(p, rank) {
  const y = postBase(), n = [Math.sin(POST.yaw), Math.cos(POST.yaw)], at = (d, h) => [POST.x + n[0] * d, h, POST.z + n[1] * d], on = block({ x: POST.x, z: POST.z, yaw: POST.yaw, w: 1.5, d: POST.w + .16, y0: y - 1, y1: y + POST.h + .16 }), f = at(1.75, 0), { a, b } = ROPE();
  p.run([[f[0] - .6, f[2] + .7], [f[0], f[2]]], 'post', { speed: 5.4 }); p.climb([at(.95, y + 1.5), at(.95, y + 4), at(.95, y + POST.h - .55)], 'post', { on, speed: 3.6 }).topout([POST.x, y + POST.h, POST.z], 'post'); p.act('look', { d: .6, name: 'look', part: 'post', face: [b.x - a.x, 0, b.z - a.z], fade: .25, carry: .5 }); p.sling('back').zip(a, b, 'rope', { speed: 12 }); p.sling('hand');
  const [h0, h1] = [HOUSES[0], HOUSES[1]]; p.jump([h0[0], ridge(0), h0[1] + 1], 'roofs', { high: .15, go: true, wind: false, name: 'let go' }).run([[h0[0], h0[1] + 1.9]], 'roofs', { go: true, speed: 6.2 }).jump([h1[0], ridge(1), h1[1] - 1.7], 'roofs', { high: .5, go: true });
  const v = foe(p, 'road', 14.9, -2.7, -1, [-.3, 0, 1], { from: [[18.3, -5.2, -4.2], [16.2, -5.1]], born: 44 }), w = foe(p, 'road', 13.7, 3.4, -1, [0, 0, -1], { from: [[18.1, .75, -4.2], [15.6, .9]], born: 47 }); p.run([[19.2, -4.4], [18.0, -3.6]], 'roofs', { go: true, speed: 5.4 }); S.drop(p, v, { go: true, high: rank > 5 ? 1.5 : .9, flip: rank > 5 ? 1 : 0 }); const T = S.kick(p, w); alert(w, T - .7); return p; }
// before there is a village: over a box on the road, and a kick for the guard who dozes with his back to it
function road(p, far) { if (far) { const y = land(BARRIER.x, BARRIER.z), d = foe(p, 'patrol', 13.7, -12.4, -1, [.1, 0, 1], { from: [[31, 11], [22, 10.4], [15.4, 12.6], [13.0, 5.4], [13.6, -2]], born: 30, wait: 'look' }); p.run([[17, -31], [15.2, -25.4], [BARRIER.x + .55, BARRIER.z - 1.8]], 'road', { go: true }); p.vault([BARRIER.x, y + CRATE.h, BARRIER.z], [BARRIER.x - .5, y, BARRIER.z + 1.8], 'road'); S.kick(p, d); }
  p.run(far ? [[13.7, -6], [13.4, 1.6]] : [[12.9, 5.4]], 'road', { go: true }); return p.run([...(far ? [[12.9, 5.4]] : []), [12.3, 9.8], [11.6, 13.4], [8.9, 16.4], [6.5, 17.0]], 'bank', { go: true }); }
// three posts on the path by the water, from right to left. Under the first one's spear, then behind the crates: the second comes for a look, sees nothing and turns away
function posts(p, rank) {
  const a = foe(p, 'posts', 2.6, 16.5, L + 1, [1, 0, -.1], { from: EAST, born: 6 }), b = foe(p, 'posts', -6.9, 17.5, L + 1, [.5, 0, 1], { from: [...EAST, [1, 18.3], [-3.6, 18.5]], born: 3.5 }), c = foe(p, 'posts', -9.9, 19.1, L + 1, [-.6, 0, 1], { from: [...EAST, [1, 18.6], [-3, 18.8], [-6.6, 18.9]], born: 1 });
  let T = S.slide(p, a); alert(a, T - .7); p.run([[CRATE.x + 1.35, 17.1]], 'crates', { speed: 2.9, gait: 'sneak', rest: 'crouch', rise: 1 }); const t = p.time; p.act('crouch', { name: 'hide', part: 'crates', d: 1.5, face: [-1, 0, 0], fade: .3, hold: (o, k, t, { yaw }) => p.level(o, 1, yaw, 0, 1), mould: (q, k) => { q.p.y -= .1 * Math.sin(Math.min(1, k * 1.6) * Math.PI); q.turn(5, 0, .3 * Math.sin(k * 6)); } });
  b.then(t - 1.35, f => f.run([[-4.75, 17.35]], 'post', { speed: 1.9 })); b.then(t, f => f.act('look', { d: .85, fade: .25, face: [1, 0, -.05], part: 'post' })); b.then(t + .85, f => f.run([[-6.7, 17.5]], 'post', { speed: 1.9 })); b.at.set(-6.7, b.at.y, 17.5); p.vault([CRATE.x, L + CRATE.h, CRATE.z], [CRATE.x - 1.8, L, 17.5], 'crates'); T = S.kick(p, b); T = S.thrust(p, c, { skid: .9 }); alert(c, T - .55, .2);
  return p.run([[-10.6, 18.0], [-11.2, 15.0], [-10.4, 10.4], [-10.0, 7.3]], 'cliff', { speed: 7.2, go: true }).climb([[-9.0, -4.6, 4.9], [-8.7, -3, 4.9], [-8.3, -1.2, 4.8]], 'cliff', { speed: 3.9 }).topout([-7.1, .1, 4.8], 'cliff'); }
// the plaza before there is a captain: one guard, two, or three at once
function plaza(p, n, left) {
  const born = 1e6, G = [[.6, 6.7], [2.6, 4.7], [4.6, 6.9]].slice(0, n), list = (left ? G : [...G].reverse()).map(([x, z], i) => foe(p, 'plaza', x, z, 1, [left ? -1 : 1, 0, .1 * i], { born, from: CLIFF })); if (left) p.run([[-6.1, 7.2], [-4, 7.9]], 'plaza', { go: true });
  const how = n === 1 ? [S.thrust] : n === 2 ? [S.cut, S.parry] : [S.cut, S.whirl, S.parry]; let last = -99; list.forEach((f, i) => { const next = list.slice(i + 1), T = how[i](p, f, how[i] === S.parry ? { answer: S.kick } : {}); if (how[i] !== S.parry) alert(f, Math.max(T - .75, last + .45)); last = T; next.forEach((g, j) => S.flinch(p, g, T + .13 + j * .07, .25)); }); return list; }

export function route(tier) {
  const stage = stageAt(tier), phase = phaseAt(tier), P = place(stage, tier), full = phase > 1, bow = V(); shipAt(0, bow); const p = new Plan(P, full ? [bow.x + SHIP.stand * SHIP.s, -7.5, SHIP.z] : [-25, L, 12.8], [1, 0, full ? 0 : .2]); p.moving = true; let late;
  const rank = STAGES.indexOf(stage); if (full) { harbour(p, rank); camp(p); if (phase > 2) village(p, rank); road(p, phase < 3); posts(p, rank); }
  else p.run([[-16, 15], [-11.6, 17.4], [-7.8, 18.1], [-4.2, 17.1], [-2, 17.1], [2.6, 16.2], [6.0, 15.4, -6.2]], 'path', { go: true }).run([[9.0, 12.2, -4.9], [9.5, 8.6, -2.9], [8.6, 5.4, -.9], [7.4, 4.8, 0]], 'stairs', { go: true, speed: 5.4 });
  if (phase >= 4) { p.run([[-6.1, 7.2], [-4, 7.9], ...(phase > 4 ? [[-3.2, 7.75]] : [])], 'plaza', { go: true }); late = [phase === 4 ? S.captain(p, [2.7, 5.5], [-1, 0, .1], { from: CLIFF }) : S.captain(p, [3.3, 6.0], [-1, 0, .06], { from: CLIFF, kit: 'bronze', size: 2, still: true, coins: 150, bubble: phase === 6 })]; } else late = plaza(p, [1, 2, 3, 3][phase], full);
  p.run([[-.2, 7.0], [-1.9, 7.1]], 'foot', { go: true }); for (const f of late) f.born = p.time + 1 + late.indexOf(f) * 1.6;
  UP[stage.id](p); p.sync('view', [-.35, 0, 1]); p.stage = stage; const trunk = fork(p); goOn(p, tier); p.trunk = trunk; return p; }
// the same run with a secret way down
export const secret = (plan, tier, kind, later) => goOn(Object.assign(fork(plan.trunk), { later }), tier, kind);
// from the lookout to the ground, and on to the next place
function goOn(p, tier, kind) {
  const phase = phaseAt(tier);
  // someone has come to see what the noise was
  const seek = () => { const f = foe(p, 'hay', -4.6, 17.9, L + 1, [-1, 0, -.35], { from: [...EAST, [2, 17.6], [-1.6, 18.7]], wait: 'look', born: 0 }); f.born = born = Math.max(3.5, p.time - 21); return f; }; let born;
  if (kind === 'crane') return SECRET.crane(p).finish(true); if (kind) SECRET[kind](p, seek); else { DOWN[p.stage.id]?.(p); p.dive(HAY, 'leap').rise(HAY, [-6.1, L, 17.1], 'hay', false); S.drop(p, seek(), { high: 1.2, go: true, quiet: true }); }
  if (phase) { const g = foe(p, 'way on', 11.5, 16.0, L + 1, [-1, 0, .1], { from: EAST.slice(0, 3), born: born + 5 }); if (tier >= 5) { p.run([[CRATE.x - 1.6, 17.05]], 'way on', { go: true }); p.vault([CRATE.x, L + CRATE.h, CRATE.z], [CRATE.x + 1.7, L, 17.0], 'crates'); } const T = (STAGES.indexOf(p.stage) > 4 ? S.whirl : S.thrust)(p, g, { via: [[1.6, 16.8], [5.4, 16.9]] }); alert(g, T - .8); }
  p.run([...(phase ? [] : [[-2, 17.4], [2.6, 16.5], [6.2, 16.9], [10.4, 15.6]]), [15.4, 12.6], [19.8, 11]], 'way on', { go: true, bend: .04, proud: .16 }); return p.finish(true);
}

// the next place: in from the left, up to the sealed gate for a look, and on to the right
export function visit() { const P = { ground: (x, z) => land(x, z) }, p = new Plan(P, [36, LOWER, 12.2], [1, 0, .1]); p.moving = true; p.run([[44, 13.6], [54, 14], [61, 11], [65.6, 4], [66.4, -2.6]], 'road', { go: false }); p.sync('gate', [.1, 0, -1], 3.6); p.events = []; p.run([[70, 1.5], [74, 9], [82, 12.8], [96, 11]], 'way on', { go: true, bend: .04, proud: .16 }); return p.finish(true); }
