// The island round the headland, as one height rule: the ground is drawn from it and the hero walks on it.
import { clamp, lerp, smooth, Shape, V } from './shapes.js';
import { STAIRS, onStairs, fbm, noise } from './sculpt.js';
export const SEA = -9.2, LOWER = -6.4;
export const TRAIL = [[-8.5, 16.2], [-4, 17.4], [2.6, 16.2]]; // from the hay cart back to the foot of the stairs
export const FORT = { x: 20, z: -40, r: 13, y: -1.5 };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const ROAD = [[9.4, 9], [13.5, 3], [15, -8], [15, -20], [19, -28]];
export const roadAt = (x, z) => { let d = 1e9; for (let i = 0; i < ROAD.length - 1; i++) d = Math.min(d, seg(x, z, ROAD[i], ROAD[i + 1])); return d; };
export const trailAt = (x, z) => Math.min(seg(x, z, TRAIL[0], TRAIL[1]), seg(x, z, TRAIL[1], TRAIL[2]));
export function shore(x, z) { // above 0 on land
  const n = fbm(x * .06, 3, z * .06, 3) * 8, a = 1 - Math.hypot((x - 1) / 17, (z - 8) / 15), b = 1 - Math.hypot((x - 20) / 21, (z + 34) / 27), c = 1 - Math.hypot((x - 14) / 9, (z + 7) / 20); return Math.max(a * 14, b * 20, c * 9) + n; }
export function land(x, z) {
  const s = shore(x, z), n = fbm(x * .16, 1, z * .16, 3); let y = SEA - 2.5 + smooth(-3, 4.5, s) * (LOWER - SEA + 2.5) + n * .5 * smooth(2, 8, s);
  y += smooth(4, 13, s) * smooth(4, -16, z) * 3.4; const f = Math.hypot(x - FORT.x, z - FORT.z); y = lerp(y, FORT.y, 1 - smooth(FORT.r - 1, FORT.r + 5, f));
  const r = roadAt(x, z); if (r < 4) { const k = clamp((9 - z) / 38), h = lerp(-3.4, FORT.y, smooth(0, 1, k)); y = lerp(y, h, 1 - smooth(1.4, 4, r)); }
  if (trailAt(x, z) < 5) y = lerp(y, LOWER, (1 - smooth(2.2, 5, trailAt(x, z))));
  const [d, h] = onStairs(x, z); if (d < 4) y = lerp(y, h - .06, 1 - smooth(1.5, 4, d)); return y;
}
// steps of the stairs: slabs along the way up, and the height of the one underfoot
export const STEPS = (() => { const out = []; let y = -99; for (let i = 0; i < STAIRS.length - 1; i++) { const a = STAIRS[i], b = STAIRS[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), rise = b[1] - a[1]; if (Math.abs(rise) / l < .12) continue; const n = Math.round(rise / .24); for (let k = 0; k < n; k++) { const t = (k + .5) / n; out.push({ x: lerp(a[0], b[0], t), z: lerp(a[2], b[2], t), y: a[1] + (k + 1) * rise / n, w: 2.3, d: l / n + .12, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }); } } return out; })();
export const stepAt = (x, z) => { let y = -99; for (const s of STEPS) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > 3) continue; const c = Math.cos(s.yaw), q = Math.sin(s.yaw), u = dx * c - dz * q, v = dx * q + dz * c; if (Math.abs(u) < s.w / 2 && Math.abs(v) < s.d / 2) y = Math.max(y, s.y); } return y; };
export function groundShape() {
  const g = new Shape(3), xs = [], zs = []; for (let x = -26; x <= 50; x += x > -14 && x < 20 ? 1.05 : 2.1) xs.push(x); for (let z = -66; z <= 27; z += z > -6 ? 1.05 : 2.1) zs.push(z);
  const P = zs.map((z, j) => xs.map((x, i) => { const a = x + (noise(i * 3.1, j * 1.7, 1) * .3), b = z + (noise(i * 1.3, j * 2.9, 5) * .3); return V(a, land(a, b), b); }));
  const paint = (a, b, c) => { const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3; if (y < SEA - 1.8) return; const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), w = noise(x * .35, 2, z * .35); let col = w > .15 ? '#7d8a3c' : w > -.25 ? '#8f9446' : '#a59a55';
    if (n.y < .8) col = w > 0 ? '#9a8a72' : '#857663'; if (y < SEA + 1.3) col = '#dcc795'; if (Math.min(trailAt(x, z) - 1.3, roadAt(x, z) - 1.2, onStairs(x, z)[0] - 1.5) + w * .5 < 0) col = w > 0 ? '#c9ac78' : '#bd9f6d'; if (Math.hypot(x - FORT.x, z - FORT.z) < FORT.r - .5) col = w > 0 ? '#b99868' : '#ab8a5e';
    g.tri(a, b, c, col, 'leaf', clamp(.72 + .4 * smooth(SEA - 2, LOWER, y), .4, 1)); };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i]; if ((i + j) % 2) { paint(a, d, c); paint(a, c, b); } else { paint(a, d, b); paint(b, d, c); } }
  for (const s of STEPS) g.box(s.w, .5, s.d, '#d6c6a4', 'stone', [s.x, s.y - .5, s.z], s.yaw, .05); return g;
}
