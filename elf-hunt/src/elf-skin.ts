import * as THREE from 'three';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import skin from './elf-skin.json';

/** Unpacks the hero's baked body. The packing is undone in the same order as tools/elf-sculpt.ts does it. */
export function elfGeometry() {
  const n = skin.count, m = skin.tris * 3, raw = unzlibSync(Uint8Array.from(atob(skin.data), (c) => c.charCodeAt(0))), g = new THREE.BufferGeometry();
  let o = 0;
  const bytes = (s: number) => { const out = new Uint8Array(n * s); for (let c = 0; c < s; c++) for (let i = 0, w = 0; i < n; i++) out[i * s + c] = w = (w + raw[o++]) & 255; return out; };
  const pos = new Float32Array(n * 3);
  for (let c = 0; c < 3; c++) { for (let i = 0, w = 0; i < n; i++) { w = (w + raw[o + i] + (raw[o + n + i] << 8)) & 0xffff; pos[i * 3 + c] = (w / 65535) * skin.span + skin.lo[c]; } o += n * 2; }
  const nor = Float32Array.from(new Int8Array(bytes(3).buffer), (v) => v / 127), rgba = bytes(4), col = new Float32Array(n * 3), k = new THREE.Color();
  // shadow in the folds is painted into the colour
  for (let i = 0; i < n; i++) { const ao = 0.42 + 0.58 * (rgba[i * 4 + 3] / 255); k.setRGB(rgba[i * 4] / 255, rgba[i * 4 + 1] / 255, rgba[i * 4 + 2] / 255, THREE.SRGBColorSpace).multiplyScalar(ao).toArray(col, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(bytes(4)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(bytes(4), (v) => v / 255), 4));
  const idx = new Uint32Array(m);
  for (let i = 0, w = 0; i < m; i++) idx[i] = w = (w + raw[o + i] + (raw[o + m + i] << 8) + (raw[o + m * 2 + i] << 16)) & 0xffffff;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
