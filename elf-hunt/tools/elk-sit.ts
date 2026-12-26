// The second sculpture: what the hindquarters look like when it sits with one hind leg broken. Baked as offsets on the standing skin.
// npx vite-node tools/elk-sit.ts [preview folder]
import { writeFileSync } from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { zlibSync } from 'three/addons/libs/fflate.module.js';
import { World, height } from '../src/world';
import { Beast } from '../src/beast';
import { elkGeometry } from '../src/elk-skin';
import { BONES, BONE_INDEX, BoneName, J, mirror } from '../src/elk-rig';
const g = elkGeometry(false), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, F = g.attributes.flow, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, EX = g.attributes.ext, I = g.index!, n = P.count;
const out = process.argv[2];
const t = new Vector3(), s = new Vector3();

/** The animal sitting, `leg` broken, in its own frame: +z ahead, +x its left, y above the ground under it. */
export function seated(leg: number) {
  const b = new Beast(new World()); for (let k = 0; k < 660; k++) b.update(1 / 60, false);
  b.strike(b.legs[leg]); b.strike(b.legs[leg]); for (let k = 0; k < 180; k++) b.update(1 / 60, false);
  const yaw = (b as unknown as { yaw: number }).yaw, home = new Matrix4().makeRotationY(-yaw).multiply(new Matrix4().makeTranslation(-b.pos.x, -height(b.pos.x, b.pos.z), -b.pos.z));
  return b.bones.map((m) => new Matrix4().multiplyMatrices(home, m));
}
export const blend = (B: Matrix4[], v: number, o: Matrix4) => { o.elements.fill(0); for (let j = 0; j < 4; j++) { const w = SW.getComponent(v, j); if (w) { const e = B[SI.getComponent(v, j)].elements; for (let k = 0; k < 16; k++) o.elements[k] += e[k] * w; } } return o; };

/** A plain clay picture, two sides, written as a PPM. */
function picture(name: string, X: Float32Array) {
  const W = 1000, H = 640, views: [Vector3, Vector3][] = [[new Vector3(13, 4, 3), new Vector3(0, 3.4, -3)], [new Vector3(9, 4.5, -11), new Vector3(0, 3.4, -3)]], img = Buffer.alloc(W * 2 * H * 3, 205);
  views.forEach(([eye, at], vi) => {
    const z = eye.clone().sub(at).normalize(), x = new Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), foc = H / 2 / Math.tan(0.36), dep = new Float32Array(W * H).fill(1e9), Q = new Float32Array(n * 3), light = new Vector3(0.5, 0.75, 0.3).normalize();
    for (let i = 0; i < n; i++) { s.set(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]).sub(eye); const d = -s.dot(z); Q[i * 3] = W / 2 + (s.dot(x) / d) * foc; Q[i * 3 + 1] = H / 2 - (s.dot(y) / d) * foc; Q[i * 3 + 2] = d; }
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (let f = 0; f < I.count; f += 3) {
      const [i, j, k] = [I.getX(f), I.getX(f + 1), I.getX(f + 2)], ax = Q[i * 3], ay = Q[i * 3 + 1], bx = Q[j * 3], by = Q[j * 3 + 1], cx = Q[k * 3], cy = Q[k * 3 + 1], ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (ar >= 0 || Q[i * 3 + 2] < 1 || Q[j * 3 + 2] < 1 || Q[k * 3 + 2] < 1) continue;
      a.fromArray(X, i * 3); b.fromArray(X, j * 3).sub(a); c.fromArray(X, k * 3).sub(a); b.cross(c).normalize(); const lit = 0.28 + 0.72 * Math.max(0, b.dot(light)) + 0.15 * Math.max(0, -b.dot(light)), tone = F.getW(i) < 0 ? 0.9 : 1;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        const u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / ar, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / ar, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
        const d = u * Q[i * 3 + 2] + v * Q[j * 3 + 2] + w * Q[k * 3 + 2], o = py * W + px; if (d >= dep[o]) continue; dep[o] = d;
        const q = (py * W * 2 + px + vi * W) * 3; for (let h = 0; h < 3; h++) img[q + h] = Math.min(255, 215 * lit * tone * (0.75 + 0.25 * Math.pow(C.getComponent(i, h), 0.45)));
      }
    }
  });
  writeFileSync(`${out}/${name}.ppm`, Buffer.concat([Buffer.from(`P6\n${W * 2} ${H}\n255\n`), img]));
}

