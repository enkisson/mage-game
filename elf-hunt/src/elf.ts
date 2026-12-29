import * as THREE from 'three';
import { clamp, ease, lerp, smooth } from './math';
import { limb } from './leaves';
import type { Mover } from './mover';
import { arrowMesh } from './arrows';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const COL = { skin: '#e6b991', hair: '#efe3bd', tunic: '#3f6b3c', leather: '#6b4526', dark: '#33291f', cape: '#2f5a4a', gold: '#d8b04a', wood: '#a8773f' };
const mat = (c: string, o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });

/** One rigid piece drawn between two joints. */
class Bone {
  readonly mesh: THREE.Mesh;
  constructor(parent: THREE.Object3D, private len: number, ra: number, rb: number, m: THREE.Material) {
    this.mesh = new THREE.Mesh(limb(V(), V(0, len, 0), ra, rb, { sides: 9, rings: 2 }), m);
    this.mesh.castShadow = true;
    parent.add(this.mesh);
  }
  set(a: THREE.Vector3, b: THREE.Vector3) {
    this.mesh.position.copy(a);
    d.subVectors(b, a);
    this.mesh.scale.y = d.length() / this.len;
    this.mesh.quaternion.setFromUnitVectors(Y, d.normalize());
  }
}
const d = V(), m1 = V(), m2 = V(), m3 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

/** Middle joint of a two-part limb. */
function bend(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, out: THREE.Vector3) {
  d.subVectors(b, a);
  const L = clamp(d.length(), 0.05, l1 + l2 - 0.002);
  d.normalize();
  b.copy(a).addScaledVector(d, L);
  const k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  m3.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  return out.copy(a).addScaledVector(d, k).addScaledVector(m3, h);
}

const COLS = 6, ROWS = 7;
const Zf = V(0, 0, 1), Xr = V(1, 0, 0), A = V(0, 0, 1);
/** The bow at rest and at full draw: the limbs bend back and the tips come in. */
const REST = [V(0, -0.72, -0.1), V(0, -0.6, -0.17), V(0, -0.33, -0.04), V(0, 0, 0.03), V(0, 0.33, -0.04), V(0, 0.6, -0.17), V(0, 0.72, -0.1)];
const BENT = [V(0, -0.62, -0.27), V(0, -0.55, -0.31), V(0, -0.32, -0.1), V(0, 0, 0.03), V(0, 0.32, -0.1), V(0, 0.55, -0.31), V(0, 0.62, -0.27)];

/** What the bow arm is doing this frame. */
export interface BowPose {
  /** The string is in the hand. */
  raised: boolean;
  /** How far back it is, 0 to 1. */
  draw: number;
  /** Seconds since the last arrow left, how far back the string was then, and how heavy that shot was (0 snap, 1 full). */
  since: number; was: number; heft: number;
  /** Where the arrow will go, in the world. Without it the bow follows `pitch`. */
  aim: THREE.Vector3 | null; pitch: number;
}
export const NO_BOW: BowPose = { raised: false, draw: 0, since: 9, was: 0, heft: 0, aim: null, pitch: 0 };

export class Elf {
  readonly root = new THREE.Group();
  private rig = new THREE.Group();
  private world = new THREE.Group();
  /** Joint targets in the body's own space: +z ahead, +x to the elf's left. */
  private j = { pelvis: V(0, 0.95, 0), chest: V(0, 1.38, 0), head: V(0, 1.66, 0), handL: V(0.3, 0.9, 0), handR: V(-0.3, 0.9, 0), footL: V(0.1, 0.06, 0), footR: V(-0.1, 0.06, 0) };
  private t = { pelvis: V(), chest: V(), head: V(), handL: V(), handR: V(), footL: V(), footR: V() };
  private twist = 0;
  private phase = 0;
  private flip = 0;
  private flipLen = 0;
  private flipT = 0;
  private lean = 0;
  private lastFacing = 0;
  private parts: Record<string, Bone> = {};
  private headG = new THREE.Group();
  readonly bow = new THREE.Group();
  private string: THREE.Line;
  private stave: THREE.Mesh;
  private nock: THREE.Group;
  private pull = 0.12;
  private aimQ = new THREE.Quaternion();
  private quiver = new THREE.Group();
  private cape: THREE.Mesh;
  private cp: THREE.Vector3[] = [];
  private cq: THREE.Vector3[] = [];
  private hair: { p: THREE.Vector3; q: THREE.Vector3 }[] = [];
  private hairB: Bone[] = [];
  readonly bowTip = V();

