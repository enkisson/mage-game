import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import skin from './elk-skin.json';
import { BONE_INDEX, BoneName, CROWN, HEART, J, low, mirror, onHead, unlift } from './elk-rig';
import { clamp, ease, lerp, noise, rng, smooth } from './math';
import { clumpGeometry, sway, tint, limb } from './leaves';
import { height } from './world';
import type { Beast } from './beast';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (s: string) => new THREE.Color(s);
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const AMBER = C('#ff8a1c');
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), a3 = V(), b3 = V(), c3 = V();

const NOISE = `
  float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n31(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float ridge(vec3 p){ return 1. - abs(n31(p) * 2. - 1.); }
  float relief(vec3 p, vec3 fq, float bark){ return mix(n31(p * fq + n31(p * 1.3) * 3.) * .05, ridge(p * vec3(5.5, 2.6, 5.5)) * .085 + ridge(p * 13.) * .022, bark); }`;

/** Shared look of hide, bark and fur: painted strokes, amber seams, firelight from the ribs, a sunlit rim. */
function hide(uni: Record<string, THREE.IUniform>, fur: boolean) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: fur ? THREE.DoubleSide : THREE.FrontSide });
  m.customProgramCacheKey = () => (fur ? 'elk-fur' : 'elk-hide');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = `attribute vec4 ext; attribute float ao; ${fur ? 'attribute float tip;' : ''} uniform float uTime; varying vec3 vRest; varying vec3 vRestN; varying vec4 vExt; varying float vAo; varying vec3 vBx, vBy, vBz;\n` + s.vertexShader
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
        { mat3 sm = normalMatrix * mat3(skinMatrix); vBx = sm[0]; vBy = sm[1]; vBz = sm[2]; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest = position; vRestN = normal; vExt = ext; vAo = ao;
        ${fur ? 'float w = sin(uTime * 1.7 + position.z * .9 + position.y * .6) + .5 * sin(uTime * 3.9 + position.x * 2.3 + position.y); transformed += vec3(.06, 0., .05) * w * tip;' : ''}`);
    s.fragmentShader = `uniform float uTime, uHeat, uPulse; uniform vec3 uHeart; varying vec3 vRest; varying vec3 vRestN; varying vec4 vExt; varying float vAo; varying vec3 vBx, vBy, vBz;\n${NOISE}\n` + s.fragmentShader
      .replace('#include <normal_fragment_begin>', fur ? 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' : `#include <normal_fragment_begin>
        {
          float down = smoothstep(3.6, 4.6, vRest.z) * step(6.8, vRest.y) + step(vRest.y, 6.2);
          vec3 fq = mix(vec3(9., 9., 1.8), vec3(9., 1.8, 9.), clamp(down, 0., 1.));
          float e = .012, near = smoothstep(70., 12., length(vViewPosition));
          float h0 = relief(vRest, fq, vExt.x);
          vec3 g = (vec3(relief(vRest + vec3(e, 0., 0.), fq, vExt.x), relief(vRest + vec3(0., e, 0.), fq, vExt.x), relief(vRest + vec3(0., 0., e), fq, vExt.x)) - h0) / e;
          normal = normalize(normal - (vBx * g.x + vBy * g.y + vBz * g.z) * near);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float seam = 0.;
        ${fur ? 'diffuseColor.rgb *= .74 + .52 * n31(vRest * mix(vec3(34., 34., 7.), vec3(30., 5., 30.), smoothstep(.3, .6, vExt.z)));' : `{
          float down = clamp(smoothstep(3.6, 4.6, vRest.z) * step(6.8, vRest.y) + step(vRest.y, 6.2), 0., 1.);
          vec3 fq = mix(vec3(11., 11., 2.), vec3(11., 2., 11.), down);
          float st = n31(vRest * fq + n31(vRest * 1.7) * 2.5) * .65 + n31(vRest * fq * 2.6) * .35;
          float bk = ridge(vRest * vec3(6., 2.4, 6.)) * .6 + ridge(vRest * 11.) * .4;
          diffuseColor.rgb *= mix(.72 + st * .56, .34 + bk * 1.0, vExt.x);
          // rings of lichen on the old wood
          float li = n31(vRest * 2.7 + 9.) + (n31(vRest * 12.) - .5) * .35;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.36, .38, .16), vec3(.52, .4, .12), n31(vRest * 1.4)) * (.5 + bk * .8), vExt.x * smoothstep(.6, .68, li) * smoothstep(.92, .8, li) * .75);
          float ms = vExt.w * smoothstep(.3, .62, n31(vRest * 2.3) * .6 + n31(vRest * 9.) * .4 + vExt.w * .2);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .22, .045) * (.6 + n31(vRest * 16.) * .9), ms * .9);
          vec3 wp = vRest + (n31(vRest * 2.1) - .5) * .7;
          float cr = ridge(wp * vec3(1.5, 1.15, 1.5));
          seam = smoothstep(.955, .99, cr) * smoothstep(.1, .5, vExt.y) * (1. - ms) * mix(1., .25, vExt.x);
          seam *= .45 + .55 * n31(vRest * 3. + uTime * .25);
          diffuseColor.rgb *= 1. - smoothstep(.86, .95, cr) * smoothstep(.1, .5, vExt.y) * .7;
        }`}
        diffuseColor.rgb *= mix(vec3(.5, .42, .4) * vAo, vec3(1.), vAo);`)
      .replace('#include <opaque_fragment>', `
        vec3 toH = uHeart - vRest; float dh = length(toH);
        float fire = pow(max(dot(normalize(vRestN), toH / dh) * .75 + .25, 0.), 1.4) / (1. + dh * dh * dh * .42) * smoothstep(.0, .35, vExt.y);
        float beat = .8 + .2 * sin(uPulse) + uHeat * .9;
        outgoingLight += vec3(1., .3, .035) * fire * beat * (${fur ? '.9' : '1.35 * (diffuseColor.rgb * 1.7 + .04)'});
        outgoingLight += vec3(1., .3, .02) * seam * beat * .95;
        vec3 vd = normalize(vViewPosition);
        float rim = pow(1. - max(dot(normal, vd), 0.), 3.2);
        float up = smoothstep(-.35, .7, (vec4(normal, 0.) * viewMatrix).y);
        outgoingLight += (diffuseColor.rgb + .05) * vec3(1., .88, .6) * rim * up * ${fur ? 'mix(1.05, .3, smoothstep(.3, .6, vExt.z))' : '1.15'} * vAo;
        #include <opaque_fragment>`);
  };
  return m;
}

