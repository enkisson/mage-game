import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { BONE_INDEX, BoneName, CROWN, HEART, J, JAW_REST, STUMP, flex, girth, knotOf, low, onHead, unlift } from './elk-rig';
import { Uni, amber, bends, hide, rides, shade, unlamped } from './elk-paint';
import { elkGeometry } from './elk-skin';
import { clamp, ease, lerp, noise, rng, smooth } from './math';
import { clumpGeometry, gust, limb, sway, tint } from './leaves';
import { height } from './world';
import { ElkTree } from './elk-tree';
import type { Beast, Blow, Leg } from './beast';
import type { Hit } from './solids';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (s: string) => new THREE.Color(s);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), a3 = V(), b3 = V(), c3 = V(), YUP = V(0, 1, 0);

/** One hanging thing: a ribbon, a beard of moss, a cord with a lantern on it. */
interface Strand { bone: number; bends: boolean; at: THREE.Vector3; p: THREE.Vector3[]; q: THREE.Vector3[]; step: number; width: number; mesh: THREE.Mesh; end: THREE.Object3D | null; heavy: number }
/** Soft light in the air: an ember from the stump, a breath from the mouth. */
interface Mote { p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; k: number; s0: number; s1: number; tone: THREE.Color }
interface Cloud { points: THREE.Points; list: Mote[]; next: number }
/** Solid scraps that fly, bounce and lie: splinters and drops of amber, clods of earth. */
interface Bit { p: THREE.Vector3; v: THREE.Vector3; axis: THREE.Vector3; turn: number; spin: number; age: number; life: number; s: number; sap: boolean; down: boolean }
interface Bits { im: THREE.InstancedMesh; list: Bit[]; next: number }
const SAP = C('#ffa62c'), RESIN = C('#7a2f0c'), ROSE = C('#ecc9d2'), WHITE = C('#ffffff'), BLOOM = C('#ff8a78'), SNOW = C('#bfe0ff'), c2 = new THREE.Color(), EMBER = C('#ff9a3c'), FIRE = C('#ffae5c'), MIST = C('#d9d4c0'), GOLD = C('#ffcf7a');

export class BeastBody {
  private mesh: THREE.SkinnedMesh;
  private fur!: THREE.SkinnedMesh;
  private tree!: ElkTree;
  private sung = 0;
  private rigid: { bone: number; g: THREE.Object3D }[] = [];
  private uni: Uni = { uTime: { value: 0 }, uHeat: { value: 0.25 }, uPulse: { value: 0 }, uCall: { value: 0 }, uLag: { value: V() }, uMane: { value: V() }, uManeWas: { value: V() }, uOpen: { value: 0 }, uSit: { value: new THREE.Vector2() } };
  private knots: { halo: THREE.Sprite; broke: THREE.IUniform; m: THREE.Mesh; teeth: THREE.Group; drip: THREE.Mesh; out: THREE.Vector3; d: THREE.Vector3; size: THREE.Vector3 }[] = [];
  private heart!: THREE.Mesh;
  private heartHalo!: THREE.Sprite;
  private stumpHalo!: THREE.Sprite;
  private coal!: { eye: THREE.MeshBasicMaterial; halo: THREE.Sprite };
  private hurt = 0;
  private lids: { m: THREE.Mesh; open: number; shut: number }[] = [];
  private strands: Strand[] = [];
  private get horn() { return (this.palm ??= this.beast.solids.filter((s) => s.kind === 'antler' && s.tree === -90)); }
  private palm?: Beast['solids'];
  private leafTips: THREE.Vector3[] = [];
  private fall!: THREE.InstancedMesh;
  private tick = 0;
  private hit: Hit = { t: 0, dist: 0, n: V(), c: V() };
  private leaves: { p: THREE.Vector3; v: THREE.Vector3; spin: number; age: number; life: number; rest: boolean; s: number }[] = [];
  private embers!: Cloud;
  private breath!: Cloud;
  private dust!: Cloud;
  private chips!: Bits;
  private clods!: Bits;
  private sap!: Bits;
  private flash!: THREE.Sprite;
  private flashed = 0;
  private wounds = [0, 0, 0, 0];
  private ringTo = 60;
  private ringK = 1.1;
  private light = new THREE.PointLight('#ff9a3a', 40, 17, 1.7);
  private manes: { t: number; v: THREE.Vector3 }[] = [];
  private glowTex: THREE.Texture;
  private ring = 99;
  private time = 0;
  private r = rng(91);

  constructor(readonly scene: THREE.Scene, readonly beast: Beast, readonly leaf: THREE.Texture) {
    this.glowTex = this.halo();
    this.mesh = this.skeleton(new THREE.SkinnedMesh(elkGeometry(), hide(this.uni, false)));
    this.mesh.customDepthMaterial = shade(this.uni, false, true);
    this.coat();
    this.crown();
    this.face();
    this.amber();
    this.garden();
    this.relics(); this.ice();
    {
      const g = this.mesh.geometry, P = g.attributes.position, N = g.attributes.normal, F = g.attributes.flow, list: number[] = [];
      for (let i = 0; i < P.count; i++) if (P.getY(i) > 7 && P.getY(i) < 13.5 && P.getZ(i) > -4 && P.getZ(i) < 5 && F.getW(i) >= 0) list.push(i);
      this.tree = new ElkTree((p) => { let best = 1.6, at = -1; for (const i of list) { const d = a3.fromBufferAttribute(P, i).distanceTo(p); if (d < best) { best = d; at = i; } } return at < 0 ? null : { p: V().fromBufferAttribute(P, at), n: V().fromBufferAttribute(N, at) }; });
    } this.scene.add(this.tree.group, this.tree.ring);
    this.air();
    this.shadow();
    this.scene.add(this.light);
    this.update(0.016);
  }

  private skeleton(m: THREE.SkinnedMesh) {
    const bones = this.beast.bones.map((b) => { const o = new THREE.Bone(); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; o.matrixWorld = b; return o; });
    m.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  /** Its shadow needs no wrinkles: a second list of triangles, a sixth as long, over the same points. */
  private shadow() {
    const g = this.mesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, I = g.index!, full = I.count, cell = 0.17, first = new Map<number, number>(), stand = new Uint32Array(P.count), out: number[] = [], seen = new Set<number>();
    for (let i = 0; i < P.count; i++) {
      const key = ((Math.round(P.getX(i) / cell) + 128) * 256 * 256 + (Math.round(P.getY(i) / cell) + 16) * 256 + Math.round(P.getZ(i) / cell) + 128) * 64 + SI.getX(i);
      if (!first.has(key)) first.set(key, i); stand[i] = first.get(key)!;
    }
    for (let t = 0; t < full; t += 3) {
      const a = stand[I.getX(t)], b = stand[I.getX(t + 1)], c = stand[I.getX(t + 2)]; if (a === b || b === c || a === c) continue;
      const m = Math.min(a, b, c), M2 = Math.max(a, b, c), key = (m * P.count + (a + b + c - m - M2)) * 2 + (((a < b ? 1 : 0) + (b < c ? 1 : 0) + (c < a ? 1 : 0)) & 1); if (seen.has(key)) continue; seen.add(key); out.push(a, b, c);
    }
    const all = new Uint32Array(full + out.length); for (let i = 0; i < full; i++) all[i] = I.getX(i); all.set(out, full);
    g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, full);
    this.mesh.onBeforeShadow = () => g.setDrawRange(full, out.length); this.mesh.onAfterShadow = () => g.setDrawRange(0, full);
  }