  constructor(scene: THREE.Scene) {
    scene.add(this.root, this.world);
    this.root.add(this.rig);
    const skin = mat(COL.skin), tunic = mat(COL.tunic), leather = mat(COL.leather), dark = mat(COL.dark), gold = mat(COL.gold, { emissive: '#5a3d08' }), hair = mat(COL.hair, { emissive: '#3a3118' });
    const B = (n: string, l: number, a: number, b: number, m: THREE.Material) => (this.parts[n] = new Bone(this.rig, l, a, b, m));
    B('torso', 0.43, 0.125, 0.155, tunic); B('hips', 0.2, 0.15, 0.125, tunic); B('belt', 0.05, 0.142, 0.14, leather); B('neck', 0.2, 0.055, 0.05, skin);
    for (const s of ['L', 'R']) {
      B('thigh' + s, 0.46, 0.095, 0.066, dark); B('shin' + s, 0.44, 0.075, 0.05, leather); B('foot' + s, 0.15, 0.052, 0.036, leather);
      B('arm' + s, 0.28, 0.062, 0.048, tunic); B('fore' + s, 0.25, 0.052, 0.036, leather); B('hand' + s, 0.07, 0.036, 0.03, skin); B('pad' + s, 0.1, 0.085, 0.06, gold);
    }
    // the head: long ears, pale hair drawn back
    const H = this.headG;
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; H.add(o); return o;
    };
    add(new THREE.SphereGeometry(0.115, 16, 12).scale(0.88, 1.12, 0.98), skin, 0, 0, 0.012);
    add(new THREE.SphereGeometry(0.128, 16, 12, 0, 6.3, 0, 1.75).scale(0.94, 1.1, 1), hair, 0, 0.012, -0.018, -0.55);
    add(new THREE.ConeGeometry(0.016, 0.05, 6), skin, 0, -0.012, 0.122, 0.5);
    for (const s of [1, -1]) {
      add(new THREE.ConeGeometry(0.028, 0.17, 6).scale(1, 1, 0.45), skin, s * 0.125, 0.03, -0.03, -0.75, 0, -s * 0.8);
      add(new THREE.SphereGeometry(0.013, 8, 6), dark, s * 0.042, 0.018, 0.112);
      add(new THREE.CapsuleGeometry(0.017, 0.2, 3, 6), hair, s * 0.1, -0.08, 0.03, 0.12, 0, s * 0.06);
    }
    add(new THREE.TorusGeometry(0.112, 0.008, 5, 24), gold, 0, 0.055, 0, 1.42);
    this.rig.add(H);

