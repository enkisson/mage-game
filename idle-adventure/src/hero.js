// The hero: a Greek mercenary. The body is placed first, then arms and legs reach for the points they hold or stand on.
import * as THREE from 'three';
import { Shape, V, clamp, lerp } from './shapes.js';
export const SIZE = { height: 1.8, thigh: .43, shin: .44, upper: .31, fore: .31, hip: .11, shoulder: .235, chest: .46, stand: .86, ankle: .07 };
const C = { skin: '#c98a5e', hair: '#3a2417', tunic: '#f3ead6', cape: '#d62f2a', bronze: '#d9983f', leather: '#6b3f22', gold: '#ffcc55' };

const part = (material, build) => { const s = new Shape(7); build(s); const m = new THREE.Mesh(s.geometry(), material); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; return m; };

export class Hero {
  constructor(material, capeMaterial) {
    const g = this.group = new THREE.Group(); g.name = 'hero'; const limb = (r0, r1, l, color, finish, extra) => part(material, s => { s.turned([[-l, r1], [-l * .55, lerp(r0, r1, .45) * 1.08], [0, r0]], 7, color, finish); s.ball(r0 * .98, color, finish, [0, 0, 0]); extra?.(s); });
    this.pelvis = part(material, s => { s.turned([[-.1, .17, .13], [.02, .185, .14], [.14, .165, .125]], 8, C.tunic, 'cloth');
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; s.at([Math.sin(a) * .185, .03, Math.cos(a) * .145], a, () => s.box(.085, .23, .02, i % 2 ? C.leather : '#7d4b29', 'cloth', [0, -.23, 0], [-.14, 0, 0]).box(.05, .035, .028, C.gold, 'gold', [0, -.225, .036], [-.14, 0, 0])); }
      s.turned([[.02, .195, .15], [.09, .195, .15]], 8, C.leather, 'cloth'); s.box(.09, .08, .03, C.gold, 'gold', [0, .015, .15]); });
    this.chest = part(material, s => { s.turned([[0, .165, .125], [.14, .2, .15], [.31, .245, .165], [.42, .2, .13], [.47, .09, .08]], 8, C.bronze, 'bronze');
      for (const x of [-1, 1]) { s.ball(.09, '#e6a94c', 'bronze', [x * .1, .27, .105], { squash: [1.05, .8, .6] }); s.ball(.115, '#e6a94c', 'bronze', [x * .235, .38, 0], { squash: [1, .72, 1] }); }
      s.box(.05, .5, .02, C.leather, 'cloth', [.03, .01, .163], [0, 0, .5]); s.turned([[.44, .07], [.54, .062]], 7, C.skin, 'skin'); });
    this.head = part(material, s => { s.ball(.155, C.skin, 'skin', [0, .15, .01], { squash: [.92, 1.08, 1] }); s.box(.05, .06, .05, C.skin, 'skin', [0, .1, .155]);
      for (const x of [-1, 1]) { s.box(.035, .04, .012, '#22150f', 'stone', [x * .058, .15, .16]); s.box(.062, .016, .02, C.hair, 'cloth', [x * .058, .203, .157]); }
      s.ball(.172, C.hair, 'cloth', [0, .2, -.025], { rough: .1, squash: [1, .92, 1.04] }); s.ball(.08, C.hair, 'cloth', [0, .2, -.19], { rough: .1 }); s.tube([[0, .2, -.2], [.01, .08, -.27], [0, -.08, -.25]], k => .05 * (1 - k * .6), 5, C.hair, 'cloth'); s.turned([[.225, .172, .178, 0, -.01], [.255, .166, .172, 0, -.01]], 10, C.gold, 'gold');
    });
    this.arms = [0, 1].map(i => [limb(.068, .055, SIZE.upper, C.skin, 'skin', s => s.turned([[-.12, .085], [.03, .082]], 7, C.tunic, 'cloth')), limb(.055, .042, SIZE.fore, C.skin, 'skin', s => { s.turned([[-.25, .055], [-.08, .068]], 7, i ? C.bronze : C.leather, i ? 'bronze' : 'cloth'); s.ball(.058, C.skin, 'skin', [0, -SIZE.fore - .02, 0], { squash: [.8, 1.05, 1] }); })]);
    this.legs = [0, 1].map(() => [limb(.098, .072, SIZE.thigh, C.skin, 'skin'), limb(.07, .046, SIZE.shin, C.skin, 'skin', s => s.turned([[-.38, .06], [-.2, .084], [-.03, .082]], 7, C.bronze, 'bronze'))]);
    this.feet = [0, 1].map(() => part(material, s => { s.box(.1, .075, .25, C.skin, 'skin', [0, -.07, .05], 0, .03); s.box(.115, .025, .28, C.leather, 'cloth', [0, -.078, .05]); s.box(.112, .03, .05, C.leather, 'cloth', [0, -.03, .08]); }));
    this.sword = part(material, s => { s.at([.2, .3, -.17], [0, 0, 2.5], () => { s.box(.045, .5, .02, C.leather, 'cloth', [0, 0, 0]); s.box(.14, .03, .035, C.gold, 'gold', [0, -.03, 0]); s.box(.035, .13, .03, C.hair, 'wood', [0, -.16, 0]); }); });
    g.add(this.pelvis, this.chest, this.head, this.sword, ...this.arms.flat(), ...this.legs.flat(), ...this.feet);
    this.chestAt = V(); this.feetAt = V(); this.reach = 0;
    // cape: points on springs, pinned at the shoulders
    const W = this.W = 4, H = this.H = 6; this.cloth = Array.from({ length: W * H }, () => ({ p: V(), o: V() })); this.fresh = true;
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(W * H * 3), 3)); const idx = []; for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const a = y * W + x; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); } cg.setIndex(idx);
    this.cape = new THREE.Mesh(cg, capeMaterial || new THREE.MeshStandardMaterial({ color: C.cape, roughness: .9, side: THREE.DoubleSide, flatShading: true })); this.cape.castShadow = true; this.cape.frustumCulled = false; g.add(this.cape);
  }
  // pose: {p, q, bend, twist, hands[2], feet[2], look, foot[2] (pitch), clothes}
  set(o, dt = 0) {
    const m = new THREE.Matrix4(), one = V(1, 1, 1), put = (mesh, p, q) => { mesh.matrix.compose(p, q, one); mesh.matrixWorldNeedsUpdate = true; };
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.bend || 0, o.twist || 0, o.side || 0, 'YXZ')), Q = o.q, cq = Q.clone().multiply(lean), base = V(0, .1, 0).applyQuaternion(Q).add(o.p);
    put(this.pelvis, o.p, Q); put(this.chest, base, cq); put(this.sword, base, cq);
    const neck = V(0, SIZE.chest + .04, 0).applyQuaternion(cq).add(base), hq = cq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(o.nod || 0, o.look || 0, 0, 'YXZ'))); put(this.head, neck, hq);
    this.chestAt.set(0, .25, 0).applyQuaternion(cq).add(base); this.reach = 0;
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1;
      const sh = V(s * SIZE.shoulder, .38, 0).applyQuaternion(cq).add(base), elbow = V(s * .55, -.5, -.85).applyQuaternion(cq); this.bone(this.arms[i], sh, o.hands[i], SIZE.upper, SIZE.fore + .02, elbow, put);
      const hip = V(s * SIZE.hip, -.03, 0).applyQuaternion(Q).add(o.p), knee = V(s * (o.knees ?? .12), .15, 1).applyQuaternion(Q), end = this.bone(this.legs[i], hip, o.feet[i], SIZE.thigh, SIZE.shin, knee, put);
      const yaw = Math.atan2(2 * (Q.x * Q.z + Q.w * Q.y), 1 - 2 * (Q.x * Q.x + Q.y * Q.y)), fq = o.free ? Q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(o.foot?.[i] ?? .5, 0, 0))) : new THREE.Quaternion().setFromEuler(new THREE.Euler(o.foot?.[i] || 0, yaw, 0, 'YXZ')); put(this.feet[i], end, fq); }
    this.feetAt.copy(o.feet[0].y < o.feet[1].y ? o.feet[0] : o.feet[1]); this.feetAt.y -= SIZE.ankle; this.drape(cq, base, dt);
  }
  bone([a, b], from, to, l0, l1, pole, put) {
    const d = to.clone().sub(from), full = d.length(), l = clamp(full, .12, (l0 + l1) * .998); this.reach = Math.max(this.reach, full - (l0 + l1)); d.normalize();
    const k = clamp((l0 * l0 + l * l - l1 * l1) / (2 * l0 * l), -1, 1), side = pole.addScaledVector(d, -pole.dot(d)); if (side.lengthSq() < 1e-6) side.set(0, 0, 1); side.normalize();
    const joint = from.clone().addScaledVector(d, l0 * k).addScaledVector(side, l0 * Math.sqrt(1 - k * k)), end = from.clone().addScaledVector(d, l), q = (p, r) => { const y = p.clone().sub(r).normalize(), x = y.clone().cross(side).normalize(), z = x.clone().cross(y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    put(a, from, q(from, joint)); put(b, joint, q(joint, end)); return end;
  }
  drape(cq, base, dt) {
    const { W, H, cloth } = this, rest = .155, back = V(0, 0, -1).applyQuaternion(cq), mid = V(0, .3, 0).applyQuaternion(cq).add(base), pin = x => V((x / (W - 1) - .5) * .42, .4, -.12).applyQuaternion(cq).add(base), at = (x, y) => cloth[y * W + x];
    const far = this.fresh || at(1, 0).p.distanceTo(pin(1)) > 1.2; if (far) { this.fresh = false; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y); c.p.copy(pin(x)).addScaledVector(V(0, -1, 0), y * rest).addScaledVector(back, .03 * y); c.o.copy(c.p); } }
    const n = Math.min(4, Math.max(1, Math.round(dt / (1 / 60)))), h = clamp(dt / n, 0, 1 / 50);
    if (dt > 0) for (let s = 0; s < n; s++) { this.time = (this.time || 0) + h;
      for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y), v = c.p.clone().sub(c.o).multiplyScalar(.955); c.o.copy(c.p); c.p.add(v); c.p.y -= 7.5 * h * h; c.p.addScaledVector(back, .8 * h * h); c.p.x += Math.sin(this.time * 3 + y * .8 + x) * .5 * h * h; }
      for (let it = 0; it < 4; it++) { for (let x = 0; x < W; x++) at(x, 0).p.copy(pin(x)); const tie = (a, b, l, fixed) => { const d = b.p.clone().sub(a.p), q = d.length() || 1e-6, e = (q - l) / q; if (fixed) b.p.addScaledVector(d, -e); else { a.p.addScaledVector(d, e / 2); b.p.addScaledVector(d, -e / 2); } };
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (y < H - 1) tie(at(x, y), at(x, y + 1), rest, y === 0); if (x < W - 1 && y) tie(at(x, y), at(x + 1, y), .14 + y * .012); }
        // stay behind the back and the legs
        for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y), k = c.p.clone().sub(mid).dot(back); if (k < .16) c.p.addScaledVector(back, .16 - k); } } }
    const a = this.cape.geometry.attributes.position; cloth.forEach((c, i) => a.setXYZ(i, c.p.x, c.p.y, c.p.z)); a.needsUpdate = true; if (!this.cape.material.flatShading) this.cape.geometry.computeVertexNormals();
  }
}
