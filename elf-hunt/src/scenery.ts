import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, fbm, lerp, noise, rng, smooth } from './math';
import { EDGE, HIGH_ROCK, START, WATER, World, height, normalAt, trailDist } from './world';
import { barkTexture, clumpGeometry, floorTexture, leafTexture, limb, sway, tint, tuftGeometry, windTime } from './leaves';

export const SUN = new THREE.Vector3(-0.66, 0.36, 0.5).normalize();
const FOG = new THREE.Color('#8f86a8');
const C = (s: string) => new THREE.Color(s);

export class Scenery {
  readonly scene = new THREE.Scene();
  readonly sun = new THREE.DirectionalLight('#ffb066', 5.2);
  readonly lanternGlow: THREE.Mesh[] = [];
  readonly leaf = leafTexture();
  readonly bark = barkTexture();
  private meadow: THREE.InstancedMesh[] = [];
  private motes!: THREE.Points;
  private water!: THREE.ShaderMaterial;

  constructor(readonly world: World) {
    const s = this.scene;
    s.fog = new THREE.FogExp2(FOG, 0.0135);
    s.background = FOG;
    s.add(new THREE.HemisphereLight('#8f9be0', '#6b4c50', 2.1));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -46; c.right = c.top = 46; c.near = 1; c.far = 190;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.07;
    s.add(this.sun, this.sun.target);
    this.sky(); this.ground(); this.stream(); this.wood(); this.foliage(); this.undergrowth(); this.rocks(); this.lanterns(); this.shafts(); this.dust();
  }

