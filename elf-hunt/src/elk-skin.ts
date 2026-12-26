import * as THREE from 'three';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import skin from './elk-skin.json';
import sit from './elk-sit.json';
import { smooth } from './math';

/** The shapes the hindquarters take when it sits (tools/elk-sit.ts): how far each point is moved, and its new normal, as the pelvis sees them. */
function seat(g: THREE.BufferGeometry, n: number) {
  if (sit.of !== n) throw new Error('run tools/elk-sit.ts: the skin has changed');
  const raw = unzlibSync(Uint8Array.from(atob(sit.data), (c) => c.charCodeAt(0))); let o = 0;
  sit.counts.forEach((m, k) => {
    const run = () => { const v = new Int16Array(m); for (let i = 0, w = 0; i < m; i++) v[i] = w = (w + raw[o + i] + (raw[o + m + i] << 8)) & 0xffff; o += m * 2; return v; };
    const step = raw.subarray(o, o + m * 2), at = new Uint32Array(m); for (let i = 0, w = 0, was = 0; i < m; i++) { w = (w + step[i] + (step[m + i] << 8)) & 0xffff; was += w; at[i] = was; } o += m * 2;
    const move = new Int16Array(n * 4), turn = new Int8Array(n * 4);
    for (let c = 0; c < 3; c++) run().forEach((v, i) => { move[at[i] * 4 + c] = v; });
    for (let c = 0; c < 3; c++) for (let i = 0, w = 0; i < m; i++) { w = (w + raw[o++]) & 255; turn[at[i] * 4 + c] = w; }
    // skin drawn over the knee from the end of a root turns to hide
    for (let i = 0; i < m; i++) { const a = at[i] * 4, far = Math.hypot(move[a], move[a + 1], move[a + 2]) / 32767 * sit.span; move[a + 3] = 32767 * smooth(0.12, 0.4, far); }
    for (let i = 0; i < m; i++) turn[at[i] * 4 + 3] = turn[at[i] * 4] || turn[at[i] * 4 + 1] || turn[at[i] * 4 + 2] ? 127 : 0;
    g.setAttribute(k ? 'sitR' : 'sitL', new THREE.BufferAttribute(move, 4, true)); g.setAttribute(k ? 'sitRn' : 'sitLn', new THREE.BufferAttribute(turn, 4, true));
  });
}
export const SIT_SPAN = sit.span;

/** Unpacks the baked sculpture. The packing is undone in the same order as tools/elk-sculpt.ts does it. */
export function elkGeometry(sits = true) {
  const n = skin.count, m = skin.tris * 3, raw = unzlibSync(Uint8Array.from(atob(skin.data), (c) => c.charCodeAt(0))), g = new THREE.BufferGeometry();
  let o = 0;
  const wide = () => { const out = new Uint16Array(n); for (let i = 0, w = 0; i < n; i++) out[i] = w = (w + raw[o + i] + (raw[o + n + i] << 8)) & 0xffff; o += n * 2; return out; };
  const bytes = (s: number) => { const out = new Uint8Array(n * s); for (let c = 0; c < s; c++) for (let i = 0, w = 0; i < n; i++) out[i * s + c] = w = (w + raw[o++]) & 255; return out; };
  const pos = new Float32Array(n * 3);
  for (let c = 0; c < 3; c++) wide().forEach((v, i) => { pos[i * 3 + c] = (v / 65535) * skin.span + skin.lo[c]; });
  const unit = (s: number) => Float32Array.from(new Int8Array(bytes(s).buffer), (v) => v / 127), nor = unit(3), flow = unit(4), rgba = bytes(4), col = new Float32Array(n * 3), ao = new Float32Array(n), k = new THREE.Color();
  for (let i = 0; i < n; i++) { k.setRGB(rgba[i * 4] / 255, rgba[i * 4 + 1] / 255, rgba[i * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3); ao[i] = rgba[i * 4 + 3] / 255; }
  const put = (name: string, a: THREE.TypedArray, s: number, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(a, s, norm));
  put('position', pos, 3); put('normal', nor, 3); put('color', col, 3); put('ao', ao, 1); put('flow', flow, 4);
  put('ext', bytes(4), 4, true); put('skinIndex', bytes(4), 4); put('skinWeight', bytes(4), 4, true);
  const idx = new Uint32Array(m);
  for (let i = 0, w = 0; i < m; i++) idx[i] = w = (w + raw[o + i] + (raw[o + m + i] << 8) + (raw[o + m * 2 + i] << 16)) & 0xffffff;
  g.setIndex(new THREE.BufferAttribute(idx, 1)); if (sits) seat(g, n);
  return g;
}
