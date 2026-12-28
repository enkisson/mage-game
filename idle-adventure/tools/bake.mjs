// Turns the sculptures into models: node tools/bake.mjs [cell size]. Writes src/models.bin and src/models.json.
import { writeFileSync } from 'fs';
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import { fileURLToPath } from 'url';
import * as S from '../src/sculpt.js';
import { hold } from './holds.mjs';
// surface nets: one point per cell the surface runs through, then pulled exactly onto the surface
function skin(f, lo, hi, h) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), [X, Y, Z] = n, D = new Float32Array(X * Y * Z).fill(9), at = (i, j, k) => (k * Y + j) * X + i, B = 4;
  for (let k = 0; k < Z; k += B) for (let j = 0; j < Y; j += B) for (let i = 0; i < X; i += B) { // skip blocks far from the surface
    const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), far = Math.abs(c) > h * B * 2.6;
    for (let c1 = k; c1 < Math.min(Z, k + B); c1++) for (let b = j; b < Math.min(Y, j + B); b++) for (let a = i; a < Math.min(X, i + B); a++) D[at(a, b, c1)] = far ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c1 * h); }
  const id = new Int32Array(X * Y * Z).fill(-1), P = [], I = [];
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) { let m = 0, sx = 0, sy = 0, sz = 0, c = 0; const v = []; for (let q = 0; q < 8; q++) { v[q] = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h); }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const v = D[at(i, j, k)] < 0;
    if (v !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
    if (v !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
    if (v !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v); }
  return { P, I };
}
const slope = (f, x, y, z, e) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
function finish({ P, I }, f, all, keep, kind, near) {
  const N = [], A = [], M = [], K = [];
  for (let i = 0; i < P.length; i += 3) { let [x, y, z] = P.slice(i, i + 3); const n = slope(f, x, y, z, .03); N.push(...n);
    // shade in corners: how much closer the stone is than open air would be, near and far
    let o = 0; for (const [d, w] of [[.08, .9], [.22, .8], [.55, .7], [1.2, .6]]) o += w * Math.max(0, d - all(x + n[0] * d, y + n[1] * d, z + n[2] * d)) / d; A.push(Math.exp(-o * .95)); M.push(f === S.cliff ? S.trodden(x, y, z) : Math.max(0, Math.min(1, .5 + 1.1 * S.fbm(x * .9 + 4, y * .9, z * .9, 3))));
    // what it is made of, and how far away the hero stays: rough stone and masons keep clear of the way up
    const k = kind ? kind(x, y, z) : [0, 0, 0]; K.push(k[0], near ? near(x * S.SCALE, y * S.SCALE, z * S.SCALE) : 0, k[1], k[2]); }
  if (kind) { const n = P.length / 3; for (let r = 0; r < 26; r++) { const s = new Float32Array(n), c = new Float32Array(n); for (let i = 0; i < I.length; i += 3) for (let a = 0; a < 3; a++) { const u = I[i + a], v = I[i + (a + 1) % 3]; s[u] += K[v * 4]; s[v] += K[u * 4]; c[u]++; c[v]++; } for (let i = 0; i < n; i++) if (c[i]) K[i * 4] = K[i * 4] * .4 + .6 * s[i] / c[i]; } } // the edge of the new stone runs out softly, so that it can fray instead of following a cut
  if (keep) { const J = []; for (let i = 0; i < I.length; i += 3) if (keep(P, I[i], I[i + 1], I[i + 2])) J.push(I[i], I[i + 1], I[i + 2]); I = J; }
  const map = new Map(), q = []; I = I.map(i => { if (!map.has(i)) { map.set(i, q.length); q.push(i); } return map.get(i); });
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of q) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i * 3 + a]); hi[a] = Math.max(hi[a], P[i * 3 + a]); }
  const p = new Uint16Array(q.length * 3), m = new Int8Array(q.length * 3), s = new Uint8Array(q.length * 2), w = new Uint8Array(q.length * 4); q.forEach((i, k) => { for (let a = 0; a < 3; a++) { p[k * 3 + a] = Math.round((P[i * 3 + a] - lo[a]) / (hi[a] - lo[a]) * 65535); m[k * 3 + a] = Math.round(N[i * 3 + a] * 127); } s[k * 2] = A[i] * 255; s[k * 2 + 1] = M[i] * 255; for (let a = 0; a < 4; a++) w[k * 4 + a] = Math.round(K[i * 4 + a] * 255); });
  const ys = kind ? q.filter(i => K[i * 4] > .5).map(i => P[i * 3 + 1]).sort((a, b) => a - b) : [], rise = ys.length ? [ys[Math.floor(ys.length * .004)], ys.at(-1)].map(y => +(y * S.SCALE).toFixed(2)) : undefined;
  return { p, m, s, w, rise, i: q.length > 65535 ? new Uint32Array(I) : new Uint16Array(I), lo, hi };
}
if (!isMainThread) {
  const { name, h } = workerData, st = S.STAGES.find(s => s.id === name); let r;
  if (st) { const f = (x, y, z) => S.god(x, y, z, st), all = (x, y, z) => S.solid(x, y, z, st), top = Math.min(11.2, st.top + .6); const inHead = (P, i) => st.parts.includes('H') && P[i * 3 + 1] > 8 && P[i * 3] > -1.15 && P[i * 3] < 1.2; r = finish(skin(f, [-5, -.12, -3.6], [4.6, top, 5.2], h), f, all, (P, a, b, c) => Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]) > -.05 && !(inHead(P, a) && inHead(P, b) && inHead(P, c)), (x, y, z) => S.kind(x, y, z, st), hold(name, workerData.holds)); }
  else if (name === 'face') { const w = S.STAGES.at(-1), f = (x, y, z) => S.god(x, y, z, w); r = finish(skin(f, [-1.25, 7.9, -1.1], [1.3, 10.6, 2.0], h * .55), f, f, null, (x, y, z) => { const k = S.kind(x, y, z, w); k[0] = 0; return k; }); }
  else { // the mountain. What faces away from the viewer is left out: the view never turns
    const eye = [-.17, .3, .82], g = (P, i) => slope(S.cliff, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], .05), seen = (P, i) => { const n = g(P, i); return n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2]; };
    r = finish(skin(S.cliff, [-8.8, S.LOW - 1, -7.2], [8.2, 3.2, 11.4], h * 1.9), S.cliff, S.cliff, (P, a, b, c) => Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]) > S.LOW - .6 && Math.max(seen(P, a), seen(P, b), seen(P, c)) > -.42); }
  parentPort.postMessage(r);
} else {
  const h = +process.argv[2] || .085, only = process.argv[3]?.split(','), names = [...S.STAGES.map(s => s.id), 'face', 'cliff'].filter(n => !only || only.includes(n)), out = {}, bufs = []; let off = 0; const todo = names.slice(), got = {}, { holds: find } = await import('./holds.mjs'), holds = await find();
  await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) { const name = todo.shift(); got[name] = await new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { name, h, holds } }); w.on('message', ok); w.on('error', no); }); } }));
  for (const name of names) { const r = got[name], o = out[name] = { lo: r.lo, hi: r.hi, v: r.p.length / 3, n: r.i.length, big: r.i.BYTES_PER_ELEMENT === 4, rise: r.rise }; for (const k of ['i', 'p', 'm', 's', ...(name === 'cliff' ? [] : ['w'])]) { while (off % 4) { bufs.push(Buffer.alloc(1)); off++; } o[k] = off; const b = Buffer.from(r[k].buffer, r[k].byteOffset, r[k].byteLength); bufs.push(b); off += b.length; } console.log(name, o.v, 'points', o.n / 3, 'faces'); }
  const dir = new URL(only ? '../out/' : '../src/', import.meta.url); writeFileSync(new URL('models.bin', dir), Buffer.concat(bufs)); writeFileSync(new URL('models.json', dir), JSON.stringify(out)); console.log((off / 1e6).toFixed(2), 'MB');
}
