// Where the hero goes, and who stands in the way. All points are rough: moves.js puts hands and feet on real ground and stone, fight.js the weapon on the enemy.
import { V } from './shapes.js';
import { touch, STAGES } from './sculpt.js';
import { land, stepAt, LOWER } from './land.js';
import { Plan } from './moves.js';
import { Foe, alert } from './fight.js';
import * as S from './skills.js';
import { SECRET, fork } from './endings.js';
export const HAY = [-8.3, LOWER + 1.35, 16.0], CRATE = { x: -2.6, z: 17.1, w: 1.5, d: .9, h: .95 };
export const stageAt = tier => STAGES.filter(s => s.tier <= tier).at(-1);
// the run grows in steps: one guard on the plaza · sneaking past the crates and a takedown · two on the plaza · the captain
export const PHASES = [1, 2, 5, 8], phaseAt = tier => PHASES.findLastIndex(t => t <= tier), wayAt = tier => stageAt(tier).id + phaseAt(tier);
const cache = {}, stones = {};
export function place(stage) {
  return cache[stage.id] ??= (() => {
    const t = stones[stage.id] ??= touch(stage), V3 = p => p.isVector3 ? [p.x, p.y, p.z] : p;
    return {
      ground(x, z, y) {
        let g = -99; if (Math.abs(x) < 13 && z > -11 && z < 13) { let s = y; for (let i = 0; i < 20 && t.f(x, s, z) < .01; i++) s += .1; g = t.under(x, s, z); }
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
UP.whole = p => UP.chestB(p).run([[4.6, .2, 15.9], [5.75, .8, 16.1]], 'arm', { speed: 3 }).climb([[7.04, 16.96, 1.67], [6.59, 17.91, 1.76], [7.3, 19.0, 2.3], [7.2, 20.0, 2.6], [7.05, 20.9, 2.2]], 'fist').topout([6.91, 21.4, 1.62], 'fist');
UP.chestB = p => thigh(p).climb([[-.1, 10.3, 2.0], [.8, 11.4, 1.9], [1.6, 12.8, 2.3], [2.04, 14.15, 2.25], [3.29, 15.16, 1.57]], 'chest', { slip: .55 }).topout([3.55, 15.49, .23], 'shoulder');
const ARM = p => p.run([[-3.2, 1.2, 14.8], [-4.2, 2.2, 14], [-5.3, 3.3, 13], [-6.4, 4.9, 12.7], [-7.4, 6.6, 12.4], [-7.9, 7.6, 12.2]], 'long arm', { speed: 4.2, arms: 'wide' });
const DOWN = {
  lap: p => p.run([[-1.6, 2.7, 9.6], [-3.0, 3.6, 9.8], [-3.9, 4.8, 9.9]], 'thigh', { speed: 4.2 }),
  arm: ARM, head: p => ARM(p.jump([-2.7, 14.9, 1.0], 'shoulder', { high: .8 })),
};
export { UP, thigh };

// ---- the way in
const L = LOWER, EAST = [[18.9, 11], [15.4, 12.6], [10.4, 15.9], [6.4, 17.0]], STAIRS = [[6.6, 15.1, -6.2], [9.0, 12.2, -4.9], [9.5, 8.6, -2.9], [8.6, 5.4, -.9], [7.0, 4.6, 0]], CLIFF = [[8.9, 13.2, -5.2], ...STAIRS.slice(1)];
const foe = (p, name, x, z, y, face, o = {}) => new Foe(p, { post: [x, z], y, face, name, ...o });
// he slips behind the crates. The guard comes for a look, sees nothing and turns away: over the crates and into his back
function sneak(p) {
  const b = foe(p, 'post', -6.9, 17.5, L + 1, [.5, 0, 1], { from: [...EAST, [1, 18.3], [-3.6, 18.5]] });
  p.run([...EAST.slice(1), [CRATE.x + 2.6, 17.05]], 'road', { go: true }).run([[CRATE.x + 1.35, 17.1]], 'crates', { speed: 2.9, gait: 'sneak', rest: 'crouch', rise: 1 }); const t = p.time; p.act('crouch', { name: 'hide', part: 'crates', d: 1.5, face: [-1, 0, 0], fade: .3, hold: (o, k, t, { yaw }) => p.level(o, 1, yaw, 0, 1), mould: (q, k) => { q.p.y -= .1 * Math.sin(Math.min(1, k * 1.6) * Math.PI); q.turn(5, 0, .3 * Math.sin(k * 6)); } });
  b.then(t - 1.35, f => f.run([[-4.75, 17.35]], 'post', { speed: 1.9 })); b.then(t, f => f.act('look', { d: .85, fade: .25, face: [1, 0, -.05], part: 'post' })); b.then(t + .85, f => f.run([[-6.7, 17.5]], 'post', { speed: 1.9 })); b.at.set(-6.7, b.at.y, 17.5); p.vault([CRATE.x, L + CRATE.h, CRATE.z], [CRATE.x - 1.8, L, 17.5], 'crates'); S.kick(p, b); b.born = p.time + 1; // the next one is on his way before the hero comes down again
  return p.run([[-10.6, 18.0], [-11.2, 15.0], [-10.4, 10.4], [-10.0, 7.3]], 'cliff', { speed: 7.2, go: true }).climb([[-9.0, -4.6, 4.9], [-8.7, -3, 4.9], [-8.3, -1.2, 4.8]], 'cliff', { speed: 3.9 }).topout([-7.1, .1, 4.8], 'cliff'); }
// the plaza before there is a captain: one guard, two, or three at once
function plaza(p, n, left) {
  const born = 1e6, G = [[.6, 6.7], [2.7, 6.0], [4.6, 6.9]].slice(0, n), list = (left ? G : [...G].reverse()).map(([x, z], i) => foe(p, 'plaza', x, z, 1, [left ? -1 : 1, 0, .1 * i], { born, from: CLIFF })); if (left) p.run([[-6.1, 7.2], [-4, 7.9]], 'plaza', { go: true });
  const how = n === 1 ? [S.thrust] : n === 2 ? [S.cut, S.parry] : [S.cut, S.whirl, S.parry]; let last = -99; list.forEach((f, i) => { const next = list.slice(i + 1), T = how[i](p, f, how[i] === S.parry ? { answer: S.kick } : {}); if (how[i] !== S.parry) alert(f, Math.max(T - .75, last + .45)); last = T; next.forEach((g, j) => S.flinch(p, g, T + .13 + j * .07, .25)); }); return list; }

export function route(tier) {
  const stage = stageAt(tier), phase = phaseAt(tier), P = place(stage), p = new Plan(P, phase ? [EAST[0][0], L, EAST[0][1]] : [-18.6, land(-18.6, 14), 14], [phase ? -1 : 1, 0, phase ? .3 : .2]); p.moving = true; let late;
  if (phase) sneak(p); else p.run([[-16, 15], [-11.6, 17.4], [-7.8, 18.1], [-4.2, 17.1], [-2, 17.1], [2.6, 16.2], [6.0, 15.4, -6.2]], 'path', { go: true }).run([[9.0, 12.2, -4.9], [9.5, 8.6, -2.9], [8.6, 5.4, -.9], [7.4, 4.8, 0]], 'stairs', { go: true, speed: 5.4 });
  if (phase > 2) { p.run([[-6.1, 7.2], [-4, 7.9]], 'plaza', { go: true }); late = [S.captain(p, [2.7, 5.5], [-1, 0, .1], { from: CLIFF })]; } else late = plaza(p, [1, 1, 2][phase], phase > 0);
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
  p.run([...(phase ? [[CRATE.x + .1, 18.6], [1.6, 17.6]] : [[-2, 17.4], [2.6, 16.5]]), [6.2, 16.9], [10.4, 15.6], [15.4, 12.6], [18.6, 11.4]], 'way on', { go: true, bend: .04, proud: .16 }); return p.finish(true);
}

// the next place: in from the left, up to the sealed gate for a look, and on to the right
export function visit() { const P = { ground: (x, z) => land(x, z) }, p = new Plan(P, [36, LOWER, 12.2], [1, 0, .1]); p.moving = true; p.run([[44, 13.6], [54, 14], [61, 11], [65.6, 4], [66.4, -2.6]], 'road', { go: false }); p.sync('gate', [.1, 0, -1], 3.6); p.events = []; p.run([[70, 1.5], [74, 9], [82, 12.8], [96, 11]], 'way on', { go: true, bend: .04, proud: .16 }); return p.finish(true); }