    // the bow, held at its middle; +z is where the arrow goes
    const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(REST), 28, 0.017, 6);
    sg.morphAttributes.position = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(BENT), 28, 0.017, 6).attributes.position];
    const stave = this.stave = new THREE.Mesh(sg, mat(COL.wood)); stave.castShadow = true; stave.frustumCulled = false; stave.morphTargetInfluences = [0];
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.15, 7).translate(0, 0, 0.03), leather);
    this.string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0.72, -0.1), V(0, 0, -0.12), V(0, -0.72, -0.1)]), new THREE.LineBasicMaterial({ color: '#f3ecd0' }));
    this.nock = arrowMesh()(); this.nock.visible = false;
    this.string.frustumCulled = false;
    this.bow.add(stave, grip, this.string, this.nock);
    this.rig.add(this.bow);
    const q = new THREE.Mesh(limb(V(0, -0.28, 0), V(0, 0.2, 0), 0.06, 0.075, { sides: 8 }), leather);
    this.quiver.add(q);
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 4), mat(i % 2 ? '#e8dcb6' : '#c7553a'));
      f.position.set(Math.cos(i) * 0.035, 0.32 + (i % 3) * 0.02, Math.sin(i * 2) * 0.035); this.quiver.add(f);
    }
    this.rig.add(this.quiver);

    const g = new THREE.PlaneGeometry(1, 1, COLS - 1, ROWS - 1);
    this.cape = new THREE.Mesh(g, mat(COL.cape, { side: THREE.DoubleSide }));
    this.cape.castShadow = true; this.cape.frustumCulled = false;
    this.world.add(this.cape);
    for (let i = 0; i < COLS * ROWS; i++) { this.cp.push(V()); this.cq.push(V()); }
    for (let i = 0; i < 6; i++) {
      this.hair.push({ p: V(), q: V() });
      if (i) this.hairB.push(new Bone(this.world, 0.1, 0.034 - i * 0.004, 0.031 - i * 0.004, hair));
    }
  }

  onLeap(dist: number, time: number) {
    if (dist > 9.5) { this.flipT = 0; this.flipLen = time * 0.8; }
  }

  update(dt: number, m: Mover, bow: BowPose, time: number) {
    // after the arrow goes the body holds its line for a moment, longer for a heavy shot
    const hang = 0.2 + 0.2 * bow.heft, rel = !bow.raised && bow.since < hang ? bow.since : -1;
    const aiming = (bow.raised || rel >= 0) && m.mode !== 'climb' && m.mode !== 'mantle', draw = bow.draw;
    const T = this.t, sp = m.speed, run = clamp(sp / 6.8, 0, 1.35);
    // where the body stands: upright on foot, flat to the surface on a climb
    if (m.mode === 'climb') {
      const n = m.surfN;
      m1.copy(Y).addScaledVector(n, -n.y).normalize();
      m2.crossVectors(m1, m3.copy(n).negate()).normalize();
      M.makeBasis(m2, m1, m3.copy(n).negate());
      Q.setFromRotationMatrix(M);
      this.root.position.copy(m.pos).add(m2.set(0, 1, 0)).addScaledVector(m1, -1);
    } else {
      Q.setFromAxisAngle(Y, m.facing);
      this.root.position.copy(m.pos);
    }
    this.root.quaternion.slerp(Q, ease(m.mode === 'climb' ? 14 : 24, dt));
    const turn = Math.atan2(Math.sin(m.facing - this.lastFacing), Math.cos(m.facing - this.lastFacing)) / Math.max(dt, 1e-3);
    this.lastFacing = m.facing;
    this.lean = lerp(this.lean, m.mode === 'ground' ? clamp(-turn * 0.05 * run, -0.35, 0.35) : 0, ease(7, dt));

    // ---- targets for each state
    let stiff = 16, twist = 0;
    if (m.mode === 'ground' && m.roll > 0) {
      T.pelvis.set(0, 0.42, 0); T.chest.set(0, 0.7, 0.2); T.head.set(0, 0.72, 0.4);
      T.handL.set(0.2, 0.35, 0.45); T.handR.set(-0.2, 0.35, 0.45); T.footL.set(0.12, 0.14, 0.18); T.footR.set(-0.12, 0.14, 0.05); stiff = 30;
    } else if (m.mode === 'ground') {
      this.phase += (sp * dt) / lerp(1.9, 4.1, clamp(sp / 11, 0, 1));
      const a = this.phase * Math.PI * 2, amp = smooth(0, 5, sp), big = smooth(6, 11, sp), narrow = m.beam ? 0.35 : 1;
      const breathe = Math.sin(time * 1.8) * 0.008;
      T.pelvis.set(0, 0.93 - amp * 0.05 + Math.abs(Math.sin(a)) * 0.055 * amp - m.stun * 0.45, 0);
      T.chest.set(Math.sin(a) * 0.02 * amp, T.pelvis.y + 0.42 + breathe, 0.1 * amp + 0.13 * big + m.stun * 0.3);
      T.head.set(0, T.chest.y + 0.29, T.chest.z * 1.25 + 0.02);
      const foot = (o: THREE.Vector3, x: number, p: number) => {
        const s = Math.sin(p), c = Math.cos(p);
        o.set(x * (amp > 0.3 ? 0.7 * narrow : narrow), 0.06 + Math.max(0, c) * (0.2 + 0.22 * big) * amp + Math.max(0, -s) * 0.16 * big, s * (0.34 + 0.2 * big) * amp + (1 - amp) * x * 0.7);
      };
      foot(T.footL, 0.11, a); foot(T.footR, -0.11, a + Math.PI);
      const sw = Math.sin(a) * amp, out = m.beam ? 0.24 * (1 - big * 0.5) : 0;
      T.handL.set(0.27 + out, 0.98 + Math.abs(sw) * 0.12 + out * 1.1 + big * 0.06, -sw * 0.34 + 0.06);
      T.handR.set(-0.27 - out, 0.98 + Math.abs(sw) * 0.12 + out * 1.1 + big * 0.06, sw * 0.34 + 0.06);
    } else if (m.mode === 'air') {
      const rise = clamp(m.vel.y / 9, -1, 1);
      T.pelvis.set(0, 0.98, 0); T.chest.set(0, 1.38, 0.16 + rise * 0.08); T.head.set(0, 1.66, 0.22);
      T.handL.set(0.55, 1.45 - rise * 0.2, 0.1 - rise * 0.25); T.handR.set(-0.55, 1.4 - rise * 0.2, 0.15 + rise * 0.2);
      T.footL.set(0.12, 0.42 + rise * 0.1, 0.32); T.footR.set(-0.1, 0.24 - rise * 0.08, -0.42 + (rise < 0 ? 0.35 : 0)); stiff = 12;
    } else if (m.mode === 'climb') {
      this.phase += (m.vel.length() * dt) / 1.35;
      const a = this.phase * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), sweep = m.vel.y > 6.5 ? 1 : 0;
      if (sweep) {
        // running straight up the trunk
        this.phase += dt * 1.4;
        T.pelvis.set(0, 0.95, -0.24); T.chest.set(0, 1.38, -0.12); T.head.set(0, 1.68, -0.1);
        T.handL.set(0.3, 1.4 + s * 0.25, 0.25); T.handR.set(-0.3, 1.4 - s * 0.25, 0.25);
        T.footL.set(0.1, 0.35 + s * 0.3, 0.36 - Math.max(0, c) * 0.2); T.footR.set(-0.1, 0.35 - s * 0.3, 0.36 - Math.max(0, -c) * 0.2);
      } else {
        T.pelvis.set(s * 0.03, 0.86, 0.02); T.chest.set(-s * 0.03, 1.28, 0.1); T.head.set(0, 1.58, 0.08);
        T.handL.set(0.25, 1.62 + s * 0.22, 0.37 - Math.max(0, c) * 0.1); T.handR.set(-0.25, 1.62 - s * 0.22, 0.37 - Math.max(0, -c) * 0.1);
        T.footL.set(0.2, 0.32 - s * 0.2, 0.33 - Math.max(0, -c) * 0.1); T.footR.set(-0.2, 0.32 + s * 0.2, 0.33 - Math.max(0, c) * 0.1);
      }
    } else {
      T.pelvis.set(0, 0.8, 0); T.chest.set(0, 1.2, 0.18); T.head.set(0, 1.45, 0.3);
      T.handL.set(0.25, 0.75, 0.4); T.handR.set(-0.25, 0.75, 0.4); T.footL.set(0.14, 0.4, 0.25); T.footR.set(-0.12, 0.05, -0.15); stiff = 22;
    }
    // the line the arrow will leave on, as the body sees it: +z ahead, +x to its left
    if (bow.aim) { A.copy(bow.aim).applyQuaternion(Q2.copy(this.root.quaternion).multiply(this.rig.quaternion).invert()); if (A.z < 0.35) { A.z = 0.35; A.normalize(); } }
    else A.set(0, Math.sin(bow.pitch), Math.cos(bow.pitch));
    this.aimQ.setFromUnitVectors(Zf, A);
    if (aiming) {
      const gone = rel >= 0 ? 1 - Math.exp(-rel * 24) : 0, weight = rel >= 0 ? bow.heft : draw;
      twist = -1.05 - 0.1 * gone * bow.heft;
      // a heavy draw settles the weight back; letting go lets the chest come through
      T.chest.z = T.chest.z * 0.4 - 0.03 * weight * (1 - gone); T.chest.y += 0.012 * weight * (1 - gone);
      T.head.set(-0.02, T.chest.y + 0.29, T.chest.z + 0.03);
      const sy = T.chest.y + 0.16, shove = rel >= 0 ? 0.05 * (0.4 + bow.heft) * Math.exp(-rel * 9) : 0;
      T.handL.set(0.03, sy, 0.1).addScaledVector(A, 0.48 + shove);
      // the string hand: back to the jaw as it draws, and on past the ear when it lets go
      const back = rel >= 0 ? 0.12 + 0.43 * bow.was + (0.1 + 0.16 * bow.heft) * gone : 0.12 + 0.43 * draw;
      T.handR.copy(T.handL).addScaledVector(A, -back); T.handR.x -= 0.035 + 0.08 * gone; T.handR.y += 0.07 * gone;
      if (m.mode === 'ground' && sp < 0.5) { T.footL.set(0.08, 0.06, 0.24); T.footR.set(-0.14, 0.06, -0.2); }
      stiff = Math.max(stiff, 22);
    }
    this.twist = lerp(this.twist, twist, ease(16, dt));
    const e = ease(stiff, dt), run2 = m.mode === 'ground' && !m.roll ? ease(34, dt) : e;
    for (const k of ['pelvis', 'chest', 'head', 'handL', 'handR', 'footL', 'footR'] as const) this.j[k].lerp(T[k], k.startsWith('foot') ? run2 : aiming && k.startsWith('hand') ? ease(rel >= 0 ? 44 : 34, dt) : e);

    // somersaults: long leaps, and rolling out of a fall
    let spin = 0;
    if (m.mode === 'air' && this.flipLen > 0 && !aiming) { this.flipT += dt; spin = smooth(0.08, 1, this.flipT / this.flipLen) * Math.PI * 2; }
    else this.flipLen = 0;
    if (m.roll > 0) spin = (1 - m.roll / 0.45) * Math.PI * 2;
    this.flip = spin;
    const pivot = m.roll > 0 ? 0.42 : 1.05;
    this.rig.quaternion.setFromEuler(new THREE.Euler(this.flip, 0, this.lean));
    this.rig.position.set(0, pivot, 0).sub(m1.set(0, pivot, 0).applyQuaternion(this.rig.quaternion));
    this.skeleton(bow, aiming, rel, m.mode === 'climb');
    this.root.updateMatrixWorld(true);
    this.cloth(dt, m, time);
  }

  private skeleton(bow: BowPose, aiming: boolean, rel: number, climbing: boolean) {
    const J = this.j, P = this.parts, c = Math.cos(this.twist), s = Math.sin(this.twist);
    P.hips.set(m1.copy(J.pelvis).setY(J.pelvis.y - 0.06), m2.copy(J.pelvis).setY(J.pelvis.y + 0.1));
    P.torso.set(J.pelvis, J.chest);
    P.belt.set(m1.lerpVectors(J.pelvis, J.chest, 0.17), m2.lerpVectors(J.pelvis, J.chest, 0.28));
    P.neck.set(m1.copy(J.chest).setY(J.chest.y + 0.08), m2.copy(J.head).setY(J.head.y - 0.06));
    this.headG.position.copy(J.head);
    this.headG.rotation.set(aiming ? -Math.asin(A.y) * 0.8 : climbing ? -0.35 : 0, aiming ? Math.atan2(A.x, A.z) * 0.8 : 0, 0);
    for (const side of ['L', 'R'] as const) {
      const x = side === 'L' ? 1 : -1;
      const hip = V(J.pelvis.x + x * 0.085, J.pelvis.y - 0.04, J.pelvis.z), foot = J[('foot' + side) as 'footL'].clone();
      const ankle = foot.clone(); ankle.y += 0.04;
      const knee = bend(hip, ankle, 0.46, 0.45, m1.set(x * 0.15, 0.1, 1), V());
      P['thigh' + side].set(hip, knee); P['shin' + side].set(knee, ankle);
      m2.subVectors(ankle, knee).normalize();
      const toe = V(ankle.x, ankle.y - 0.035, ankle.z + 0.15); toe.y -= clamp(-m2.z, 0, 1) * 0.1;
      P['foot' + side].set(V(ankle.x, ankle.y - 0.02, ankle.z - 0.03), toe);
      const sh = V(J.chest.x + x * 0.185 * c, J.chest.y + 0.085, J.chest.z - x * 0.185 * s);
      const hand = J[('hand' + side) as 'handL'].clone();
      const el = bend(sh, hand, 0.29, 0.27, aiming && side === 'R' ? m1.set(-1, 0.25, -0.5) : m1.set(x * 0.5, climbing ? -0.6 : -0.35, -0.8), V());
      P['arm' + side].set(sh, el); P['fore' + side].set(el, hand);
      m2.subVectors(hand, el).normalize();
      P['hand' + side].set(hand, V().copy(hand).addScaledVector(m2, 0.07));
      P['pad' + side].set(V().copy(sh).addScaledVector(m2.subVectors(sh, el).normalize(), 0.03), V().lerpVectors(sh, el, 0.28));
      if (side === 'L') {
        if (climbing) { this.bow.position.set(-0.03, J.chest.y - 0.1, J.chest.z - 0.24); this.bow.rotation.set(0, Math.PI / 2, 0.6, 'YXZ'); }
        else {
          this.bow.position.copy(hand).addScaledVector(m2, 0.05);
          if (aiming) {
            // the bow rocks forward out of the hand as the arrow goes, and comes back
            const rock = rel >= 0 ? (0.16 + 0.3 * bow.heft) * Math.exp(-rel * 7) * Math.sin(Math.min(rel * 16, Math.PI)) : 0;
            this.bow.quaternion.copy(this.aimQ).multiply(Q.setFromAxisAngle(Zf, -0.12)).multiply(Q.setFromAxisAngle(Xr, rock));
          } else this.bow.rotation.set(0.9, 0, 0.15);
        }
      }
    }
    // limbs bend with the draw and twang past straight when it is let go; the string shivers
    const held = aiming && bow.raised, twang = rel >= 0 ? Math.exp(-rel * 12) * (0.4 + bow.heft) : 0;
    const flex = held ? bow.draw : -0.16 * twang * Math.cos(rel * 85), a = this.string.geometry.attributes.position as THREE.BufferAttribute;
    this.stave.morphTargetInfluences![0] = flex;
    const ty = lerp(REST[6].y, BENT[6].y, flex), tz = lerp(REST[6].z, BENT[6].z, flex), pull = held ? 0.12 + 0.43 * bow.draw : -tz + 0.02 + 0.035 * twang * Math.sin(rel * 150);
    a.setXYZ(0, 0, ty, tz); a.setXYZ(1, 0, 0, -pull); a.setXYZ(2, 0, -ty, tz); a.needsUpdate = true;
    this.pull = held ? pull : 0.34;
    this.nock.visible = held && bow.draw > 0.03;
    this.nock.position.set(0.018, 0, 0.72 - pull);
    this.quiver.position.set(J.chest.x - 0.05, J.chest.y - 0.02, J.chest.z - 0.2);
    this.quiver.rotation.set(0.12, 0, 0.45);
  }

  /** The cape and the braid: loose points that trail behind the body. */
  private cloth(dt: number, m: Mover, time: number) {
    const J = this.j, h = Math.min(dt, 1 / 30), at = (x: number, y: number, z: number, o: THREE.Vector3) => this.rig.localToWorld(o.set(x, y, z));
    const body = at(J.chest.x, J.chest.y - 0.12, J.chest.z, V()), hips = at(J.pelvis.x, J.pelvis.y - 0.1, J.pelvis.z, V()), back = at(J.chest.x, J.chest.y, J.chest.z - 1, V()).sub(at(J.chest.x, J.chest.y, J.chest.z, V()));
    const c = Math.cos(this.twist), s = Math.sin(this.twist);
    const reset = this.cp[0].distanceTo(body) > 4;
    const segY = 0.145, wind = m1.set(Math.sin(time * 1.3) * 1.2, 0, Math.cos(time) * 0.9);
    for (let i = 0; i < COLS * ROWS; i++) {
      const u = (i % COLS) / (COLS - 1) - 0.5, r = Math.floor(i / COLS), p = this.cp[i], q = this.cq[i];
      if (r === 0 || reset) {
        const x = -u * 0.36;
        at(J.chest.x + x * c + 0, J.chest.y + 0.13 - r * segY - Math.abs(u) * 0.06, J.chest.z - x * s - 0.11 + Math.abs(u) * 0.07, p);
        if (reset || r === 0) q.copy(p);
        continue;
      }
      m2.copy(p);
      p.addScaledVector(m3.subVectors(p, q), 0.955);
      p.y -= 9 * h * h; p.addScaledVector(wind, h * h * (0.5 + Math.sin(time * 3 + i) * 0.5));
      p.addScaledVector(back, h * h * 2.2);
      q.copy(m2);
    }
    const link = (a: THREE.Vector3, b: THREE.Vector3, len: number, pin: boolean) => {
      m2.subVectors(b, a);
      const l = m2.length() || 1, f = (l - len) / l;
      if (pin) b.addScaledVector(m2, -f); else { a.addScaledVector(m2, f * 0.5); b.addScaledVector(m2, -f * 0.5); }
    };
    for (let it = 0; it < 5; it++) {
      for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
        const i = r * COLS + k;
        if (r) link(this.cp[i - COLS], this.cp[i], segY, r === 1);
        if (r && k) link(this.cp[i - 1], this.cp[i], 0.07 + r * 0.013, false);
      }
      for (let i = COLS; i < COLS * ROWS; i++) for (const [o, rad] of [[body, 0.2], [hips, 0.21]] as const) {
        m2.subVectors(this.cp[i], o);
        const l = m2.length();
        if (l < rad) this.cp[i].addScaledVector(m2, (rad - l) / (l || 1));
      }
    }
    const pos = this.cape.geometry.attributes.position as THREE.BufferAttribute;
    this.cp.forEach((p, i) => pos.setXYZ(i, p.x, p.y, p.z));
    pos.needsUpdate = true;
    this.cape.geometry.computeVertexNormals();
    this.headG.localToWorld(this.hair[0].p.set(0, 0.03, -0.12));
    for (let i = 1; i < this.hair.length; i++) {
      const o = this.hair[i];
      if (reset) { o.p.copy(this.hair[0].p); o.p.y -= i * 0.09; o.q.copy(o.p); }
      m2.copy(o.p); o.p.addScaledVector(m3.subVectors(o.p, o.q), 0.93); o.p.y -= 12 * h * h; o.p.addScaledVector(back, h * h * 4); o.q.copy(m2);
    }
    for (let it = 0; it < 4; it++) for (let i = 1; i < this.hair.length; i++) link(this.hair[i - 1].p, this.hair[i].p, 0.095, true);
    this.hairB.forEach((b, i) => b.set(this.hair[i].p, this.hair[i + 1].p));
    // where the point of the nocked arrow is: the next shot starts here
    this.bow.localToWorld(this.bowTip.set(0.018, 0, 0.72 - this.pull));
    void Q2;
  }
}
