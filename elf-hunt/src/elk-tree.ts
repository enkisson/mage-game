import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clumpGeometry, limb, sway, tint } from './leaves';
import { HEART } from './elk-rig';
import { unlamped } from './elk-paint';
import { clamp, lerp, noise, rng, smooth } from './math';

/**
 * What stands on its back: a weeping blossom tree that has grown up out of the broken trunk, and the elven moon gate it
 * grew up through. Everything is in the rest space of the 'stump' bone. The Elderhorn carries the whole year: spring on
 * its back, summer in the moss, autumn in the left antler, winter in the right.
 */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (s: string) => new THREE.Color(s);
export interface Bough { pts: THREE.Vector3[]; r0: number; r1: number }
const bough = (r0: number, r1: number, ...p: [number, number, number][]): Bough => ({ pts: new THREE.CatmullRomCurve3(p.map((q) => V(...q))).getPoints((p.length - 1) * 3), r0, r1 });
export const BOUGHS: Bough[] = [
  bough(0.86, 0.5, [0.35, 10.6, 1.4], [0.1, 12.6, 0.9], [0.55, 14.3, 0.0], [0.15, 16.0, -1.1]),
  bough(0.46, 0.09, [0.2, 15.7, -0.9], [0.0, 17.6, -2.6], [0.5, 19.0, -5.2], [0.1, 19.2, -8.0], [0.2, 18.0, -10.6]),
  bough(0.4, 0.08, [0.3, 15.2, -0.6], [2.0, 17.0, -2.7], [4.0, 18.2, -4.9], [6.0, 18.1, -7.0], [7.5, 16.9, -8.8]),
  bough(0.4, 0.08, [0.2, 15.5, -0.8], [-1.9, 17.3, -1.8], [-4.0, 18.5, -3.2], [-6.1, 18.4, -4.8], [-7.7, 17.1, -6.8]),
  bough(0.36, 0.07, [0.15, 15.9, -1.0], [0.3, 18.2, -0.9], [-0.3, 20.2, -1.9], [0.6, 21.9, -3.4]),
  bough(0.3, 0.06, [0.5, 14.4, -0.7], [2.3, 15.7, -1.8], [4.2, 16.5, -3.2], [5.8, 15.8, -4.7]),
  bough(0.3, 0.06, [0.4, 14.9, -0.4], [-1.8, 16.5, 0.2], [-4.0, 17.5, 0.0], [-6.2, 17.0, -1.2]),
];
export const boughAt = (b: Bough, t: number) => lerp(b.r0, b.r1, t);
/** The gate: a ring of pale stone standing across the withers, broken where the tree came through. */
export const GATE = { at: V(0.2, 14.35, -2.2), R: 4.6, tilt: -0.24, turn: 0.62, from: 1.5, to: 6.62 };
const gateQ = new THREE.Quaternion(), gateE = new THREE.Euler();
const gateM = new THREE.Matrix4().compose(GATE.at, new THREE.Quaternion().setFromEuler(new THREE.Euler(GATE.tilt, GATE.turn, 0, 'YXZ')), V(1, 1, 1));
export const gateAt = (a: number, R = GATE.R) => V(Math.cos(a) * R, Math.sin(a) * R, 0).applyMatrix4(gateM);

