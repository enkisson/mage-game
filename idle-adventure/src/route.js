// Where the hero goes at each building stage of the colossus. All points are rough: moves.js puts hands and feet on the real stone.
import { touch, STAGES } from './sculpt.js';
import { land, stepAt, LOWER, NEXT } from './land.js';
import { Plan } from './moves.js';
export const HAY = [-8.3, LOWER + 1.35, 16.0], CRATE = { x: -2.6, z: 17.1, w: 1.5, d: .9, h: .95 };
export const stageAt = tier => STAGES.filter(s => s.tier <= tier).at(-1);
const cache = {};
export function place(stage) {
  return cache[stage.id] ??= (() => {
    const t = touch(stage), V3 = p => p.isVector3 ? [p.x, p.y, p.z] : p;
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
  chest: p => thigh(p).climb([[-.1, 10.3, 2.0], [.5, 11.4, 1.9], [.8, 12.8, 2.2], [.9, 14, 2.2]], 'chest').topout([1.0, 14.5, .9], 'chest'),
  arm: p => thigh(p).climb([[-.1, 10.3, 2.0], [.1, 11.4, 1.9], [-.4, 12.8, 2.4], [-1.3, 13.9, 2.3], [-2.0, 14.7, 1.9]], 'chest').topout([-2.1, 15.2, .6], 'shoulder'),
});
UP.head = p => UP.arm(p).climb([[-1.3, 16.5, .1], [-1.6, 17.6, .1], [-1.7, 18.9, .1], [-1.2, 20.0, .2]], 'hair').topout([.2, 20.6, .6], 'crown');
UP.whole = p => UP.chestB(p).run([[4.6, .4, 15.6], [5.73, 1.08, 16]], 'arm', { speed: 3 }).climb([[7.04, 16.96, 1.67], [6.59, 17.91, 1.76], [7.26, 19.02, 2.25], [7.03, 20.54, 1.87]], 'fist').topout([6.91, 21.36, 1.32], 'fist');
UP.chestB = p => thigh(p).climb([[-.1, 10.3, 2.0], [.8, 11.4, 1.9], [1.6, 12.8, 2.3], [2.04, 14.15, 2.25], [3.29, 15.16, 1.57]], 'chest').topout([3.55, 15.49, .23], 'shoulder');
const ARM = p => p.run([[-3.2, 1.2, 14.8], [-4.2, 2.2, 14], [-5.3, 3.3, 13], [-6.4, 4.9, 12.7], [-7.4, 6.6, 12.4], [-7.9, 7.6, 12.2]], 'long arm', { speed: 4.2, arms: 'wide' });
const DOWN = {
  lap: p => p.run([[-1.6, 2.7, 9.6], [-3.0, 3.6, 9.8], [-3.9, 4.8, 9.9]], 'thigh', { speed: 4.2 }),
  arm: ARM, head: p => ARM(p.jump([-2.7, 14.9, 1.0], 'shoulder', { high: .8 })),
};
export { UP, thigh };
export function route(tier, { crate = false } = {}) {
  const stage = stageAt(tier), P = place(stage), down = [-6.1, LOWER, 17.1], IN = [[-16, 15], [-11.6, 17.4], [-7.8, 18.1]], p = new Plan(P, [-25, LOWER, 12.8], [1, 0, .2]); p.moving = true;
  if (crate) { p.run([...IN, [CRATE.x - 1.6, 17.05]], 'trail', { go: true }); p.vault([CRATE.x, LOWER + CRATE.h, CRATE.z], [CRATE.x + 1.7, LOWER, 17.0], 'crates'); p.run([[2.6, 16.2], [6.4, 15.2, -6.2], [9.0, 12.2, -4.9], [9.5, 8.6, -2.9], [8.6, 5.4, -.9], [7.0, 4.6, 0], [4.8, 6.4, 0], [.6, 7.1, 0], [-1.9, 7.1, 0]], 'stairs', { go: true }); }
  else p.run([...IN, [-4.2, 17.1], [-2, 17.1], [2.6, 16.2], [6.4, 15.2, -6.2], [9.0, 12.2, -4.9], [9.5, 8.6, -2.9], [8.6, 5.4, -.9], [7.0, 4.6, 0], [4.8, 6.4, 0], [.6, 7.1, 0], [-1.9, 7.1, 0]], 'stairs', { go: true });
  p.jump([-3.9, 1.0, 6.1], 'foot', { high: .45, go: true, wind: false }).run([[-3.55, 5.6, 1.5]], 'foot', { speed: 2.4 });
  UP[stage.id](p); p.sync('view', [-.35, 0, 1]); DOWN[stage.id]?.(p); p.dive(HAY, 'leap').rise(HAY, down, 'hay'); p.moving = true; if (crate) { p.run([[CRATE.x - 1.6, 17.05]], 'way on', { go: true }); p.vault([CRATE.x, LOWER + CRATE.h, CRATE.z], [CRATE.x + 1.7, LOWER, 17.0], 'crates'); } p.run([[2.6, 16.3], [6.2, 16.6], [10.4, 15.6], [15.4, 12.6], [22, 10.4], [28, 10.8]], 'way on', { go: true }); p.stage = stage; return p.finish(true);
}

// the next place: in from the left, up to the sealed gate for a look, and on to the right
export function visit() { const P = { ground: (x, z) => land(x, z) }, p = new Plan(P, [36, LOWER, 12.2], [1, 0, .1]); p.moving = true; p.run([[44, 13.6], [54, 14], [61, 11], [65.6, 4], [66.4, -2.6]], 'road', { go: false }); p.sync('gate', [.1, 0, -1], 3.6); p.events = []; p.run([[70, 1.5], [74, 9], [82, 12.8], [96, 11]], 'way on', { go: true }); return p.finish(true); }
