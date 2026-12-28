// Where the hero goes, and who stands in the way. All points are rough: moves.js puts hands and feet on real ground and stone, fight.js the weapon on the enemy.
import { V } from './shapes.js';
import { touch, STAGES, FOOT, LEDGES, LADDER, CAVES } from './sculpt.js';
import { ladder } from './decks.js';
import { land, stepAt, LOWER } from './land.js';
import { Plan, grasp } from './moves.js';
import { Foe, alert } from './fight.js';
import * as S from './skills.js';
import { SECRET, fork } from './endings.js';
export const HAY = [-9.4, LOWER + 1.35, 21.6], CRATE = { x: 3.6, z: 23.1, w: 1.5, d: .9, h: .95 };
export const stageAt = tier => STAGES.filter(s => s.tier <= tier).at(-1);
// the run grows in steps: a guard on the first ledge and one at the statue · sneaking past the crates and a takedown · more on the ledges · the captain, and from here on two versions by turns · living guards of bronze on the upper ledge · lightning helps · a captain of bronze
export const PHASES = [1, 2, 5, 8, 21, 24, 27], TURNS = 8, phaseAt = tier => PHASES.findLastIndex(t => t <= tier), wayAt = tier => stageAt(tier).id + phaseAt(tier);
const cache = {}, stones = {};
export function place(stage) {
  return cache[stage.id] ??= (() => {
    const t = stones[stage.id] ??= touch(stage), V3 = p => p.isVector3 ? [p.x, p.y, p.z] : p;
    return {
      ground(x, z, y) {
        let g = -99; if (Math.abs(x) < 16 && z > -14 && z < 23) { let s = y; for (let i = 0; i < 20 && t.f(x, s, z) < .01; i++) s += .1; g = t.under(x, s, z); }
        const a = land(x, z), b = stepAt(x, z); if (a > g && a < y + 1) g = a; if (b > g && b < y + .6) g = b; return g; },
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
UP.whole = p => UP.chestB(p).run([[4.6, .2, 15.9], [5.75, .8, 16.1]], 'arm', { speed: 3 }).climb([[7.04, 16.96, 1.67], [6.59, 17.91, 1.76], [7.3, 19.0, 2.3], [7.2, 20.0, 2.6], [7.05, 20.9, 2.2]], 'fist', { speed: 3.9 }).topout([6.91, 21.4, 1.62], 'fist');
UP.chestB = p => thigh(p).climb([[-.1, 10.3, 2.0], [.8, 11.4, 1.9], [1.6, 12.8, 2.3], [2.04, 14.15, 2.25], [3.29, 15.16, 1.57]], 'chest', { slip: .55, speed: 3.8 }).topout([3.55, 15.49, .23], 'shoulder');
const ARM = p => p.run([[-3.2, 1.2, 14.8], [-4.2, 2.2, 14], [-5.3, 3.3, 13], [-6.4, 4.9, 12.7], [-7.4, 6.6, 12.4], [-7.9, 7.6, 12.2]], 'long arm', { speed: 4.2, arms: 'wide' });
const DOWN = {
  lap: p => p.run([[-1.6, 2.7, 9.6], [-3.0, 3.6, 9.8], [-3.9, 4.8, 9.9]], 'thigh', { speed: 4.2 }),
  arm: ARM, head: p => ARM(p.jump([-2.7, 14.9, 1.0], 'shoulder', { high: .8 })),
};
export { UP, thigh };

// ---- the way in: along the road, stairs, ledge, ladder, ledge, stairs. Always the same way, more and more people on it
const L = LOWER, [A, C] = LEDGES, EAST = [[21.6, 13.3], [15.6, 17.1], [13, 19.3], [11, 20.8], [7, 22.6]], wide = tier => Math.min(1, (stageAt(tier).tier - 1) / 18), away = tier => { const k = wide(tier); return [16.2 + 5.4 * k, 16.7 - 3.4 * k]; }, /* just off the screen, which shows more in the later stages */ UPSTAIRS = [[1, 23.1], [-3.2, 23.9], [-6.2, 23.4], [-6.55, 21.4, L], [-4.6, 20.2, L + .3], [0, 19.7, -12.2], [4.2, 18.7, -9.9], [5.5, 16.8, A]], RUNG = [LADDER.x + LADDER.n[0] * 1.05, LADDER.z + LADDER.n[1] * 1.05], TOP = [LADDER.x - LADDER.n[0] * 1.2, LADDER.z - LADDER.n[1] * 1.2], CORNER = [[8.6, 11.9, C], [9.4, 11.0, -4.6], [9.7, 8.4, -2.9], [8.8, 5.2, -.9], [7, 4, 0]];
const foe = (p, name, x, z, y, face, o = {}) => new Foe(p, { post: [x, z], y, face, name, ...o }), [UNDER, OVER] = CAVES.map(c => c.p.map((q, i) => i ? q : [...q, c.y])), LOW_ = { born: 1e6, from: UNDER }, HIGH_ = { born: 1e6, from: OVER }, HOME = { born: 1e6, from: [...OVER, [3, 12.1], [6.4, 12.2], ...CORNER.map(q => [...q])] }; // where each of them comes from: out of the caves
// the spear lies low beside the crate, where neither the guard nor its shadow gives him away
const low = (o, k, t, { yaw }) => { const s = o.size, c = Math.cos(yaw), q = Math.sin(yaw), h = o.rig.at(0, V()); grasp(o, 1, h.add(V(-.68 * c, .02, .68 * q).multiplyScalar(s)), V(q - .03 * c, .03, c + .03 * q).normalize(), 1); };
// he slips behind the crates. The guard comes for a look, sees nothing and turns away: over the crates and into his back
function sneak(p, k) {
  const x = CRATE.x, z = CRATE.z, b = foe(p, 'post', x - 4.3, z + .4, L + 1, [.5, 0, 1], { from: [[-16.4 - 4.6 * k, 21 - 3 * k], [-13.2, 23.2], [-9.4, 24.9], [-4.6, 24.4]], march: 4.5 });
  p.run([...EAST.slice(1, 4), [x + 2.6, z - .05]], 'road', { go: true }).run([[x + 2.1, z - .26], [x + 1.35, z - .2]], 'crates', { speed: 2.9, gait: 'sneak', rest: 'crouch', aside: .3 }); const t = p.time; p.act('crouch', { name: 'hide', part: 'crates', d: 1.35, face: [-1, 0, 0], fade: .3, hold: low, mould: (q, k) => { q.p.y -= .1 * Math.sin(Math.min(1, k * 1.6) * Math.PI); q.turn(5, 0, .3 * Math.sin(k * 6)); } });
  b.then(t - 1.35, f => f.run([[x - 2.15, z + .25]], 'post', { speed: 1.9 })); b.then(t, f => f.act('look', { d: .7, fade: .25, face: [1, 0, -.05], part: 'post' })); b.then(t + .7, f => f.run([[x - 4.1, z + .4]], 'post', { speed: 1.9 })); b.at.set(x - 4.1, b.at.y, z + .4); p.vault([x, L + CRATE.h, z], [x - 1.8, L, z + .4], 'crates'); S.kick(p, b); } // the next one comes along the road from the left once the hero is leaving to the right
// people along the way up, then up the ladder
const LOWGUARD = [-.6, 15.5], HIGH = [[1.4, 12], [4.4, 12.1]];
// the spear flies at the far guard, the near one comes out of the cave too late: the hero slides under his point, and then with a leap to the spear that stands in the ground
function volley(p) {
  const g = foe(p, 'ledge', -3.6, 15, A + .5, [1, 0, .1], LOW_), f = foe(p, 'ledge', 1.5, 12.2, A + .5, [0, 0, 1], LOW_); p.run([[4.3, 16.1]], 'ledge', { go: true, speed: 5 }); const w = S.spearAt(p, g); alert(g, w.T - .8); f.charge(p.time - .75, [[1.5, 13.6], [.3, 15.2]], 3.4); S.slide(p, f); S.fetch(p, w); }
// two of bronze: the first one's point is turned aside, the second falls to a turn with the whole spear
function sentinels(p, turn) {
  const [f, g] = [foe(p, 'high', -.2, 12.3, C + .5, [-1, 0, .02], { ...HIGH_, ...METAL }), foe(p, 'high', 4.4, 12.3, C + .5, [-1, 0, .02], { ...HIGH_, ...METAL })]; if (turn) { const T = S.thrust(p, f); alert(f, T - .75); S.flinch(p, g, T + .13, .2); S.parry(p, g, { answer: S.whirl }); } else { S.parry(p, f, { answer: S.cut }); S.flinch(p, g, p.time - .4, .2); S.kick(p, g); } }
const METAL = { kit: 'sentinel', size: 1.12 };
function ascend(p, phase, turn) {
  const n = p.foes.length;
  p.run(UPSTAIRS.slice(phase ? 1 : 0, 3), 'stairs', { go: true, speed: phase ? 6.4 : 5.4 }).run(UPSTAIRS.slice(3), 'stairs', { go: true, speed: 4.3 });
  if (turn && phase > 2) volley(p); else if (phase > 1) { const [f, g] = [foe(p, 'ledge', 1.6, 15.6, A + .5, [1, 0, .1], LOW_), foe(p, 'ledge', -3.2, 15.2, A + .5, [1, 0, .1], LOW_)]; const T = S.cut(p, f); alert(f, T - .75); S.flinch(p, g, T + .13, .2); S.parry(p, g, { answer: S.kick }); } else { const f = foe(p, 'ledge', ...LOWGUARD, A + .5, [1, 0, .1], LOW_); alert(f, S.thrust(p, f) - .75); }
  p.run([[-5, 14.6], RUNG], 'ledge', { speed: 6 }).climb([[LADDER.x, A + 1.2, LADDER.z], [LADDER.x, A + 3, LADDER.z], [LADDER.x, C - .55, LADDER.z]], 'ladder', { on: ladder(p.place), speed: 4.2 }).topout([TOP[0], C, TOP[1]], 'ladder');
  if (phase > 1) p.run([[-4.7, 11.8]], 'high', { go: true, speed: 5 }); if (phase > 3) sentinels(p, turn); else if (phase > 1) { const f = foe(p, 'high', HIGH[1][0], turn && phase > 2 ? 12.4 : HIGH[1][1], C + .5, [-1, 0, .02], HIGH_); if (turn && phase > 2) S.parry(p, f, { answer: S.cut }); else alert(f, S.thrust(p, f) - .75); }
  { const flat = [[-2, 11.8], [3, 12.1], [6.4, 12.2]].filter(q => q[0] > p.at.x + 1); if (flat.length) p.run(flat, 'high', { go: true, speed: 6 }); } p.run(CORNER, 'corner', { go: true, speed: 3.7 }); p.foes.slice(n).forEach((f, i) => { f.born = p.time + 5 + i * 1.8; }); }
// at the statue's feet before there is a captain: one guard, or two
function plaza(p, n) {
  const G = [[2.7, 6.2], [-.3, 6.8]].slice(0, n), list = G.map(([x, z], i) => foe(p, 'plaza', x, z, 1, [1, 0, .1 * i], HOME)), how = n === 1 ? [S.whirl] : [S.cut, S.parry]; let last = -99;
  list.forEach((f, i) => { const next = list.slice(i + 1), T = how[i](p, f, how[i] === S.parry ? { answer: S.kick } : {}); if (how[i] !== S.parry) alert(f, Math.max(T - .75, last + .45)); last = T; next.forEach((g, j) => S.flinch(p, g, T + .13 + j * .07, .25)); }); return list; }

// turn: which of the two versions of the run
export function route(tier, turn = 0) {
  const stage = stageAt(tier), phase = phaseAt(tier), P = place(stage), p = new Plan(P, [away(tier)[0], L, away(tier)[1]], [-1, 0, .6]); p.moving = true;
  if (phase) sneak(p, wide(tier)); else p.run(EAST.slice(1), 'road', { go: true }); ascend(p, phase, turn);
  const late = phase > 2 ? [S.captain(p, [-1.1, 6.9], [1, 0, 0], phase > 5 ? { ...HOME, kit: 'colossus' } : HOME)] : plaza(p, [1, 1, 2][phase]);
  p.run([[-1.9, 7.1]], 'foot', { go: true }); late.forEach((f, i) => { f.born = p.time + 1 + i * 1.8; });
  UP[stage.id](p); p.sync('view', [-.35, 0, 1]); p.stage = stage; const trunk = fork(p); goOn(p, tier); p.trunk = trunk; return p; }
// the next guard on the road comes in from the left once the hero is leaving to the right
const relief = p => { const f = p.foes.find(f => f.name === 'post'); if (f) f.born = p.time - 4.6; };
// the same run with a secret way down
export const secret = (plan, tier, kind, later) => goOn(Object.assign(fork(plan.trunk), { later }), tier, kind);
// from the lookout to the ground, and on to the next place
function goOn(p, tier, kind) {
    // someone has come to see what the noise was
  const seek = () => { const f = foe(p, 'hay', HAY[0] + 3.7, HAY[2] + 1.9, L + 1, [-1, 0, -.35], { from: [away(tier), ...EAST.slice(1), [CRATE.x, 24.5], [-1.6, 24.3]], wait: 'look', born: 0 }); f.born = born = Math.max(3.5, p.time - 21); return f; }; let born;
  if (kind === 'crane') { SECRET.crane(p); relief(p); return p.finish(true); } if (kind) SECRET[kind](p, seek); else { DOWN[p.stage.id]?.(p); p.dive(HAY, 'leap').rise(HAY, [HAY[0] + 2.2, L, HAY[2] + 1.1], 'hay', false); S.drop(p, seek(), { high: 1.2, go: true, quiet: true }); }
  p.run([[-1, 24.3], [CRATE.x + .1, 24.6], [8, 22.9], [11, 20.8], [15.6, 17.1], away(tier)], 'way on', { go: true, bend: .04, proud: .16 }); relief(p); return p.finish(true);
}

// the next place: in from the left, up to the sealed gate for a look, and on to the right
export function visit() { const P = { ground: (x, z) => land(x, z) }, p = new Plan(P, [36, LOWER, 12.2], [1, 0, .1]); p.moving = true; p.run([[44, 13.6], [54, 14], [61, 11], [65.6, 4], [66.4, -2.6]], 'road', { go: false }); p.sync('gate', [.1, 0, -1], 3.6); p.events = []; p.run([[70, 1.5], [74, 9], [82, 12.8], [96, 11]], 'way on', { go: true, bend: .04, proud: .16 }); return p.finish(true); }