/** One living limb swept along a curve: fluted like an old cherry, its ridges winding as they climb. */
function grown(pts: THREE.Vector3[], radius: (t: number) => number, sides: number, rings: number, flute: number, twist: number, seed: number) {
  const c = new THREE.CatmullRomCurve3(pts), len = c.getLength(), pos: number[] = [], uv: number[] = [], idx: number[] = [], x = V(1, 0, 0), y = V(), t = V(), was = c.getTangentAt(0), q = new THREE.Quaternion();
  x.addScaledVector(was, -x.dot(was)).normalize();
  for (let i = 0; i <= rings; i++) {
    const u = i / rings, p = c.getPointAt(u); t.copy(c.getTangentAt(u)); x.applyQuaternion(q.setFromUnitVectors(was, t)); x.addScaledVector(t, -x.dot(t)).normalize(); was.copy(t); y.crossVectors(t, x);
    for (let j = 0; j <= sides; j++) {
      const a = ((j % sides) / sides) * 6.2832, w = a + twist * u, ridge = Math.abs(Math.sin(w * 2.5 + seed)) * 0.62 + Math.abs(Math.sin(w * 4 + seed * 2 + u * 3)) * 0.38, R = (u >= 1 ? 0.2 : 1) * radius(u) * (1 + flute * (ridge - 0.5) * 2 + flute * 0.7 * (noise(a * 2 + seed, u * rings * 0.35) - 0.5));
      pos.push(p.x + (x.x * Math.cos(a) + y.x * Math.sin(a)) * R, p.y + (x.y * Math.cos(a) + y.y * Math.sin(a)) * R, p.z + (x.z * Math.cos(a) + y.z * Math.sin(a)) * R);
      uv.push((j / sides) * Math.max(1, Math.round(radius(0) * 3.2)), (u * len) / 2.6);
      if (i && j < sides) { const e = (i - 1) * (sides + 1), f = i * (sides + 1), k = j + 1; idx.push(e + j, e + k, f + j, e + k, f + k, f + j); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the two edges of the seam share one normal
  const N = g.attributes.normal; for (let i = 0; i <= rings; i++) { const e = i * (sides + 1), f = e + sides, n = V(N.getX(e) + N.getX(f), N.getY(e) + N.getY(f), N.getZ(e) + N.getZ(f)).normalize(); N.setXYZ(e, n.x, n.y, n.z); N.setXYZ(f, n.x, n.y, n.z); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

/** The same bend for whoever climbs it. */
export const swung = (p: THREE.Vector3, lag: THREE.Vector3, out: THREE.Vector3) => { const k = clamp((p.y - 12.5) / 6.5, 0, 1.2); return out.copy(p).addScaledVector(lag, k * k); };
/** Bend of the tree at a point: it swings from the break upward, and what hangs, hangs. */
const SWING = `uniform vec3 uTree, uTreeWas, uDown; uniform float uTime;
  vec3 swung(vec3 p){ float k = clamp((p.y - 12.5) / 6.5, 0., 1.2); return p + uTree * k * k; }`;

/** The place on the animal's own surface nearest to a point. */
export type Skin = (p: THREE.Vector3) => { p: THREE.Vector3; n: THREE.Vector3 } | null;

export class ElkTree {
  /** The tree stands on the broken trunk; the gate rests on the back behind it. */
  readonly group = new THREE.Group(); readonly ring = new THREE.Group(); private seam!: THREE.MeshBasicMaterial;
  readonly tips: THREE.Vector3[] = [];
  private past: { t: number; v: THREE.Vector3 }[] = [];
  private uni = { uTree: { value: V() }, uTreeWas: { value: V() }, uDown: { value: V(0, -1, 0) }, uTime: { value: 0 } };
  private rune!: THREE.MeshStandardMaterial;
  private loose: { m: THREE.Mesh; at: THREE.Vector3; out: THREE.Vector3; q: THREE.Quaternion }[] = [];

  constructor(skin: Skin) { this.group.matrixAutoUpdate = this.ring.matrixAutoUpdate = false; this.wood(skin); this.gate(); }

  private wood(skin: Skin) {
    const r = rng(211), parts: THREE.BufferGeometry[] = [], dark = C('#a08c80'), pale = C('#fff4e4'), moss = C('#6d7a30'), k = new THREE.Color(), deep = new THREE.Color(), rime = C('#dfe6f4'); let seed = 40;
    const paint = (g: THREE.BufferGeometry) => tint(g, (p, n) => k.copy(dark).lerp(pale, clamp(noise(p.x * 3 + p.z * 2, p.y * 1.1) * 0.8 + n.y * 0.35, 0, 1)).lerp(moss, smooth(0.35, 0.9, n.y) * smooth(0.45, 0.7, noise(p.x * 0.8 + 5, p.z * 0.8 + p.y)) * 0.7).multiply(deep.setRGB(lerp(0.52, 1, smooth(11.2, 16, p.y)), lerp(0.48, 1, smooth(11.2, 16, p.y)), lerp(0.54, 1, smooth(11.2, 16, p.y)))).lerp(rime, smooth(-0.3, -1.1, p.x) * smooth(13, 11.5, p.y) * smooth(-0.2, 0.7, n.y + noise(p.x * 2, p.z * 2) - 0.5) * 0.85));
    const rosy = (g: THREE.BufferGeometry) => tint(g, () => k.set('#e6b7b4'));
    const puffs: { p: THREE.Vector3; s: number; hang: number }[] = [];
    const trail = (p: THREE.Vector3, L: number, s: number) => { const n = Math.ceil(L / 0.42); for (let i = 0; i < n; i++) puffs.push({ p: p.clone(), s: s * lerp(1, 0.42, i / n) * (0.85 + r() * 0.3), hang: 0.15 + i * 0.42 }); };
    BOUGHS.forEach((b, i) => {
      parts.push(paint(grown(b.pts, (t) => boughAt(b, t) * (i ? 1 + 0.45 * smooth(0.12, 0, t) : 1 + 0.28 * smooth(0.6, 0.3, t) * smooth(0, 0.2, t) + 0.12 * smooth(0.8, 1, t)), i ? 12 : 30, i ? 34 : 40, i ? 0.16 : 0.24, i ? 2.2 : 1.6, i * 1.7)));
      if (!i) return;
      const curve = new THREE.CatmullRomCurve3(b.pts), n = 15;
      for (let j = 0; j < n; j++) {
        const t = lerp(0.26, 1, (j + r() * 0.6) / n), p = curve.getPointAt(Math.min(1, t)), tan = curve.getTangentAt(Math.min(1, t)), side = V(-tan.z, 0, tan.x).multiplyScalar(j % 2 ? 1 : -1);
        const e = p.clone().addScaledVector(side, lerp(1.7, 0.7, t) * (0.7 + r() * 0.6)).addScaledVector(tan, 0.5).add(V(0, 0.35 + r() * 0.5, 0));
        parts.push(rosy(limb(p, p.clone().lerp(e, 0.72), boughAt(b, t) * 0.4 + 0.015, 0.02, { sides: 5, rings: 3, bend: 0.12, seed: seed++, cap: false })));
        // blossom lies along the top of every bough in flat clouds, and falls from its end in long strands
        for (let q = 0; q < 3; q++) puffs.push({ p: p.clone().lerp(e, 0.35 + q * 0.33).add(V((r() - 0.5) * 0.7, 0.2 + r() * 0.35, (r() - 0.5) * 0.7)), s: lerp(1.15, 0.8, t) * (0.8 + r() * 0.5), hang: 0 });
        trail(e, lerp(1.1, 4.6, smooth(0.3, 1, t)) * (0.5 + r() * 0.8), 0.46);
        if (r() < 0.6) trail(p.clone().lerp(e, 0.5), lerp(0.8, 2.6, t) * (0.5 + r() * 0.7), 0.36);
      }
    });
    // it stands on its own roots, which pour over the broken rim and run into the wood and hide of the back
    const axis = new THREE.CatmullRomCurve3([V(0.2, 13.5, 0.5), V(0.25, 12.6, 0.95), V(0.3, 11, 1.35), V(0.3, 9, 1.4), V(0.3, 7.6, 1.4)]);
    for (let i = 0; i < 11; i++) {
      const a = i * 0.571 + 0.2 + (r() - 0.5) * 0.25, thick = i % 3 ? 0.2 + r() * 0.07 : 0.36, pts = [V(0.2 + Math.cos(a) * 0.3, 13.5, 0.45 + Math.sin(a) * 0.3)], n = 9 + Math.floor(r() * 4); let turn = a;
      // each keeps to the surface it crosses, wandering a little, and sinks away at its end
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1), c = axis.getPointAt(lerp(0.12, 0.62 + 0.25 * r() * 0.4, u)), out = lerp(0.9, 2.6, u); turn += (r() - 0.5) * 0.36;
        const g = V(c.x + Math.cos(turn) * out, c.y, c.z + Math.sin(turn) * out * 1.3), at = skin(g); if (!at) continue; if (at.p.distanceTo(HEART) < 2.5 || (k > 2 && at.p.distanceTo(pts[pts.length - 1]) > 1.2)) break;
        pts.push(at.p.clone().addScaledVector(at.n, thick * lerp(0.35, -0.75, u * u)));
      }
      if (pts.length > 5) parts.push(paint(grown(pts, (t) => thick * (1 - 0.88 * t) * (1 + 0.14 * Math.sin(t * 11 + i)), 9, 40, 0.14, 1.2, i * 2.1)));
    }
    // it took hold of the stone long ago: roots wind round the ring where it stands in the back, and by the break
    const wind = (from: number, to: number, r0: number, phase: number, turns: number) => {
      const p: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) { const u = i / 12, a = phase + turns * 6.2832 * u, off = V(Math.cos(lerp(from, to, u)) * (GATE.R + Math.cos(a) * 0.52), Math.sin(lerp(from, to, u)) * (GATE.R + Math.cos(a) * 0.52), Math.sin(a) * 0.42); p.push(off.applyMatrix4(gateM)); }
      parts.push(paint(grown(p, (t) => r0 * (1 - 0.8 * t), 7, 44, 0.12, 2, phase)));
    };
    const own = parts.length, low = -Math.PI / 2 + 6.2832;
    for (const [d0, d1, w, ph, n] of [[0.25, 1.15, 0.2, 0.4, 1.1], [0.3, 0.95, 0.15, 2.6, -1.0], [-0.25, -1.1, 0.21, 1.4, -1.1], [-0.3, -0.85, 0.14, 3.6, 1.0], [0.1, 0.75, 0.24, 5.0, 0.4], [-0.1, -0.7, 0.24, 4.6, 0.5]]) wind(low + d0, low + d1, w, ph, n);
    const bark = new THREE.MeshLambertMaterial({ vertexColors: true, map: painted(), emissive: '#2a1a1c', emissiveIntensity: 0.6 }), dark2 = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    // the heart lies right beside the foot of the gate, and would burn it out
    const stone = bark.clone(); this.bend(stone, false); unlamped(stone); this.bend(bark, false); this.bend(dark2, false);
    for (const [g, list] of [[this.group, parts.slice(0, own)], [this.ring, parts.slice(own)]] as [THREE.Group, THREE.BufferGeometry[]][]) { const m = new THREE.Mesh(mergeGeometries(list), g === this.ring ? stone : bark); m.customDepthMaterial = dark2; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }

    const mat = sway(new THREE.MeshLambertMaterial({ map: blossom(), alphaTest: 0.45, side: THREE.DoubleSide, emissive: '#6d5a72', emissiveIntensity: 0.55 }), 0.05, false, [2.4, 4.6]);
    this.bend(mat, true);
    const g = clumpGeometry(7, 31), im = new THREE.InstancedMesh(g, mat, puffs.length), tones = ['#8d6f9c', '#cda4bd', '#f3d3d2', '#fff4e4'].map(C), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    puffs.forEach((o, i) => {
      const s = o.s * 1.15, up = clamp((o.p.y - o.hang - 14.2) / 5 + (r() - 0.5) * 0.22 - (o.p.x > 0 ? 0.08 : 0), 0, 0.999) * 3, a = Math.floor(up);
      im.setMatrixAt(i, M.compose(o.p, Q.setFromEuler(new THREE.Euler(r() * 0.7, r() * 6.3, r() * 0.7)), V(s, s * (o.hang ? 1.25 : 0.62), s)));
      im.setColorAt(i, tones[a].clone().lerp(tones[a + 1], up - a)); if (!o.hang || o.hang > 1) this.tips.push(o.p.clone().add(V(0, -o.hang, 0)));
    });
    g.setAttribute('hang', new THREE.InstancedBufferAttribute(new Float32Array(puffs.map((o) => o.hang)), 1));
    const cast = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.45 }); this.bend(cast, true); im.customDepthMaterial = cast;
    im.castShadow = true; im.frustumCulled = false; this.group.add(im);
  }

  private bend(m: THREE.Material, leaves: boolean) {
    const first = m.onBeforeCompile; m.customProgramCacheKey = () => 'elk-tree' + leaves + m.type;
    m.onBeforeCompile = (s, r) => {
      if (leaves) first.call(m, s, r); Object.assign(s.uniforms, this.uni);
      s.vertexShader = SWING + (leaves ? '\nattribute float hang;\n' : '\n') + (leaves ? s.vertexShader.replace('#include <project_vertex>', `
        vec3 c0 = instanceMatrix[3].xyz; vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
        mvPosition.xyz += swung(c0) - c0 + uDown * hang + (mix(uTree, uTreeWas, smoothstep(.2, 3.2, hang)) * .26 * hang + vec3(sin(uTime * 1.1 + c0.x + hang * .7), 0., cos(uTime * .9 + c0.z - hang * .6)) * .055 * hang) * smoothstep(0., 2.5, hang);
        mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`)
        : s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = swung(transformed);'));
    };
  }

  private gate() {
    const r = rng(77), N = 27, blocks: THREE.BufferGeometry[] = [], k = new THREE.Color(), pale = C('#fff3dc'), grey = C('#b9b2b4'), moss = C('#69752f'), step = (GATE.to - GATE.from) / N;
    const block = (a0: number, a1: number, shift: THREE.Matrix4) => {
      const n = 5, pos: number[] = [], uv: number[] = [], idx: number[] = [], sec = [[-0.44, 0.34], [0.44, 0.34], [0.44, -0.34], [-0.44, -0.34]];
      for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) for (const e of [0, 1]) {
        const a = lerp(a0, a1, i / n), [x, z] = sec[(j + e) % 4], q = 1 - 0.05 * (i === 0 || i === n ? 1 : 0), R = GATE.R + x * q; pos.push(Math.cos(a) * R, Math.sin(a) * R, z * q); uv.push(i / n, j === 0 || j === 2 ? (e ? 0.99 : 0.51) : e ? 0.48 : 0.02);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 8 + j * 2, b = a + 8; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      for (const [o, f] of [[0, 1], [n * 8, 0]]) { const q = pos.length / 3; for (let j = 0; j < 4; j++) { pos.push(...pos.slice((o + j * 2) * 3, (o + j * 2) * 3 + 3)); uv.push(j === 1 || j === 2 ? 0.9 : 0.1, j > 1 ? 0.45 : 0.05); } idx.push(...(f ? [q, q + 2, q + 1, q, q + 3, q + 2] : [q, q + 1, q + 2, q, q + 2, q + 3])); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      g.applyMatrix4(shift); g.computeVertexNormals(); const own = r() * 0.5;
      return tint(g, (p, m) => k.copy(grey).lerp(pale, clamp(own + noise(p.x * 2.3 + p.z * 3, p.y * 2.3) * 0.7, 0, 1)).lerp(moss, smooth(0.2, 0.9, m.clone().transformDirection(gateM).y) * smooth(0.35, 0.6, noise(p.x * 1.1 + 9, p.y * 1.1)) * 0.85));
    };
    const { face, glow } = runes();
    this.rune = new THREE.MeshStandardMaterial({ vertexColors: true, map: face, roughness: 0.95, emissiveMap: glow, emissive: new THREE.Color('#ffa94d'), emissiveIntensity: 0.5 });
    for (let i = 0; i < N; i++) {
      const a = GATE.from + i * step, end = i === 0 || i === N - 1 ? 1 : i === 1 || i === N - 2 ? 0.5 : 0, mid = V(Math.cos(a + step / 2) * GATE.R, Math.sin(a + step / 2) * GATE.R, 0);
      // near the break the stones have slipped
      const slip = new THREE.Matrix4().makeTranslation(mid.x, mid.y, mid.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * (0.04 + end * 0.3), (r() - 0.5) * (0.04 + end * 0.3), (r() - 0.5) * (0.03 + end * 0.2)))).multiply(new THREE.Matrix4().makeTranslation(-mid.x + (r() - 0.5) * 0.05, -mid.y + (r() - 0.5) * 0.05, (r() - 0.5) * (0.05 + end * 0.12)));
      blocks.push(block(a + 0.006, a + step - 0.006, slip));
    }
    const still = new THREE.Matrix4(), gap = GATE.from + 6.2832 - GATE.to, n = 6, gq = new THREE.Quaternion().setFromRotationMatrix(gateM);
    for (let i = 0; i < n; i++) {
      const a0 = GATE.to - 6.2832 + ((i + 0.16) * gap) / n, a1 = GATE.to - 6.2832 + ((i + 0.84) * gap) / n, mid = V(Math.cos((a0 + a1) / 2) * GATE.R, Math.sin((a0 + a1) / 2) * GATE.R, 0), g = block(a0, a1, still).translate(-mid.x, -mid.y, 0);
      const o = new THREE.Mesh(g, this.rune); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.ring.add(o);
      this.loose.push({ m: o, at: mid.clone().applyMatrix4(gateM), out: mid.clone().normalize().add(V((r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 1.2)).transformDirection(gateM), q: gq });
    }
    const m = new THREE.Mesh(mergeGeometries(blocks), this.rune); m.applyMatrix4(gateM); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.ring.add(m);
    // a thread of old light still runs where the stones are missing, and draws the ring whole
    this.seam = new THREE.MeshBasicMaterial({ color: '#ffc06a', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [R, w] of [[GATE.R + 0.3, 0.018], [GATE.R - 0.3, 0.018]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R, w, 5, 30, gap).rotateZ(GATE.to - 6.2832), this.seam); t.applyMatrix4(gateM); t.frustumCulled = false; this.ring.add(t); }
  }

  /** bone: where the trunk stands now. The tree trails the back it stands on, swings past it and settles. */
  update(bone: THREE.Matrix4, back: THREE.Matrix4, lag: THREE.Vector3, time: number, awake: number, pulse: number) {
    this.group.matrix.copy(bone); this.group.matrixWorldNeedsUpdate = true; this.ring.matrix.copy(back); this.ring.matrixWorldNeedsUpdate = true;
    this.seam.opacity = 0.34 + 0.12 * Math.sin(pulse) + 0.6 * Math.min(1, awake);
    const u = this.uni, inv = new THREE.Matrix4().copy(bone).invert(); inv.setPosition(0, 0, 0); u.uTime.value = time;
    u.uTree.value.copy(lag); this.past.push({ t: time, v: lag.clone() }); while (this.past.length > 2 && this.past[1].t < time - 0.42) this.past.shift(); u.uTreeWas.value.copy(this.past[0].v); // what hangs follows later, the ends last u.uDown.value.set(0, -1, 0).applyMatrix4(inv);
    // the stones that broke out of the ring never fell: they hang where the ring would be, turning slowly, and close it when it calls
    this.loose.forEach((o, i) => { const k = 1 - Math.min(1, awake) * 0.8; o.m.position.copy(o.at).addScaledVector(o.out, k * (0.22 + 0.1 * Math.sin(time * 0.7 + i * 1.9))); o.m.quaternion.copy(o.q).multiply(gateQ.setFromEuler(gateE.set(Math.sin(time * 0.31 + i) * 0.16 * k, Math.sin(time * 0.23 + i * 2) * 0.18 * k, Math.sin(time * 0.27 + i * 3) * 0.1 * k))); });
    this.rune.emissiveIntensity = 0.95 + 0.45 * Math.sin(pulse) + awake * 5;
  }
}

/** Bark laid on with a loaded brush: long strokes up the limb, with dark splits between them. */
function painted() {
  const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!, r = rng(61);
  c.fillStyle = '#a89484'; c.fillRect(0, 0, S, S); c.lineCap = 'round';
  const line = (x: number, y: number, L: number, w: number, col: string) => { const b = (r() - 0.5) * 22; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -60 || x + ox > S + 60 || y + oy > S + 20 || y + oy + L < -20) continue; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + b, y + oy + L / 2, x + ox + b * 0.3, y + oy + L); c.stroke(); } };
  for (let i = 0; i < 900; i++) { const v = 0.72 + r() * 0.42; line(r() * S, r() * S, 40 + r() * 130, 4 + r() * 11, `rgba(${Math.min(255, 196 * v)},${Math.min(255, 178 * v)},${Math.min(255, 170 * v)},.55)`); }
  for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, L = 90 + r() * 200; line(x, y, L, 5 + r() * 6, 'rgba(92,72,68,.45)'); line(x + 7, y + 6, L * 0.9, 3, 'rgba(236,212,190,.3)'); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/** Sprays of five-petalled blossom, painted. */
