// What the late purchases build on the mountain, one piece at a time and from the bottom up: marble steps, paved ledges, gates round the caves, a ladder of bronze, kerbs with gold.
// All pieces lie in one model in the order in which they come, so that showing more of them costs nothing. The newest ones drop into their place.
import * as THREE from 'three';
import { Shape, V, clamp, lerp } from './shapes.js';
import { CAVES, LADDER, PATHS } from './sculpt.js';
import { STEPS } from './land.js';
import { PAINT } from './things.js';
import { steps } from './economy.js';
import { U } from './look.js';
const WHITE = '#fbf5e6', BLUE = '#bccbdc', GOLD = PAINT.GOLD, BRONZE = '#d99a45', { cos, sin, hypot, atan2 } = Math;
export const FROM = 21, MARBLE = 26, KERB = 28; // the bars in which the first and the second part are built

// points along a way, every `gap`
const along = (p, gap) => { const L = p.slice(1).map((q, i) => hypot(q[0] - p[i][0], q[1] - p[i][1])), all = L.reduce((a, b) => a + b), n = Math.round(all / gap); return Array.from({ length: n }, (_, k) => { let d = (k + .5) / n * all, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const a = p[i], b = p[i + 1], t = d / L[i]; return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), yaw: atan2(b[0] - a[0], b[1] - a[1]), d: all / n }; }); };

export function pieces() {
  const s = new Shape(77), ends = [], at = [], one = (p, fn) => { fn(); ends.push(s.pos.length / 3); at.push(V(...p)); }, parts = {};
  const flight = list => list.forEach((q, i) => one([q.x, q.y, q.z], () => { s.box(q.w + .04, .16, q.d, i % 2 ? WHITE : '#e6e2da', 'marble', [q.x, q.y - .145, q.z], q.yaw, .03); }));
  const floor = i => { const { y, p } = PATHS[i]; along(p, .98).forEach((q, k) => { for (const j of [-1, 0, 1]) { const x = q.x + cos(q.yaw) * j * .9, z = q.z - sin(q.yaw) * j * .9; one([x, y, z], () => s.box(.88, .3, q.d - .02, (k + j) % 2 ? WHITE : BLUE, 'marble', [x, y - .284 + (k % 2) * .006, z], q.yaw, .02)); } }); };
  const gate = i => { const c = CAVES[i], x0 = c.p[1][0], z = c.z, y = c.y, w = c.w + .16, n = 5, top = y + c.h - .02, h = c.h / n; for (let k = 0; k < n; k++) for (const u of [-1, 1]) one([x0 + u * w, y + k * h, z + .3], () => { s.box(k ? .46 : .58, h - .03, k ? .5 : .58, k % 2 ? '#e9e3d6' : WHITE, 'marble', [x0 + u * w, y + k * h, z], 0, .04); });
    for (const u of [-1, 0, 1]) one([x0 + u * w, top, z + .3], () => s.box((w * 2 + .95) / 3 - .02, .42, .7, u ? WHITE : '#e9e3d6', 'marble', [x0 + u * (w * 2 + .95) / 3, top, z], 0, .04));
    one([x0, top + .5, z + .3], () => { const a = w + .72, q = top + .42; for (const f of [1, -1]) { const P = [V(x0 - a, q, z + f * .36), V(x0 + a, q, z + f * .36), V(x0, q + .82, z + f * .36)]; f > 0 ? s.tri(...P, '#dfe4ea', 'marble') : s.tri(P[1], P[0], P[2], '#dfe4ea', 'marble'); } for (const u of [-1, 1]) s.bar([x0 + u * (a + .1), q + .02, z], [x0, q + .92, z], .86, WHITE, 'marble', .15); });
    one([x0, top + .8, z + .5], () => { s.turned([[-.04, .3], [.05, .26], [.07, .02]].map(([h0, r]) => [h0, r]), 12, GOLD, 'gold', {}); }); };
  const ladder = () => { const { x, z, n: [p, q], y0, y1 } = LADDER, l = hypot(p, q), a = p / l, b = q / l, O = .34, P = (u, y) => [x + u * b + a * O, y, z - u * a + b * O], n = Math.round((y1 - y0) / .38); for (let i = 1; i < n - 1; i++) one(P(0, y0 + i * .38), () => s.bar(P(-.7, y0 + i * .38), P(.7, y0 + i * .38), .1, i % 3 ? '#e8b862' : BRONZE, 'bronze')); const H = y1 + 1.15 - y0 + .1; for (let k = 0; k < 4; k++) for (const u of [-.64, .64]) one(P(u, y0 - .1 + H * (k + .5) / 4), () => { s.bar(P(u, y0 - .1 + H * k / 4), P(u, y0 - .1 + H * (k + 1) / 4 + .01), .15, BRONZE, 'bronze'); if (k === 3) s.ball(.15, GOLD, 'gold', P(u, y1 + 1.22)); }); };
  // the medallion in the gable has to face the viewer
  const turned = s.turned.bind(s); s.turned = (prof, sides, c, f, o) => { if (prof.length === 3 && prof[0][0] === -.04) { const i = parts.g = (parts.g ?? -1) + 1, C = CAVES[i], y = C.y + C.h + .72; return s.at([C.p[1][0], y, C.z + .44], [Math.PI / 2, 0, 0], () => turned(prof, sides, c, f, o)); } return turned(prof, sides, c, f, o); };
  const first = STEPS.findIndex((q, i) => i && q.y > -6); flight(STEPS.slice(0, first)); floor(0); gate(0); ladder(); floor(1); gate(1); flight(STEPS.slice(first)); parts.marble = ends.length;
  // kerbs on the outer edge of the ledges, each stone first in marble and then with its cap of gold
  for (const i of [0, 1]) { const { y, p } = PATHS[i], open = i ? q => q.x > -5.2 && q.x < 7.2 : q => q.x < 2.4 && q.x > -6.2; along(p, .8).filter(open).forEach((q, k) => { let u = 1.58; const f = [cos(q.yaw), -sin(q.yaw)], out = f[1] > 0 ? 1 : -1, x = q.x + f[0] * u * out, z = q.z + f[1] * u * out; one([x, y + .2, z], () => s.box(.3, .62, q.d + .02, k % 2 ? WHITE : '#e9e3d6', 'marble', [x, y - .34, z], q.yaw, .04)); one([x, y + .4, z], () => k % 4 ? s.box(.34, .07, q.d + .02, GOLD, 'gold', [x, y + .27, z], q.yaw) : (s.box(.42, .3, .42, WHITE, 'marble', [x, y + .26, z], q.yaw, .04), s.ball(.2, GOLD, 'gold', [x, y + .7, z]))); }); }
  return { geometry: s.geometry(), ends, at, marble: parts.marble };
}

