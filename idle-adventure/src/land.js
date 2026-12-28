// The island round the headland, as one height rule: the ground is drawn from it and the hero walks on it.
import { clamp, lerp, smooth, Shape, V } from './shapes.js';
import { STAIRS, FOOT, onStairs, fbm, noise } from './sculpt.js';
// the heights in here are counted from an older, flatter island; everything lies DROP lower, so that the statue stands on a mountain
const SEA0 = -9.2, LOWER0 = -6.4, DROP = LOWER0 - FOOT; export const SEA = SEA0 - DROP, LOWER = FOOT;
// the road through the whole landscape: in from the left, past the hay cart to the foot of the stairs, along the coast and through the next place
export const TRAIL = [[-44, 11], [-30, 13.4], [-20, 18.4], [-13.4, 23], [-9.6, 24], [-4.2, 23.4], [2.6, 23], [7, 22.6], [11, 20.8], [15.4, 17.2], [20.6, 13.6], [30, 11], [42, 13.4], [54, 14], [66, 12], [80, 13], [96, 11], [124, 12]], NEXT = { x: 66, z: 3 };
const ISLE = { x: -4.6, z: -51, r: 4.6, y: -4.6 };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const ROAD = [[16.2, 16], [16, 8], [15, 0], [14.4, -10], [14.6, -20], [11, -28]];
export const roadAt = (x, z) => { let d = 1e9; for (let i = 0; i < ROAD.length - 1; i++) d = Math.min(d, seg(x, z, ROAD[i], ROAD[i + 1])); return d; };
export const trailAt = (x, z) => { let d = 1e9; for (let i = 0; i < TRAIL.length - 1; i++) d = Math.min(d, seg(x, z, TRAIL[i], TRAIL[i + 1])); return d; };
export function shore(x, z) { // above 0 on land
  const n = fbm(x * .06, 3, z * .06, 3) * 8, e = (cx, cz, rx, rz, k) => (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)) * k; const all = Math.max(e(0, 10, 19, 19.5, 15), e(27, -44, 23, 25, 20), e(20, -10, 17, 25, 15), e(4, -26, 11, 15, 9), e(-28, 9, 21, 10, 10), e(32, 6, 26, 12, 11), e(67, -6, 27, 27, 18), e(104, 4, 26, 13, 12)) + n; return all; }