function blossom() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!, r = rng(9);
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 100, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, R = 15 + r() * 11, t = r() * 6.283, v = 195 + r() * 60;
    for (let k = 0; k < 5; k++) { const b = t + k * 1.2566; c.save(); c.translate(x, y); c.rotate(b); const g = c.createLinearGradient(0, 0, R, 0); g.addColorStop(0, `rgb(${v * 0.86},${v * 0.6},${v * 0.68})`); g.addColorStop(0.5, `rgb(${v},${v * 0.9},${v * 0.92})`); g.addColorStop(1, `rgb(${v},${v * 0.97},${v * 0.95})`); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(R * 0.4, -R * 0.62, R, -R * 0.45, R * 0.92, 0); c.bezierCurveTo(R, R * 0.45, R * 0.4, R * 0.62, 0, 0); c.fill(); c.restore(); }
    c.fillStyle = '#c98a3a'; c.beginPath(); c.arc(x, y, R * 0.13, 0, 7); c.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** The carving on each stone: two borders, a leaf and the moon, filled with old gold that wakes with the heart. */
function runes() {
  const make = (glow: boolean) => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d')!, r = rng(4);
    c.fillStyle = glow ? '#000' : '#fff'; c.fillRect(0, 0, 128, 256);
    if (!glow) for (let i = 0; i < 300; i++) { const v = 120 + r() * 135, x = r() * 128, y = 128 + r() * 128; c.fillStyle = `rgba(${v},${v * 0.98},${v},.35)`; c.beginPath(); c.ellipse(x, y, 4 + r() * 13, 3 + r() * 7, r() * 3, 0, 7); c.fill(); }
    if (!glow) for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(70,60,66,.6)'; c.lineWidth = 2 + r() * 2; let x = r() * 128, y = 128 + r() * 128; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo((x += (r() - 0.5) * 40), (y += (r() - 0.5) * 40)); c.stroke(); }
    c.save(); c.beginPath(); c.rect(0, 0, 128, 128); c.clip();
    if (!glow) for (let i = 0; i < 160; i++) { const v = 170 + r() * 85; c.strokeStyle = `rgba(${v},${v},${v},.4)`; c.lineWidth = 2 + r() * 6; const x = r() * 128, y = r() * 128; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + r() * 24, y + (r() - 0.5) * 12); c.stroke(); }
    const draw = (col: string, w: number, off: number) => {
      c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 20 + off); c.lineTo(128, 20 + off); c.moveTo(0, 108 + off); c.lineTo(128, 108 + off); c.stroke();
      c.beginPath(); c.moveTo(10, 64 + off); c.quadraticCurveTo(38, 34 + off, 66, 64 + off); c.quadraticCurveTo(38, 94 + off, 10, 64 + off); c.moveTo(10, 64 + off); c.lineTo(52, 64 + off); c.stroke(); c.beginPath(); c.arc(98, 64 + off, 15, 0.7, 5.5); c.stroke();
    };
    if (glow) draw('#fff', 4, 0); else { draw('rgba(50,42,44,.8)', 9, -1); draw('#b98d45', 4, 0); }
    c.restore();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  return { face: make(false), glow: make(true) };
}
