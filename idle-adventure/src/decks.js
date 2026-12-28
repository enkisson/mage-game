// Man-made things that both the scenery and the hero's route have to know: houses, cranes, blocks to climb on.
import { V, clamp, lerp } from './shapes.js';
import { LADDER } from './sculpt.js';
const { sin, cos, PI, abs, max, min, hypot } = Math;
// houses: x, z, turn, size. The first three stand along the road, their ridges in one line
export const HOUSE = { w: 2.6, d: 2.2, h: 1.9, over: .22, rise: .55, low: .25 }, HOUSES = [[19.3, -10.6, -PI / 2, 1.85], [19.5, -4.5, -PI / 2, 1.85], [19.2, 1.5, -PI / 2, 1.8], [25.2, -8.2, -.2, 1.8], [25.0, -2.2, .25, 1.85], [24.6, 3.8, -.1, 1.7], [30.6, -5.4, .2, 1.85], [30.4, .8, -.25, 1.7]], homes = [0, 3, 5, 7, 8];
const turned = (x, z, c) => { const dx = x - c.x, dz = z - c.z, q = cos(c.yaw), s = sin(c.yaw); return [dx * q - dz * s, dx * s + dz * q]; };
// the cranes that lift the stones: from which tier, place, resting direction, height and reach. The last one goes with the scaffolds
export const CRANES = [[2, .4, -1.4, 2.7, 9, 5], [5, 1.2, -4.6, 2.2, 13, 6], [10, 1.6, -5.6, 2.1, 19, 7]], CRANE_END = 19, craneAt = tier => tier >= CRANE_END ? null : CRANES.filter(c => c[0] <= tier).at(-1);
// where the end of its arm is when it points in direction a
export const tipOf = ([, x, z, , h, r], a, out = V()) => out.set(x + cos(a) * r * .97, h - .04, z - sin(a) * r * .97);
// the ladder in front of the rock: hands and feet find its rungs, the body also minds the stone
export const RUNG = .38, OUT = .34; // between two rungs, and from the rock
export const ladder = place => { const { x, z, n: [p, q], y0, y1 } = LADDER, l = hypot(p, q), a = p / l, b = q / l, uv = (px, pz) => [(px - x) * b - (pz - z) * a, (px - x) * a + (pz - z) * b], at = (px, py, pz) => { const u = clamp(uv(px, pz)[0], -.3, .3); return [x + u * b + a * OUT, clamp(py, y0, y1 + .06), z - u * a + b * OUT]; };
  return { snap: p => at(...(p.isVector3 ? [p.x, p.y, p.z] : p)), normal: (px, py, pz) => py < y1 + .1 && abs(uv(px, pz)[0]) < 1.2 && uv(px, pz)[1] > 0 ? [a, 0, b] : place.normal(px, py, pz), free: p => { const [u, v] = uv(p.x, p.z), d = place.f(p.x, p.y, p.z); return abs(u) < .5 && p.y < y1 ? min(d, v - OUT) : d; }, rail: i => { const u = i ? .64 : -.64; return V(x + u * b + a * OUT, y1 + .78, z - u * a + b * OUT); }, rung: p => { p.y = y0 + max(1, min(Math.round((y1 - y0) / RUNG) - 2, Math.round((p.y - y0) / RUNG))) * RUNG; return p; } }; };
// a block to climb on: distance, direction and nearest point of its surface
export function block({ x, z, yaw = 0, w, d, y0, y1 }) {
  const c = { x, z, yaw }, f = (px, py, pz) => { const [u, v] = turned(px, pz, c), a = abs(u) - w / 2, b = abs(v) - d / 2, e = max(y0 - py, py - y1); return hypot(max(a, 0), max(b, 0), max(e, 0)) + min(max(a, b, e), 0); }, h = .01;
  const normal = (px, py, pz) => { const a = f(px + h, py, pz) - f(px - h, py, pz), b = f(px, py + h, pz) - f(px, py - h, pz), q = f(px, py, pz + h) - f(px, py, pz - h), l = hypot(a, b, q) || 1; return [a / l, b / l, q / l]; };
  return { f, normal, free: p => f(p.x, p.y, p.z), snap(p) { let [px, py, pz] = p.isVector3 ? [p.x, p.y, p.z] : p; for (let i = 0; i < 6; i++) { const e = f(px, py, pz); if (abs(e) < .003) break; const n = normal(px, py, pz); px -= n[0] * e; py -= n[1] * e; pz -= n[2] * e; } return [px, py, pz]; } };
}
