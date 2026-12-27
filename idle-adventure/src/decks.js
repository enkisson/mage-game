// Man-made floors the hero can stand on: the pier, the roofs of the village, the post with the long rope. Scenery and route read the same numbers.
import { V, clamp, lerp } from './shapes.js';
import { land } from './land.js';
const { sin, cos, PI, abs, max, min, hypot } = Math;
// houses: x, z, turn, size. The first three stand along the road, their ridges in one line
export const HOUSE = { w: 2.6, d: 2.2, h: 1.9, over: .22, rise: .55, low: .25 }, HOUSES = [[19.3, -10.6, -PI / 2, 1.85], [19.5, -4.5, -PI / 2, 1.85], [19.2, 1.5, -PI / 2, 1.8], [25.2, -8.2, -.2, 1.8], [25.0, -2.2, .25, 1.85], [24.6, 3.8, -.1, 1.7], [30.6, -5.4, .2, 1.85], [30.4, .8, -.25, 1.7]], homes = [0, 3, 5, 7, 8];
export const PIER = { x: -7.05, z: -29.5, w: 8.9, d: 2.6, y: -7.88 };
// the post beside the camp gate: platform, ladder on the side towards the viewer, rope down to the first roof
export const POST = { x: 29.6, z: -30.4, yaw: -1.25, w: 1.7, h: 7 }, postBase = () => land(POST.x, POST.z) - .1, ROPE = () => { const [x, z] = HOUSES[0]; return { a: V(POST.x, postBase() + POST.h + 2.75, POST.z), b: V(x + .15, land(x, z) + 4.4 + 3.1, z - 2.6) }; };
const turned = (x, z, c) => { const dx = x - c.x, dz = z - c.z, q = cos(c.yaw), s = sin(c.yaw); return [dx * q - dz * s, dx * s + dz * q]; };
const roofs = HOUSES.map(([x, z, yaw, k]) => { const y = land(x, z) - .1, c = { x, z, yaw }, W = (HOUSE.w / 2 + HOUSE.over) * k, D = (HOUSE.d / 2 + HOUSE.over) * k; return { r: hypot(W, D), x, z, ridge: y + (HOUSE.h + HOUSE.rise) * k, y(px, pz) { const [u, v] = turned(px, pz, c); return abs(u) > W || abs(v) > D ? -99 : y + (HOUSE.h + lerp(HOUSE.rise, -HOUSE.low, abs(v) / D)) * k; } }; });
export const ridge = i => roofs[i].ridge;
// what is there: pier from the harbour on, roofs and rope post with the village
export const decksAt = tier => { const out = []; if (tier >= 5) out.push({ x: PIER.x, z: PIER.z, r: 5, y: (x, z) => abs(x - PIER.x) < PIER.w / 2 && abs(z - PIER.z) < PIER.d / 2 ? PIER.y : -99 }); if (tier >= 7) { out.push(...roofs.slice(0, 3)); const top = postBase() + POST.h + .16; out.push({ x: POST.x, z: POST.z, r: 1.6, y: (x, z) => { const [u, v] = turned(x, z, POST); return abs(u) < POST.w * .6 && abs(v) < POST.w * .6 ? top : -99; } }); }
  return (x, z, y) => { let g = -99; for (const d of out) if (abs(x - d.x) < d.r && abs(z - d.z) < d.r) { const h = d.y(x, z); if (h > g && h <= y) g = h; } return g; }; };
// the cranes that lift the stones: from which tier, place, resting direction, height and reach. The last one goes with the scaffolds
export const CRANES = [[2, .4, -1.4, 2.7, 9, 5], [5, 1.2, -4.6, 2.2, 13, 6], [10, 1.6, -5.6, 2.1, 19, 7]], CRANE_END = 19, craneAt = tier => tier >= CRANE_END ? null : CRANES.filter(c => c[0] <= tier).at(-1);
// where the end of its arm is when it points in direction a
export const tipOf = ([, x, z, , h, r], a, out = V()) => out.set(x + cos(a) * r * .97, h - .04, z - sin(a) * r * .97);
// a block to climb on: distance, direction and nearest point of its surface
export function block({ x, z, yaw = 0, w, d, y0, y1 }) {
  const c = { x, z, yaw }, f = (px, py, pz) => { const [u, v] = turned(px, pz, c), a = abs(u) - w / 2, b = abs(v) - d / 2, e = max(y0 - py, py - y1); return hypot(max(a, 0), max(b, 0), max(e, 0)) + min(max(a, b, e), 0); }, h = .01;
  const normal = (px, py, pz) => { const a = f(px + h, py, pz) - f(px - h, py, pz), b = f(px, py + h, pz) - f(px, py - h, pz), q = f(px, py, pz + h) - f(px, py, pz - h), l = hypot(a, b, q) || 1; return [a / l, b / l, q / l]; };
  return { f, normal, free: p => f(p.x, p.y, p.z), snap(p) { let [px, py, pz] = p.isVector3 ? [p.x, p.y, p.z] : p; for (let i = 0; i < 6; i++) { const e = f(px, py, pz); if (abs(e) < .003) break; const n = normal(px, py, pz); px -= n[0] * e; py -= n[1] * e; pz -= n[2] * e; } return [px, py, pz]; } };
}
// the ship that brings the hero: comes in from the left, lies at the end of the pier for a while and backs out again. t: seconds since the run began
export const SHIP = { s: 1.12, x0: -31, x1: -19.6, z: -29.45, in: 2.1, wait: 13, out: 12, stand: 4.35, deck: 1.39 };
export function shipAt(t, out = V()) { const S = SHIP, k = clamp(t / S.in), a = 1 - (1 - k) ** 1.7, b = clamp((t - S.wait) / S.out), c = b * b * (3 - 2 * b); return out.set(lerp(S.x0, S.x1, a) + (S.x0 - S.x1) * c, .12 + .07 * sin(t * 1.3), S.z); }
