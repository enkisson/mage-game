// The hero: the jointed body, the spear in the hand or on the back, and the red cape.
import * as THREE from 'three';
import { V, clamp } from './shapes.js';
import { Body } from './body.js';
import { B, BIG, REST, SIZE } from './rig.js';
export { SIZE };
const K = BIG, COLS = 4, ROWS = 6, REACH = .15 * K, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), one = V(), CHEST = V(0, 1.36, 0), NECK = V(0, 1.5, 0), WAIST = V(0, 1.02, 0);
// the spear across the back: from below the left hip to above the right shoulder
const SLUNG = { p: V(-.03, 1.33, -.17), q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(-.42, .9, -.04).normalize()) };
export const kitAt = tier => tier < 8 ? 'hero1' : tier < 16 ? 'hero2' : tier < 24 ? 'hero3' : 'hero4';

export class Hero {
  constructor(material, capeMaterial, weapon = 'spear') {
    const g = this.group = new THREE.Group(); g.name = 'hero'; this.body = new Body(g, material, 'hero1', { size: K, right: weapon }); this.spear = this.body.held[0]; this.spear.free = true; this.chestAt = V(); this.feetAt = V(); this.fresh = true; this.spearAt = { p: V(), q: new THREE.Quaternion() }; this.away = { p: V(), q: new THREE.Quaternion() }; this.gear = 'hand'; this.mixed = 1;
    this.cloth = Array.from({ length: COLS * ROWS }, () => ({ p: V(), o: V() })); const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COLS * ROWS * 3), 3)); const idx = []; for (let y = 0; y < ROWS - 1; y++) for (let x = 0; x < COLS - 1; x++) { const a = y * COLS + x; idx.push(a, a + COLS, a + 1, a + 1, a + COLS, a + COLS + 1); } cg.setIndex(idx);
    this.cape = new THREE.Mesh(cg, capeMaterial); this.cape.castShadow = true; this.cape.frustumCulled = false; g.add(this.cape);
    // whatever stands in front of the hero, the shape shines through: drawn after the land and before the hero, only where something nearer is in the way, each point once
    const M = this.veil = new THREE.MeshBasicMaterial({ color: '#ff8a24', toneMapped: false, fog: false, side: THREE.DoubleSide, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, opacity: .82, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }); M.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 nearer=projectionMatrix*(mvPosition+vec4(0.,0.,.7,0.));gl_Position.z=nearer.z*gl_Position.w/nearer.w;'); };
    // (the cape gets normals here, or it would need a shader of its own)
    const b = this.ghost = new THREE.SkinnedMesh(this.body.mesh.geometry, M); b.bindMode = 'detached'; b.bind(this.body.skeleton, new THREE.Matrix4()); const vg = new THREE.BufferGeometry(); vg.setAttribute('position', cg.attributes.position); vg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(COLS * ROWS * 3), 3)); vg.setIndex(cg.index); const c = new THREE.Mesh(vg, M), t = this.shaft = new THREE.Mesh(this.spear.geometry, M); t.matrix = this.spear.matrix; for (const m of [b, c, t]) { m.frustumCulled = false; m.renderOrder = 1; if (m !== c) m.matrixAutoUpdate = false; } this.body.group.add(b, t); g.add(c); for (const m of [this.body.mesh, this.spear, this.cape]) m.renderOrder = 2;
  }
  wear(kit) { this.body.wear(kit); this.ghost.geometry = this.body.mesh.geometry; }
  get visible() { return this.group.visible; } set visible(v) { this.group.visible = v; }
  // where the spear is when it hangs on the back
  slung(p, q) { const r = this.body.rig; r.point(B.spine3, SLUNG.p, p); return r.spin(B.spine3, q).multiply(SLUNG.q); }
  // o: a finished pose from moves.js. o.gear: hand, back, or free (then o.spear says where it is)
  set(o, dt = 0) {
    const r = this.body.rig, at = this.spearAt; r.size = o.size; r.x.set(o.rig.x); r.w.set(o.rig.w); this.body.calm(dt); this.body.show();
    if (o.gear !== this.gear) { this.pulled = this.gear === 'free'; this.away.p.copy(at.p); this.away.q.copy(at.q); this.gear = o.gear; this.mixed = this.fresh ? 1 : 0; } this.mixed = Math.min(1, this.mixed + dt * 2.7); if (this.fresh) this.mixed = 1;
    if (o.gear === 'back') this.slung(at.p, at.q); else if (o.gear === 'free' && o.spear) { at.p.copy(o.spear.p); at.q.copy(o.spear.q); } else this.body.hold(0, at.p, at.q); if (o.gear !== 'free' && this.mixed < 1) { const w = this.mixed * this.mixed * (3 - 2 * this.mixed); at.p.lerp(this.away.p, 1 - w); at.q.slerp(this.away.q, 1 - w); if (this.pulled) { const n = one.set(0, 0, 1).applyQuaternion(r.spin(0, qb)); at.p.addScaledVector(n, 1.5 * w * (1 - w) * o.size); } /* taken out of the ground it comes round in front of him */ }
    this.spear.matrix.compose(at.p, at.q, one.setScalar(o.size)); this.spear.matrixWorldNeedsUpdate = true;
    r.point(B.spine3, CHEST, this.chestAt); const a = r.at(B.footL), b = r.at(B.footR); this.feetAt.copy(a.y < b.y ? a : b); this.feetAt.y -= REST[B.footL].y * o.size; if (dt > 0 && this.onStep) this.listen(a.y, b.y, r.at(0).y, dt, o.size); this.drape(dt);
  }
  // a foot that was coming down and stops below the body has touched something
  listen(l, r, hips, dt, k) { const f = this.feet ??= { y: [l, r], v: [0, 0], wait: 0 }; f.wait -= dt; [l, r].forEach((y, i) => { const v = (y - f.y[i]) / dt; if (!this.fresh && f.v[i] < -1.1 && v > -.35 && Math.abs(v) < 6 && hips - y > .55 * k && f.wait < 0) { f.wait = .15; this.onStep(Math.min(1, -f.v[i] / 5)); } f.y[i] = y; f.v[i] = v; }); }
  // cape: points on springs, pinned at the shoulders, kept behind back and legs
  drape(dt) {
    const { cloth, body: { rig } } = this, rest = REACH, back = V(0, 0, -1).applyQuaternion(rig.spin(B.spine3, qa)), low = V(0, 0, -1).applyQuaternion(rig.spin(0, qb)), mid = rig.point(B.spine3, NECK), hips = rig.point(0, WAIST), legs = [B.shinL, B.shinR].map(i => rig.at(i)), at = (x, y) => cloth[y * COLS + x], pins = Array.from({ length: COLS }, (_, x) => rig.point(B.spine3, V((x / (COLS - 1) - .5) * .33, 1.565 - .03 * Math.abs(x / (COLS - 1) - .5), -.135)));
    if (this.fresh || at(1, 0).p.distanceTo(pins[1]) > 1.6) { this.fresh = false; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = at(x, y); c.p.copy(pins[x]).addScaledVector(V(0, -1, 0), y * rest).addScaledVector(back, .03 * y); c.o.copy(c.p); } }
    const n = Math.min(4, Math.max(1, Math.round(dt / (1 / 60)))), h = clamp(dt / n, 0, 1 / 50), d = V(), side = V(1, 0, 0).applyQuaternion(qa);
    if (dt > 0) for (let s = 0; s < n; s++) { this.time = (this.time || 0) + h;
      for (let y = 1; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = at(x, y); d.copy(c.p).sub(c.o).multiplyScalar(.955); c.o.copy(c.p); c.p.add(d); c.p.y -= 8.5 * h * h; c.p.addScaledVector(back, .8 * h * h); c.p.x += Math.sin(this.time * 3 + y * .8 + x) * .5 * h * h; if (this.gale > 0) c.p.addScaledVector(back, Math.sin(this.time * 19 - y * .9 + x * .5) * 34 * this.gale * y / ROWS * h * h).addScaledVector(side, Math.sin(this.time * 13 - y * .7) * 18 * this.gale * y / ROWS * h * h); }
      for (let it = 0; it < 4; it++) { for (let x = 0; x < COLS; x++) at(x, 0).p.copy(pins[x]); const tie = (a, b, l, fixed) => { d.copy(b.p).sub(a.p); const q = d.length() || 1e-6, e = (q - l) / q; if (fixed) b.p.addScaledVector(d, -e); else { a.p.addScaledVector(d, e / 2); b.p.addScaledVector(d, -e / 2); } };
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { if (y < ROWS - 1) tie(at(x, y), at(x, y + 1), rest, y === 0); if (x < COLS - 1 && y) tie(at(x, y), at(x + 1, y), (.12 + y * .014) * K); }
        for (let y = 1; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = at(x, y); if (y < 4) { const k = d.copy(c.p).sub(mid).dot(back), e = .16 * K; if (k < e) c.p.addScaledVector(back, e - k); } else { const k = d.copy(c.p).sub(hips).dot(low), e = .17 * K; if (k < e) c.p.addScaledVector(low, e - k); }
          if (y > 2) for (const l of legs) { d.copy(c.p).sub(l); const q = d.length(), e = .13 * K; if (q < e) c.p.addScaledVector(d, (e - q) / (q || 1)); } } } }
    const fall = dt > 0 && this.midY !== undefined ? (mid.y - this.midY) / dt : 0; this.midY = mid.y; this.gale = clamp((-fall - 4) / 8); /* in a long fall it beats in the wind */ if (fall > -3) { const top = Math.max(...pins.map(p => p.y)) + .04; for (const c of cloth) if (c.p.y > top) c.p.y = top; } // only a fall blows it up over the head
    const a = this.cape.geometry.attributes.position; cloth.forEach((c, i) => a.setXYZ(i, c.p.x, c.p.y, c.p.z)); a.needsUpdate = true;
  }
}