/** One hanging thing: a ribbon, a beard of moss, a cord with a lantern on it. */
interface Strand { bone: number; at: THREE.Vector3; p: THREE.Vector3[]; q: THREE.Vector3[]; step: number; width: number; mesh: THREE.Mesh; end: THREE.Object3D | null; heavy: number }

export class BeastBody {
  private mesh: THREE.SkinnedMesh;
  private fur!: THREE.SkinnedMesh;
  private rigid: { bone: number; g: THREE.Object3D }[] = [];
  private uni = { uTime: { value: 0 }, uHeat: { value: 0.25 }, uPulse: { value: 0 }, uHeart: { value: HEART } };
  private burls: { gems: THREE.Mesh; halo: THREE.Sprite; m: THREE.MeshBasicMaterial }[] = [];
  private heart!: THREE.Group;
  private heartHalo!: THREE.Sprite;
  private lids: THREE.Mesh[] = [];
  private strands: Strand[] = [];
  private leafTips: THREE.Vector3[] = [];
  private fall!: THREE.InstancedMesh;
  private leaves: { p: THREE.Vector3; v: THREE.Vector3; spin: number; age: number; life: number; rest: boolean; s: number }[] = [];
  private motes!: THREE.Points;
  private moteAt: { ang: number; r: number; y: number; sp: number; ph: number }[] = [];
  private light = new THREE.PointLight('#ff9a3a', 60, 19, 1.6);
  private glowTex: THREE.Texture;
  private time = 0;
  private r = rng(91);

