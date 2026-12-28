// The island round the headland, as one height rule: the ground is drawn from it and the hero walks on it.
import { clamp, lerp, smooth, Shape, V } from './shapes.js';
import { STAIRS, onStairs, fbm, noise } from './sculpt.js';
export const SEA = -9.2, LOWER = -6.4;
// the road through the whole landscape: in from the left, past the hay cart to the foot of the stairs, along the coast and through the next place
export const TRAIL = [[-44, 11], [-24, 12.9], [-16, 15], [-11.6, 17.4], [-7.8, 18.1], [-4.2, 17.1], [2.6, 16.3], [6.2, 16.6], [10.4, 15.6], [15.4, 12.6], [22, 10.4], [30, 11], [42, 13.4], [54, 14], [66, 12], [80, 13], [96, 11], [124, 12]], NEXT = { x: 66, z: 3 };
export const FORT = { x: 27, z: -46, r: 12.5, y: -1.2 }, THEATRE = { x: 21.5, z: -19, r: 6.6, y: -2.2 }, ISLE = { x: -4.6, z: -51, r: 4.6, y: -4.6 };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const ROAD = [[9.4, 9], [13, 3], [13.6, -8], [13.8, -20], [20, -32]];
export const roadAt = (x, z) => { let d = 1e9; for (let i = 0; i < ROAD.length - 1; i++) d = Math.min(d, seg(x, z, ROAD[i], ROAD[i + 1])); return d; };
// a path up from the shore, and the trodden yard before the camp gate: x, z, height
const YARD = [[8.4, -34.6, -5.1], [17.6, -32, -1.5], [33.4, -31.6, -1.5]];
export const yardAt = (x, z) => { const [p, q] = [0, 1].map(i => { const a = YARD[i], b = YARD[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - (i ? 1.7 : .3), lerp(a[2], b[2], t)]; }); return [Math.min(p[0], q[0]), lerp(p[1], q[1], smooth(-3.2, 2.6, p[0] - q[0]))]; };
export const trailAt = (x, z) => { let d = 1e9; for (let i = 0; i < TRAIL.length - 1; i++) d = Math.min(d, seg(x, z, TRAIL[i], TRAIL[i + 1])); return d; };
export function shore(x, z) { // above 0 on land
  const n = fbm(x * .06, 3, z * .06, 3) * 8, e = (cx, cz, rx, rz, k) => (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)) * k; const all = Math.max(e(1, 8, 17, 15, 14), e(27, -44, 23, 25, 20), e(20, -10, 17, 25, 15), e(4, -26, 11, 15, 9), e(-28, 9, 21, 10, 10), e(32, 6, 26, 12, 11), e(67, -6, 27, 27, 18), e(104, 4, 26, 13, 12)) + n, camp = z > 14 ? Math.min((x + 14.4) * 1.6, (10.4 - x) * 1.6, (24.3 - z) * 2.2) : -9; return Math.max(all, camp); } // camp: level ground for the tents by the water