export const isle = (x, z) => (1 - Math.hypot((x - ISLE.x) / 8.5, (z - ISLE.z) / 9.5)) * 8 + fbm(x * .16, 7, z * .16, 3) * 4;
// stepped fields on the slope to the right: 0 at the road, one more for every wall
export const field = (x, z) => { const k = (x - 16 + noise(x * .07, 5, z * .07) * 2.6 + (z + 8) * .04) / 2.9; return clamp(k, 0, 4); };
const inFields = (x, z) => smooth(15.2, 17, x) * smooth(6, -5, z) * smooth(-25.5, -21, z);
export function land(x, z) {
  const o = isle(x, z), s = Math.max(shore(x, z), o), n = fbm(x * .16, 1, z * .16, 3); let y = SEA0 - 2.5 + smooth(-3, 4.5, s) * (LOWER0 - SEA0 + 2.5) + n * .5 * smooth(2, 8, s);
  y += smooth(4, 13, s) * smooth(4, -16, z) * 3.4; if (o > 0) y = lerp(y, ISLE.y, (1 - smooth(ISLE.r, ISLE.r + 3, Math.hypot(x - ISLE.x, z - ISLE.z))) * .95);
  const w = inFields(x, z) * smooth(1, 5, s); if (w > 0) { const k = field(x, z), i = Math.floor(k); y = lerp(y, -4.6 + (i + smooth(.5, .95, k - i)) * 1.35, w); } y += 7.5 * smooth(17, 3, Math.hypot((x - 27) / 1.25, z + 47)) + 3 * smooth(9, 1, Math.hypot(x - 10, z + 33)); /* wooded hills behind */
  if (x > 44) { y += 11 * (1 - smooth(4, 15, Math.hypot((x - 69) / 1.35, z + 21))) + 3.5 * (1 - smooth(2, 9, Math.hypot(x - 86, z + 8))); y = lerp(y, LOWER0 + .5, 1 - smooth(8, 11.5, Math.hypot(x - NEXT.x, z - NEXT.z + 1))); }
  if (trailAt(x, z) < 5) y = lerp(y, LOWER0, (1 - smooth(2.2, 5, trailAt(x, z))));
  { const q = Math.hypot(x / (x > 0 ? 13 : 15), (z - 4) / 19); if (q < 1.25) y = lerp(y, LOWER0, 1 - smooth(1, 1.25, q)); } // level ground round the foot of the mountain
  const r = roadAt(x, z); if (r < 4 && z < 14) { const h = lerp(LOWER0, -3.4, smooth(14, 3, z)) + 1.2 * smooth(-8, -24, z); y = lerp(y, h, 1 - smooth(1.4, 4, r)); }
  return y - DROP;
}
// steps of the stairs: slabs along the way up, and the height of the one underfoot
export const STEPS = STAIRS.flatMap(P => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), rise = b[1] - a[1]; if (Math.abs(rise) / l < .16) continue; const n = Math.round(rise / .24); for (let k = 0; k < n; k++) { const t = (k + .5) / n; out.push({ x: lerp(a[0], b[0], t), z: lerp(a[2], b[2], t), y: a[1] + (k + 1) * rise / n, w: 2.3, d: l / n + .12, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), i: k }); } } return out; });
export const stepAt = (x, z) => { let y = -99; for (const s of STEPS) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > 3) continue; const c = Math.cos(s.yaw), q = Math.sin(s.yaw), u = dx * c - dz * q, v = dx * q + dz * c; if (Math.abs(u) < s.w / 2 && Math.abs(v) < s.d / 2) y = Math.max(y, s.y); } return y; };
export function groundShape() {
  const g = new Shape(3), xs = [], zs = []; for (let x = -50; x <= 132; x += x > -18 && x < 30 ? .95 : x > 30 && x < 92 ? 1.5 : 2.4) xs.push(x); for (let z = -74; z <= 31; z += z > -32 ? .95 : 1.6) zs.push(z);
  const P = zs.map((z, j) => xs.map((x, i) => { const c = 1 - .75 * inFields(x, z), a = x + noise(i * 3.1, j * 1.7, 1) * .3 * c, b = z + noise(i * 1.3, j * 2.9, 5) * .3 * c; return V(a, land(a, b), b); }));
  const paint = (a, b, c) => { const x = (a.x + b.x + c.x) / 3, y = (a.y + b.y + c.y) / 3, z = (a.z + b.z + c.z) / 3; if (y < SEA - 1.8) return; let kind = 0; const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), w = noise(x * .35, 2, z * .35); let col = w > .15 ? '#7d8a3c' : w > -.25 ? '#8f9446' : '#a59a55';
    const q = field(x, z), F = Math.floor(q); if (inFields(x, z) > .6 && n.y > .9) { const strip = Math.floor((z + 40) / 4.4) + F * 2; col = [['#7f9440', '#8ba04a'], ['#d9b95a', '#cfab4c'], ['#93a04c', '#9caa55'], ['#a9764a', '#b38152'], ['#6f8a3c', '#7b9644']][((strip % 5) + 5) % 5][w > 0 ? 0 : 1]; } if (n.y < .8) { col = inFields(x, z) > .7 ? (w > 0 ? '#cdb78f' : '#bda67f') : w > 0 ? '#9a8a72' : '#857663'; kind = 2; } if (y < SEA + 1.3) { col = '#dcc795'; kind = 1; } if (Math.min(trailAt(x, z) - 1.25, Math.hypot(x - NEXT.x, z - NEXT.z + 1) - 7.5, roadAt(x, z) - 1.2, onStairs(x, z)[0] - 1.5) + w * .35 < 0) { col = w > 0 ? '#c9ac78' : '#bd9f6d'; kind = 1; } if (trailAt(x, z) < 1.35 + w * .3) { col = w > 0 ? '#e3c892' : '#d8bb84'; kind = 1; }
    (g.soil ??= []).push(kind); g.tri(a, b, c, col, 'leaf', clamp(.72 + .4 * smooth(SEA - 2, LOWER, y), .4, 1)); };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i]; if ((i + j) % 2) { paint(a, d, c); paint(a, c, b); } else { paint(a, d, b); paint(b, d, c); } }
  g.stepsAt = g.pos.length; for (const s of STEPS) g.box(s.w, .5, s.d, '#d6c6a4', 'stone', [s.x, s.y - .5, s.z], s.yaw, .05); return g;
}

// how far every point of the water is from land, as a picture for the sea (see look.js)
export function shoreMap(w = 288, h = 192, box = [-64, -96, 208, 140]) { const d = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = box[0] + (i + .5) / w * box[2], z = box[1] + (j + .5) / h * box[3]; d[j * w + i] = clamp(-Math.max(shore(x, z), isle(x, z)) * 1.1, -20, 60); } return { d, w, h, box }; }
