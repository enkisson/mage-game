import * as THREE from 'three';
import { clamp, ease, lerp, smooth } from './math';
import { limb } from './leaves';
import type { Mover } from './mover';
import { elfGeometry } from './elf-skin';
import { ARM, BONES, BONE_INDEX, BoneName, FORE, J as R, SHIN, THIGH, UPPER, hand as handAt, mirror } from './elf-rig';
import { height } from './world';
import { arrowMesh } from './arrows';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0);
const COL = { leather: '#45382b', cape: '#3a5335', wood: '#7a5a38' };
const mat = (c: string, o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });

const d = V(), m1 = V(), m2 = V(), m3 = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler();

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

const COLS = 7, ROWS = 7;
const Zv = V(0, 0, 1), fx = V(), fy = V(), fz = V();
/** A frame standing at `o`, its length along `dir`, turned so that its face looks as near to `hint` as it can. */
function frame(out: THREE.Matrix4, o: THREE.Vector3, dir: THREE.Vector3, hint: THREE.Vector3) {
  fy.copy(dir).normalize(); fz.copy(hint).addScaledVector(fy, -hint.dot(fy));
  if (fz.lengthSq() < 1e-6) fz.set(fy.y, fy.z, fx.x).addScaledVector(fy, -fz.dot(fy));
  fz.normalize(); fx.crossVectors(fy, fz);
  return out.makeBasis(fx, fy, fz).setPosition(o);
}
const about = (out: THREE.Matrix4, pivot: THREE.Vector3, axis: THREE.Vector3, a: number) => out.makeRotationAxis(axis, a).setPosition(m3.copy(pivot).applyMatrix4(M2.makeRotationAxis(axis, a)).negate().add(pivot));
const M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), F = new THREE.Matrix4();
/** How far each finger is curled, at its knuckle and beyond: thumb, forefinger, the other three. */
type Grip = [number, number, number, number, number, number];
const OPEN: Grip = [0.1, 0.1, 0.3, 0.4, 0.4, 0.5], HOLD: Grip = [0.5, 0.7, 1.05, 1.3, 1.15, 1.4], HOOK: Grip = [0.7, 0.5, 0.3, 1.5, 0.35, 1.6], LOOSE: Grip = [0, 0, -0.12, 0.05, -0.1, 0.08], PINCH: Grip = [0.6, 0.5, 0.8, 1.0, 1.0, 1.2];
/** Seconds to fetch the next arrow from the hip once the last has gone. */
const FETCH = 0.46;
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
  readonly bow = new THREE.Group();
  private string: THREE.Line;
  private stave: THREE.Mesh;
  private nock: THREE.Group;
  private spare: THREE.Group;
  private pull = 0.12;
  private aimQ = new THREE.Quaternion();
  private headQ = new THREE.Quaternion();
  private quiver = new THREE.Group();
  private cape: THREE.Mesh;
  private cp: THREE.Vector3[] = [];
  private cq: THREE.Vector3[] = [];
  private hair: { p: THREE.Vector3; q: THREE.Vector3 }[] = [];
  private body: THREE.SkinnedMesh;
  private bones = BONES.map(() => new THREE.Bone());
  /** Each bone's frame at rest, undone; and where it has been carried to, as the rig sees it. */
  private restInv = BONES.map(() => new THREE.Matrix4());
  private L = BONES.map(() => new THREE.Matrix4());
  private grip: [Grip, Grip] = [[...OPEN], [...OPEN]];
  private gripTo: [Grip, Grip] = [OPEN, OPEN];
  private hands = [handAt(1), handAt(-1)];
  /** How firmly the string hand is on the string, 0 to 1. */
  private onString = 0;
  /** The fingers of the string hand, where they hook: for checking that they are on the string. */
  readonly hook = V(); readonly nockAt = V();
  readonly bowTip = V();

  constructor(scene: THREE.Scene) {
    scene.add(this.root, this.world);
    this.root.add(this.rig);
    const leather = mat(COL.leather);
    this.body = new THREE.SkinnedMesh(elfGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.body.castShadow = true; this.body.frustumCulled = false;
    this.body.bind(new THREE.Skeleton(this.bones, BONES.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    for (const b of this.bones) b.matrixWorldAutoUpdate = false;
    this.world.add(this.body);
    const rest = (b: BoneName, o: THREE.Vector3, dir: THREE.Vector3, hint = Zv) => this.restInv[BONE_INDEX[b]].copy(frame(F, o, dir, hint)).invert();
    rest('pelvis', R.pelvis, Y); rest('spine1', R.spine1, Y); rest('spine2', R.spine2, Y); rest('chest', R.chest, Y); rest('claviL', R.chest, Y); rest('claviR', R.chest, Y);
    rest('neck', R.neck, V().subVectors(R.head, R.neck)); rest('head', R.head, Y);
    rest('hair1', R.hair1, V().subVectors(R.hair2, R.hair1)); rest('hair2', R.hair2, V().subVectors(R.hair3, R.hair2)); rest('hair3', R.hair3, V().subVectors(R.hairEnd, R.hair3));
    for (const [s, n] of [[1, 'L'], [-1, 'R']] as const) {
      const d = mirror(ARM, s);
      rest(`arm${n}`, mirror(R.shoulder, s), d); rest(`fore${n}`, mirror(R.elbow, s), d); rest(`hand${n}`, mirror(R.wrist, s), d);
      rest(`thigh${n}`, mirror(R.hip, s), V().subVectors(R.knee, R.hip)); rest(`shin${n}`, mirror(R.knee, s), V().subVectors(R.ankle, R.knee)); rest(`foot${n}`, mirror(R.ankle, s), V().subVectors(R.toe, R.ankle), Y);
    }
    // the bow, held at its middle; +z is where the arrow goes
    const sg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(REST), 28, 0.017, 6);
    sg.morphAttributes.position = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(BENT), 28, 0.017, 6).attributes.position];
    const stave = this.stave = new THREE.Mesh(sg, mat(COL.wood)); stave.castShadow = true; stave.frustumCulled = false; stave.morphTargetInfluences = [0];
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.15, 7).translate(0, 0, 0.03), leather);
    this.string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0.72, -0.1), V(0, 0, -0.12), V(0, -0.72, -0.1)]), new THREE.LineBasicMaterial({ color: '#f3ecd0' }));
    const make = arrowMesh();
    this.nock = make(); this.nock.visible = false;
    // the next arrow, in the fingers on its way from the hip
    this.spare = make(); this.spare.visible = false; this.rig.add(this.spare);
    this.string.frustumCulled = false;
    this.bow.add(stave, grip, this.string, this.nock);
    this.rig.add(this.bow);
    // the quiver hangs at the right hip, mouth forward, so that the hand is never far from an arrow
    const q = new THREE.Mesh(limb(V(0, -0.3, 0), V(0, 0.16, 0), 0.04, 0.052, { sides: 8 }), leather); q.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.009, 5, 14).rotateX(Math.PI / 2).translate(0, 0.16, 0), mat('#b9a26a'));
    this.quiver.add(q, rim);
    for (let i = 0; i < 6; i++) {
      const f = make(); f.rotation.x = Math.PI / 2; f.position.set(Math.cos(i * 1.1) * 0.02, -0.27 + (i % 3) * 0.02, Math.sin(i * 2.1) * 0.02); f.rotation.z = i; this.quiver.add(f);
    }
    this.quiver.matrixAutoUpdate = false;
    this.rig.add(this.quiver);

    const g = new THREE.PlaneGeometry(1, 1, COLS - 1, ROWS - 1);
    this.cape = new THREE.Mesh(g, mat(COL.cape, { side: THREE.DoubleSide }));
    this.cape.castShadow = true; this.cape.frustumCulled = false;
    this.world.add(this.cape);
    for (let i = 0; i < COLS * ROWS; i++) { this.cp.push(V()); this.cq.push(V()); }
    for (let i = 0; i < 4; i++) this.hair.push({ p: V(), q: V() });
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
      T.pelvis.set(0, 0.955 - amp * 0.06 + Math.abs(Math.sin(a)) * 0.055 * amp - m.stun * 0.45, 0);
      T.chest.set(Math.sin(a) * 0.02 * amp, T.pelvis.y + 0.42 + breathe, 0.1 * amp + 0.13 * big + m.stun * 0.3);
      T.head.set(0, T.chest.y + 0.32, T.chest.z * 1.25 + 0.02);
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
      T.head.set(-0.02, T.chest.y + 0.32, T.chest.z + 0.03);
      const sy = T.chest.y + 0.135, shove = rel >= 0 ? 0.05 * (0.4 + bow.heft) * Math.exp(-rel * 9) : 0;
      T.handL.set(-0.075, sy, 0.1).addScaledVector(A, 0.48 + shove);
      // the string hand: back to the jaw as it draws, and on past the ear when it lets go
      const back = rel >= 0 ? 0.12 + 0.43 * bow.was + (0.1 + 0.16 * bow.heft) * gone : 0.12 + 0.43 * draw;
      T.handR.copy(T.handL).addScaledVector(A, -back); T.handR.x -= 0.02 + 0.08 * gone; T.handR.y += 0.015 * gone;
      if (m.mode === 'ground' && sp < 0.5) { T.footL.set(0.08, 0.06, 0.24); T.footR.set(-0.14, 0.06, -0.2); }
      stiff = Math.max(stiff, 22);
    }
    // once the arrow has gone, the string hand drops to the hip for the next and carries it up to the bow
    const fetch = !bow.raised && bow.since >= hang && bow.since < hang + FETCH && m.mode !== 'climb' && m.mode !== 'mantle' && !m.roll ? (bow.since - hang) / FETCH : -1;
    if (fetch >= 0) {
      const k = smooth(0, 0.4, fetch) * (1 - smooth(0.5, 1, fetch));
      m1.set(-0.2, T.pelvis.y + 0.04, 0.12); m2.copy(T.handL).add(m3.set(-0.06, 0.02, -0.1));
      T.handR.lerp(m2, smooth(0.5, 1, fetch)).lerp(m1, k);
    }
    // feet find the ground on a slope
    if (m.mode === 'ground' && !m.roll) {
      const c = Math.cos(m.facing), s = Math.sin(m.facing); let low = 0;
      for (const f of [T.footL, T.footR]) { const dy = clamp(height(m.pos.x + f.x * c + f.z * s, m.pos.z - f.x * s + f.z * c) - m.pos.y, -0.3, 0.3); f.y += dy; low = Math.min(low, dy); }
      T.pelvis.y += low * 0.7; T.chest.y += low * 0.7; T.head.y += low * 0.7;
    }
    this.twist = lerp(this.twist, twist, ease(16, dt));
    const e = ease(stiff, dt), run2 = m.mode === 'ground' && !m.roll ? ease(34, dt) : e;
    for (const k of ['pelvis', 'chest', 'head', 'handL', 'handR', 'footL', 'footR'] as const) this.j[k].lerp(T[k], k.startsWith('foot') ? run2 : (aiming || fetch >= 0) && k.startsWith('hand') ? ease(rel >= 0 ? 44 : 34, dt) : e);

    // somersaults: long leaps, and rolling out of a fall
    let spin = 0;
    if (m.mode === 'air' && this.flipLen > 0 && !aiming) { this.flipT += dt; spin = smooth(0.08, 1, this.flipT / this.flipLen) * Math.PI * 2; }
    else this.flipLen = 0;
    if (m.roll > 0) spin = (1 - m.roll / 0.45) * Math.PI * 2;
    this.flip = spin;
    const pivot = m.roll > 0 ? 0.42 : 1.05;
    this.rig.quaternion.setFromEuler(new THREE.Euler(this.flip, 0, this.lean));
    this.rig.position.set(0, pivot, 0).sub(m1.set(0, pivot, 0).applyQuaternion(this.rig.quaternion));
    this.root.updateMatrixWorld(true);
    this.skeleton(dt, bow, aiming, rel, m.mode === 'climb', fetch);
    this.bow.updateMatrix();
    this.cloth(dt, m, time);
  }

  private skeleton(dt: number, bow: BowPose, aiming: boolean, rel: number, climbing: boolean, fetch: number) {
    const J = this.j, L = this.L, tw = this.twist, I = BONE_INDEX;
    const set = (b: BoneName, o: THREE.Vector3, dir: THREE.Vector3, hint: THREE.Vector3) => L[I[b]].multiplyMatrices(frame(F, o, dir, hint), this.restInv[I[b]]);
    const fwd = (k: number, o = V()) => o.set(Math.sin(tw * k), 0, Math.cos(tw * k));
    // the trunk: hips, two turns of the spine, and the chest, which carries the whole turn of the shoulders
    const up = V().subVectors(J.chest, J.pelvis), len = up.length(); up.normalize();
    set('pelvis', J.pelvis, V().copy(Y).lerp(up, 0.4), fwd(0.1));
    set('spine1', V().copy(J.pelvis).addScaledVector(up, len * 0.256), up, fwd(0.3));
    set('spine2', V().copy(J.pelvis).addScaledVector(up, len * 0.56), up, fwd(0.65));
    set('chest', V().copy(J.pelvis).addScaledVector(up, len * 0.86), V().copy(up).lerp(Y, 0.3), fwd(1));
    L[I.claviL].copy(L[I.chest]); L[I.claviR].copy(L[I.chest]);
    // the head looks down the arrow
    this.headQ.setFromEuler(E.set(aiming ? -Math.asin(A.y) * 0.8 : climbing ? -0.35 : 0, aiming ? Math.atan2(A.x, A.z) * 0.8 : 0, 0));
    const hy = V(0, 1, 0).applyQuaternion(this.headQ), hz = V(0, 0, 1).applyQuaternion(this.headQ), headO = V().copy(J.head).addScaledVector(hy, -0.085), neckO = V().copy(R.neck).applyMatrix4(L[I.chest]);
    set('neck', neckO, V().subVectors(headO, neckO), fwd(1).add(hz));
    set('head', headO, hy, hz);

    const held = aiming && bow.raised;
    // on at once and off at once: the hand must never be dragged after a string that has gone
    this.onString = held ? lerp(this.onString, 1, ease(40, dt)) : 0;
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R', h = this.hands[s > 0 ? 0 : 1];
      // legs
      const hip = mirror(R.hip, s).applyMatrix4(L[I.pelvis]), ankle = J[`foot${n}`].clone(); ankle.y += 0.025;
      const pole = V(s * 0.15, 0.1, 1), knee = bend(hip, ankle, THIGH, SHIN, pole, V()), off = V().copy(knee).sub(m1.addVectors(hip, ankle).multiplyScalar(0.5));
      if (off.lengthSq() < 4e-4) off.copy(pole);
      const shin = V().subVectors(ankle, knee);
      set(`thigh${n}`, hip, V().subVectors(knee, hip), off); set(`shin${n}`, knee, shin, off);
      shin.normalize();
      set(`foot${n}`, ankle, V(0, -0.055 - clamp(-shin.z, 0, 1) * 0.1, 0.16), V(0, 1, 0.2));

      // arms
      const sh = mirror(R.shoulder, s).applyMatrix4(L[I.chest]), wrist = J[`hand${n}`].clone();
      const hd = V(), hw = V(); let own = 0;
      if (s > 0 && !climbing) {
        // the bow hand: the bow stands in it, upright along the thumb
        if (aiming) {
          const rock = rel >= 0 ? (0.16 + 0.3 * bow.heft) * Math.exp(-rel * 7) * Math.sin(Math.min(rel * 16, Math.PI)) : 0;
          this.bow.quaternion.copy(this.aimQ).multiply(Q.setFromAxisAngle(Zf, -0.12)).multiply(Q.setFromAxisAngle(Xr, rock));
        } else this.bow.rotation.set(0.9, 0, 0.15);
        hw.set(0, 1, 0).applyQuaternion(this.bow.quaternion); own = 1;
      } else if (s < 0 && this.onString > 0.01) {
        // the string hand: three fingers hooked on the string, the nock between the first and second
        hd.set(0, 0, 1).applyQuaternion(this.bow.quaternion); hw.set(0, 1, 0).applyQuaternion(this.bow.quaternion);
        const out = V().crossVectors(hw, hd);
        m1.copy(this.nockRig).addScaledVector(hd, -0.126).addScaledVector(out, -0.012).addScaledVector(hw, -0.019);
        wrist.lerp(m1, this.onString); if (held) J.handR.copy(wrist);
        own = this.onString;
      }
      const el = bend(sh, wrist, UPPER, FORE, aiming && s < 0 ? m1.set(-1, 0.25, -0.5) : m1.set(s * 0.5, climbing ? -0.6 : -0.35, -0.8), V());
      const u = V().subVectors(el, sh), fo = V().subVectors(wrist, el), hinge = V().crossVectors(u, fo);
      if (hinge.lengthSq() < 1e-5) hinge.crossVectors(u, m1.negate());
      hinge.normalize();
      const swing = V().crossVectors(hinge, u), w0 = V().crossVectors(hinge, fo).normalize();
      if (s > 0 && own) hd.copy(fo).normalize().lerp(m2.set(0, 0, 1).applyQuaternion(this.bow.quaternion), aiming ? 0.5 : 0).normalize();
      if (own < 1) { hd.lerp(m2.copy(fo).normalize(), 1 - own).normalize(); hw.lerp(w0, 1 - own); }
      set(`arm${n}`, sh, u, swing); set(`fore${n}`, el, fo, m2.copy(w0).lerp(hw, 0.6)); set(`hand${n}`, wrist, hd, hw);
      if (s > 0) {
        if (climbing) { this.bow.position.set(-0.03, J.chest.y - 0.1, J.chest.z - 0.24); this.bow.rotation.set(0, Math.PI / 2, 0.6, 'YXZ'); }
        else this.bow.position.copy(wrist).addScaledVector(hd, 0.05).addScaledVector(m2.crossVectors(hd, hw).normalize(), 0.03);
        // limbs bend with the draw and twang past straight when it is let go; the string shivers
        const twang = rel >= 0 ? Math.exp(-rel * 12) * (0.4 + bow.heft) : 0;
        const flex = held ? bow.draw : -0.16 * twang * Math.cos(rel * 85), a = this.string.geometry.attributes.position as THREE.BufferAttribute;
        this.stave.morphTargetInfluences![0] = flex;
        const ty = lerp(REST[6].y, BENT[6].y, flex), tz = lerp(REST[6].z, BENT[6].z, flex), pull = held ? 0.12 + 0.43 * bow.draw : -tz + 0.02 + 0.035 * twang * Math.sin(rel * 150);
        a.setXYZ(0, 0, ty, tz); a.setXYZ(1, 0, 0, -pull); a.setXYZ(2, 0, -ty, tz); a.needsUpdate = true;
        this.pull = held ? pull : 0.34;
        // an arrow lies on the bow whenever one has been fetched
        const ready = !aiming && fetch < 0 && !climbing;
        this.nock.visible = (held && bow.draw > 0.03) || ready;
        this.nock.position.set(0.018, 0, 0.72 - (held ? pull : -tz + 0.02));
        this.nockRig.set(0, 0, -pull).applyQuaternion(this.bow.quaternion).add(this.bow.position);
      } else this.hookRig.copy(wrist).addScaledVector(hd, 0.126).addScaledVector(m2.crossVectors(hw, hd).normalize(), 0.012).addScaledVector(hw, 0.019);
      // fingers
      const to: Grip = s > 0 ? HOLD : held ? HOOK : rel >= 0 && rel < 0.16 ? LOOSE : fetch > 0.3 ? PINCH : climbing ? HOLD : OPEN, g = this.grip[s > 0 ? 0 : 1], e = ease(s < 0 && rel >= 0 ? 60 : 24, dt);
      for (let k = 0; k < 6; k++) g[k] = lerp(g[k], to[k], e);
      const Hm = L[I[`hand${n}`]], f0 = h.fingers[0], t = h.thumb, curl = (b: BoneName, base: THREE.Matrix4, pivot: THREE.Vector3, axis: THREE.Vector3, a: number) => L[I[b]].multiplyMatrices(base, about(M3, pivot, axis, a));
      curl(`index${n}1`, Hm, f0.k, Zv, -s * g[2]); curl(`index${n}2`, L[I[`index${n}1`]], m2.copy(f0.k).addScaledVector(h.d, f0.l1), Zv, -s * g[3]);
      curl(`rest${n}1`, Hm, h.rest1, Zv, -s * g[4]); curl(`rest${n}2`, L[I[`rest${n}1`]], h.rest2, Zv, -s * g[5]);
      curl(`thumb${n}1`, Hm, t.k, t.axis, -s * g[0]); curl(`thumb${n}2`, L[I[`thumb${n}1`]], m2.copy(t.k).addScaledVector(t.d, t.l1), t.axis, -s * g[1]);
    }
    // the quiver rides the right hip
    this.quiver.matrix.multiplyMatrices(L[I.pelvis], M3.compose(m1.set(-0.168, 0.9, -0.035), Q.setFromEuler(E.set(1.0, 0, -0.22)), m2.set(1, 1, 1)));
    // the next arrow in the fingers, turning from the quiver's line to the bow's as it is carried across
    this.spare.visible = fetch > 0.38 && fetch < 1;
    if (this.spare.visible) {
      const k = smooth(0.45, 1, fetch);
      m1.set(0, 1, 0).applyQuaternion(Q.setFromRotationMatrix(this.quiver.matrix)).lerp(m2.set(0, 0, 1).applyQuaternion(this.bow.quaternion), k).normalize();
      this.spare.quaternion.setFromUnitVectors(Zf, m1);
      this.spare.position.copy(this.hookRig).addScaledVector(m1, 0.66);
    }
  }
  private nockRig = V(); private hookRig = V();

  /** Carry the skeleton, the cloak and the hair into the world. */
  private cloth(dt: number, m: Mover, time: number) {
    const J = this.j, I = BONE_INDEX, W = this.rig.matrixWorld, h = Math.min(dt, 1 / 30);
    const at = (b: BoneName, x: number, y: number, z: number, o: THREE.Vector3) => o.set(x, y, z).applyMatrix4(this.L[I[b]]).applyMatrix4(W);
    const body = at('chest', 0, 1.36, -0.01, V()), hips = at('pelvis', 0, 0.94, -0.02, V()), back = at('chest', 0, 1.4, -1, V()).sub(at('chest', 0, 1.4, 0, V()));
    const reset = this.cp[0].distanceTo(body) > 4;
    const segY = 0.07, wind = m1.set(Math.sin(time * 1.3) * 1.2, 0, Math.cos(time) * 0.9);
    for (let i = 0; i < COLS * ROWS; i++) {
      const u = (i % COLS) / (COLS - 1) - 0.5, r = Math.floor(i / COLS), p = this.cp[i], q = this.cq[i];
      if (r === 0 || reset) {
        // pinned along the shoulders, and falling behind them
        at('chest', -u * 0.42, 1.44 - Math.abs(u) * 0.08 - r * segY, -0.135 + Math.abs(u) * 0.14 - r * 0.012, p);
        if (reset || r === 0) q.copy(p);
        continue;
      }
      m2.copy(p);
      p.addScaledVector(m3.subVectors(p, q).addScaledVector(m.vel, -h * 0.93), 0.955).addScaledVector(m.vel, h * 0.93);
      p.y -= 9 * h * h; p.addScaledVector(wind, h * h * (0.5 + Math.sin(time * 3 + i) * 0.5));
      p.addScaledVector(back, h * h * 2.2);
      q.copy(m2);
    }
    const link = (a: THREE.Vector3, b: THREE.Vector3, len: number, pin: boolean) => {
      m2.subVectors(b, a);
      const l = m2.length() || 1, f = (l - len) / l;
      if (pin) b.addScaledVector(m2, -f); else { a.addScaledVector(m2, f * 0.5); b.addScaledVector(m2, -f * 0.5); }
    };
    const clear = (p: THREE.Vector3, o: THREE.Vector3, rad: number) => { m2.subVectors(p, o); const l = m2.length(); if (l < rad) p.addScaledVector(m2, (rad - l) / (l || 1)); };
    for (let it = 0; it < 5; it++) {
      for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
        const i = r * COLS + k;
        if (r) link(this.cp[i - COLS], this.cp[i], segY, r === 1);
        if (r && k) link(this.cp[i - 1], this.cp[i], 0.067 + r * 0.008, false);
      }
      for (let i = COLS; i < COLS * ROWS; i++) { clear(this.cp[i], body, 0.185); clear(this.cp[i], hips, 0.2); }
    }
    const pos = this.cape.geometry.attributes.position as THREE.BufferAttribute;
    this.cp.forEach((p, i) => pos.setXYZ(i, p.x, p.y, p.z));
    pos.needsUpdate = true;
    this.cape.geometry.computeVertexNormals();
    // hair: three lengths hanging from the back of the head, kept off the shoulders
    at('head', R.hair1.x, R.hair1.y, R.hair1.z, this.hair[0].p);
    const LEN = [R.hair1.distanceTo(R.hair2), R.hair2.distanceTo(R.hair3), R.hair3.distanceTo(R.hairEnd)];
    for (let i = 1; i < 4; i++) {
      const o = this.hair[i];
      if (reset) { o.p.copy(this.hair[i - 1].p); o.p.y -= LEN[i - 1]; o.q.copy(o.p); }
      m2.copy(o.p); o.p.addScaledVector(m3.subVectors(o.p, o.q).addScaledVector(m.vel, -h * 0.93), 0.9).addScaledVector(m.vel, h * 0.93); o.p.y -= 14 * h * h; o.p.addScaledVector(back, h * h * 5); o.q.copy(m2);
    }
    const shoulders = at('chest', 0, 1.41, 0.02, V());
    for (let it = 0; it < 4; it++) for (let i = 1; i < 4; i++) { link(this.hair[i - 1].p, this.hair[i].p, LEN[i - 1], true); clear(this.hair[i].p, shoulders, 0.17); clear(this.hair[i].p, body, 0.165); }
    const behind = m3.copy(back).negate();
    this.bones.forEach((b, i) => b.matrixWorld.multiplyMatrices(W, this.L[i]));
    for (let i = 0; i < 3; i++) {
      const k = I.hair1 + i;
      this.bones[k].matrixWorld.multiplyMatrices(frame(F, this.hair[i].p, m2.subVectors(this.hair[i + 1].p, this.hair[i].p), behind), this.restInv[k]);
    }
    // where the point of the nocked arrow is: the next shot starts here
    this.bow.updateWorldMatrix(false, false);
    this.bow.localToWorld(this.bowTip.set(0.018, 0, 0.72 - this.pull));
    this.hook.copy(this.hookRig).applyMatrix4(W); this.nockAt.copy(this.nockRig).applyMatrix4(W);
    this.world.visible = this.root.visible;
    void J; void Q2; void m;
  }
}
