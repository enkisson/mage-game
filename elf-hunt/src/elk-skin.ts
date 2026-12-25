import * as THREE from 'three';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import skin from './elk-skin.json';

/** Unpacks the baked sculpture. The packing is undone in the same order as tools/elk-sculpt.ts does it. */
export function elkGeometry() {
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
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
