import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './math';

export const windTime = { value: 0 };
/** A ring of moving air: centre x and z, how far it has spread, and how strong it still is. */
export const gust = { value: new THREE.Vector4(0, 0, -99, 0) };

/** Add a gentle sway to a leafy material. `amp` is metres at one unit of height or spread. */
export function sway<T extends THREE.Material>(m: T, amp: number, byHeight: boolean, clearView: false | [number, number] = false): T {
  // each kind of sway is its own shader; without this they would all share whichever was built first
  m.customProgramCacheKey = () => `sway ${amp} ${byHeight} ${clearView}`;
  m.onBeforeCompile = (s) => {
    // both sides of a leaf take the light of the clump or meadow it belongs to
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    // leaves between the camera and the elf thin out, so the canopy never blocks the view
    s.uniforms.uWind = windTime; s.uniforms.uGust = gust;
    // (they shrink away one spray at a time: a half-faded leaf would be a leaf made of dots)
    s.vertexShader = `uniform float uWind; uniform vec4 uGust;${clearView ? ' attribute vec3 heart;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${clearView ? `{
        vec4 eye = vec4(heart, 1.);
        #ifdef USE_INSTANCING
          eye = instanceMatrix * eye;
        #endif
        eye = modelViewMatrix * eye; vec4 onto = projectionMatrix * eye;
        float nearBy = length(eye.xyz) + length(onto.xy / max(onto.w, .5)) * 2.5, own = fract(dot(heart, vec3(7.13, 3.71, 5.37)));
        transformed = heart + (transformed - heart) * smoothstep(0., .3, smoothstep(${clearView[0].toFixed(1)}, ${clearView[1].toFixed(1)}, nearBy) * 1.3 - own);
      }` : ''}
      #ifdef USE_INSTANCING
        vec3 at = instanceMatrix[3].xyz;
      #else
        vec3 at = vec3(0.0);
      #endif
      float ph = uWind * 1.4 + at.x * 0.21 + at.z * 0.17;
      float k = ${amp.toFixed(3)} * ${byHeight ? 'max(position.y, 0.0)' : 'length(position)'};
      transformed.x += (sin(ph) + 0.4 * sin(ph * 2.7 + position.y * 3.0)) * k;
      transformed.z += cos(ph * 0.83 + 1.0) * k * 0.7;
      vec2 off = at.xz - uGust.xy; float ring = length(off), push = uGust.w * exp(-pow((ring - uGust.z) / 5.0, 2.0)) * smoothstep(1.0, 4.0, ring);
      transformed.xz += off / max(ring, 0.01) * push * ${byHeight ? 'max(position.y, 0.0)' : 'min(length(position), 1.0) * 0.5'}; ${byHeight ? 'transformed.y *= 1.0 - min(push, 0.8) * 0.45;' : ''}`);
  };
  return m;
}

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A spray of painted leaves on a clear ground. */
export function leafTexture() {
  const r = rng(3);
  return canvas(256, 256, (c) => {
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 100, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
      const l = 14 + r() * 13, v = 150 + r() * 105;
      c.save(); c.translate(x, y); c.rotate(a + (r() - 0.5) * 1.8);
      c.fillStyle = `rgb(${v},${v},${v * 0.92})`;
      c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.62, l, 0); c.quadraticCurveTo(0, l * 0.62, -l, 0); c.fill();
      c.strokeStyle = `rgba(90,90,80,.5)`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-l, 0); c.lineTo(l * 0.8, 0); c.stroke();
      c.restore();
    }
  });
}

