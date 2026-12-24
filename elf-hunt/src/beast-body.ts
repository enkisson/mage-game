import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, noise, rng, smooth } from './math';
import { clumpGeometry, limb, sway, tint } from './leaves';
import type { Beast } from './beast';
import type { Solid } from './solids';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = (s: string) => new THREE.Color(s);
const M = new THREE.Matrix4(), X = V(), Yv = V(), Z = V();

/** The Elderhorn's hide, moss and antlers, hung on the moving solids. */
export class BeastBody {
  private pieces: { s: Solid; g: THREE.Group }[] = [];
  private knots: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene, readonly beast: Beast, leaf: THREE.Texture) {
    const hide = new THREE.MeshLambertMaterial({ vertexColors: true });
    const r = rng(31), k = new THREE.Color();
    const dark = C('#4b3320'), flank = C('#8a5c33'), pale = C('#c79a5e'), moss = C('#7d9437'), horn = C('#d9cba0'), hornRoot = C('#7a6244');
    const piece = (s: Solid, geos: THREE.BufferGeometry[]) => {
      const g = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(geos.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; })), hide);
      m.castShadow = m.receiveShadow = true;
      g.add(m); scene.add(g); this.pieces.push({ s, g });
      return g;
    };
    // local axes of a piece: y along the solid, x the beast's left, z = x cross y
    const furOf = (up: number) => (p: THREE.Vector3, n: THREE.Vector3) => {
      const d = noise(p.x * 1.6 + p.z, p.y * 0.9) * 0.6 + noise(p.x * 5, p.y * 2.2 + p.z * 5) * 0.4, top = n.z * up;
      k.copy(flank).lerp(dark, smooth(0.1, -0.9, top) * 0.8 + d * 0.3).lerp(pale, smooth(0.7, 0.95, noise(p.x * 2.4 + 7, p.y * 2.4 + p.z)) * 0.5);
      return k.lerp(moss, smooth(0.35, 0.95, top + (d - 0.5) * 0.8) * 0.85);
    };
    const len = (s: Solid) => s.a.distanceTo(s.b);
    const tube = (s: Solid, o = {}) => limb(V(), V(0, len(s), 0), s.ra, s.rb, { sides: 20, rings: 8, rough: 0.05, seed: 3, ...o });
    const ball = (x: number, y: number, z: number, a: number, b: number, c: number) => new THREE.SphereGeometry(1, 18, 14).scale(a, b, c).translate(x, y, z);
    const b = beast;
    const up = -1; // for the level pieces, the back is -z
    const back = piece(b.spine, [tint(tube(b.spine), furOf(up)), tint(ball(0, 4.3, -0.5, 1.75, 2.2, 1.95), furOf(up))]);
    const rump = piece(b.rump, [tint(tube(b.rump), furOf(up)), tint(ball(1.05, 0.7, 0.2, 1.05, 1.5, 1.5), furOf(up)), tint(ball(-1.05, 0.7, 0.2, 1.05, 1.5, 1.5), furOf(up)), tint(limb(V(0, -1.4, -0.6), V(0, -2.7, 0.9), 0.35, 0.12, { sides: 7 }), furOf(up))]);
    const neck = piece(b.neck, [tint(tube(b.neck), furOf(up))]);
    const head = piece(b.head, [
      tint(tube(b.head), furOf(up)), tint(ball(0, 0.1, -0.1, 0.95, 1, 0.95), furOf(up)),
      ...[1, -1].map((s) => tint(limb(V(s * 0.75, -0.4, -0.5), V(s * 2.0, -0.7, -0.35), 0.24, 0.1, { sides: 7 }), () => flank)),
      tint(ball(0, 2.35, 0.05, 0.62, 0.62, 0.56), () => dark), tint(limb(V(0, 0.2, -0.75), V(0, 2.2, -0.42), 0.3, 0.22, { sides: 8 }), furOf(up)),
      ...[1, -1].map((s) => tint(limb(V(s * 0.5, 0.35, -0.72), V(s * 0.66, 1.0, -0.62), 0.2, 0.1, { sides: 7 }), () => dark)),
      ...[1, -1].map((s) => tint(ball(s * 0.2, len(b.head) + 0.32, 0.02, 0.13, 0.12, 0.1), () => dark)),
    ]);
    const glow = new THREE.MeshBasicMaterial({ color: '#ffa42e', toneMapped: false });
    for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), glow); e.position.set(s * 0.72, 0.75, -0.34); head.add(e); }

    // moss and leaves along the back, a mane at the throat
    const clump = clumpGeometry(11, 5), leafy = sway(new THREE.MeshLambertMaterial({ map: leaf, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#39420f', emissiveIntensity: 0.5 }), 0.03, false);
    const grow = (g: THREE.Group, s: Solid, n: number, size: [number, number], arc: number, face: number, colours: string[], from = 0, to = 1) => {
      const im = new THREE.InstancedMesh(clump, leafy, n), L = len(s);
      for (let i = 0; i < n; i++) {
        const t = lerp(from, to, r()), a = (r() - 0.5) * 2 * arc, rad = lerp(s.ra, s.rb, t) * 0.96, q = lerp(size[0], size[1], r());
        im.setMatrixAt(i, M.compose(V(Math.sin(a) * rad, t * L, Math.cos(a) * rad * face), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), V(q, q, q)));
        im.setColorAt(i, C(colours[Math.floor(r() * colours.length)]).multiplyScalar(0.75 + r() * 0.4));
      }
      im.castShadow = true; im.frustumCulled = false; g.add(im);
    };
    const green = ['#7f9b2f', '#8f8a34', '#6d7f34'], fur = ['#8a5c33', '#6d4526', '#a87440'];
    grow(back, b.spine, 60, [0.35, 0.65], 1.15, -1, green);
    grow(rump, b.rump, 30, [0.3, 0.6], 1.2, -1, green);
    grow(back, b.spine, 30, [0.6, 0.9], 0.7, 1, fur, 0.7, 1);
    grow(neck, b.neck, 46, [0.5, 0.95], 1.3, 1, fur);
    grow(neck, b.neck, 26, [0.35, 0.6], 1.0, -1, green);

    b.antlers.forEach((s, i) => {
      const L = len(s), q = i % 4;
      const geos = [tint(limb(V(), V(0, L, 0), s.ra, s.rb, { sides: 8, rings: 4, rough: 0.12, seed: i }), (p) => k.copy(hornRoot).lerp(horn, clamp((q ? 0.45 : 0) + p.y / L * 0.6, 0, 1)))];
      for (let n = 0; n < (q === 1 ? 4 : 1); n++) {
        const y = L * lerp(0.35, 0.95, r()), dx = (r() - 0.3) * 1.2 * (i < 4 ? 1 : -1), dz = -0.7 - r() * 0.9;
        geos.push(tint(limb(V(0, y, 0), V(dx, y + 0.5 + r() * 0.7, dz), 0.14, 0.03, { sides: 6, rings: 2 }), () => horn));
      }
      const g = piece(s, geos);
      if (q) grow(g, s, 4, [0.3, 0.65], 3.1, 1, ['#d0b13f', '#c98f35', '#9aa838'], 0.3, 1);
    });

    for (const l of b.legs) {
      const front = l.hip.z > 0;
      const u = piece(l.upper, [tint(tube(l.upper, { sides: 14 }), furOf(0)), tint(ball(0, 0.4, 0, 1.12, 1.5, 1.25), furOf(0))]);
      piece(l.lower, [tint(tube(l.lower, { sides: 12 }), furOf(0)), tint(ball(0, 0, 0, 0.7, 0.75, 0.72), () => dark), tint(limb(V(0, len(l.lower) - 0.35, 0), V(0, len(l.lower) + 0.42, 0), 0.55, 0.74, { sides: 10, rings: 1 }), () => C('#2e251c'))]);
      const knot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), new THREE.MeshBasicMaterial({ toneMapped: false }));
      this.knots.push(knot); scene.add(knot);
      void u; void front;
    }
    this.update(0);
  }

  update(time: number) {
    for (const { s, g } of this.pieces) {
      Yv.subVectors(s.b, s.a).normalize();
      X.copy(s.side).addScaledVector(Yv, -s.side.dot(Yv)).normalize();
      Z.crossVectors(X, Yv);
      M.makeBasis(X, Yv, Z).setPosition(s.a);
      g.matrixAutoUpdate = false; g.matrix.copy(M); g.matrixWorldNeedsUpdate = true;
    }
    this.beast.legs.forEach((l, i) => {
      const k = this.knots[i], c = (k.material as THREE.MeshBasicMaterial).color, p = 0.8 + Math.sin(time * 3 + i) * 0.2;
      k.position.copy(l.knot);
      k.scale.setScalar(l.down > 0 ? 0.7 : 1);
      if (l.down > 0) c.setRGB(0.12, 0.09, 0.07); else if (l.hits) c.setRGB(p, 0.07 * p, 0.02 * p); else c.setRGB(p, 0.36 * p, 0.03 * p);
    });
  }
}