  /** Fur, grown blade by blade out of the skin and combed along it: short on the flanks, loose on the mane. */
  private coat() {
    const g = this.mesh.geometry, r = rng(5), P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, E = g.attributes.ext, A = g.attributes.ao, F = g.attributes.flow, I = g.index!;
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, tri = I.count / 3;
    const pos: number[] = [], nor: number[] = [], col: number[] = [], ext: number[] = [], flow: number[] = [], ao: number[] = [], tip: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], from: number[] = [];
    const n = V(), t = V(), side = V(), q = V(), c = new THREE.Color();
    for (let i = 0; i < tri; i++) {
      const v = I.getX(i * 3), f = E.getZ(v), shut = A.getX(v);
      if (f < 0.05 || shut < 0.4) continue;
      const v1 = I.getX(i * 3 + 1), v2 = I.getX(i * 3 + 2);
      a3.fromBufferAttribute(P, v1).sub(q.fromBufferAttribute(P, v)); b3.fromBufferAttribute(P, v2).sub(q);
      const area = c3.crossVectors(a3, b3).length() / 2, long = smooth(0.3, 0.38, f);
      let want = area * lerp(150, 62, long);
      while (want > 0) {
        if (want < 1 && r() > want) break;
        want--;
        let s = r(), u = r(); if (s + u > 1) { s = 1 - s; u = 1 - u; }
        const x = P.getX(v) + a3.x * s + b3.x * u, y = P.getY(v) + a3.y * s + b3.y * u, z = P.getZ(v) + a3.z * s + b3.z * u;
        n.fromBufferAttribute(N, v);
        t.fromBufferAttribute(F as THREE.BufferAttribute, v).add(a3.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(lerp(0.5, 0.42, long)));
        a3.fromBufferAttribute(P, v1).sub(q.fromBufferAttribute(P, v));
        t.addScaledVector(n, -t.dot(n)).normalize();
        const L = lerp(lerp(0.13, 0.3, clamp(f / 0.24, 0, 1)), 0.5, long) * (0.65 + r() * 0.7), W = L * lerp(0.085, 0.052, long) * (0.7 + r() * 0.7);
        side.crossVectors(t, n).normalize();
        from.push(v); const base = pos.length / 3, tone = (0.86 + r() * 0.28) * (0.84 + noise(x * 2.2 + z, y * 0.8 + z * 1.5) * 0.32), up = lerp(0.2, 0.17, long) * (0.5 + r() * 0.9);
        const row = (k: number, w: number, h: number, sh: number, tp: number) => {
          for (const m of w ? [-1, 1] : [0]) {
            q.set(x, y, z).addScaledVector(t, L * k).addScaledVector(n, h * L - 0.012).addScaledVector(side, m * w * W);
            pos.push(q.x, q.y, q.z);
            q.copy(n).addScaledVector(t, 0.12).addScaledVector(side, m * 0.3).normalize(); nor.push(q.x, q.y, q.z);
            c.fromBufferAttribute(K as THREE.BufferAttribute, v).multiplyScalar(sh * tone); col.push(c.r, c.g, c.b);
            ext.push(0, E.getY(v), f, 0); flow.push(t.x, t.y, t.z, Math.min(0, F.getW(v))); ao.push(clamp(shut * lerp(0.9, 1.06, k), 0, 1)); tip.push(tp * L);
            for (let j = 0; j < 4; j++) { si.push(SI.getComponent(v, j)); sw.push(SW.getComponent(v, j)); }
          }
        };
        row(0, 0.7, 0, 0.92, 0); row(0.45, 1, up * 0.8, 1, 0.35); row(1, 0, up * 0.5, lerp(1.12, 1.16, long), 1);
        idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
      }
    }
    const o = new THREE.BufferGeometry(), at = (name: string, a: number[], s: number) => o.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
    at('position', pos, 3); at('normal', nor, 3); at('color', col, 3); at('ext', ext, 4); at('flow', flow, 4); at('ao', ao, 1); at('tip', tip, 1); at('skinWeight', sw, 4);
    // the blades lie in the buffer in no order, so that far away any first part of them is an even, thinner coat
    for (let i = idx.length / 9 - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); for (let k = 0; k < 9; k++) { const h = idx[i * 9 + k]; idx[i * 9 + k] = idx[j * 9 + k]; idx[j * 9 + k] = h; } }
    for (const name of ['sitL', 'sitR', 'sitLn', 'sitRn']) { const src = g.attributes[name], a = src.array as Int16Array | Int8Array, d = a instanceof Int16Array ? new Int16Array(from.length * 20) : new Int8Array(from.length * 20); from.forEach((v, i) => { for (let k = 0; k < 20; k++) d[i * 20 + k] = a[v * 4 + (k & 3)]; }); o.setAttribute(name, new THREE.BufferAttribute(d, 4, true)); }
    o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); o.setIndex(idx);
    this.fur = this.skeleton(new THREE.SkinnedMesh(o, hide(this.uni, true)));
    this.fur.castShadow = false; // blades shading each other only makes ladders
    const blades = idx.length / 9; this.fur.onBeforeRender = (_r, _s, cam) => { o.setDrawRange(0, 9 * Math.floor(blades * lerp(1, 0.4, smooth(26, 80, a3.setFromMatrixPosition(cam.matrixWorld).distanceTo(this.beast.pos) - 6)))); };
  }

  private pin(bone: BoneName) {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    this.scene.add(g); this.rigid.push({ bone: BONE_INDEX[bone], g });
    return g;
  }

  /** The living side of the crown: twigs from the sculpted boughs, and an autumn maple's leaves on them. */
  private crown() {
    const r = rng(17), head = this.pin('head'), parts: THREE.BufferGeometry[] = [], tips: { p: THREE.Vector3; s: number }[] = [], dark = C('#4a3a2c'), pale = C('#8d7c66'), k = new THREE.Color();
    let seed = 1;
    const twig = (from: THREE.Vector3, dir: THREE.Vector3, L: number, rad: number, depth: number) => {
      const mid = from.clone().addScaledVector(dir, L * 0.5).add(V((r() - 0.5) * 0.2, 0.1 * L, (r() - 0.5) * 0.2)), end = from.clone().addScaledVector(dir, L).add(V(0, 0.25 * L, 0));
      for (const [p, q, ra, rb] of [[from, mid, rad, rad * 0.7], [mid, end, rad * 0.7, rad * 0.28]] as [THREE.Vector3, THREE.Vector3, number, number][]) parts.push(tint(limb(p, q, ra, rb, { sides: 5, rings: 2, cap: false, seed: seed++, bend: 0.05 }), (v) => k.copy(dark).lerp(pale, noise(v.x * 9 + v.y * 4, v.z * 9))));
      if (depth > 0) for (let i = 0; i < 2; i++) twig(i ? mid : end.clone().lerp(mid, 0.2), dir.clone().add(V((r() - 0.5) * 1.5, r() * 0.7, (r() - 0.5) * 1.5)).normalize(), L * (0.5 + r() * 0.25), rad * 0.6, depth - 1);
      else tips.push({ p: end, s: 0.55 + r() * 0.35 });
    };
    CROWN.forEach((b, i) => {
      if (b.bone) return;
      const n = i === 0 ? 14 : b.solid ? 8 : 5;
      for (let j = 0; j < n; j++) {
        const t = lerp(i === 0 ? 0.34 : 0.4, 0.98, (j + r() * 0.5) / n), p = b.curve.getPointAt(t), tan = b.curve.getTangentAt(t);
        twig(p, tan.clone().multiplyScalar(0.7).add(V((r() - 0.5) * 1.6 + 0.2, 0.2 + r() * 0.6, (r() - 0.5) * 1.6)).normalize(), lerp(0.65, 1.3, r()), girth(b, t) * 0.4 + 0.012, r() < 0.65 ? 1 : 0);
      }
      tips.push({ p: b.pts[b.pts.length - 1].clone(), s: 0.75 });
    });
    const wood = new THREE.Mesh(mergeGeometries(parts), bends(new THREE.MeshLambertMaterial({ vertexColors: true }), this.uni));
    wood.castShadow = wood.receiveShadow = true; wood.customDepthMaterial = shade(this.uni); wood.frustumCulled = false;
    head.add(wood);
    // leaves: crimson within, gold at the light
    for (const o of tips.slice()) if (o.p.y > 13.4) for (let i = 0; i < 2; i++) { const a = r() * 6.283; tips.push({ p: o.p.clone().add(V(Math.cos(a) * o.s * 0.7, (r() - 0.6) * o.s * 0.6, Math.sin(a) * o.s * 0.7)), s: o.s * (0.6 + r() * 0.35) }); }
    const mat = rides(sway(new THREE.MeshLambertMaterial({ map: this.leaf, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#5a1c05', emissiveIntensity: 0.75 }), 0.05, false, [2.2, 4]), this.uni);
    const im = new THREE.InstancedMesh(clumpGeometry(9, 12), mat, tips.length), tones = ['#50122a', '#982420', '#cc3f1e', '#ea6f26', '#ffb04a'].map(C), sun = V(-0.52, 0.62, 0.42).normalize();
    // painted as a few great masses: gold where the sun strikes the crown, wine-dark beneath and within
    const mass = tips.map((t) => { let n = 0; const c = V(); for (const o of tips) if (o.p.distanceTo(t.p) < 1.9) { c.add(o.p); n++; } return c.divideScalar(n); }), heart = V(); for (const t of tips) heart.addScaledVector(t.p, 1 / tips.length);
    tips.forEach((t, i) => {
      const hole = noise(t.p.x * 0.62 + 3, t.p.y * 0.62 + t.p.z * 0.5), s = t.s * lerp(0.95, 1.3, smooth(0.32, 0.5, hole)), high = clamp(0.56 + a3.subVectors(t.p, heart).dot(sun) * 0.13 + b3.subVectors(t.p, mass[i]).dot(sun) * 0.34 + (r() - 0.5) * 0.12, 0, 0.999), at = high * 4, i0 = Math.floor(at);
      im.setMatrixAt(i, M.compose(t.p, Q.setFromEuler(new THREE.Euler(r() * 0.8, r() * 6.3, r() * 0.8)), V(s, s * 0.8, s)));
      im.setColorAt(i, tones[i0].clone().lerp(tones[Math.min(4, i0 + 1)], smooth(0.25, 0.75, at - i0)).multiplyScalar(0.94 + r() * 0.12));
    });
    im.castShadow = true; im.frustumCulled = false; head.add(im);
    this.leafTips = tips.map((t) => t.p);
  }

  /** One eye still an elk's, dark and wet; the other a coal of amber looking out through the bark. */
  private face() {
    const paint = (draw: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; draw(cv.getContext('2d')!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    // the pupil sits at the middle of the front half of the ball
    const iris = (rim: string, stops: [number, string][], rays: string, slit: number) => paint((c) => {
      c.fillStyle = rim; c.fillRect(0, 0, 256, 256);
      c.save(); c.translate(64, 128); c.scale(1, 1.5);
      const g = c.createRadialGradient(0, 0, 6, 0, 0, 52); for (const [k, s] of stops) g.addColorStop(k, s); g.addColorStop(1, rim);
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 52, 0, 7); c.fill();
      c.strokeStyle = rays; c.lineWidth = 1.3; for (let i = 0; i < 60; i++) { const a = i * 0.1047; c.beginPath(); c.moveTo(Math.cos(a) * 15, Math.sin(a) * 13); c.lineTo(Math.cos(a) * 40, Math.sin(a) * 38); c.stroke(); }
      // light gathers low in the iris, as it does in a wet eye
      const l = c.createRadialGradient(0, 26, 2, 0, 20, 34); l.addColorStop(0, 'rgba(255,214,140,.42)'); l.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = l; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.fill();
      c.restore();
      c.fillStyle = '#080302'; c.beginPath(); c.ellipse(64, 128, slit > 20 ? 24 : 21, slit, 0, 0, 7); c.fill();
    });
    // lids painted like the skin they belong to: folds, and a dark wet edge
    const lidSkin = (tone: THREE.Color) => paint((c) => {
      const css = (k: number) => '#' + tone.clone().multiplyScalar(k).getHexString();
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, css(0.8)); g.addColorStop(0.6, css(1.05)); g.addColorStop(0.8, css(0.75)); g.addColorStop(0.9, '#1c0f0a'); g.addColorStop(1, '#120907'); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
      const r = rng(3);
      for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 205, L = 8 + r() * 16; c.strokeStyle = css(0.7 + r() * 0.6); c.globalAlpha = 0.5; c.lineWidth = 2 + r() * 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L * 0.5, y + 3, x + L, y + 6); c.stroke(); }
      c.globalAlpha = 0.75; c.strokeStyle = css(0.42); c.lineWidth = 5; for (const y of [120, 158, 190]) { c.beginPath(); for (let x = 0; x <= 256; x += 8) c.lineTo(x, y + Math.sin(x * 0.0736 + y) * 5); c.stroke(); }
      c.globalAlpha = 1;
    });
    // the colour of the skin round each eye, taken from the sculpture itself
    const P = this.mesh.geometry.attributes.position, K = this.mesh.geometry.attributes.color, around = (at: THREE.Vector3) => { const sum = new THREE.Color(0, 0, 0); let n = 0; for (let i = 0; i < P.count; i++) { const d = a3.fromBufferAttribute(P, i).distanceTo(at); if (d > 0.3 && d < 0.46) { sum.r += K.getX(i); sum.g += K.getY(i); sum.b += K.getZ(i); n++; } } return sum.multiplyScalar(0.62 / Math.max(1, n)).lerp(C('#5a3522'), 0.45); };
    const head = this.pin('head'), ball = new THREE.SphereGeometry(0.212, 28, 18);
    for (const s of [1, -1]) {
      const wild = s > 0, at = onHead(1.03, 0.115, s * (wild ? 0.49 : 0.4));
      const map = wild ? iris('#1a0d06', [[0, '#ffe88e'], [0.35, '#ffb02a'], [0.72, '#d4560a'], [0.93, '#4a1804']], 'rgba(130,48,0,.45)', 13) : iris('#0c0605', [[0, '#f2fbff'], [0.4, '#a5d8f2'], [0.75, '#4c8fc0'], [0.94, '#142c48']], 'rgba(20,60,110,.5)', 24);
      const e = new THREE.Mesh(ball, wild ? new THREE.MeshBasicMaterial({ map, toneMapped: false }) : new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.6 }));
      // sphere uv x = .25 looks along +z; turn that to the side and a little ahead
      e.position.copy(at); e.rotation.set(0.08, s * 0.98, 0, 'YXZ'); head.add(e);
      const lidMat = new THREE.MeshLambertMaterial({ map: lidSkin(around(at)), side: THREE.DoubleSide });
      const half = new THREE.SphereGeometry(0.228, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const upper = new THREE.Mesh(half, lidMat), lower = new THREE.Mesh(half, lidMat);
      for (const [m, open, shut] of [[upper, -0.42, 0.3], [lower, Math.PI + 0.5, Math.PI + 0.22]] as [THREE.Mesh, number, number][]) { m.position.copy(at); m.rotation.order = 'YXZ'; m.rotation.y = s * 1.16; head.add(m); this.lids.push({ m, open, shut }); }
      const glint = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff8e4', toneMapped: false }));
      for (const [y, z, k] of [[0.06, 0.1, 0.021], [-0.05, 0.04, 0.009]]) { const o = glint.clone(); o.position.copy(at).add(a3.set(s * 0.17, y, z).setLength(0.213)); o.scale.setScalar(k); head.add(o); }
      if (!wild) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.halo(['rgba(190,232,255,1)', 'rgba(110,180,240,.4)', 'rgba(70,130,220,.1)', 'rgba(60,110,220,0)']), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5, fog: false })); h.scale.setScalar(0.85); h.position.copy(at).add(V(-0.24, 0.02, 0.1)); head.add(h); }
      if (wild) { const h = this.glow(0.95, 0.45); h.position.copy(at).add(V(0.24, 0.02, 0.1)); head.add(h); this.coal = { eye: e.material as THREE.MeshBasicMaterial, halo: h }; }
    }
    // worn ivory: six cropping teeth in the lower jaw, and the grinders behind
    const jaw = this.pin('jaw'), ivory = new THREE.MeshLambertMaterial({ vertexColors: true }), low3 = (a: number, u: number, s: number) => onHead(a, u, s).sub(J.jaw).applyAxisAngle(V(1, 0, 0), JAW_REST).add(J.jaw), root = C('#7d5f38'), tip = C('#e2d2a8'), k = new THREE.Color();
    const tooth = (a: THREE.Vector3, b: THREE.Vector3, w: number, thin: number) => {
      const d = b.clone().sub(a), L = d.length(), g = tint(new THREE.CapsuleGeometry(w, L, 3, 8), (p) => k.copy(root).lerp(tip, smooth(-L * 0.4, L * 0.5, p.y))); g.scale(1, 1, thin);
      return g.applyMatrix4(M.compose(a.clone().lerp(b, 0.5), Q.setFromUnitVectors(YUP, d.normalize()), V(1, 1, 1)));
    };
    const below: THREE.BufferGeometry[] = [], above: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) { const q = (i - 2.5) * 0.062, a = 2.62 - q * q * 3; below.push(tooth(low3(a, -0.32, q), low3(a + 0.05, -0.215, q * 1.15), 0.037, 0.6)); }
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const a = 1.5 + i * 0.1; above.push(tooth(onHead(a, -0.25, s * 0.165), onHead(a, -0.285, s * 0.16), 0.056, 1)); below.push(tooth(low3(a, -0.42, s * 0.145), low3(a, -0.385, s * 0.145), 0.054, 1)); }
    jaw.add(new THREE.Mesh(mergeGeometries(below), ivory)); head.add(new THREE.Mesh(mergeGeometries(above), ivory));
  }

  private halo(stops = ['rgba(255,190,90,1)', 'rgba(255,130,30,.45)', 'rgba(255,90,10,.1)', 'rgba(255,80,0,0)']) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d')!, g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach((s, i) => g.addColorStop([0, 0.25, 0.6, 1][i], s));
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  private glow(size: number, o: number) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false }));
    s.scale.setScalar(size);
    return s;
  }
  /** A drop of old resin: fuller on one side, dimpled, and quite smooth. */
  private drop(detail: number, seed: number, lobes: number) {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('normal').deleteAttribute('uv')), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      a3.fromBufferAttribute(P, i);
      const k = 1 + lobes * (0.5 * Math.sin(a3.x * 2.3 + seed) * Math.sin(a3.y * 1.9 + seed * 1.7) + 0.32 * Math.sin(a3.z * 3.1 + a3.y * 2.2 + seed * 2.3) + 0.2 * Math.sin(a3.x * 4.3 - a3.z * 3.7 + seed));
      P.setXYZ(i, a3.x * k, a3.y * k, a3.z * k);
    }
    g.computeVertexNormals(); return g;
  }
  private amber() {
    const chest = this.pin('loin');
    this.heart = new THREE.Mesh(this.drop(18, 1.2, 0.17), amber(this.uni, { value: 0 }, 2.2, true));
    this.heart.position.copy(HEART); this.heart.rotation.set(0.25, 0.3, -0.28); chest.add(this.heart);
    this.heartHalo = this.glow(4.2, 0.5); this.heartHalo.position.copy(HEART).add(V(-0.75, 0, 0)); chest.add(this.heartHalo);
    const stump = this.pin('stump');
    this.stumpHalo = this.glow(2.4, 0.3); this.stumpHalo.position.copy(STUMP.rim).add(V(0, -0.45, 0.1)); stump.add(this.stumpHalo);
    this.beast.legs.forEach((l, i) => {
      const K = knotOf(l.front, l.side), g = this.pin((l.front ? 'rad' : 'met') + (l.side > 0 ? 'L' : 'R') as BoneName), broke = { value: 0 }, d = V(K.dir.x * l.side, K.dir.y, K.dir.z);
      const m = new THREE.Mesh(this.drop(9, 2 + i * 1.3, 0.14), amber(this.uni, broke, 2.0)), at = V(K.at.x * l.side, K.at.y, K.at.z);
      m.position.copy(at).addScaledVector(d, -K.r * 0.3); m.quaternion.setFromUnitVectors(V(0, 0, 1), d); m.scale.set(K.r * 0.98, K.r * 1.12, K.r * 0.74);
      const halo = this.glow(1.9, 0.5); halo.position.copy(at).addScaledVector(d, K.r * 0.55);
      const { teeth, drip } = this.wound(i); teeth.position.copy(at).addScaledVector(d, -K.r * 0.25); teeth.quaternion.copy(m.quaternion); teeth.scale.setScalar(K.r); teeth.visible = false;
      g.add(m, halo, teeth); this.knots.push({ halo, broke, m, teeth, drip, out: m.position.clone(), d: d.multiplyScalar(-K.r * 0.62), size: m.scale.clone() });
    });
  }

  /** What the blow leaves: a bowl of torn wood, white splinters driven outward, shards of amber still in the rim, and one long run of sap. */
  private wound(seed: number) {
    const r = rng(300 + seed), teeth = new THREE.Group(), dark = C('#2a130a'), mid = C('#8a5a32'), pale = C('#e9d2a0'), hot = C('#ff8a1e');
    const bowl = new THREE.SphereGeometry(1.06, 28, 9, 0, 6.2832, 0, Math.PI * 0.56).rotateX(-Math.PI / 2), P = bowl.attributes.position, col: number[] = [];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(y, x), R = Math.hypot(x, y), grain = Math.abs(Math.sin(a * 11 + Math.sin(a * 5 + seed) * 1.5)), k = 1 + (grain - 0.5) * 0.12;
      P.setXYZ(i, x * k, y * k * 1.1, z * 0.62 + (grain - 0.5) * 0.14);
      const c = dark.clone().lerp(mid, smooth(0.25, 0.95, R) * (0.35 + grain * 0.5)).lerp(pale, smooth(0.8, 1.08, R) * grain * 0.6).lerp(hot, (1 - grain) * smooth(0.5, 0.0, R) * 0.45); col.push(c.r, c.g, c.b);
    }
    bowl.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); bowl.computeVertexNormals();
    teeth.add(new THREE.Mesh(bowl, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#1c0a03' })));
    // the wood burst outward: long white splinters lie back over the bark, most of them on one side
    const out: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 17; i++) {
      const a = 0.7 + seed + (i / 17) * 6.283 + (r() - 0.5) * 0.3, big = 0.5 + 0.5 * Math.cos(a - 0.7 - seed), L = 0.45 + r() * 0.45 + big * 0.85, lift = 0.25 + r() * 0.75;
      out.push(new THREE.ConeGeometry(0.1 + r() * 0.07, L, 4).translate(0, L * 0.4, 0).applyMatrix4(M.compose(V(Math.cos(a) * 0.98, Math.sin(a) * 1.08, 0.1), Q.setFromUnitVectors(YUP, V(Math.cos(a) * 0.9, Math.sin(a) * 0.9, lift).normalize()), V(1, 1, 0.45))));
    }
    for (let i = 0; i < 8; i++) {
      const a = seed * 2 + (i / 8) * 6.283 + (r() - 0.5) * 0.5, L = 0.3 + r() * 0.5;
      glass.push(new THREE.ConeGeometry(0.12 + r() * 0.12, L, 4).translate(0, L * 0.35, 0).applyMatrix4(M.compose(V(Math.cos(a) * 0.8, Math.sin(a) * 0.88, -0.02), Q.setFromUnitVectors(YUP, V(-Math.cos(a) * 0.6, -Math.sin(a) * 0.6, 0.6 + r() * 0.5).normalize()), V(1, 1, 0.6))));
    }
    const sap = () => new THREE.MeshPhongMaterial({ color: '#ff9a2a', emissive: '#b0420a', specular: '#ffe0a0', shininess: 60 });
    teeth.add(new THREE.Mesh(mergeGeometries([...out, this.teeth(seed)]), new THREE.MeshLambertMaterial({ color: '#e6cf9c', emissive: '#3a1c08', side: THREE.DoubleSide, flatShading: true })), new THREE.Mesh(mergeGeometries(glass), Object.assign(sap(), { flatShading: true })));
    const run = [[0.0, 0.1], [0.26, 0.06], [0.24, -0.04], [0.15, -0.14], [0.095, -0.32], [0.07, -0.55], [0.075, -0.75], [0.12, -0.88], [0.1, -0.96], [0, -1]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
    const drip = new THREE.Mesh(new THREE.LatheGeometry(run, 9), sap()); drip.position.set(0, -0.86, 0.3); teeth.add(drip);
    return { teeth, drip };
  }

  /** A ragged ring of splinters. */
  private teeth(seed: number) {
    const r = rng(60 + seed), all: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * 6.283 + r() * 0.4, L = 0.5 + r() * 0.75, g = new THREE.ConeGeometry(0.12 + r() * 0.1, L, 4).translate(0, L * 0.35, 0);
      all.push(g.applyMatrix4(M.compose(V(Math.cos(a) * 0.86, Math.sin(a) * 0.98, 0.05), Q.setFromUnitVectors(YUP, V(Math.cos(a) * (r() * 0.7 - 0.25), Math.sin(a) * (r() * 0.7 - 0.25), 0.8).normalize()), V(1, 1, 0.6))));
    }
    return mergeGeometries(all);
  }

  /** What has taken root on its back: moss, ferns, small flowers. */
  private garden() {
    const r = rng(41), g = this.mesh.geometry, P = g.attributes.position, N = g.attributes.normal, E = g.attributes.ext, SI = g.attributes.skinIndex, A = g.attributes.ao;
    const pins = new Map<number, THREE.Group>(), names = Object.keys(BONE_INDEX) as BoneName[];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    {
      const c = cv.getContext('2d')!;
      for (let i = 0; i < 25; i++) for (const s of [-1, 1]) {
        const t = i / 25, x = 8 + t * 240, L = 58 * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.16)) + 2, v = 130 + t * 110 + r() * 20;
        c.fillStyle = `rgb(${v},${v},${v * 0.86})`; c.beginPath(); c.moveTo(x - 2, 64); c.quadraticCurveTo(x + 2 + L * 0.1, 64 + s * L * 0.6, x + L * 0.42 + 5, 64 + s * L); c.quadraticCurveTo(x + 11 + L * 0.2, 64 + s * L * 0.45, x + 10, 64); c.fill();
      }
      c.strokeStyle = 'rgb(105,100,70)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 64); c.lineTo(250, 64); c.stroke();
    }
    const fern = new THREE.CanvasTexture(cv); fern.colorSpace = THREE.SRGBColorSpace; fern.anisotropy = 4;
    const frond = () => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9 + r() * 0.4, dx = Math.cos(a), dz = Math.sin(a), L = 0.6 + r() * 0.35;
        for (let i = 0; i <= 5; i++) {
          const t = i / 5, y = Math.sin(t * 2.35) * L * 0.62, x = t * L * 0.95;
          for (const m of [-1, 1]) { pos.push(dx * x - dz * m * 0.17, y + 0.04, dz * x + dx * m * 0.17); uv.push(t, m * 0.5 + 0.5); }
          if (i) { const b = pos.length / 3 - 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
        }
      }
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); o.computeVertexNormals();
      const nn = o.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
      return o;
    };
    const petals = mergeGeometries([0, 1, 2, 3, 4].map((k) => new THREE.CircleGeometry(0.034, 7).scale(1.25, 0.8, 1).translate(0.046, 0, 0).rotateY(0.35).rotateZ(k * 1.257).rotateX(-1.45).translate(0, 0.1, 0)));
    // arching blades: `drop` is how far each one bows over; narrow for sedge, broad for the plants of the shade
    const blades = (n: number, L: number, w: number, drop: number, shape: (t: number) => number, dark: string, light: string) => {
      const pos: number[] = [], col: number[] = [], idx: number[] = [], A0 = C(dark), B0 = C(light), k = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + r() * 0.6, l = L * (0.7 + r() * 0.6), out = 0.35 + r() * 0.5, dx = Math.cos(a), dz = Math.sin(a), tone = 0.8 + r() * 0.4;
        for (let j = 0; j <= 6; j++) {
          const t = j / 6, x = l * t * out, y = l * (t - t * t * drop), W = w * shape(t);
          for (const m of [-1, 0, 1]) { pos.push(dx * x - dz * m * W, y + Math.abs(m) * W * 0.35, dz * x + dx * m * W); k.copy(A0).lerp(B0, t * 0.8 + Math.abs(m) * 0.2).multiplyScalar(tone * (m ? 1 : 0.8)); col.push(k.r, k.g, k.b); }
          if (j) { const b = pos.length / 3 - 6; idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4); }
        }
      }
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx); o.computeVertexNormals();
      const nn = o.attributes.normal; for (let i = 0; i < nn.count; i++) { a3.fromBufferAttribute(nn, i); if (a3.y < 0) a3.negate(); a3.y += 0.8; a3.normalize(); nn.setXYZ(i, a3.x, a3.y, a3.z); }
      return o;
    };
    const bells = mergeGeometries([0, 1, 2, 3].flatMap((i) => {
      const a = i * 1.7, h = 0.34 + i * 0.05, top = V(Math.cos(a) * 0.15, h, Math.sin(a) * 0.15), stem = tint(limb(V(), top, 0.009, 0.006, { sides: 4, rings: 3, cap: false, bend: 0.12 }), () => C('#5d7340')).toNonIndexed();
      const cup = tint(new THREE.LatheGeometry([[0.004, 0], [0.026, -0.012], [0.038, -0.045], [0.05, -0.078], [0.068, -0.094]].map(([x, y]) => new THREE.Vector2(x, y)), 7).translate(top.x, top.y, top.z), (p) => C('#4c56b4').lerp(C('#a9b4f2'), smooth(0.02, 0.09, top.y - p.y))).toNonIndexed();
      for (const g of [stem, cup]) g.deleteAttribute('uv'); return [stem, cup];
    }));
    const painted = (sw: number) => sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#12190a' }), sw, false);
    const kinds = [
      { geo: clumpGeometry(8, 3), mat: sway(new THREE.MeshLambertMaterial({ map: this.leaf, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#252d08', emissiveIntensity: 0.6 }), 0.02, false), n: 90, size: [0.13, 0.26], tones: ['#76853a', '#8d8a3c', '#5f7034'], sink: 0.03, up: 0.6 },
      { geo: frond(), mat: sway(new THREE.MeshLambertMaterial({ map: fern, alphaTest: 0.45, side: THREE.DoubleSide, emissive: '#1c2a08' }), 0.05, true), n: 22, size: [0.42, 0.85], tones: ['#7ea348', '#9ab552', '#6d9148'], sink: 0.06, up: 0.68 },
      { geo: petals, mat: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#6a624c' }), n: 60, size: [0.8, 1.5], tones: ['#f4efdc', '#f6d98a'], sink: 0, up: 0.6 },
      { geo: blades(13, 0.62, 0.016, 0.62, (t) => 1.1 - t, '#4d5f24', '#b9b45c'), mat: painted(0.06), n: 26, size: [0.6, 1.15], tones: ['#ffffff', '#e8e2b8'], sink: 0.03, up: 0.5 },
      { geo: blades(7, 0.42, 0.085, 0.75, (t) => Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.95 + 0.08 * (1 - t), '#38561f', '#8db04c'), mat: painted(0.03), n: 16, size: [0.6, 1.1], tones: ['#ffffff', '#dfe8c0'], sink: 0.03, up: 0.6 },
      { geo: bells, mat: painted(0.05), n: 22, size: [0.8, 1.35], tones: ['#ffffff', '#dcd6ff'], sink: 0.02, up: 0.6 },
    ];
    const taken: THREE.Vector3[] = [], clear = this.beast.legs.map((l) => { const K = knotOf(l.front, l.side); return V(K.at.x * l.side, K.at.y, K.at.z); });
    for (const k of kinds) unlamped(k.mat);
    kinds.forEach((k, kind) => {
      const per = new Map<number, { m: THREE.Matrix4; c: THREE.Color }[]>();
      for (let i = 0, tries = 0; i < k.n && tries < 90000; tries++) {
        const v = Math.floor(r() * P.count);
        a3.fromBufferAttribute(P, v); b3.fromBufferAttribute(N, v); const ly = unlift(a3.y);
        if (A.getX(v) < 0.45 || ly < 1.8 || a3.distanceTo(HEART) < 2.1 || clear.some((p) => p.distanceTo(a3) < 1.25)) continue;
        if (E.getW(v) < 0.45 || b3.y < k.up) continue;
        // keep a clear path along the top for the rider, and nothing growing over the heart
        if ((kind === 1 || kind > 2) && Math.abs(a3.x) < 0.45) continue;
        if (kind === 1 && taken.some((p) => p.distanceTo(a3) < 0.55)) continue;
        if (kind === 1) taken.push(a3.clone());
        const s = lerp(k.size[0], k.size[1], r());
        Q.setFromUnitVectors(YUP, b3).multiply(new THREE.Quaternion().setFromAxisAngle(YUP, r() * 6.28));
        const bone = SI.getX(v), list = per.get(bone) ?? []; per.set(bone, list);
        list.push({ m: new THREE.Matrix4().compose(a3.addScaledVector(b3, -k.sink * s), Q, V(s, s, s)), c: C(k.tones[Math.floor(r() * k.tones.length)]).multiplyScalar(0.8 + r() * 0.4) });
        i++;
      }
      for (const [bone, list] of per) {
        let pin = pins.get(bone); if (!pin) { pin = this.pin(names[bone]); pins.set(bone, pin); }
        const im = new THREE.InstancedMesh(k.geo, k.mat, list.length);
        list.forEach((o, i) => { im.setMatrixAt(i, o.m); im.setColorAt(i, o.c); });
        im.frustumCulled = false; im.castShadow = im.receiveShadow = true; pin.add(im);
      }
    });
  }

  /** Old woven cloth: brushed along its length, folded dark at the edges, a line of stitched signs, worn to threads at the end. */
  private weave?: THREE.Texture;
  private woven() {
    if (this.weave) return this.weave;
    const cv = document.createElement('canvas'), W = (cv.width = 128), H = (cv.height = 512), c = cv.getContext('2d')!, r = rng(23);
    c.fillStyle = '#c9c4ba'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 520; i++) { const v = 120 + r() * 135; c.strokeStyle = `rgba(${v},${v * 0.97},${v * 0.9},.38)`; c.lineWidth = 2 + r() * 7; const x = r() * W, y = r() * H, L = 30 + r() * 110; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + (r() - 0.5) * 12, y + L * 0.3, x + (r() - 0.5) * 12, y + L * 0.6, x + (r() - 0.5) * 9, y + L); c.stroke(); }
    const g = c.createLinearGradient(0, 0, W, 0); for (const [t, a] of [[0, 0.5], [0.14, 0.1], [0.36, 0.28], [0.5, 0], [0.8, 0.12], [1, 0.5]]) g.addColorStop(t, `rgba(40,24,30,${a})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const d = c.createLinearGradient(0, 0, 0, H); d.addColorStop(0, 'rgba(40,24,30,.45)'); d.addColorStop(0.3, 'rgba(40,24,30,0)'); d.addColorStop(0.7, 'rgba(255,240,200,0)'); d.addColorStop(1, 'rgba(255,240,200,.35)'); c.fillStyle = d; c.fillRect(0, 0, W, H);
    // stitching
    c.strokeStyle = 'rgba(255,238,190,.9)'; c.lineWidth = 5; for (const y of [352, 418]) { c.beginPath(); for (let x = 8; x < W - 4; x += 6) c.lineTo(x, y + Math.sin(x * 0.3) * 1.5); c.stroke(); }
    c.lineWidth = 4; for (let i = 0; i < 4; i++) { const x = 19 + i * 30; c.beginPath(); c.moveTo(x, 366); c.lineTo(x + 12, 385); c.lineTo(x, 404); c.lineTo(x - 12, 385); c.closePath(); c.stroke(); }
    // threads and tears
    c.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < W; x += 5) { const notch = Math.abs(x / W - 0.5) * 2, y = H - 14 - (1 - notch) * 52 - r() * 48; c.fillRect(x, y, 3 + r() * 2.4, H); }
    for (const s of [0, 1]) for (let y = 0; y < H; y += 9) { const w = r() * r() * 9 + (y > 300 ? r() * 5 : 0); c.fillRect(s ? W - w : 0, y, w, 10); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.flipY = false;
    return (this.weave = t);
  }
  private strand(bone: BoneName, at: THREE.Vector3, n: number, step: number, width: number, colour: string, kind: 'cloth' | 'moss' | 'cord', heavy = 1) {
    const g = new THREE.BufferGeometry(), idx: number[] = [], col: number[] = [], c = C(colour), r = this.r;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3));
    for (let i = 0; i <= n; i++) { for (const m of [0, 1]) { const s = (kind === 'cloth' ? 1.25 - i * 0.02 : lerp(0.6, 1.2, i / n)) * (kind === 'cloth' ? 1 : 0.85 + ((i * 7 + m) % 3) * 0.08); col.push(c.r * s, c.g * s, c.b * s); } if (i) { const b = i * 2 - 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n + 1 }, (_, i) => [0, i / n, 1, i / n]).flat(), 2));
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: C(colour).multiplyScalar(kind === 'cloth' ? 0.16 : 0.22), ...(kind === 'cloth' ? { map: this.woven(), alphaTest: 0.5 } : {}) }));
    mesh.frustumCulled = false; mesh.castShadow = true; this.scene.add(mesh);
    const s: Strand = { bone: BONE_INDEX[bone], bends: bone === 'head', at, p: [], q: [], step, width, mesh, end: null, heavy };
    for (let i = 0; i <= n; i++) { s.p.push(V(1e6)); s.q.push(V(r())); }
    this.strands.push(s);
    return s;
  }

  /** Winter hangs from the bare side in ice: off the horn of bone, the jaw, the belly and the point of the elbow. */
  private ice() {
    const r = this.r, by = new Map<BoneName, THREE.BufferGeometry[]>(), deep = C('#8fb9d8'), clear = C('#f4fbff');
    const drip = (bone: BoneName, at: THREE.Vector3, L: number, R: number) => {
      const n = 9, g = new THREE.CylinderGeometry(R, 0.004, L, 6, n).translate(0, -L / 2, 0), P = g.attributes.position, turn = r() * 6;
      for (let i = 0; i < P.count; i++) { const t = -P.getY(i) / L, k = Math.pow(Math.max(0, 1 - t), 0.25) * (1 + 0.16 * Math.sin(t * 17 + turn)); P.setXYZ(i, P.getX(i) * k + Math.sin(t * 3 + turn) * 0.05 * t * L, P.getY(i), P.getZ(i) * k); }
      g.computeVertexNormals(); tint(g, (p) => new THREE.Color().copy(clear).lerp(deep, smooth(0.1, 0.75, -p.y / L) * 0.75)); g.translate(at.x, at.y, at.z);
      by.set(bone, [...(by.get(bone) ?? []), g]);
    };
    const teeth = (bone: BoneName, at: THREE.Vector3, L: number) => { for (let i = 0; i < 3; i++) drip(bone, at.clone().add(V((r() - 0.5) * 0.34, 0.05, (r() - 0.5) * 0.34)), L * (i ? 0.3 + r() * 0.35 : 1), 0.045 + L * (i ? 0.02 : 0.05)); };
    for (const b of [9, 10, 11, 12, 13, 14, 15, 16, 17]) if (CROWN[b]) for (const t of [0.2, 0.36, 0.52, 0.68]) { const c = CROWN[b], p = c.curve.getPointAt(t); if (p.x > -0.6 || r() < 0.2 || Math.abs(c.curve.getTangentAt(t).y) > 0.86) continue; teeth('head', p.add(V(0, -girth(c, t) * 0.75, 0)), 0.45 + r() * 0.85); }
    // under the animal: the lowest skin at each place
    const P = this.mesh.geometry.attributes.position, S = this.mesh.geometry.attributes.skinIndex, W = this.mesh.geometry.attributes.skinWeight;
    const under = (x: number, z: number, from: number, to: number, bone: BoneName, L: number) => {
      let y = 99; const at = V();
      for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x) < 0.13 && Math.abs(P.getZ(i) - z) < 0.13 && P.getY(i) > from && P.getY(i) < Math.min(to, y) && S.getX(i) === BONE_INDEX[bone] && W.getX(i) > 0.45) { y = P.getY(i); at.set(P.getX(i), y, P.getZ(i)); }
      if (y < 99) teeth(bone, at.add(V(0, 0.08, 0)), L);
    };
    for (let i = 0; i < 9; i++) under(-1.05 - 0.35 * r(), 1.4 - i * 0.42, 5, 9.5, i < 2 ? 'chest' : 'loin', 0.5 + r() * 0.8);
    const jaw = [0.7, 1.05, 1.4, 1.75, 2.1].map((a) => onHead(a, -0.56, -0.2)); for (const p of jaw) teeth('jaw', p, 0.3 + r() * 0.35);
    for (const [bone, list] of by) { const m = unlamped(new THREE.MeshLambertMaterial({ vertexColors: true, color: '#8fa6c4', emissive: '#40618a', emissiveIntensity: 0.55, transparent: true, opacity: 0.86 })), g = new THREE.Mesh(mergeGeometries(list), bone === 'head' ? bends(m, this.uni) : m); this.pin(bone).add(g); }
  }

  /** Left on it over the centuries: prayer cloth, lanterns, and the spears that failed. */
  private relics() {
    const r = this.r, on = (b: number, t: number) => { const p = CROWN[b].curve.getPointAt(t); return p.add(V(0, -girth(CROWN[b], t) * 0.9, 0)); };
    const head = this.pin('head'), cloth = (b: number, t: number, colour: string, n: number, w: number) => {
      const p = on(b, t), R = girth(CROWN[b], t), tan = CROWN[b].curve.getTangentAt(t);
      // the ribbon is tied: a band round the tine and a knot under it
      const band = new THREE.Mesh(new THREE.TorusGeometry(R * 1.12 + 0.02, 0.045, 6, 14).scale(1, 1, 1.9), bends(new THREE.MeshLambertMaterial({ color: colour }), this.uni));
      band.geometry.applyMatrix4(M.compose(p.clone().add(V(0, R * 0.9, 0)), Q.setFromUnitVectors(V(0, 0, 1), tan), V(1, 1, 1))); head.add(band);
      const knot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1).applyMatrix4(M.makeTranslation(p.x, p.y, p.z)), band.material); head.add(knot);
      for (const s of [-0.05, 0.06]) this.strand('head', p.clone().add(V(s, 0, s)), n - (s > 0 ? 1 : 0), 0.22 + r() * 0.06, w, colour, 'cloth');
    };
    cloth(13, 0.55, '#d8cba8', 7, 0.13); cloth(12, 0.55, '#3f7f86', 8, 0.15); cloth(16, 0.62, '#b4502e', 8, 0.15); cloth(15, 0.5, '#d8cba8', 6, 0.1); cloth(9, 0.55, '#caa04a', 9, 0.15); cloth(17, 0.75, '#3f7f86', 7, 0.12);
    for (const [b, t] of [[0, 0.35], [0, 0.6], [2, 0.4], [3, 0.5], [4, 0.6], [7, 0.6], [2, 0.75]]) for (let j = 0; j < 3; j++) this.strand('head', on(b, clamp(t + (r() - 0.5) * 0.12, 0, 1)), 5, 0.13 + r() * 0.13, 0.03, '#6f7a45', 'moss');
    // glass lanterns hung on the horn of bone by the elves
    // tall lamps of amber glass between bronze ribs; from below you see the glow, never a dark lid
    const iron = new THREE.MeshLambertMaterial({ color: '#8a6430', emissive: '#4a2608' }), pane = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const wall = [[0.0, -0.36], [0.07, -0.33], [0.145, -0.2], [0.18, -0.02], [0.16, 0.16], [0.1, 0.27]].map(([x, y]) => new THREE.Vector2(x, y));
    const glass = tint(new THREE.LatheGeometry(wall, 14), (p) => { const k = smooth(-0.36, -0.12, p.y) * smooth(0.27, 0.0, p.y); return new THREE.Color().setRGB(lerp(0.78, 1.15, k), lerp(0.2, 0.62, k), lerp(0.03, 0.16, k)); });
    const frame = mergeGeometries([new THREE.ConeGeometry(0.15, 0.16, 10).translate(0, 0.32, 0), ...Array.from({ length: 5 }, (_, k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wall.slice(1).map((q) => V(Math.cos(k * 1.2566) * (q.x + 0.008), q.y, Math.sin(k * 1.2566) * (q.x + 0.008)))), 8, 0.013, 4))]);
    for (const [b, t, n] of [[17, 0.96, 4], [16, 0.35, 5], [15, 0.62, 4], [9, 0.5, 4], [12, 0.8, 3]]) {
      const st = this.strand('head', on(b, t), n, 0.22, 0.045, '#3a2d1c', 'cord', 3), g = new THREE.Group();
      g.add(new THREE.Mesh(frame, iron), new THREE.Mesh(glass, pane), this.glow(1.25, 0.42));
      this.scene.add(g); st.end = g;
    }
    // broken spears and old arrows
    const ash = new THREE.MeshLambertMaterial({ color: '#8b7350' }), dull = new THREE.MeshLambertMaterial({ color: '#4d5152' });
    const spear = (bone: BoneName, at: THREE.Vector3, dir: THREE.Vector3, L: number, rad: number) => {
      const g = this.pin(bone), end = at.clone().addScaledVector(dir.normalize(), L);
      const m = new THREE.Mesh(limb(at.clone().addScaledVector(dir, -0.5), end, rad, rad * 0.8, { sides: 7, rings: 3, bend: 0.05 }), ash), c = new THREE.Mesh(limb(at.clone().addScaledVector(dir, 0.05), at.clone().addScaledVector(dir, 0.3), rad * 1.7, rad * 1.5, { sides: 7, rings: 1 }), dull);
      m.castShadow = c.castShadow = true; g.add(m, c);
      return end;
    };
    const way = V(-0.72, 1, -0.55).normalize(), top = spear('chest', low(-1.0, 8.5, 1.9), way, 2.9, 0.065);
    spear('pelvis', low(-1.15, 7.9, -3.2), V(-0.9, 0.8, -0.45), 1.7, 0.055);
    spear('pelvis', low(1.2, 7.75, -3.1), V(0.75, 0.75, -0.5), 1.25, 0.05);
    this.strand('chest', top.clone().addScaledVector(way, -0.25), 10, 0.21, 0.15, '#94402c', 'cloth');
  }

  private air() {
    // a maple leaf, cupped along its ribs
    const lg = new THREE.BufferGeometry(), lp: number[] = [0, 0, 0], li: number[] = [], half: number[][] = [[-0.19, 0.012], [-0.1, 0.02], [-0.13, 0.085], [-0.06, 0.08], [-0.03, 0.17], [0.03, 0.09], [0.08, 0.12], [0.09, 0.045], [0.19, 0]], rim = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [x, -y])];
    for (const [x, y] of rim) lp.push(x, y, Math.abs(y) * 0.45 - x * x * 0.8);
    rim.forEach((_, i) => li.push(0, i + 1, ((i + 1) % rim.length) + 1));
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setIndex(li); lg.computeVertexNormals();
    this.fall = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#7a2c08', emissiveIntensity: 0.6 }), 420);
    this.fall.frustumCulled = false; this.scene.add(this.fall);
    const tones = ['#d6431c', '#ee7a20', '#f5b33a'].map(C);
    const petals = ['#f6cdd2', '#ffe9dc', '#d99ab4'].map(C);
    for (let i = 0; i < 420; i++) { this.leaves.push({ p: V(0, -99, 0), v: V(), spin: this.r() * 9, age: 0, life: this.r() * 9, rest: false, s: 0 }); this.fall.setColorAt(i, i % 2 ? petals[i % 3] : tones[i % 3]); }
    const cloud = (n: number, map: THREE.Texture, lit: boolean, drawn = false) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('wide', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); if (drawn) g.setAttribute('fly', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const m = new THREE.PointsMaterial({ map, size: 1, transparent: true, depthWrite: false, blending: lit ? THREE.AdditiveBlending : THREE.NormalBlending, vertexColors: true, fog: !lit });
      m.customProgramCacheKey = () => 'elk-cloud' + lit + drawn;
      m.onBeforeCompile = (q) => {
        q.vertexShader = 'attribute float wide;\n' + q.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * wide;');
        if (!drawn) return;
        q.vertexShader = 'attribute vec3 fly; varying vec2 vWay;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 on = projectionMatrix * modelViewMatrix * vec4(position + fly * .2, 1.); vec2 w = on.xy / on.w - gl_Position.xy / gl_Position.w; w.x *= projectionMatrix[1][1] / projectionMatrix[0][0]; vWay = length(w) > 1e-5 ? normalize(w) : vec2(1., 0.); }');
        q.fragmentShader = 'varying vec2 vWay;\n' + q.fragmentShader.replace('#include <map_particle_fragment>', 'vec2 pc = vec2(gl_PointCoord.x, 1. - gl_PointCoord.y) - .5; pc = vec2(dot(pc, vWay), dot(pc, vec2(-vWay.y, vWay.x))) + .5; diffuseColor *= texture2D(map, clamp(pc, 0., 1.));');
      };
      const points = new THREE.Points(g, m); points.frustumCulled = false; points.renderOrder = lit ? 3 : 2; this.scene.add(points);
      return { points, next: 0, list: Array.from({ length: n }, () => ({ p: V(0, -999, 0), v: V(), age: 9, life: 1, k: 1, s0: 1, s1: 1, tone: new THREE.Color() })) };
    };
    const smoke = this.puffy();
    this.embers = cloud(140, this.glowTex, true); this.breath = cloud(260, this.dab(), false, true); this.dust = cloud(300, smoke, false);
    // splinters of amber and drops of sap, and the earth a falling giant throws up
    const bits = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
      // one that flies right past the eye would be a flat shape across the whole view: it shrinks away first
      mat.customProgramCacheKey = () => 'bits'; mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= smoothstep(3., 9., length((modelViewMatrix * instanceMatrix[3]).xyz));'); };
      const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.castShadow = !(mat instanceof THREE.MeshBasicMaterial); this.scene.add(im);
      for (let i = 0; i < n; i++) { im.setMatrixAt(i, M.makeScale(0, 0, 0)); im.setColorAt(i, C('#ffffff')); }
      return { im, next: 0, list: Array.from({ length: n }, () => ({ p: V(), v: V(), axis: V(0, 1, 0), turn: 0, spin: 0, age: 9, life: 1, s: 1, sap: false, down: false })) };
    };
    const chip = new THREE.IcosahedronGeometry(1, 0), cp = chip.attributes.position; for (let i = 0; i < cp.count; i++) cp.setXYZ(i, cp.getX(i) * 0.55, cp.getY(i) * 1.25, cp.getZ(i) * 0.38 + (cp.getY(i) > 0 ? 0.12 : 0)); chip.computeVertexNormals();
    this.chips = bits(chip, new THREE.MeshPhongMaterial({ emissive: '#7a2c06', specular: '#ffe0a0', shininess: 50, flatShading: true }), 150);
    // sap is one smooth, glossy drop, and a flat round pool once it has landed
    this.sap = bits(new THREE.SphereGeometry(1, 14, 9), new THREE.MeshPhongMaterial({ emissive: '#5a1e04', specular: '#ffd890', shininess: 90 }), 120);
    this.clods = bits(new THREE.DodecahedronGeometry(1, 0).scale(1, 0.6, 0.85), new THREE.MeshLambertMaterial(), 90);
    this.flash = this.glow(1, 0); this.scene.add(this.flash);
  }
  /** One curl of breath as a brush would lay it: a round loaded head, a ragged tail that thins out behind. */
  private dab() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d')!, r = rng(19);
    for (let i = 0; i < 70; i++) {
      const u = Math.pow(r(), 0.8), x = lerp(92, 26, u) + (r() - 0.5) * 12, R = lerp(24, 9, u) * (0.7 + r() * 0.5), y = 64 + (r() + r() - 1) * lerp(24, 15, u) + Math.sin(u * 5) * 6, v = 214 + Math.floor(r() * 41), g = c.createRadialGradient(x, y, R * 0.25, x, y, R);
      g.addColorStop(0, `rgba(${v},${v},${v},.17)`); g.addColorStop(0.75, `rgba(${v},${v},${v},.1)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R * 1.25, R, (r() - 0.5) * 0.8, 0, 6.283); c.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  /** A soft painted puff: a few round dabs, thick in the middle and torn at the rim. */
  private puffy() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d')!, r = rng(7);
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 34, R = lerp(26, 12, d / 34) + r() * 8, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, g = c.createRadialGradient(x, y, 0, x, y, R), v = 225 + Math.floor(r() * 30);
      g.addColorStop(0, `rgba(${v},${v},${v},.34)`); g.addColorStop(0.55, `rgba(${v},${v},${v},.2)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  private spawn(c: Cloud, at: THREE.Vector3, v: THREE.Vector3, life: number, k: number, s0: number, s1: number, tone: THREE.Color) {
    const m = c.list[c.next]; c.next = (c.next + 1) % c.list.length;
    m.p.copy(at); m.v.copy(v); m.age = 0; m.life = life; m.k = k; m.s0 = s0; m.s1 = s1; m.tone.copy(tone);
  }
  private waft(c: Cloud, dt: number, rise: number, slow: number) {
    const g = c.points.geometry, pos = g.attributes.position as THREE.BufferAttribute, col = g.attributes.color as THREE.BufferAttribute, wide = g.attributes.wide as THREE.BufferAttribute, fly = g.attributes.fly as THREE.BufferAttribute | undefined;
    let any = false;
    c.list.forEach((m, i) => {
      m.age += dt; const t = m.age / m.life;
      if (t >= 1) { pos.setXYZ(i, 0, -999, 0); return; }
      any = true;
      m.v.multiplyScalar(Math.exp(-slow * dt)); m.v.y += rise * dt;
      m.v.x += Math.sin(this.time * 1.7 + i * 2.1) * 0.7 * dt; m.v.z += Math.cos(this.time * 1.4 + i * 1.3) * 0.7 * dt;
      m.p.addScaledVector(m.v, dt); pos.setXYZ(i, m.p.x, m.p.y, m.p.z);
      const f = smooth(0, fly ? 0.05 : 0.1, t) * smooth(1, 0.35, t) * m.k; if (fly) { fly.setXYZ(i, m.v.x, m.v.y, m.v.z); c2.copy(EMBER).lerp(m.tone, smooth(0.02, 0.32, t)); } else c2.copy(m.tone); col.setXYZW(i, c2.r, c2.g, c2.b, f);
      wide.setX(i, lerp(m.s0, m.s1, 1 - (1 - t) * (1 - t)));
    });
    c.points.visible = any; pos.needsUpdate = col.needsUpdate = wide.needsUpdate = true; if (fly) fly.needsUpdate = true;
  }
  private toss(o: Bits, at: THREE.Vector3, v: THREE.Vector3, s: number, life: number, tone: THREE.Color, sap = false) {
    const i = o.next, m = o.list[i]; o.next = (i + 1) % o.list.length;
    m.p.copy(at); m.v.copy(v); m.axis.set(this.r() - 0.5, this.r() - 0.5, this.r() - 0.5).normalize(); m.turn = this.r() * 6; m.spin = (this.r() - 0.5) * 22; m.age = 0; m.life = life; m.s = s; m.sap = sap; m.down = false;
    o.im.setColorAt(i, tone); o.im.instanceColor!.needsUpdate = true;
  }
  private tumble(o: Bits, dt: number) {
    let any = false;
    o.list.forEach((m, i) => {
      if (m.age > m.life + 1) return;
      m.age += dt; any = true;
      const end = m.age >= m.life ? 0 : smooth(m.life, m.life - 0.8, m.age);
      if (!m.down) {
        m.v.y -= 15 * dt; m.p.addScaledVector(m.v, dt); m.turn += m.spin * dt;
        const g = height(m.p.x, m.p.z);
        if (m.p.y < g + m.s * 0.3) { m.p.y = g + m.s * 0.3; if (m.sap || m.v.length() < 2.2) { m.down = true; if (m.sap) m.p.y = g + 0.02; } else { m.v.y = Math.abs(m.v.y) * 0.32; m.v.x *= 0.55; m.v.z *= 0.55; m.spin *= 0.5; } }
      }
      // a drop is drawn out as it falls and spreads where it lands
      if (m.sap) {
        if (!m.down) { const long = Math.min(2.6, 1 + Math.abs(m.v.y) * 0.3); M.compose(m.p, Q.identity(), V(m.s * 0.8 / Math.sqrt(long), m.s * long, m.s * 0.8 / Math.sqrt(long))); m.spin = m.age; }
        else {
          const since = m.age - m.spin, k = 1 - Math.exp(-since * 2.6), e = 0.3; Q.setFromUnitVectors(YUP, V(height(m.p.x - e, m.p.z) - height(m.p.x + e, m.p.z), 2 * e, height(m.p.x, m.p.z - e) - height(m.p.x, m.p.z + e)).normalize());
          M.compose(m.p, Q, V(m.s * lerp(1, 4.6, k) * (0.8 + m.axis.x * 0.4), m.s * lerp(0.7, 0.34, k), m.s * lerp(1, 4.6, k) * (0.8 + m.axis.z * 0.4)).multiplyScalar(end || 0.0001));
          o.im.setColorAt(i, c2.copy(SAP).lerp(RESIN, smooth(0.3, 4, since))); o.im.instanceColor!.needsUpdate = true;
        }
      }
      else M.compose(m.p, Q.setFromAxisAngle(m.axis, m.turn), V(m.s, m.s, m.s).multiplyScalar(end || 0.0001));
      o.im.setMatrixAt(i, M);
    });
    o.im.visible = any; if (any) o.im.instanceMatrix.needsUpdate = true;
  }

  /** The amber in a knee gives way: a flash, splinters everywhere, then sap that will not stop. */
  private shatter(l: Leg, whole: boolean) {
    const at = l.knot, out = a3.subVectors(at, this.beast.pos).setY(0).normalize().clone(), r = this.r, hot = ['#ffe9a8', '#ffc24a', '#ff9420', '#e8630c'].map(C);
    for (let i = whole ? 64 : 16; i > 0; i--) {
      b3.set(r() - 0.5, r() * 0.9 - 0.15, r() - 0.5).normalize().multiplyScalar(whole ? 3 + r() * 9 : 2 + r() * 5).addScaledVector(out, whole ? 5 : 3); b3.y += 2;
      this.toss(this.chips, at, b3, (whole ? 0.09 : 0.06) + r() * r() * (whole ? 0.24 : 0.08), 3.5 + r() * 4, hot[Math.floor(r() * 4)]);
      this.spawn(this.embers, at, b3.multiplyScalar(0.7), 0.7 + r() * 1.1, 1, 0.5, 0.1, hot[1]);
    }
    this.flash.position.copy(at).addScaledVector(out, 0.5); this.flashed = whole ? 1 : 0.5;
    // everything hanging on it jumps
    for (const s of this.strands) s.q.forEach((q, i) => { if (i) q.add(c3.set(r() - 0.5, -r() * 0.6, r() - 0.5).multiplyScalar(whole ? 0.34 : 0.12)); });
    this.shed(whole ? 60 : 16, whole ? 5 : 2);
  }

  /** One leaf of the call, carried off on it. */
  private sing(lips: THREE.Vector3, way: THREE.Vector3, turn: number) {
    let l = this.leaves[(this.sung = (this.sung + 1) % this.leaves.length)]; for (let k = 0; k < 6 && l.s > 0 && !l.rest && l.age < 1.5; k++) l = this.leaves[(this.sung = (this.sung + 1) % this.leaves.length)];
    const side = a3.crossVectors(way, YUP).normalize(), up = b3.crossVectors(side, way), c = Math.cos(turn + this.time * 5), s = Math.sin(turn + this.time * 5);
    l.p.copy(lips).addScaledVector(way, 0.3 + this.r() * 0.6); l.v.copy(way).multiplyScalar(13 + this.r() * 12).addScaledVector(side, c * 2.6).addScaledVector(up, s * 2.6);
    l.age = 0; l.life = 6 + this.r() * 5; l.rest = false; l.s = 0.9 + this.r() * 0.9;
  }

  /** Something heavy meets the forest floor. */
  private strike(o: Blow) {
    const r = this.r, big = o.kind === 'crash', tread = big ? 0 : o.kind === 'root' ? 1 : 0.62, n = big ? Math.round(26 + 58 * o.force) : Math.round(30 * tread), earth = C('#7d6257'), pale = C('#c9a68c'), k = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + r() * 0.5, d = big ? 0.8 + r() * 1.4 : 0.3 + r() * 0.4, v = big ? 7 + r() * 9 * o.force : (1.8 + r() * 2.8) * (0.6 + tread * 0.6);
      a3.set(o.at.x + Math.cos(a) * d, 0, o.at.z + Math.sin(a) * d); a3.y = height(a3.x, a3.z) + (big ? 0.5 : 0.25);
      this.spawn(this.dust, a3, b3.set(Math.cos(a) * v, big ? 0.6 + r() * 2.4 : 0.3 + r() * 0.5, Math.sin(a) * v), big ? 0.7 + r() * 0.8 : 1.0 + r() * 1.0, big ? 0.24 + 0.1 * o.force : 0.15 + 0.13 * tread, big ? 1.4 : 0.55, big ? 3 + (1.2 + r() * 2.4) * o.force : 1.8 + tread * 1.9, k.copy(earth).lerp(pale, r()));
    }
    const soil = ['#5b4128', '#6d5030', '#4a5a24', '#7a8a35'].map(C);
    for (let i = big ? Math.round(46 * o.force) : o.kind === 'root' ? 18 : 6; i > 0; i--) { const a = r() * 6.283, v = big ? 3 + r() * 7 : 1 + r() * 2; a3.copy(o.at); a3.y += 0.2; this.toss(this.clods, a3.add(b3.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(big ? 1.2 : 0.4)), b3.set(Math.cos(a) * v, (big ? 4 : 1.6) + r() * (big ? 6 : 2), Math.sin(a) * v), (big ? 0.09 : 0.05) + r() * r() * (big ? 0.26 : 0.08), 5 + r() * 5, soil[Math.floor(r() * 4)]); }
    if (big) { this.ring = 0; this.ringTo = 26; this.ringK = 1.5; gust.value.set(o.at.x, o.at.z, 0, 0); this.shed(26, 3); }
  }

  /** Shake leaves out of the crown: a few when it walks, a burst when it is hurt. `blast` throws them outward. */
  shed(n: number, blast = 0) {
    const head = this.beast.bones[BONE_INDEX.head], mid = c3.set(2.4, 16.5, 5.5).applyMatrix4(head);
    for (const l of this.leaves) {
      if (n <= 0) return;
      if (l.s > 0 && !(l.rest && l.age > 3)) continue;
      // every other one is a petal from the tree on its back
      if (this.leaves.indexOf(l) % 2) l.p.copy(this.tree.tips[Math.floor(this.r() * this.tree.tips.length)]).applyMatrix4(this.beast.bones[BONE_INDEX.stump]);
      else flex(this.leafTips[Math.floor(this.r() * this.leafTips.length)], this.beast.lag3, l.p).applyMatrix4(head);
      l.v.set((this.r() - 0.5) * 1.4, -0.4, (this.r() - 0.5) * 1.4);
      if (blast) l.v.addScaledVector(a3.subVectors(l.p, mid).normalize(), blast * (0.5 + this.r())).add(a3.set(0, blast * 0.4, 0));
      l.age = 0; l.life = 13 + this.r() * 6; l.rest = false; l.s = 0.8 + this.r() * 0.8; n--;
    }
  }
  /** An arrow has found the heart, or come near it. */
  flare() { this.hurt = 1; }

  update(dt: number) {
    const b = this.beast; this.time = b.time;
    this.hurt = Math.max(0, this.hurt - dt * 0.8);
    this.uni.uSit.value.set(b.slump[0], b.slump[1]); this.uni.uTime.value = b.time; this.uni.uHeat.value = b.heat + this.hurt; this.uni.uPulse.value = b.pulse; this.uni.uCall.value = b.call; this.uni.uOpen.value = clamp(b.wide, 0, 1.2); (this.uni.uLag.value as THREE.Vector3).copy(b.lag3); (this.uni.uMane.value as THREE.Vector3).copy(b.mane); this.manes.push({ t: b.time, v: b.mane.clone() }); while (this.manes.length > 2 && this.manes[1].t < b.time - 0.26) this.manes.shift(); (this.uni.uManeWas.value as THREE.Vector3).copy(this.manes[0].v);
    for (const o of this.rigid) { o.g.matrix.copy(b.bones[o.bone]); o.g.matrixWorldNeedsUpdate = true; }
    // two-part beat: the squeeze, then the smaller echo
    const thump = Math.pow(0.5 + 0.5 * Math.sin(b.pulse), 4) + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(b.pulse - 1.5), 6), strong = b.heat * 0.4 + b.call * 0.8 + this.hurt + clamp(b.wide, 0, 1.2) * 0.75;
    const size = 0.62 * (0.96 + thump * 0.075 + b.inhale * 0.1 + b.call * 0.12 + this.hurt * 0.1);
    this.heart.scale.set(size * 0.94, size * 1.22, size);
    const halo = this.heartHalo.material as THREE.SpriteMaterial; halo.opacity = 0.04 + thump * 0.04 + strong * 0.36; halo.color.copy(WHITE).lerp(BLOOM, clamp(b.wide, 0, 1)); this.heartHalo.scale.setScalar(3.4 + strong * 2.0);
    (this.stumpHalo.material as THREE.SpriteMaterial).opacity = 0.1 + thump * 0.06 + b.call * 0.85; this.stumpHalo.scale.setScalar(2 + b.call * 3.4);
    a3.copy(HEART).add(b3.set(1.1, 0, 0)).applyMatrix4(b.bones[BONE_INDEX.loin]); this.light.position.copy(a3); this.light.intensity = 6 + thump * 4 + strong * 50; this.light.color.copy(FIRE).lerp(BLOOM, clamp(b.wide, 0, 1));
    b.legs.forEach((l, i) => {
      const k = this.knots[i], p = 0.85 + 0.15 * Math.sin(b.time * 2.4 + i * 1.7);
      k.broke.value = l.down > 0 ? 1 : l.hits ? 0.42 : Math.max(0, k.broke.value - dt * 0.4);
      const hole = l.down > 0 ? 1 : smooth(0, 0.6, k.broke.value); k.teeth.visible = l.down > 0 || (hole > 0.01 && !l.hits); k.m.position.copy(k.out).addScaledVector(k.d, l.hits ? 0 : hole); k.m.scale.copy(k.size).multiplyScalar(l.front && l.side > 0 ? 0.8 : 1).multiplyScalar(1 - 0.12 * (l.hits ? 0 : hole)); k.m.visible = !k.teeth.visible || hole < 0.35;
      if (k.teeth.visible) {
        // the sap hangs straight down, whichever way the knee lies, from the lowest lip of the wound; it grows, and thins as it heals
        const since = l.down > 0 ? 11 - l.down : 9, q0 = k.teeth.getWorldQuaternion(Q), down = a3.set(0, -1, 0).applyQuaternion(q0.invert()), side = b3.copy(down).setZ(0); if (side.lengthSq() < 0.01) side.set(0, -1, 0); side.normalize();
        const high = Math.max(0.1, l.knot.y - height(l.knot.x, l.knot.z)) / Math.max(0.1, k.teeth.scale.x);
        k.drip.position.set(side.x * 0.88, side.y * 0.96, 0.22); k.drip.quaternion.setFromUnitVectors(c3.set(0, -1, 0), down);
        const L = Math.min(high, 0.4 + 2.4 * smooth(0.1, 3.2, since)) * smooth(0, 0.3, l.down > 0 ? 1 : k.broke.value); k.drip.scale.set(1, Math.max(0.01, L), 1);
      }
      (k.halo.material as THREE.SpriteMaterial).opacity = (l.down > 0 ? 0.05 : l.hits ? 0.8 : 0.36 * p) * (1 - 0.6 * clamp(b.wide, 0, 1));
      k.halo.scale.setScalar(l.hits ? 2.3 : 1.8);
    });
    { const k = Math.max(b.call, b.inhale * 0.5, this.hurt * 0.7) - (b.buckled ? 0.32 + 0.16 * Math.sin(this.time * 3.1) : 0); this.coal.eye.color.setScalar(1 + k * 1.3); this.coal.halo.scale.setScalar(0.95 + k * 1.5); this.coal.halo.material.opacity = 0.45 + k * 0.5; }
    for (const l of this.lids) l.m.rotation.x = lerp(l.open, l.shut, b.blink);
    this.tree.update(b.bones[BONE_INDEX.stump], b.gate, b.lag4, b.time, b.call + b.inhale * 0.3 + this.hurt * 0.5, b.pulse);
    this.shout(dt); this.hang(dt); this.drift(dt);
  }

  /** The call seen: breath from the mouth, light and leaves out of the broken trunk, a ring of wind through the grass. */
  private shout(dt: number) {
    const b = this.beast, r = this.r, chest = b.bones[BONE_INDEX.stump], head = b.bones[BONE_INDEX.head];
    if (b.voices.includes('bugle')) { this.shed(80, 6); this.ring = 0; this.ringTo = 60; this.ringK = 1.1; gust.value.set(b.pos.x, b.pos.z, 0, 0); }
    if (this.ring < this.ringTo) { this.ring += dt * 24; gust.value.z = this.ring; gust.value.w = this.ringK * smooth(this.ringTo, this.ringTo * 0.2, this.ring) * smooth(0, 3, this.ring); } else gust.value.w = 0;
    if (b.call > 0.1 && r() < dt * 14) this.shed(1, 4);
    // embers climb the hollow trunk and out of its broken top
    const rate = 4 + b.heat * 5 + b.call * 95 + this.hurt * 30;
    for (let n = rate * dt; n > 0; n--) if (n > 1 || r() < n) {
      const a = r() * 6.283, d = Math.sqrt(r()) * STUMP.r * 0.5;
      a3.copy(STUMP.rim).add(b3.set(Math.cos(a) * d, -0.7, Math.sin(a) * d)).applyMatrix4(chest); b3.set((r() - 0.5) * (0.5 + b.call * 3), 0.7 + r() * 0.8 + b.call * (3 + r() * 5), (r() - 0.5) * (0.5 + b.call * 3));
      this.spawn(this.embers, a3, b3, 2 + r() * 2.6, 0.6 + r() * 0.4, 0.42, 0.16, FIRE);
    }
    // a little of its own weather goes with the winter side: flakes loosened from the white coat
    if (r() < dt * (9 + b.call * 30)) { const side = r(); a3.set(-1.5 - r() * 2.5, 9 + r() * 5, 5 - side * 9).applyMatrix4(b.bones[BONE_INDEX.loin]); b3.set((r() - 0.5) * 0.7, -0.9 - r() * 0.5, (r() - 0.5) * 0.7); this.spawn(this.embers, a3, b3, 3 + r() * 2.5, 0.5, 0.2, 0.12, SNOW); }
    this.waft(this.embers, dt, 0.35, 0.7);
    // breath smokes in the cold air under the trees; the call pours out of it in one long golden plume
    const out = b.call * 34 + (b.buckled && Math.cos(b.lungs) < -0.2 ? 24 : 0), jaws = clamp(b.gape, 0, 1), lips = onHead(1.95, lerp(-0.62, -0.86, jaws), 0).applyMatrix4(head), way = V(0, lerp(-0.6, -0.74, jaws), lerp(0.8, 0.67, jaws)).transformDirection(head);
    for (let n = out * dt; n > 0; n--) if (n > 1 || r() < n) {
      // a blast that leaves the mouth narrow and fast, and opens into a cloud
      const fast = Math.pow(r(), 1.1); a3.copy(lips).add(c3.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.34)).addScaledVector(way, r() * b.call * 0.8); b3.copy(way).multiplyScalar(2.4 + b.call * (5 + fast * 15)).add(c3.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9 + b.call * 6.5));
      this.spawn(this.breath, a3, b3, 0.9 + r() * 1.2, 0.2 - b.call * 0.08, 0.5 + b.call * 0.5, 1.9 + b.call * (2 + (1 - fast) * 2.4), MIST.clone().lerp(ROSE, b.call * 0.6));
      if (b.call > 0.3 && r() < 0.16) this.spawn(this.embers, a3, b3.multiplyScalar(0.9), 1.4 + r(), 0.8, 0.34, 0.1, FIRE);
    }
    // what it says is the whole year at once: petals and red leaves stream from its mouth, winding about each other
    for (let n = b.call * 62 * dt; n > 0; n--) if (n > 1 || r() < n) this.sing(lips, way, r() * 6.283);
    this.waft(this.breath, dt, 0.55, 2.0);
    // the earth it shakes loose, and the amber it loses
    for (const o of b.blows) this.strike(o);
    b.legs.forEach((l, i) => {
      const was = this.wounds[i], now = l.down > 0 ? 2 : l.hits; this.wounds[i] = now;
      if (now > was) this.shatter(l, now === 2);
      if (l.down > 0 && r() < dt * 13) this.toss(this.sap, a3.copy(l.knot).add(b3.set(r() - 0.5, -0.5, r() - 0.5).multiplyScalar(0.4)), b3.set((r() - 0.5) * 0.5, -0.2, (r() - 0.5) * 0.5), 0.07 + r() * 0.07, 5 + r() * 3, C(r() < 0.5 ? '#ffb02e' : '#f08a18'), true);
    });
    this.waft(this.dust, dt, 0.12, 2.1); this.tumble(this.chips, dt); this.tumble(this.sap, dt); this.tumble(this.clods, dt);
    this.flashed = Math.max(0, this.flashed - dt * 3.2); this.flash.visible = this.flashed > 0; this.flash.scale.setScalar(3 + (1 - this.flashed) * 9); (this.flash.material as THREE.SpriteMaterial).opacity = this.flashed * this.flashed;
  }

  private hang(dt: number) {
    const h = Math.min(dt, 1 / 30), t = this.time;
    for (const s of this.strands) {
      const root = (s.bends ? flex(s.at, this.beast.lag3, a3) : a3.copy(s.at)).applyMatrix4(this.beast.bones[s.bone]);
      if (s.p[0].distanceTo(root) > 4) s.p.forEach((p, i) => { p.copy(root); p.y -= i * s.step; s.q[i].copy(p); });
      s.p[0].copy(root);
      for (let i = 1; i < s.p.length; i++) {
        const p = s.p[i], q = s.q[i]; b3.copy(p);
        p.addScaledVector(c3.subVectors(p, q).clampLength(0, 0.16), 0.94);
        p.y -= 21 * h * h * s.heavy; p.x += Math.sin(t * 1.3 + root.x * 0.4 + i * 0.5) * 2.6 * h * h; p.z += Math.cos(t * 1.1 + root.z * 0.4 + i * 0.4) * 2.0 * h * h;
        q.copy(b3);
      }
      for (let it = 0; it < 4; it++) for (let i = 1; i < s.p.length; i++) {
        c3.subVectors(s.p[i], s.p[i - 1]); const l = c3.length() || 1, f = (l - s.step) / l;
        if (i === 1) s.p[i].addScaledVector(c3, -f); else { s.p[i - 1].addScaledVector(c3, f * 0.5); s.p[i].addScaledVector(c3, -f * 0.5); }
      }
      // nothing hangs through the horn
      if (s.bends) for (let i = 2; i < s.p.length; i++) if ((i + this.tick) % 2 === 0) for (const o of this.horn) { o.closest(s.p[i], this.hit); const near = 0.12 + (s.end && i === s.p.length - 1 ? 0.25 : 0); if (this.hit.dist < near) s.p[i].addScaledVector(this.hit.n, Math.min(0.12, near - this.hit.dist)); }
      const pos = s.mesh.geometry.attributes.position as THREE.BufferAttribute, n = s.p.length - 1, turn = s.at.x * 3 + s.at.z + t * 0.25;
      s.p.forEach((p, i) => {
        const a = turn + i * 0.22, wx = Math.cos(a), wz = Math.sin(a), w = s.width * (s.width > 0.09 ? smooth(-0.6, 0.9, i) : lerp(1, 0.15, i / n));
        // cloth ripples: the wave runs down it and grows toward the free end
        const f = s.width > 0.09 ? Math.sin(i * 1.05 - t * 3.1 + s.at.z) * 0.075 * smooth(0, n, i) * (1 + Math.min(2, this.beast.speed)) : 0, x = p.x - wz * f, z = p.z + wx * f;
        pos.setXYZ(i * 2, x - wx * w, p.y, z - wz * w); pos.setXYZ(i * 2 + 1, x + wx * w, p.y, z + wz * w);
      });
      pos.needsUpdate = true; s.mesh.geometry.computeVertexNormals();
      // what hangs on it hangs in line with the cord
      if (s.end) { c3.subVectors(s.p[Math.max(0, n - 2)], s.p[n]).normalize(); s.end.quaternion.setFromUnitVectors(YUP, c3); s.end.position.copy(s.p[n]).addScaledVector(c3, -0.4); }
    }
  }

  private drift(dt: number) {
    const b = this.beast; this.tick++;
    if (this.r() < dt * (b.speed > 0.5 ? 1.2 : 0.6)) this.shed(1);
    for (const o of b.blows) this.shed(o.kind === 'crash' ? 30 : o.kind === 'root' ? 5 : 2, o.kind === 'crash' ? 3 : 0);
    const e = new THREE.Euler();
    this.leaves.forEach((l, i) => {
      if (l.s > 0) {
        l.age += dt;
        if (!l.rest) {
          const sw = l.age * 2.1 + l.spin;
          l.v.x = lerp(l.v.x, Math.sin(sw) * 1.3 + 1.1, ease(2, dt)); l.v.z = lerp(l.v.z, Math.cos(sw * 0.8) * 1.1 - 1.3, ease(2, dt)); l.v.y = lerp(l.v.y, -1.35 - Math.cos(sw * 2) * 0.5, ease(2, dt));
          l.p.addScaledVector(l.v, dt);
          // it slides round the animal instead of through it, and the wind carries it off downwind of the fight
          if ((i + this.tick) % 2 === 0) for (const s of b.solids) { s.closest(l.p, this.hit); if (this.hit.dist < 0.7) { l.p.addScaledVector(this.hit.n, 0.7 - this.hit.dist); l.life = Math.min(l.life, l.age + 1.9); l.v.addScaledVector(this.hit.n, Math.max(0, 1.2 - l.v.dot(this.hit.n))); } }
          const g = height(l.p.x, l.p.z) + 0.05; if (l.p.y < g) { l.p.y = g; l.rest = true; }
        }
        if (l.age > l.life) l.s = 0;
      }
      const s = l.s * smooth(l.life, l.life - 1.5, l.age) * 1.15, k = l.rest ? 0 : 1;
      Q.setFromEuler(e.set(-Math.PI / 2 + k * Math.sin(l.age * 3 + l.spin) * 1.1, k * l.age * 1.6 + l.spin, k * Math.cos(l.age * 2.3) * 0.8, 'YXZ'));
      this.fall.setMatrixAt(i, M.compose(l.p, Q, c3.setScalar(Math.max(1e-4, s))));
    });
    this.fall.instanceMatrix.needsUpdate = true;
  }
}