  constructor(readonly scene: THREE.Scene, readonly beast: Beast, readonly leaf: THREE.Texture) {
    this.glowTex = this.halo();
    this.mesh = this.body();
    this.coat();
    this.crown();
    this.face();
    this.amber();
    this.garden();
    this.relics();
    this.air();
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

  private body() {
    const n = skin.count, g = new THREE.BufferGeometry(), qp = new Uint16Array(bytes(skin.pos).buffer), pos = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) pos[i] = (qp[i] / 65535) * skin.span + skin.lo[i % 3];
    const nor = new Int8Array(bytes(skin.nor).buffer), rgba = bytes(skin.col), col = new Float32Array(n * 3), ao = new Float32Array(n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { c.setRGB(rgba[i * 4] / 255, rgba[i * 4 + 1] / 255, rgba[i * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3); ao[i] = rgba[i * 4 + 3] / 255; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nor, (v) => v / 127), 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
    g.setAttribute('ext', new THREE.BufferAttribute(bytes(skin.ext), 4, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(skin.si), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(skin.sw), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(bytes(skin.idx).buffer), 1));
    return this.skeleton(new THREE.SkinnedMesh(g, hide(this.uni, false)));
  }

  /** Fur, grown blade by blade out of the skin: short on the flanks, a heavy ruff on the neck. */
  private coat() {
    const g = this.mesh.geometry, r = rng(5), P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color, E = g.attributes.ext, A = g.attributes.ao, I = g.index!;
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, tri = I.count / 3;
    const pos: number[] = [], nor: number[] = [], col: number[] = [], ext: number[] = [], ao: number[] = [], tip: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
    const p = V(), n = V(), t = V(), side = V(), q = V(), c = new THREE.Color();
    for (let i = 0; i < tri; i++) {
      const v = I.getX(i * 3), f = E.getZ(v);
      if (f < 0.05) continue;
      const v1 = I.getX(i * 3 + 1), v2 = I.getX(i * 3 + 2);
      p.fromBufferAttribute(P, v); a3.fromBufferAttribute(P, v1).sub(p); b3.fromBufferAttribute(P, v2).sub(p);
      const area = c3.crossVectors(a3, b3).length() / 2, long = smooth(0.3, 0.8, f);
      let want = area * lerp(230, 190, long);
      while (want > 0) {
        if (want < 1 && r() > want) break;
        want--;
        let s = r(), u = r(); if (s + u > 1) { s = 1 - s; u = 1 - u; }
        const x = P.getX(v) + a3.x * s + b3.x * u, y = P.getY(v) + a3.y * s + b3.y * u, z = P.getZ(v) + a3.z * s + b3.z * u;
        n.fromBufferAttribute(N, v);
        // lie of the coat: back along the body, down the neck and chest
        const nk = smooth(3.0, 4.6, z) * smooth(6.4, 7.2, y);
        t.set((r() - 0.5) * 0.35, lerp(-0.42, -1, nk) + (r() - 0.5) * 0.2, lerp(-0.9, -0.28, nk) + (r() - 0.5) * 0.25);
        t.addScaledVector(n, -t.dot(n)).normalize();
        const L = lerp(0.16, 0.34, clamp(f / 0.3, 0, 1)) * (0.7 + r() * 0.6) + long * lerp(0.35, 1.0, r()), W = (0.015 + L * lerp(0.034, 0.017, long)) * (0.7 + r() * 0.7);
        side.crossVectors(t, n).normalize();
        const base = pos.length / 3, shade = (0.88 + r() * 0.24) * (0.82 + noise(x * 2.2 + z, y * 0.8 + z * 1.5) * 0.36), dark = lerp(0.8, 0.55, long), light = lerp(1.14, 1.25, long), lift = lerp(0.3, 0.26, long) * (0.6 + r() * 0.8);
        const row = (k: number, w: number, h: number, sh: number, tp: number) => {
          for (const m of w ? [-1, 1] : [0]) {
            q.set(x, y, z).addScaledVector(t, L * k).addScaledVector(n, h * L - 0.015).addScaledVector(side, m * w * W);
            q.y -= long * k * k * 0.12;
            pos.push(q.x, q.y, q.z);
            q.copy(n).addScaledVector(t, 0.15).addScaledVector(side, m * 0.35).normalize(); nor.push(q.x, q.y, q.z);
            c.fromBufferAttribute(K, v).multiplyScalar(sh * shade); col.push(c.r, c.g, c.b);
            ext.push(E.getX(v), E.getY(v), f, 0); ao.push(clamp(A.getX(v) * lerp(0.82, 1.05, k), 0, 1)); tip.push(tp * L);
            for (let j = 0; j < 4; j++) { si.push(SI.getComponent(v, j)); sw.push(SW.getComponent(v, j)); }
          }
        };
        row(0, 0.8, 0, dark, 0); row(0.45, 1, lift * 0.75, 1, 0.35); row(1, 0, lift * 0.55, light, 1);
        idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
      }
    }
    const o = new THREE.BufferGeometry(), at = (name: string, a: number[], s: number) => o.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
    at('position', pos, 3); at('normal', nor, 3); at('color', col, 3); at('ext', ext, 4); at('ao', ao, 1); at('tip', tip, 1); at('skinWeight', sw, 4);
    o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); o.setIndex(idx);
    this.fur = this.skeleton(new THREE.SkinnedMesh(o, hide(this.uni, true)));
    this.fur.castShadow = false; // blades shading each other only makes ladders
  }

  private pin(bone: BoneName) {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    this.scene.add(g); this.rigid.push({ bone: BONE_INDEX[bone], g });
    return g;
  }

  /** Silver antlers that fork and fork again until they are the boughs of an autumn tree. */
  private crown() {
    const r = rng(17), head = this.pin('head'), parts: THREE.BufferGeometry[] = [], tips: { p: THREE.Vector3; s: number }[] = [], k = new THREE.Color();
    const silver = C('#cfc6b2'), mark = C('#3d342b'), brown = C('#6d5a48');
    const tube = (pts: THREE.Vector3[], ra: number, rb: number, seed: number, sides: number) => {
      const curve = new THREE.CatmullRomCurve3(pts), n = Math.max(3, Math.round(curve.getLength() / (ra > 0.1 ? 0.16 : 0.3))), fr = curve.computeFrenetFrames(n), pos: number[] = [], idx: number[] = [], col: number[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, c = curve.getPointAt(t), fat = lerp(ra, rb, Math.pow(t, 0.85)) * (i === n ? 0.15 : 1);
        for (let j = 0; j <= sides; j++) {
          const a = ((j % sides) / sides) * Math.PI * 2, knob = 1 + (noise(t * n * 0.45 + seed, Math.cos(a) * 1.4 + seed) - 0.5) * 0.34 + Math.sin(a * 3 + t * 5) * 0.05;
          a3.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)).multiplyScalar(fat * knob).add(c);
          pos.push(a3.x, a3.y, a3.z);
          const band = noise(t * n * 0.9 + seed * 3, a * 0.7 + (j === sides ? 0 : 0));
          k.copy(silver).lerp(brown, smooth(0.16, 0.05, fat) * 0.75).lerp(mark, smooth(0.62, 0.74, band) * 0.75).multiplyScalar(0.82 + noise(pos.length, 2) * 0.3);
          col.push(k.r, k.g, k.b);
        }
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const p = i * (sides + 1) + j; idx.push(p, p + 1, p + sides + 1, p + 1, p + sides + 2, p + sides + 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      parts.push(g);
      return curve;
    };
    let seed = 1;
    const twig = (from: THREE.Vector3, dir: THREE.Vector3, L: number, rad: number, depth: number) => {
      const p1 = from.clone().addScaledVector(dir, L * 0.5).add(V((r() - 0.5) * 0.2, 0.1 * L, (r() - 0.5) * 0.2)), end = from.clone().addScaledVector(dir, L).add(V(0, 0.28 * L, 0));
      tube([from, p1, end], rad, rad * 0.35, seed++, 5);
      if (depth > 0) for (let i = 0; i < 2; i++) {
        const d = dir.clone().add(V((r() - 0.5) * 1.5, r() * 0.7, (r() - 0.5) * 1.5)).normalize();
        twig(i ? p1 : end.clone().lerp(p1, 0.2), d, L * (0.5 + r() * 0.25), rad * 0.55, depth - 1);
      } else tips.push({ p: end, s: 0.5 + r() * 0.35 });
    };
    for (const side of [1, -1]) CROWN.forEach((b, i) => {
      const pts = b.pts.map((p, j) => mirror(p, side).add(j ? V((r() - 0.5) * 0.24, (r() - 0.5) * 0.24, (r() - 0.5) * 0.24) : V()));
      const curve = tube(pts, b.ra, b.rb, seed++, 10), n = i === 0 ? 9 : b.solid ? 5 : 3;
      for (let j = 0; j < n; j++) {
        const t = lerp(i === 0 ? 0.42 : 0.45, 0.97, (j + r() * 0.5) / n), p = curve.getPointAt(t), tan = curve.getTangentAt(t);
        const d = tan.clone().multiplyScalar(0.7).add(V((r() - 0.5) * 1.5 + side * 0.25, 0.25 + r() * 0.6, (r() - 0.5) * 1.5)).normalize();
        twig(p, d, lerp(0.7, 1.35, r()), lerp(b.ra, b.rb, t) * 0.42 + 0.01, r() < 0.65 ? 1 : 0);
      }
      tips.push({ p: pts[pts.length - 1], s: 0.7 });
    });
    const wood = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
    wood.castShadow = wood.receiveShadow = true;
    head.add(wood);
    // leaves: crimson within, gold at the light
    const mat = sway(new THREE.MeshLambertMaterial({ map: this.leaf, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#5a1c05', emissiveIntensity: 0.75 }), 0.05, false, true);
    for (const o of tips.slice()) for (let i = 0; i < 2; i++) { const a = r() * 6.283; tips.push({ p: o.p.clone().add(V(Math.cos(a) * o.s * 0.75, (r() - 0.6) * o.s * 0.7, Math.sin(a) * o.s * 0.75)), s: o.s * (0.45 + r() * 0.3) }); }
    const im = new THREE.InstancedMesh(clumpGeometry(9, 12), mat, tips.length), tones = ['#c8321a', '#e0571c', '#f08a22', '#f4b235', '#d9431b'].map(C);
    tips.forEach((t, i) => {
      const s = t.s * 1.05, high = clamp((t.p.y - 15) / 5 + (r() - 0.5) * 0.7, 0, 0.999);
      im.setMatrixAt(i, M.compose(t.p, Q.setFromEuler(new THREE.Euler(r() * 0.8, r() * 6.3, r() * 0.8)), V(s, s * 0.8, s)));
      im.setColorAt(i, tones[Math.floor(high * 4 + r())].clone().multiplyScalar(0.8 + r() * 0.4));
    });
    im.castShadow = true; im.frustumCulled = false; head.add(im);
    this.leafTips = tips.map((t) => t.p);
  }

  private face() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const c = cv.getContext('2d')!; c.fillStyle = '#120a06'; c.fillRect(0, 0, 256, 256);
    // the pupil sits at the middle of the front half of the ball
    const g = c.createRadialGradient(64, 128, 6, 64, 128, 40); g.addColorStop(0, '#fff0a8'); g.addColorStop(0.4, '#ffb02a'); g.addColorStop(0.8, '#d55a08'); g.addColorStop(1, '#3a1204');
    c.fillStyle = g; c.beginPath(); c.ellipse(64, 128, 34, 48, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(110,40,0,.5)'; for (let i = 0; i < 46; i++) { const a = i * 0.1366; c.beginPath(); c.moveTo(64 + Math.cos(a) * 10, 128 + Math.sin(a) * 13); c.lineTo(64 + Math.cos(a) * 31, 128 + Math.sin(a) * 44); c.stroke(); }
    c.fillStyle = '#0b0503'; c.beginPath(); c.ellipse(64, 128, 21, 9, 0, 0, 7); c.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const head = this.pin('head'), ball = new THREE.SphereGeometry(0.2, 24, 16), mat = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), lidMat = new THREE.MeshLambertMaterial({ color: '#2b1a12', side: THREE.DoubleSide });
    for (const s of [1, -1]) {
      const at = onHead(0.98, 0.13, s * 0.43), e = new THREE.Mesh(ball, mat);
      e.position.copy(at); e.rotation.set(0.5, s > 0 ? Math.PI * 0.5 - 0.22 + Math.PI * 0.5 - Math.PI * 0.5 : -Math.PI * 0.5 + 0.22, 0, 'YXZ');
      // sphere uv x = .25 faces +z after this turn
      e.rotation.y += 0; head.add(e);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.222, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), lidMat);
      lid.position.copy(at); lid.rotation.order = 'YXZ'; lid.rotation.y = s * 1.35; head.add(lid); this.lids.push(lid);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff6dd', toneMapped: false }));
      glint.position.copy(at).add(V(s * 0.178, 0.055, 0.075)); head.add(glint);
    }
  }

  private halo() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d')!, g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,190,90,1)'); g.addColorStop(0.25, 'rgba(255,130,30,.45)'); g.addColorStop(0.6, 'rgba(255,90,10,.1)'); g.addColorStop(1, 'rgba(255,80,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  }
  private glow(size: number, o: number) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false }));
    s.scale.setScalar(size);
    return s;
  }
  /** A knot of raw amber: long facets that catch the light differently. */
  private gems(n: number, size: number, seed: number, m: THREE.Material) {
    const r = rng(seed), parts: THREE.BufferGeometry[] = [], k = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const g = new THREE.CylinderGeometry(size * 0.3, size * 0.44, size * (0.9 + r()), 6).toNonIndexed(), tipG = new THREE.ConeGeometry(size * 0.3, size * 0.45, 6).toNonIndexed();
      const h = (g.attributes.position.getY(0)); tipG.translate(0, h + size * 0.225, 0);
      for (const q of [g, tipG]) {
        q.applyMatrix4(M.makeRotationFromEuler(new THREE.Euler((r() * 0 + (i ? 1.1 : 0)) * Math.cos(i * 2.4), 0, (i ? 1.1 : 0) * Math.sin(i * 2.4))));
        q.deleteAttribute('uv'); q.computeVertexNormals();
        parts.push(tint(q, (_p, nn) => k.set('#ff7208').lerp(C('#ffc04a'), smooth(0.1, 1, nn.y * 0.6 + nn.x * 0.5)).lerp(C('#a83404'), smooth(0.1, -0.9, nn.y + nn.z * 0.4))));
      }
    }
    return new THREE.Mesh(mergeGeometries(parts), m);
  }

  /** Amber: bright in its depths, dark at its edges, with old bubbles and veins caught inside. */
  private resin<T extends THREE.Material>(m: T) {
    m.customProgramCacheKey = () => 'elk-amber';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uni);
      s.vertexShader = 'varying vec3 vP, vV;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvP = position; vV = mvPosition.xyz;');
      s.fragmentShader = `uniform float uTime, uPulse; varying vec3 vP, vV;\n${NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fn = normalize(cross(dFdx(vV), dFdy(vV))), vd = normalize(-vV);
        float face = abs(dot(fn, vd));
        vec3 inP = vP * 7. - vd * 1.4;
        float vein = n31(inP + n31(inP * .6) * 2.);
        diffuseColor.rgb *= mix(vec3(.42, .2, .1), vec3(1.25, 1.1, 1.), pow(face, 1.6)) * (.62 + vein * .75);
        diffuseColor.rgb += vec3(1., .62, .18) * smoothstep(.7, .95, vein) * face * (.55 + .25 * sin(uPulse));
        diffuseColor.rgb += vec3(1., .85, .55) * pow(1. - face, 5.) * .7;`);
    };
    return m;
  }

  private amber() {
    this.heart = this.pin('loin') as THREE.Group;
    const core = this.gems(11, 0.6, 4, this.resin(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
    core.position.copy(HEART); core.name = 'core'; this.heart.add(core);
    this.heartHalo = this.glow(5.4, 0.7); this.heartHalo.position.copy(HEART); this.heart.add(this.heartHalo);
    this.beast.legs.forEach((l, i) => {
      const s = l.side, k = l.front ? J.carpus : J.hock, g = this.pin((l.front ? 'can' : 'met') + (s > 0 ? 'L' : 'R') as BoneName);
      const m = this.resin(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), gems = this.gems(5, 0.17, 20 + i, m), halo = this.glow(1.6, 0.5);
      gems.position.set((k.x + 0.3) * s, k.y, k.z + 0.04); gems.rotation.z = -s * Math.PI / 2;
      halo.position.set((k.x + 0.6) * s, k.y, k.z + 0.04);
      g.add(gems, halo); this.burls.push({ gems, halo, m });
    });
  }

  /** What has taken root on its back: moss, ferns, small flowers, shelves of fungus. */
  private garden() {
    const r = rng(41), g = this.mesh.geometry, P = g.attributes.position, N = g.attributes.normal, E = g.attributes.ext, SI = g.attributes.skinIndex;
    const pins = new Map<number, THREE.Group>(), names = Object.keys(BONE_INDEX) as BoneName[];
    const frond = () => {
      const pos: number[] = [], idx: number[] = [], col: number[] = [];
      for (let k = 0; k < 6; k++) {
        const a = k * 1.047 + r() * 0.4, dx = Math.cos(a), dz = Math.sin(a), L = 0.55 + r() * 0.3;
        for (let i = 0; i <= 5; i++) {
          const t = i / 5, w = 0.1 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)), y = Math.sin(t * 2.3) * L * 0.55, x = t * L;
          for (const m of [-1, 1]) { pos.push(dx * x - dz * m * w, y - Math.abs(m) * w * 0.3, dz * x + dx * m * w); const c = 0.55 + t * 0.6; col.push(c, c, c); }
          if (i) { const b = pos.length / 3 - 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
        }
      }
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx); o.computeVertexNormals();
      const nn = o.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
      return o;
    };
    const shelf = mergeGeometries([0, 1, 2].map((i) => {
      const cap = new THREE.LatheGeometry([[0, 0.085], [0.09, 0.08], [0.16, 0.055], [0.21, 0.018], [0.222, 0], [0.205, -0.014], [0.12, -0.02], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
      const dark = C('#6b3d1e'), mid = C('#b9793c'), rim = C('#f3e2b8'), k = new THREE.Color();
      tint(cap, (p) => { const d = Math.hypot(p.x, p.z); return k.copy(dark).lerp(mid, smooth(0.02, 0.13, d + noise(p.x * 30, p.z * 30) * 0.03)).lerp(rim, Math.max(smooth(0.165, 0.21, d), p.y < -0.005 ? 1 : 0)); });
      return cap.scale(1 - i * 0.22, 1 - i * 0.1, 1 - i * 0.22).translate((i - 1) * 0.07, i * 0.13, 0.02);
    }));
    const kinds = [
      { geo: clumpGeometry(8, 3), mat: sway(new THREE.MeshLambertMaterial({ map: this.leaf, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#252d08', emissiveIntensity: 0.6 }), 0.02, false), n: 120, size: [0.16, 0.34], tones: ['#76853a', '#8d8a3c', '#5f7034'], sink: 0.02, up: 0.55 },
      { geo: frond(), mat: sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#1c2a08' }), 0.05, true), n: 34, size: [0.7, 1.35], tones: ['#6f9440', '#87a146'], sink: 0.02, up: 0.7 },
      { geo: mergeGeometries([0, 1, 2, 3, 4].map((k) => new THREE.CircleGeometry(0.034, 7).scale(1.25, 0.8, 1).translate(0.046, 0, 0).rotateY(0.35).rotateZ(k * 1.257).rotateX(-1.45).translate(0, 0.1, 0))), mat: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#6a624c' }), n: 60, size: [0.8, 1.5], tones: ['#f4efdc', '#f6d98a'], sink: 0, up: 0.6 },
      { geo: shelf, mat: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), n: 16, size: [0.9, 1.6], tones: ['#ffffff', '#ead9c4'], sink: 0.03, up: -9 },
    ];
    kinds.forEach((k, kind) => {
      const per = new Map<number, { m: THREE.Matrix4; c: THREE.Color }[]>();
      for (let i = 0, tries = 0; i < k.n && tries < 60000; tries++) {
        const v = Math.floor(r() * P.count);
        a3.fromBufferAttribute(P, v); b3.fromBufferAttribute(N, v); const ly = unlift(a3.y);
        if (kind === 3 ? E.getX(v) < 0.8 || Math.abs(b3.y) > 0.6 || ly < 5.4 || ly > 9.5 || Math.abs(a3.x) < 0.7 || (Math.abs(ly - 7.1) < 1.3 && Math.abs(a3.z - 0.35) < 1.2) : E.getW(v) < 0.45 || b3.y < k.up) continue;
        // keep a clear path along the top for the rider
        if (kind === 1 && Math.abs(a3.x) < 0.45) continue;
        const s = lerp(k.size[0], k.size[1], r());
        if (kind === 3) Q.setFromRotationMatrix(M.lookAt(b3.setY(0).normalize(), V(), V(0, 1, 0)));
        else Q.setFromUnitVectors(V(0, 1, 0), b3).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), r() * 6.28));
        const bone = SI.getX(v), list = per.get(bone) ?? []; per.set(bone, list);
        list.push({ m: new THREE.Matrix4().compose(a3.addScaledVector(b3, -k.sink), Q, V(s, s, s)), c: C(k.tones[Math.floor(r() * k.tones.length)]).multiplyScalar(0.8 + r() * 0.4) });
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

  private strand(bone: BoneName, at: THREE.Vector3, n: number, step: number, width: number, colour: string, kind: 'cloth' | 'moss' | 'cord', heavy = 1) {
    const g = new THREE.BufferGeometry(), idx: number[] = [], col: number[] = [], c = C(colour), r = this.r;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3));
    for (let i = 0; i <= n; i++) { for (const m of [0, 1]) { const s = (kind === 'cloth' ? 1 - i * 0.03 : lerp(0.6, 1.2, i / n)) * (0.85 + ((i * 7 + m) % 3) * 0.08); col.push(c.r * s, c.g * s, c.b * s); } if (i) { const b = i * 2 - 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: C(colour).multiplyScalar(0.22) }));
    mesh.frustumCulled = false; mesh.castShadow = true; this.scene.add(mesh);
    const s: Strand = { bone: BONE_INDEX[bone], at, p: [], q: [], step, width, mesh, end: null, heavy };
    for (let i = 0; i <= n; i++) { s.p.push(V(1e6)); s.q.push(V(r())); }
    this.strands.push(s);
    return s;
  }

  /** Left on it over the centuries: prayer cloth, lanterns, and the spears that failed. */
  private relics() {
    const r = this.r, on = (b: number, k: number, side: number) => mirror(CROWN[b].pts[k], side);
    const cloths = ['#d8cba8', '#3f7f86', '#b4502e', '#d8cba8', '#3f7f86', '#caa04a'];
    [[0, 2, 1], [3, 1, 1], [0, 3, -1], [3, 2, -1], [2, 2, 1], [2, 1, -1]].forEach(([b, k, s], i) => this.strand('head', on(b, k, s).add(V(0, -0.1, 0)), 7, 0.24 + r() * 0.08, 0.13, cloths[i], 'cloth'));
    for (const [b, k, s] of [[0, 1, 1], [0, 2, -1], [0, 3, 1], [3, 1, -1], [4, 1, 1], [4, 1, -1], [1, 2, -1]]) for (let j = 0; j < 3; j++) this.strand('head', on(b, k, s).add(V((r() - 0.5) * 0.5, -0.08, (r() - 0.5) * 0.5)), 5, 0.13 + r() * 0.12, 0.045, '#8c9558', 'moss');
    for (let j = 0; j < 9; j++) { const s = j % 2 ? 1 : -1; this.strand('loin', low(s * (0.4 + r() * 0.8), 5.45 + r() * 0.1, 1.3 - r() * 3.4), 5, 0.12 + r() * 0.12, 0.05, '#7f8a4e', 'moss'); }
    // glass lanterns hung in its antlers by the elves
    const iron = new THREE.MeshLambertMaterial({ color: '#5a4a30' });
    for (const [b, k, s] of [[3, 2, 1], [0, 3, -1], [2, 2, -1]]) {
      const st = this.strand('head', on(b, k, s).add(V(0, -0.1, 0)), 4, 0.24, 0.02, '#4a3d28', 'cord', 3), g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 6).translate(0, 0.24, 0), iron), new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.13, 0.1, 6).translate(0, -0.2, 0), iron),
        new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 1), new THREE.MeshBasicMaterial({ color: '#ffcf6a', toneMapped: false })), this.glow(1.0, 0.45));
      this.scene.add(g); st.end = g;
    }
    // broken spears and old arrows
    const ash = new THREE.MeshLambertMaterial({ color: '#8b7350' }), iron2 = new THREE.MeshLambertMaterial({ color: '#4d5152' });
    const spear = (bone: BoneName, at: THREE.Vector3, dir: THREE.Vector3, L: number, rad: number) => {
      const g = this.pin(bone), end = at.clone().addScaledVector(dir.normalize(), L);
      const m = new THREE.Mesh(limb(at.clone().addScaledVector(dir, -0.3), end, rad, rad * 0.8, { sides: 7, rings: 3, bend: 0.05, cap: false }), ash), c = new THREE.Mesh(limb(at.clone().addScaledVector(dir, 0.05), at.clone().addScaledVector(dir, 0.3), rad * 1.7, rad * 1.5, { sides: 7, rings: 1 }), iron2);
      m.castShadow = c.castShadow = true; g.add(m, c);
      return end;
    };
    const e1 = spear('chest', low(1.0, 8.75, 2.3), V(0.62, 1, -0.5), 2.5, 0.06);
    spear('pelvis', low(-1.15, 7.9, -3.4), V(-0.9, 0.8, -0.45), 1.7, 0.055);
    spear('chest', low(-1.2, 7.7, 3.2), V(-1, 0.45, 0.2), 1.25, 0.055);
    this.strand('chest', e1.clone().addScaledVector(V(0.62, 1, -0.5).normalize(), -0.25), 6, 0.2, 0.17, '#a63c25', 'cloth');
  }

  private air() {
    const lg = new THREE.BufferGeometry(), lp: number[] = [], li: number[] = [];
    [[-0.14, 0], [-0.05, 0.075], [0.06, 0.06], [0.16, 0], [0.06, -0.06], [-0.05, -0.075], [0, 0]].forEach(([x, y], i) => lp.push(x, y, i === 6 || i === 0 || i === 3 ? 0 : 0.035));
    for (let i = 0; i < 6; i++) li.push(6, (i + 1) % 6, i);
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setIndex(li); lg.computeVertexNormals();
    this.fall = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#7a2c08', emissiveIntensity: 0.6 }), 110);
    this.fall.frustumCulled = false; this.scene.add(this.fall);
    const tones = ['#d6431c', '#ee7a20', '#f5b33a'].map(C);
    for (let i = 0; i < 110; i++) { this.leaves.push({ p: V(0, -99, 0), v: V(), spin: this.r() * 9, age: 0, life: this.r() * 9, rest: false, s: 0 }); this.fall.setColorAt(i, tones[i % 3]); }
    const n = 54, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < n; i++) this.moteAt.push({ ang: this.r() * 6.3, r: 0.6 + this.r() * 3.4, y: this.r(), sp: 0.3 + this.r() * 0.7, ph: this.r() * 9 });
    this.motes = new THREE.Points(g, new THREE.PointsMaterial({ map: this.glowTex, size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffb45a' }));
    this.motes.frustumCulled = false; this.scene.add(this.motes);
  }

  /** Shake leaves out of the crown: a few when it walks, a burst when it is hurt. */
  shed(n: number) {
    const head = this.beast.bones[BONE_INDEX.head];
    for (const l of this.leaves) {
      if (n <= 0) return;
      if (l.s > 0 && !(l.rest && l.age > 3)) continue;
      l.p.copy(this.leafTips[Math.floor(this.r() * this.leafTips.length)]).applyMatrix4(head);
      l.v.set((this.r() - 0.5) * 1.4, -0.4, (this.r() - 0.5) * 1.4); l.age = 0; l.life = 13 + this.r() * 6; l.rest = false; l.s = 0.8 + this.r() * 0.8; n--;
    }
  }

  update(dt: number) {
    const b = this.beast, t = (this.time = b.time);
    this.uni.uTime.value = t; this.uni.uHeat.value = b.heat; this.uni.uPulse.value = b.pulse;
    for (const o of this.rigid) { o.g.matrix.copy(b.bones[o.bone]); o.g.matrixWorldNeedsUpdate = true; }
    const beat = 0.8 + 0.2 * Math.sin(b.pulse) + b.heat * 0.5;
    const core = this.heart.getObjectByName('core')!;
    core.scale.setScalar(0.94 + beat * 0.09); core.rotation.y = t * 0.12;
    (this.heartHalo.material as THREE.SpriteMaterial).opacity = 0.42 + beat * 0.25;
    a3.copy(HEART).applyMatrix4(b.bones[0]); this.light.position.copy(a3); this.light.intensity = 46 * beat;
    b.legs.forEach((l, i) => {
      const k = this.burls[i], p = 0.85 + 0.15 * Math.sin(t * 3 + i);
      if (l.down > 0) k.m.color.setRGB(0.16, 0.1, 0.08); else if (l.hits) k.m.color.setRGB(1, 0.32 * p, 0.2 * p); else k.m.color.setScalar(p);
      (k.halo.material as THREE.SpriteMaterial).opacity = l.down > 0 ? 0 : l.hits ? 0.95 : 0.45 * p;
      k.halo.scale.setScalar(l.hits ? 2.4 : 1.6);
    });
    // the lids close from above
    for (const l of this.lids) l.rotation.x = lerp(-0.75, 0.45, b.blink);
    this.hang(dt); this.drift(dt);
  }

  private hang(dt: number) {
    const h = Math.min(dt, 1 / 30), t = this.time;
    for (const s of this.strands) {
      const root = a3.copy(s.at).applyMatrix4(this.beast.bones[s.bone]);
      if (s.p[0].distanceTo(root) > 4) s.p.forEach((p, i) => { p.copy(root); p.y -= i * s.step; s.q[i].copy(p); });
      s.p[0].copy(root);
      for (let i = 1; i < s.p.length; i++) {
        const p = s.p[i], q = s.q[i]; b3.copy(p);
        p.addScaledVector(c3.subVectors(p, q), 0.965);
        p.y -= 9 * h * h * s.heavy; p.x += Math.sin(t * 1.3 + root.x * 0.4 + i * 0.5) * 1.3 * h * h; p.z += Math.cos(t * 1.1 + root.z * 0.4 + i * 0.4) * 1.0 * h * h;
        q.copy(b3);
      }
      for (let it = 0; it < 4; it++) for (let i = 1; i < s.p.length; i++) {
        c3.subVectors(s.p[i], s.p[i - 1]); const l = c3.length() || 1, f = (l - s.step) / l;
        if (i === 1) s.p[i].addScaledVector(c3, -f); else { s.p[i - 1].addScaledVector(c3, f * 0.5); s.p[i].addScaledVector(c3, -f * 0.5); }
      }
      const pos = s.mesh.geometry.attributes.position as THREE.BufferAttribute, wx = Math.cos(root.x * 0.01 + s.at.x + t * 0.25), wz = Math.sin(root.x * 0.01 + s.at.x + t * 0.25), n = s.p.length - 1;
      s.p.forEach((p, i) => { const w = s.width * (s.width > 0.1 ? 1 : lerp(1, 0.15, i / n)) * (i === n && s.width > 0.1 ? 0.35 : 1); pos.setXYZ(i * 2, p.x - wx * w, p.y, p.z - wz * w); pos.setXYZ(i * 2 + 1, p.x + wx * w, p.y, p.z + wz * w); });
      pos.needsUpdate = true; s.mesh.geometry.computeVertexNormals();
      if (s.end) { s.end.position.copy(s.p[n]); s.end.position.y -= 0.3; }
    }
  }

  private drift(dt: number) {
    const b = this.beast;
    if (this.r() < dt * (b.speed > 0.5 ? 5 : 2)) this.shed(1);
    if (b.footfalls.length) this.shed(2);
    const e = new THREE.Euler();
    this.leaves.forEach((l, i) => {
      if (l.s > 0) {
        l.age += dt;
        if (!l.rest) {
          const sw = l.age * 2.1 + l.spin;
          l.v.x = lerp(l.v.x, Math.sin(sw) * 1.3 + 0.3, ease(2, dt)); l.v.z = lerp(l.v.z, Math.cos(sw * 0.8) * 1.1, ease(2, dt)); l.v.y = lerp(l.v.y, -1.35 - Math.cos(sw * 2) * 0.5, ease(2, dt));
          l.p.addScaledVector(l.v, dt);
          const g = height(l.p.x, l.p.z) + 0.05; if (l.p.y < g) { l.p.y = g; l.rest = true; }
        }
        if (l.age > l.life) l.s = 0;
      }
      const s = l.s * smooth(l.life, l.life - 1.5, l.age) * 1.15, k = l.rest ? 0 : 1;
      Q.setFromEuler(e.set(-Math.PI / 2 + k * Math.sin(l.age * 3 + l.spin) * 1.1, k * l.age * 1.6 + l.spin, k * Math.cos(l.age * 2.3) * 0.8, 'YXZ'));
      this.fall.setMatrixAt(i, M.compose(l.p, Q, c3.setScalar(Math.max(1e-4, s))));
    });
    this.fall.instanceMatrix.needsUpdate = true;
    const pos = this.motes.geometry.attributes.position as THREE.BufferAttribute, loin = b.bones[0];
    this.moteAt.forEach((m, i) => {
      m.y += dt * m.sp * (0.09 + b.heat * 0.1); if (m.y > 1) m.y -= 1;
      const a = m.ang + this.time * 0.22 * m.sp, out = smooth(0, 0.5, m.y);
      a3.set(Math.cos(a) * m.r * (0.35 + out), 7.5 + m.y * 7 + Math.sin(this.time + m.ph) * 0.3, 0.4 + Math.sin(a) * m.r * (0.35 + out) - m.y * 1.5).applyMatrix4(loin);
      pos.setXYZ(i, a3.x, a3.y, a3.z);
    });
    pos.needsUpdate = true;
  }
}