export const isle = (x, z) => (1 - Math.hypot((x - ISLE.x) / 8.5, (z - ISLE.z) / 9.5)) * 8 + fbm(x * .16, 7, z * .16, 3) * 4;
// stepped fields on the slope to the right: 0 at the road, one more for every wall
export const field = (x, z) => { const k = (x - 16 + noise(x * .07, 5, z * .07) * 2.6 + (z + 8) * .04) / 2.9; return clamp(k, 0, 4); };
const inFields = (x, z) => smooth(15.2, 17, x) * smooth(9, 5, z) * smooth(-25.5, -21, z);
export function land(x, z) {
  const o = isle(x, z), s = Math.max(shore(x, z), o), n = fbm(x * .16, 1, z * .16, 3); let y = SEA - 2.5 + smooth(-3, 4.5, s) * (LOWER - SEA + 2.5) + n * .5 * smooth(2, 8, s);
  y += smooth(4, 13, s) * smooth(4, -16, z) * 3.4; if (o > 0) y = lerp(y, ISLE.y, (1 - smooth(ISLE.r, ISLE.r + 3, Math.hypot(x - ISLE.x, z - ISLE.z))) * .95);
  const w = inFields(x, z) * smooth(1, 5, s); if (w > 0) { const k = field(x, z), i = Math.floor(k); y = lerp(y, -4.6 + (i + smooth(.5, .95, k - i)) * 1.35, w); } y = lerp(y, THEATRE.y, 1 - smooth(THEATRE.r, THEATRE.r + 2.5, Math.hypot(x - THEATRE.x, z - THEATRE.z)));
  if (x > 44) { y += 11 * (1 - smooth(4, 15, Math.hypot((x - 69) / 1.35, z + 21))) + 3.5 * (1 - smooth(2, 9, Math.hypot(x - 86, z + 8))); y = lerp(y, LOWER + .5, 1 - smooth(8, 11.5, Math.hypot(x - NEXT.x, z - NEXT.z + 1))); }
  const f = Math.hypot(x - FORT.x, z - FORT.z); y = lerp(y, FORT.y, 1 - smooth(FORT.r - 1, FORT.r + 5, f));
  const r = roadAt(x, z); if (r < 4) { const k = clamp((9 - z) / 38), h = lerp(-3.4, FORT.y, smooth(0, 1, k)); y = lerp(y, h, 1 - smooth(1.4, 4, r)); }
  if (x > 8 && x < 17 && z > 2 && z < 17) { const t = clamp((z - 5.2) / 7.6), d = Math.hypot(x - lerp(12.9, 11.6, t), Math.max(0, 5.2 - z, z - 12.8)); if (d < 3) y = lerp(y, lerp(-3.35, LOWER, smooth(0, 1, t)), 1 - smooth(1, 3, d)); }
  if (z < -24 && z > -39) { const [d, h] = yardAt(x, z); if (d < 4.2) y = lerp(y, h, 1 - smooth(1.1, 4.2, d)); }
  if (trailAt(x, z) < 5) y = lerp(y, LOWER, (1 - smooth(2.2, 5, trailAt(x, z))));
  if (z > 18.8 && z < 26) y -= 1.05 * smooth(18.9, 20.1, z) * smooth(-14, -12, x) * smooth(10, 8, x) * smooth(-11, -8, y); // the camp by the water lies one step lower, so that it doesn't hide the path
  const [d, h] = onStairs(x, z); if (d < 4) y = lerp(y, h - .06, 1 - smooth(1.5, 4, d)); return y;
}
// steps of the stairs: slabs along the way up, and the height of the one underfoot
export const STEPS = (() => { const out = []; let y = -99; for (let i = 0; i < STAIRS.length - 1; i++) { const a = STAIRS[i], b = STAIRS[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), rise = b[1] - a[1]; if (Math.abs(rise) / l < .12) continue; const n = Math.round(rise / .24); for (let k = 0; k < n; k++) { const t = (k + .5) / n; out.push({ x: lerp(a[0], b[0], t), z: lerp(a[2], b[2], t), y: a[1] + (k + 1) * rise / n, w: 2.3, d: l / n + .12, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }); } } return out; })();
export const stepAt = (x, z) => { let y = -99; for (const s of STEPS) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > 3) continue; const c = Math.cos(s.yaw), q = Math.sin(s.yaw), u = dx * c - dz * q, v = dx * q + dz * c; if (Math.abs(u) < s.w / 2 && Math.abs(v) < s.d / 2) y = Math.max(y, s.y); } return y; };
export function groundShape() {
  const g = new Shape(3), xs = [], zs = []; for (let x = -50; x <= 132; x += x > -18 && x < 30 ? .95 : x > 30 && x < 92 ? 1.5 : 2.4) xs.push(x); for (let z = -74; z <= 27; z += z > -32 ? .95 : 1.6) zs.push(z);
  const P = zs.map((z, j) => xs.map((x, i) => { const c = 1 - .75 * inFields(x, z), a = x + noise(i * 3.1, j * 1.7, 1) * .3 * c, b = z + noise(i * 1.3, j * 2.9, 5) * .3 * c; return V(a, land(a, b), b); }));
  const paint = (a, b, c) => { const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3; if (y < SEA - 1.8) return; let kind = 0; const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), w = noise(x * .35, 2, z * .35); let col = w > .15 ? '#7d8a3c' : w > -.25 ? '#8f9446' : '#a59a55';
    const q = field(x, z), F = Math.floor(q); if (inFields(x, z) > .6 && n.y > .9 && Math.hypot(x - THEATRE.x, z - THEATRE.z) > THEATRE.r + 1) { const strip = Math.floor((z + 40) / 4.4) + F * 2; col = [['#7f9440', '#8ba04a'], ['#d9b95a', '#cfab4c'], ['#93a04c', '#9caa55'], ['#a9764a', '#b38152'], ['#6f8a3c', '#7b9644']][((strip % 5) + 5) % 5][w > 0 ? 0 : 1]; } if (n.y < .8) { col = inFields(x, z) > .7 ? (w > 0 ? '#cdb78f' : '#bda67f') : w > 0 ? '#9a8a72' : '#857663'; kind = 2; } if (y < SEA + 1.3) { col = '#dcc795'; kind = 1; } if (Math.min(trailAt(x, z) - 1.25, Math.hypot(x - NEXT.x, z - NEXT.z + 1) - 7.5, roadAt(x, z) - 1.2, onStairs(x, z)[0] - 1.5) + w * .35 < 0) { col = w > 0 ? '#c9ac78' : '#bd9f6d'; kind = 1; } if (trailAt(x, z) < 1.35 + w * .3) { col = w > 0 ? '#e3c892' : '#d8bb84'; kind = 1; } if (Math.hypot(x - FORT.x, z - FORT.z) < FORT.r - .5 || Math.hypot(x - THEATRE.x, z - THEATRE.z) < THEATRE.r) { col = w > 0 ? '#b99868' : '#ab8a5e'; kind = 1; }
    (g.soil ??= []).push(kind); g.tri(a, b, c, col, 'leaf', clamp(.72 + .4 * smooth(SEA - 2, LOWER, y), .4, 1)); };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i]; if ((i + j) % 2) { paint(a, d, c); paint(a, c, b); } else { paint(a, d, b); paint(b, d, c); } }
  g.stepsAt = g.pos.length; for (const s of STEPS) g.box(s.w, .5, s.d, '#d6c6a4', 'stone', [s.x, s.y - .5, s.z], s.yaw, .05); return g;
}

// how far every point of the water is from land, as a picture for the sea (see look.js)
export function shoreMap(w = 288, h = 192, box = [-64, -96, 208, 140]) { const d = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = box[0] + (i + .5) / w * box[2], z = box[1] + (j + .5) / h * box[3]; d[j * w + i] = clamp(-Math.max(shore(x, z), isle(x, z)) * 1.1, -20, 60); } return { d, w, h, box }; }