  private sky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 sun;
        void main(){ vec3 n = normalize(d); float h = clamp(n.y, 0., 1.);
          vec3 c = mix(mix(vec3(.42,.30,.42), vec3(.36,.30,.52), smoothstep(.02,.25,h)), vec3(.10,.12,.34), smoothstep(.2,.8,h));
          float s = max(dot(n, sun), 0.);
          c += vec3(1.,.52,.2) * (pow(s, 5.) * .8 + pow(s, 60.) * .8 + pow(s, 900.) * 6.);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), m);
    dome.renderOrder = -10; dome.frustumCulled = false;
    dome.onBeforeRender = (_r, _s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
    this.scene.add(dome);
  }

  private ground() {
    const N = 250, S = 330;
    const g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const moss = C('#64733a'), grass = C('#8b9145'), dirt = C('#7d6238'), rock = C('#8b8878'), mud = C('#5d5130'), gold = C('#b7a043'), k = new THREE.Color();
    tint(g, (v, n) => {
      k.copy(moss).lerp(grass, smooth(0.35, 0.7, fbm(v.x / 13, v.z / 13)));
      k.lerp(gold, smooth(0.6, 0.85, noise(v.x / 19 + 5, v.z / 19)) * 0.55);
      const td = trailDist(v.x, v.z);
      k.lerp(dirt, (1 - smooth(1.5, 5.5, td + (noise(v.x / 2.5, v.z / 2.5) - 0.5) * 3)) * 0.8);
      k.lerp(mud, 1 - smooth(WATER + 0.1, WATER + 1.3, v.y));
      k.lerp(rock, 1 - smooth(0.62, 0.8, n.y));
      return k.multiplyScalar(1.02 + noise(v.x * 1.3, v.z * 1.3) * 0.34);
    });
    const map = floorTexture(); map.repeat.set(55, 55);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map }));
    m.receiveShadow = true;
    this.scene.add(m);
  }

  private stream() {
    this.water = new THREE.ShaderMaterial({
      transparent: true, fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: windTime, sun: { value: SUN } },
      vertexShader: `varying vec3 w; #include <fog_pars_vertex>
        void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; vec4 mvPosition = viewMatrix * p; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`.replace('varying vec3 w; #include', 'varying vec3 w;\n#include'),
      fragmentShader: `varying vec3 w; uniform float t; uniform vec3 sun;
        #include <fog_pars_fragment>
        void main(){ vec2 q = w.xz;
          vec3 n = normalize(vec3(sin(q.x*1.9+t*1.6)+sin(q.x*.9-q.y*1.7+t*1.1)*.8, 9., cos(q.y*2.1-t*1.3)+sin(q.x*2.7+q.y*1.1-t*.9)*.7));
          vec3 v = normalize(cameraPosition - w); float f = pow(1. - max(dot(n, v), 0.), 3.);
          vec3 c = mix(vec3(.05,.13,.10), vec3(.55,.66,.40), f*.8);
          c += vec3(1.,.85,.5) * pow(max(dot(reflect(-sun, n), v), 0.), 140.) * 1.6;
          gl_FragColor = vec4(c, .72 + f*.25);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(330, 120).rotateX(-Math.PI / 2), this.water);
    m.position.y = WATER;
    this.scene.add(m);
  }

  private wood() {
    const parts: THREE.BufferGeometry[] = [], brown = C('#8a6f4f'), pale = C('#a89a7c'), moss = C('#6f8a34'), k = new THREE.Color();
    const paint = (g: THREE.BufferGeometry, base: THREE.Color, foot: number) => tint(g, (p, n) => {
      const m = clamp(smooth(0.25, 0.9, n.y) * 0.9 + (1 - smooth(1, 7, p.y - foot)) * 0.5 * smooth(-0.6, 0.4, -n.x * SUN.x - n.z * SUN.z) + smooth(0.62, 0.8, noise(p.x * 0.5 + p.z * 0.5, p.y * 0.35)) * 0.4, 0, 1);
      return k.copy(base).lerp(moss, m).multiplyScalar(0.85 + noise(p.x * 2 + p.z, p.y) * 0.3);
    });
    let seed = 1;
    for (const s of this.world.grid.all) {
      seed++;
      if (s.kind === 'trunk') {
        const base = brown.clone().lerp(pale, noise(seed * 3.7, 1));
        parts.push(paint(limb(s.a, s.b, s.ra, s.rb, { sides: 14, rings: 14, rough: 0.09, flare: s.ra * 0.75, cap: true, seed }), base, s.a.y + 1.5));
      } else if (s.kind === 'branch') {
        // twigs fork off the outer half and droop below the running line
        const d = new THREE.Vector3().subVectors(s.b, s.a), l = d.length(); d.normalize();
        for (let q = 0; q < 4; q++) {
          const side = q % 2 ? 1 : -1, f = lerp(0.5, 0.97, noise(seed * 1.7, q * 3.1)), o = new THREE.Vector3().copy(s.a).addScaledVector(d, l * f), w = lerp(1.4, 2.6, noise(q * 5.3, seed * 2.1));
          o.y -= 0.12;
          parts.push(paint(limb(o, new THREE.Vector3(o.x + (d.x * 0.7 - d.z * side) * w, o.y - 0.25 * w * noise(seed, q), o.z + (d.z * 0.7 + d.x * side) * w), 0.12, 0.03, { sides: 5, rings: 2, bend: 0.4, seed: seed + q, tile: 2 }), brown, -99));
        }
        parts.push(paint(limb(s.a, s.b, s.ra, s.rb, { sides: 7, rings: 4, rough: 0.1, seed, tile: 2 }), brown, -99));
      } else if (s.kind === 'log') parts.push(paint(limb(s.a, s.b, s.ra, s.rb, { sides: 10, rings: 6, rough: 0.1, seed, tile: 2 }), brown, s.a.y));
    }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: this.bark }), cells = new Map<string, THREE.BufferGeometry[]>();
    for (const g of parts) {
      const p = g.attributes.position, key = `${Math.floor(p.getX(0) / 45)},${Math.floor(p.getZ(0) / 45)}`, list = cells.get(key);
      if (list) list.push(g); else cells.set(key, [g]);
    }
    for (const list of cells.values()) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
    }
  }

  private foliage() {
    const r = rng(77);
    const mat = sway(new THREE.MeshLambertMaterial({ map: this.leaf, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#232a24', emissiveIntensity: 0.5 }), 0.035, false, [5.5, 10]);
    const big = clumpGeometry(26, 4), small = clumpGeometry(11, 9);
    const at: { g: 0 | 1; m: THREE.Matrix4; c: THREE.Color }[] = [];
    const greens = ['#7f9b2f', '#96ab37', '#6d8f34', '#b4b03e', '#c9ac3d'].map(C);
    const put = (g: 0 | 1, x: number, y: number, z: number, s: number, tone: number) => {
      const c = greens[Math.floor(clamp(tone + (r() - 0.5) * 0.5, 0, 0.999) * 5)].clone().multiplyScalar(0.8 + r() * 0.35);
      at.push({ g, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 0.5, r() * 6.28, r() * 0.5)), new THREE.Vector3(s, s * 0.85, s)), c });
    };
    this.world.trees.forEach((t, i) => {
      const tone = noise(t.x / 30 + 3, t.z / 30);
      const n = 11 + Math.floor(t.r * 4);
      for (let k = 0; k < n; k++) {
        const a = k * 2.4 + r(), h = lerp(0.62, 0.95, r()), d = lerp(2, 7.5, Math.sqrt(r())) * (1.25 - h * 0.5);
        const q = new THREE.Vector3().lerpVectors(t.trunk.a, t.trunk.b, h);
        put(0, q.x + Math.cos(a) * d, q.y, q.z + Math.sin(a) * d, lerp(3.2, 5.6, r()), tone);
      }
      // leaves hang off the ends of the boughs, leaving the running line clear
      for (const b of this.world.branches[i]) {
        const dx = b.b.x - b.a.x, dz = b.b.z - b.a.z, l = Math.hypot(dx, dz);
        for (const side of [1, -1, 1, -1]) if (r() < 0.8) {
          const s = lerp(0.8, 1.9, r());
          put(1, b.b.x - (dz / l) * side * (0.9 + s * 0.7) - (dx / l) * r() * 3.4, b.b.y - 0.35 - s * 0.35, b.b.z + (dx / l) * side * (0.9 + s * 0.7) - (dz / l) * r() * 3.4, s, tone);
        }
      }
    });
    for (const g of [0, 1] as const) {
      const cells = new Map<string, typeof at>();
      for (const o of at) if (o.g === g) {
        const key = `${Math.floor(o.m.elements[12] / 40)},${Math.floor(o.m.elements[14] / 40)}`, list = cells.get(key);
        if (list) list.push(o); else cells.set(key, [o]);
      }
      for (const list of cells.values()) this.scatter(g ? small : big, mat, list).castShadow = true;
    }
  }

  /** One patch of copies, culled as a whole when it is out of view. */
  private scatter(geo: THREE.BufferGeometry, mat: THREE.Material, list: { m: THREE.Matrix4; c: THREE.Color }[]) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((o, i) => { im.setMatrixAt(i, o.m); im.setColorAt(i, o.c); });
    im.computeBoundingSphere();
    this.scene.add(im);
    return im;
  }

  private undergrowth() {
    const r = rng(21), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
    const lay = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, spread: number, ok: (x: number, z: number, y: number) => boolean, size: () => number, colour: (x: number, z: number) => THREE.Color) => {
      const cells = new Map<string, { m: THREE.Matrix4; c: THREE.Color }[]>();
      let i = 0;
      for (let tries = 0; i < count && tries < count * 6; tries++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * spread, x = Math.cos(a) * d, z = Math.sin(a) * d, y = height(x, z);
        if (y < WATER + 0.3 || !ok(x, z, y) || normalAt(x, z, n).y < 0.72) continue;
        const s = size();
        m.compose(v.set(x, y - 0.04, z), q.setFromEuler(e.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3)), new THREE.Vector3(s, s, s));
        const key = `${Math.floor(x / 24)},${Math.floor(z / 24)}`, o = { m: m.clone(), c: colour(x, z).clone() };
        const list = cells.get(key);
        if (list) list.push(o); else cells.set(key, [o]);
        i++;
      }
      for (const list of cells.values()) {
        const im = this.scatter(geo, mat, list);
        im.receiveShadow = true;
        this.meadow.push(im);
      }
    };
    const blade = sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.1, true);
    lay(tuftGeometry(11, 5, 0.026, 0.5), blade, 34000, 118, (x, z) => trailDist(x, z) > 2.6 && noise(x / 8, z / 8) > 0.26, () => 0.6 + r() * 0.9,
      (x, z) => c.set('#87983c').lerp(C('#c4ad55'), smooth(0.45, 0.8, noise(x / 19 + 5, z / 19))).multiplyScalar(0.8 + r() * 0.4));
    lay(tuftGeometry(16, 6, 0.05, 0.95), blade, 2200, 116, (x, z) => trailDist(x, z) > 5 && noise(x / 11 + 40, z / 11) > 0.52, () => 0.6 + r() * 0.7,
      () => c.set('#6f8a40').multiplyScalar(0.8 + r() * 0.4));
    // flowers: small pale stars in the clearings
    const f = mergeGeometries([0, 1, 2, 3, 4].map((k) => new THREE.CircleGeometry(0.085, 5).translate(0.09, 0, 0).rotateZ(k * 1.257).rotateX(-1.2).translate(0, 0.62, 0)));
    lay(f, sway(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#554422' }), 0.1, true), 2600, 112, (x, z) => noise(x / 9 + 11, z / 9 + 3) > 0.62, () => 0.7 + r() * 0.7,
      () => c.set(['#f5efd2', '#f0c75a', '#c9b3e6'][Math.floor(r() * 3)]));
  }

  private rocks() {
    const parts: THREE.BufferGeometry[] = [], grey = C('#969282'), moss = C('#74903a'), k = new THREE.Color();
    for (const s of this.world.grid.all) if (s.kind === 'rock') {
      const g = new THREE.SphereGeometry(s.ra, 44, 30), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.9 + noise(x * 1.6 / s.ra + s.b.x, (y + z) * 1.6 / s.ra + s.b.z) * 0.2 - Math.pow(Math.abs(noise(x * 4.2 / s.ra + s.b.z, (y * 1.7 + z) * 3.4 / s.ra + s.b.x) * 2 - 1), 0.6) * 0.035;
        p.setXYZ(i, x * q + s.b.x, y * q + s.b.y, z * q + s.b.z);
      }
      g.computeVertexNormals(); g.deleteAttribute('uv');
      parts.push(tint(g.toNonIndexed(), (v, n) => k.copy(grey).lerp(moss, smooth(0.42, 0.62, n.y + (noise(v.x * 1.7 + v.y, v.z * 1.7) - 0.5) * 0.9) * 0.85).multiplyScalar(0.62 + noise(v.x * 5, v.z * 5 + v.y * 3) * 0.32 + noise(v.x * 1.3, v.z * 1.3) * 0.3)));
    }
    // a broken elven arch on the high rock, to climb for
    const hx = HIGH_ROCK.x, hz = HIGH_ROCK.z, y = height(hx, hz), stone = C('#d8cfb4');
    const pts = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return new THREE.Vector3(hx + Math.cos(a) * 3.4, y - 0.6 + Math.sin(a) * 8.4, hz); });
    for (let i = 0; i < 14; i++) if (i !== 9 && i !== 10) {
      const g = limb(pts[i], pts[i + 1], 0.55 - Math.sin((i / 14) * Math.PI) * 0.2, 0.55 - Math.sin(((i + 1) / 14) * Math.PI) * 0.2, { sides: 6, rings: 1, seed: i }).toNonIndexed();
      g.computeVertexNormals(); g.deleteAttribute('uv');
      parts.push(tint(g, (v, n) => k.copy(stone).lerp(moss, smooth(0.5, 1, n.y) * 0.6).multiplyScalar(0.85 + noise(v.x * 3, v.y * 3) * 0.25)));
    }
    const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.castShadow = m.receiveShadow = true;
    this.scene.add(m);
  }

  private lanterns() {
    const frame = new THREE.MeshLambertMaterial({ color: '#6b5836' });
    for (const l of this.world.lanterns) {
      const g = new THREE.Group();
      g.position.copy(l.p);
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.9, 4).translate(0, 1.4, 0), frame));
      for (const [y, a, b] of [[0.42, 0.06, 0.34], [-0.4, 0.3, 0.05]]) g.add(new THREE.Mesh(new THREE.CylinderGeometry(a, b, 0.22, 6).translate(0, y, 0), frame));
      const glass = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), new THREE.MeshBasicMaterial({ color: '#7fa9a0', fog: true }));
      g.add(glass);
      this.lanternGlow.push(glass);
      this.scene.add(g);
    }
  }
  light(i: number) { (this.lanternGlow[i].material as THREE.MeshBasicMaterial).color.setRGB(3.2, 2.1, 0.8); }

  /** Sunlight falling through gaps in the canopy. */
  private shafts() {
    const r = rng(5);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 u; varying float z; void main(){ u = uv; vec4 p = modelViewMatrix * instanceMatrix * vec4(position,1.); z = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec2 u; varying float z; void main(){ float e = sin(u.x*3.1416); float a = e*e * smoothstep(0.,.35,u.y) * smoothstep(1.,.6,u.y) * smoothstep(4.,16.,z) * smoothstep(95.,45.,z); gl_FragColor = vec4(vec3(1.,.6,.3) * a * .1, 1.); }',
    });
    const g = new THREE.PlaneGeometry(1, 1), N = 90, im = new THREE.InstancedMesh(g, m, N * 2);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), SUN), M = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 95, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 1.2 + r() * 2.6, L = 34;
      const c = new THREE.Vector3(x, height(x, z), z).addScaledVector(SUN, L / 2 - 1);
      for (const k of [0, 1]) im.setMatrixAt(i * 2 + k, M.compose(c, q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * Math.PI / 2 + 0.4)), new THREE.Vector3(w, L, w)));
    }
    im.frustumCulled = false; im.renderOrder = 5;
    this.scene.add(im);
  }

  private dust() {
    const N = 500, p = new Float32Array(N * 3), r = rng(2);
    for (let i = 0; i < N * 3; i++) p[i] = r() * 50;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.motes = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: windTime },
      vertexShader: 'uniform float t; varying float a; void main(){ vec3 p = position; p += vec3(sin(t*.3+p.y), sin(t*.4+p.x)*.7, cos(t*.27+p.z))*1.2; p = mod(p - cameraPosition, 50.) - 25. + cameraPosition; vec4 m = viewMatrix * vec4(p,1.); a = smoothstep(25.,8.,-m.z) * (.5+.5*sin(t*1.7+position.x*9.)); gl_PointSize = 34. / max(1.,-m.z); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(1.,.85,.5) * a * smoothstep(.5,.1,d) * .8, 1.); }',
    }));
    this.motes.frustumCulled = false;
    this.scene.add(this.motes);
  }

  update(dt: number, focus: THREE.Vector3) {
    windTime.value += dt;
    for (const m of this.meadow) m.visible = m.boundingSphere!.center.distanceTo(focus) < 78;
    // keep the shadow map around the player, stepped so its edges do not crawl
    const s = 92 / 2048 * 8;
    this.sun.target.position.set(Math.round(focus.x / s) * s, Math.round(focus.y / s) * s, Math.round(focus.z / s) * s);
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN, 95);
  }
}
export const startPoint = () => new THREE.Vector3(START.x, height(START.x, START.z), START.z);
export { EDGE };