// neighbours, over points that lie on one another
const same = new Int32Array(n), first = new Map<string, number>(); for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 2000)},${Math.round(P.getY(i) * 2000)},${Math.round(P.getZ(i) * 2000)}`; if (!first.has(k)) first.set(k, i); same[i] = first.get(k)!; }
const near: Set<number>[] = Array.from({ length: n }, () => new Set()); for (let f = 0; f < I.count; f += 3) { const q = [0, 1, 2].map((k) => same[I.getX(f + k)]); for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) { near[q[u]].add(q[v]); near[q[v]].add(q[u]); } }
const ring = near.map((q) => Int32Array.from(q)), sm = (a: number, b: number, v: number) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
function soften(X: Float32Array, m: Float32Array, times: number, by = 0.55) {
  const Y = new Float32Array(X), list: number[] = []; for (let i = 0; i < n; i++) if (same[i] === i && m[i] > 0 && ring[i].length > 2) list.push(i);
  for (let k = 0; k < times; k++) { for (const i of list) { let x = 0, y = 0, z = 0; const q = ring[i]; for (const j of q) { x += X[j * 3]; y += X[j * 3 + 1]; z += X[j * 3 + 2]; } const w = by * m[i]; Y[i * 3] = X[i * 3] + (x / q.length - X[i * 3]) * w; Y[i * 3 + 1] = X[i * 3 + 1] + (y / q.length - X[i * 3 + 1]) * w; Y[i * 3 + 2] = X[i * 3 + 2] + (z / q.length - X[i * 3 + 2]) * w; } for (const i of list) { X[i * 3] = Y[i * 3]; X[i * 3 + 1] = Y[i * 3 + 1]; X[i * 3 + 2] = Y[i * 3 + 2]; } }
}
const share = (i: number, names: RegExp) => { let w = 0; for (let j = 0; j < 4; j++) if (names.test(BONES[SI.getComponent(i, j)])) w += SW.getComponent(i, j); return w; };

type Lobe = [Vector3, number, Vector3, number, number]; // from, girth, to, girth, how softly it runs into the rest
const M = new Matrix4(), d = new Vector3(), e = new Vector3();
const lobe = (p: Vector3, l: Lobe) => { e.subVectors(l[2], l[0]); const u = Math.max(0, Math.min(1, d.subVectors(p, l[0]).dot(e) / e.lengthSq())); return d.copy(l[0]).addScaledVector(e, u).distanceTo(p) - (l[1] + (l[3] - l[1]) * u); };
const flesh = (p: Vector3, L: Lobe[]) => { let v = 9; for (const l of L) { const q = lobe(p, l), k = l[4], h = Math.max(0, k - Math.abs(v - q)) / k; v = Math.min(v, q) - h * h * k * 0.25; } return v; };
const kept: { i: number; d: number[]; q: number[] }[][] = [];
for (const leg of [2, 3]) {
  const B = seated(leg), X = new Float32Array(n * 3), at = (b: string, p: Vector3) => p.clone().applyMatrix4(B[BONE_INDEX[b as BoneName]]);
  for (let i = 0; i < n; i++) { t.fromBufferAttribute(P, i).applyMatrix4(blend(B, i, M)); t.toArray(X, i * 3); }
  if (out) picture('was' + leg, X);
  const lobes: Lobe[] = [], f = (v: Vector3) => v.toArray().map((q) => q.toFixed(2)).join(' ');
  for (const sd of [1, -1]) {
    const L = sd > 0 ? 'L' : 'R', H = at('pelvis', mirror(J.hip, sd)), T = at('tib' + L, mirror(J.stifle, sd)), K = at('met' + L, mirror(J.hock, sd)), G = at('met' + L, mirror(J.fetH, sd)), v = (x: number, y: number, z: number) => new Vector3(x * sd, y, z), tail = at('tail', J.tail); if (out) console.log(leg, L, 'hip', f(H), '| stifle', f(T), '| hock', f(K), '| fetlock', f(G), '| hoof', f(at('hoofH' + L, mirror(J.hoofH, sd))));
    const seat = tail.clone().lerp(H, 0.4).add(v(0.35, 0, 0)).setY(1.0);
    lobes.push(
      [H.clone().add(v(-0.45, 0.55, 0.1)), 1.25, seat, 1.05, 0.6], // the croup, resting on the ground
      [H.clone().add(v(0.1, 0.1, 0.1)), 1.15, T.clone().add(v(-0.12, -0.05, -0.12)), 0.66, 0.4], // the thigh
      [seat.clone().add(v(0.45, 0.05, 0.2)), 0.85, T.clone().lerp(K, 0.35).add(v(-0.25, 0, -0.35)), 0.6, 0.35], // hamstrings, behind and below it
      [T.clone().add(v(0, -0.05, -0.04)), 0.6, T.clone().lerp(K, 0.42).add(v(0, 0, -0.16)), 0.58, 0.4], // the kneecap and the calf
      [T.clone().lerp(K, 0.42).add(v(0, 0, -0.16)), 0.58, K.clone().add(v(0, 0.14, -0.05)), 0.34, 0.25],
      [K.clone().add(v(0, 0.12, -0.16)), 0.3, K.clone().lerp(G, 0.35), 0.33, 0.25], // the point of the hock
    );
  }
  const m = new Float32Array(n), stay = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const y = P.getY(i), z = P.getZ(i), limb = share(i, /^(fem|tib)/), foot = share(i, /^met/) * sm(3.9, 4.9, y), rump = share(i, /^pelvis/) * sm(-2.4, -3.4, z) + share(i, /^loin/) * sm(-1.25, -2.0, z) * sm(8.6, 7.6, y);
    m[i] = F.getW(i) < 0 ? 0 : Math.min(1, (limb + foot + rump) * 1.3) * (1 - share(i, /^tail/)); stay[i] = m[i];
  }
  { const w = new Float32Array(m); for (let k = 0; k < 14; k++) { const o = new Float32Array(w); for (let i = 0; i < n; i++) if (same[i] === i && F.getW(i) >= 0 && ring[i].length) { let a = 0; for (const j of ring[i]) a += o[j]; w[i] = Math.max(stay[i] > 0.95 ? 1 : 0, (o[i] + a / ring[i].length) / 2); } } for (let i = 0; i < n; i++) m[i] = P.getY(i) < 3.9 || share(i, /^tail/) > 0.5 ? 0 : w[same[i]]; }
  // the fine carving of the standing hide is lifted off, and laid back on at the end
  const R0 = Float32Array.from(P.array), R1 = new Float32Array(R0); soften(R1, m, 45);
  soften(X, m, 70);
  const q = new Vector3(), gr = new Vector3(), h = 0.03;
  for (let k = 0; k < 60; k++) {
    for (let i = 0; i < n; i++) if (same[i] === i && m[i] > 0.02) {
      q.fromArray(X, i * 3); const v = flesh(q, lobes); if (v < -0.9) continue;
      gr.set(flesh(t.copy(q).setX(q.x + h), lobes) - v, flesh(t.copy(q).setY(q.y + h), lobes) - v, flesh(t.copy(q).setZ(q.z + h), lobes) - v); const l = gr.length() || 1;
      const step = Math.max(-0.25, Math.min(0.25, v)) * m[i] * 0.7 * sm(-0.9, -0.5, v); q.addScaledVector(gr, -step / l); if (q.y < 0.03) q.y = 0.03; q.toArray(X, i * 3);
    }
    soften(X, m, k < 45 ? 4 : 1, 0.5);
  }
  for (let i = 0; i < n; i++) if (m[i] > 0 && same[i] === i) { blend(B, i, M); const E = M.elements, fine = 0.3 + 0.6 * Math.min(1, EX.getX(i) * 1.5), dx = (R0[i * 3] - R1[i * 3]) * fine, dy = (R0[i * 3 + 1] - R1[i * 3 + 1]) * fine, dz = (R0[i * 3 + 2] - R1[i * 3 + 2]) * fine; X[i * 3] += E[0] * dx + E[4] * dy + E[8] * dz; X[i * 3 + 1] += E[1] * dx + E[5] * dy + E[9] * dz; X[i * 3 + 2] += E[2] * dx + E[6] * dy + E[10] * dz; }
  for (let i = 0; i < n; i++) if (same[i] !== i) for (let k = 0; k < 3; k++) X[i * 3 + k] = X[same[i] * 3 + k];
  // hair goes with the hide it grows from
  const was = new Float32Array(n * 3); for (let i = 0; i < n; i++) { t.fromBufferAttribute(P, i).applyMatrix4(blend(B, i, M)); t.toArray(was, i * 3); }
  const cell = (x: number, y: number, z: number) => `${Math.floor(x * 2)},${Math.floor(y * 2)},${Math.floor(z * 2)}`, grid = new Map<string, number[]>();
  for (let i = 0; i < n; i++) if (m[i] > 0) { const k = cell(P.getX(i), P.getY(i), P.getZ(i)); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  for (let i = 0; i < n; i++) if (F.getW(i) < 0 && P.getY(i) > 3.7 && share(i, /^(pelvis|fem|tib|met)/) > 0.4) { let best = 0.25, w = -1; for (const j of grid.get(cell(P.getX(i), P.getY(i), P.getZ(i))) ?? []) { const q2 = (P.getX(i) - P.getX(j)) ** 2 + (P.getY(i) - P.getY(j)) ** 2 + (P.getZ(i) - P.getZ(j)) ** 2; if (q2 < best) { best = q2; w = j; } } if (w >= 0) for (let k = 0; k < 3; k++) X[i * 3 + k] = was[i * 3 + k] + X[w * 3 + k] - was[w * 3 + k]; }
  if (out) picture('sit' + leg, X);
  // offsets and normals, as the pelvis sees them
  const nor = new Float32Array(n * 3), a = new Vector3(), b = new Vector3(), c = new Vector3(), back = new Matrix4().copy(B[BONE_INDEX.pelvis]).invert(), list: (typeof kept)[0] = [];
  for (let f2 = 0; f2 < I.count; f2 += 3) { const v3 = [0, 1, 2].map((k) => I.getX(f2 + k)); a.fromArray(X, v3[0] * 3); b.fromArray(X, v3[1] * 3).sub(a); c.fromArray(X, v3[2] * 3).sub(a); b.cross(c); for (const v of v3) { const o = same[v] * 3; nor[o] += b.x; nor[o + 1] += b.y; nor[o + 2] += b.z; } }
  for (let i = 0; i < n; i++) {
    a.set(X[i * 3] - was[i * 3], X[i * 3 + 1] - was[i * 3 + 1], X[i * 3 + 2] - was[i * 3 + 2]); if (a.length() < 0.004) continue; a.transformDirection(back).multiplyScalar(Math.hypot(X[i * 3] - was[i * 3], X[i * 3 + 1] - was[i * 3 + 1], X[i * 3 + 2] - was[i * 3 + 2]));
    b.fromArray(nor, same[i] * 3).normalize().transformDirection(back); if (F.getW(i) < 0) b.set(0, 0, 0);
    list.push({ i, d: a.toArray(), q: b.toArray() });
  }
  kept.push(list); console.log('leg', leg, 'points moved', list.length, 'furthest', Math.max(...list.map((o) => Math.max(...o.d.map(Math.abs)))).toFixed(2));
}
const span = 4, bytes: number[] = []; let last = 0;
for (const list of kept) {
  const run = (f: (o: (typeof list)[0]) => number) => { let w = 0; const v = list.map((o) => { const x = f(o) & 0xffff, q = (x - w) & 0xffff; w = x; return q; }); for (const x of v) bytes.push(x & 255); for (const x of v) bytes.push(x >> 8); };
  last = 0; run((o) => { const q = o.i - last; last = o.i; if (q > 32767) throw new Error('gap'); return q; });
  for (let k = 0; k < 3; k++) run((o) => Math.round((o.d[k] / span) * 32767));
  for (let k = 0; k < 3; k++) { let w = 0; for (const o of list) { const x = Math.round(o.q[k] * 127) & 255; bytes.push((x - w) & 255); w = x; } }
}
const raw = Uint8Array.from(bytes), packed = zlibSync(raw, { level: 9 });
writeFileSync(new URL('../src/elk-sit.json', import.meta.url), JSON.stringify({ of: n, span, counts: kept.map((l) => l.length), data: Buffer.from(packed).toString('base64') })); console.log('packed', (packed.length / 1e6).toFixed(2), 'MB');
void N;