/** Soft brush marks for the forest floor. */
export function floorTexture() {
  const r = rng(12);
  const t = canvas(512, 512, (c) => {
    c.fillStyle = '#d2d2d2'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const x = r() * 512, y = r() * 512, l = 4 + r() * 15, v = r() < 0.5 ? 140 + r() * 40 : 225 + r() * 30, a = r() * 6.28;
      c.strokeStyle = `rgba(${v},${v},${v * 0.93},.24)`; c.lineWidth = 1 + r() * 2.6;
      for (const o of [-512, 0, 512]) for (const q of [-512, 0, 512]) { c.beginPath(); c.moveTo(x + o, y + q); c.quadraticCurveTo(x + o + Math.cos(a) * l, y + q + Math.sin(a) * l, x + o + Math.cos(a + 0.7) * l * 1.6, y + q + Math.sin(a + 0.7) * l * 1.6); c.stroke(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function barkTexture() {
  const r = rng(8);
  const t = canvas(256, 512, (c) => {
    c.fillStyle = '#a8a39c'; c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 420; i++) {
      const x = r() * 256, y = r() * 512, l = 30 + r() * 130, v = r() < 0.6 ? 60 + r() * 50 : 190 + r() * 60;
      c.strokeStyle = `rgba(${v},${v * 0.96},${v * 0.9},${0.2 + r() * 0.35})`; c.lineWidth = 1 + r() * 6;
      for (const o of [-256, 0, 256]) for (const q of [-512, 0, 512]) {
        c.beginPath(); c.moveTo(x + o, y + q); c.bezierCurveTo(x + o + 9, y + q + l * 0.3, x + o - 9, y + q + l * 0.6, x + o + 3, y + q + l); c.stroke();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A round clump of leaf cards whose shading follows the clump, not the cards. */
export function clumpGeometry(cards: number, seed: number) {
  const r = rng(seed), parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < cards; i++) {
    const y = 1 - (2 * (i + 0.5)) / cards, a = i * 2.4, q = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * q, y * 0.62, Math.sin(a) * q);
    const g = new THREE.PlaneGeometry(1.15, 1.15);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d.clone().add(new THREE.Vector3((r() - 0.5) * 0.9, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9)), new THREE.Vector3(r(), 1, r()).normalize());
    g.applyMatrix4(m);
    g.translate(d.x * 0.62, d.y * 0.62, d.z * 0.62);
    g.setAttribute('heart', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [d.x * 0.62, d.y * 0.62, d.z * 0.62]), 3));
    const p = g.attributes.position, n = g.attributes.normal;
    for (let k = 0; k < p.count; k++) {
      const v = new THREE.Vector3(p.getX(k), p.getY(k) + 0.25, p.getZ(k)).normalize();
      n.setXYZ(k, v.x, v.y, v.z);
    }
    parts.push(g);
  }
  return mergeGeometries(parts);
}

/** A tuft of grass: a few bent blades, dark at the root. */
export function tuftGeometry(blades: number, seed: number, wide = 0.07, tall = 0.75) {
  const r = rng(seed), pos: number[] = [], col: number[] = [], nor: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = r() * 6.28, d = r() * 0.4, x = Math.cos(a) * d, z = Math.sin(a) * d, h = tall * (0.5 + r() * 0.6), f = r() * 6.28;
    const lx = Math.cos(a) * h * 0.45, lz = Math.sin(a) * h * 0.45, wx = Math.cos(f) * wide, wz = Math.sin(f) * wide;
    const P = [[x - wx, 0, z - wz], [x + wx, 0, z + wz], [x + lx * 0.4 + wx * 0.7, h * 0.6, z + lz * 0.4 + wz * 0.7], [x + lx * 0.4 - wx * 0.7, h * 0.6, z + lz * 0.4 - wz * 0.7], [x + lx, h, z + lz]];
    for (const k of [0, 1, 2, 0, 2, 3, 3, 2, 4]) {
      pos.push(...P[k]); nor.push(0, 1, 0);
      const s = k < 2 ? 0.5 : k < 4 ? 0.9 : 1.2;
      col.push(s, s, s);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** Tapered limb between two points, with rings to bend and roughen. Open ended or capped round. */
export function limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, o: { sides?: number; rings?: number; rough?: number; bend?: number; flare?: number; cap?: boolean; seed?: number; tile?: number } = {}) {
  const { sides = 8, rings = 5, rough = 0, bend = 0, flare = 0, cap = true, seed = 1, tile = 3 } = o;
  const r = rng(seed), axis = new THREE.Vector3().subVectors(b, a), len = axis.length();
  axis.divideScalar(len || 1);
  const s = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const x = new THREE.Vector3().crossVectors(s, axis).normalize(), y = new THREE.Vector3().crossVectors(axis, x);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const bx = (r() - 0.5) * bend, by = (r() - 0.5) * bend, ph = r() * 6.28;
  const rows: [number, number][] = [];
  if (cap) rows.push([-ra * 0.98, 0.12], [-ra * 0.7, 0.71]);
  for (let i = 0; i <= rings; i++) rows.push([(i / rings) * len, 1]);
  if (cap) rows.push([len + rb * 0.7, 0.71], [len + rb * 0.98, 0.12]);
  const w = Math.max(1, Math.round((2 * Math.PI * ra) / tile));
  for (const [d, k] of rows) {
    const t = Math.min(1, Math.max(0, d / (len || 1)));
    const bow = Math.sin(t * Math.PI);
    const rad = (ra + (rb - ra) * t) * k;
    for (let j = 0; j <= sides; j++) {
      const f = ((j % sides) / sides) * Math.PI * 2;
      const lump = 1 + rough * (Math.sin(f * 3 + ph + d * 0.35) * 0.5 + Math.sin(f * 5 - ph + d * 0.6) * 0.3);
      const root = flare * Math.exp(-Math.max(0, d) / 1.7) * (0.55 + 0.45 * Math.cos(f * 5 + ph));
      const R = rad * lump + root;
      pos.push(a.x + axis.x * d + x.x * (Math.cos(f) * R + bx * bow) + y.x * (Math.sin(f) * R + by * bow),
        a.y + axis.y * d + x.y * (Math.cos(f) * R + bx * bow) + y.y * (Math.sin(f) * R + by * bow),
        a.z + axis.z * d + x.z * (Math.cos(f) * R + bx * bow) + y.z * (Math.sin(f) * R + by * bow));
      uv.push((j / sides) * w, d / (tile * 2));
    }
  }
  const row = sides + 1;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < sides; j++) {
    const p = i * row + j;
    idx.push(p, p + 1, p + row, p + 1, p + row + 1, p + row);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function tint(g: THREE.BufferGeometry, f: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color) {
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) f(a.fromBufferAttribute(p, i), b.fromBufferAttribute(n, i)).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}