export class Works {
  constructor(world) {
    this.w = world; const P = this.P = pieces(), one = () => { const m = world.add(P.geometry, world.M.prop); m.geometry.setDrawRange(0, 0); m.visible = false; return m; }; this.done = one(); const g = new THREE.BufferGeometry(); for (const k in P.geometry.attributes) g.setAttribute(k, P.geometry.attributes[k]); this.fresh = world.add(g, world.M.prop); this.fresh.frustumCulled = false; this.fresh.visible = false; this.a = this.b = 0; this.t = 1; world.regions.works = this.done;
  }
  // how many pieces stand at this point of the bar
  count(tier, n) { const { ends, marble } = this.P, part = (a, b) => clamp((tier - a + (tier < 30 ? n / steps(tier) : 0)) / (b - a)); return Math.round(part(FROM, MARBLE) * marble) + Math.round(part(MARBLE, KERB) * (ends.length - marble)); }
  // in the last two bars the lightning runs down through the rock, from the statue to the foot of the mountain
  set(tier, n, now) { this.low = tier < KERB ? 40 : tier >= 30 ? -30 : lerp(-.4, -14.5, clamp((tier - KERB + n / steps(tier)) / 2)); if (now || U.rockY.value > 30) U.rockY.value = this.low < 30 && !now ? 1 : this.low; const c = this.count(tier, n); if (now || c < this.b) { this.a = this.b = c; this.t = 1; } else if (c > this.b) { this.a = this.b; this.b = c; this.t = 0; } this.draw(); }
  draw() { const E = this.P.ends, v = i => i ? E[i - 1] : 0; this.done.visible = this.a > 0; if (this.a !== this.drawn) { this.drawn = this.a; this.done.geometry.setDrawRange(0, v(this.a)); this.done.geometry.boundsTree = undefined; } const f = this.fresh; f.visible = this.b > this.a; if (f.visible) { f.geometry.setDrawRange(v(this.a), v(this.b) - v(this.a)); f.position.y = 1.5 * (1 - this.t * this.t); } }
  update(dt) { const y = U.rockY; if (y.value !== this.low) y.value = this.low > 30 || Math.abs(y.value - this.low) < .01 ? this.low : y.value + (this.low - y.value) * Math.min(1, dt * 3); if (this.b === this.a) return; this.t = Math.min(1, this.t + dt / .22); if (this.t >= 1) { const w = this.w; for (let i = this.a, k = 0; i < this.b && k < 4; i++, k++) { const p = this.P.at[i]; w.fx.hit(p.clone().add(V(0, .25, .3)), .7, 5); if (k < 2) w.puff(p, .8); } this.a = this.b; } this.draw(); }
}
