import { BOUGHS, GATE, boughAt, gateAt, swung } from './elk-tree';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { UP, clamp, ease, lerp, noise, smooth, toward } from './math';
import { BONES, BONE_INDEX, BoneName, CROWN, J, JAW_REST, POLL, LOG, RIBS, STUMP, TOES, about, flex, girth, knotOf, low, mirror, onHead, palmAt, segment, spread } from './elk-rig';
import { FITTED } from './elk-solids';
import { Kind, Solid } from './solids';
import { height, trail, World } from './world';

const f = new Vector3(), r = new Vector3(), u = new Vector3(), p = new Vector3(), q = new Vector3(), w = new Vector3(), v = new Vector3(), UPF = new Vector3();
const Q = new Quaternion(), Q2 = new Quaternion(), M = new Matrix4(), X = new Vector3(1, 0, 0);
const len = (a: Vector3, b: Vector3) => a.distanceTo(b);
const LATE = 1.5, DOWN = 11, SWING = 0.33, RISE = 3.9;
const FRONT_REACH = (J.shoulder.distanceTo(J.elbow) + J.elbow.distanceTo(J.carpus) + J.carpus.distanceTo(J.fetF)) * 0.968, HIND_REACH = (J.hip.distanceTo(J.stifle) + J.stifle.distanceTo(J.hock) + J.hock.distanceTo(J.fetH)) * 0.945;
/** How far the body drops to put a knee on the ground, and how far it tips. */
const FALL = 2.15, TILT = 0.36;
/** When a hock breaks it goes right down onto its haunches: how far the body drops, how steeply it leans back, how far it slides. */
const SEAT = 3.42, LEAN = 0.8, BACK = 0.85, SITAT = 0.5;
/** The call: it draws breath, throws up its head, lets go, and sinks back. */
const CALL = 7;

/** The part of a value above zero, from 0 to 1, with a round corner where it starts. */
const above = (v: number) => (v > 0 ? (v * v * 1.3) / (v + 0.3) : 0);
const gateQ1 = new Quaternion(), gateQ2 = new Quaternion();
export interface Leg {
  front: boolean; side: number; foot: Vector3; from: Vector3; swing: number; lift: number; braced: boolean; high: number; phase: number; last: number; load: number;
  upper: Solid; lower: Solid; knot: Vector3; hits: number; harm: number; down: number;
  /** Extra weight of this leg: the one that is a tree trunk lands hard. */
  heavy: number;
  /** Its turn in the walk has come (`due`), and it is far enough back to take it (`owed`). */
  due?: boolean; owed?: boolean;
  /** Counts down after it takes the ground, while the weight sinks onto it. */
  land: number;
  /** Where a hind hoof stood when the haunches gave way; it skids forward from there. */
  skid: { at: Vector3; v: Vector3; done: boolean } | null;
  /** What a foot in the air is doing; when that changes it carries its speed over, and `off` is how far it still is from the new path. */
  doing: string; mix: number; toe: [number, number]; fold: [number, number]; off: Vector3; offV: Vector3; was: Vector3; v: Vector3;
  /** How far this leg misses the ground it stands on, in metres. For the tests. */
  miss: number;
}
interface Part { s: Solid; ba: BoneName; bb: BoneName; a: Vector3; b: Vector3; bends: boolean; sways?: boolean; fitted?: boolean }
/** Something heavy meeting the ground: a hoof, the root foot, or the whole animal coming down. */
export interface Blow { at: Vector3; force: number; kind: 'hoof' | 'root' | 'crash' }
export type Mood = 'walk' | 'stand' | 'bugle';
export type Voice = 'bugle' | 'huff' | 'rise';

/** Middle joint of two bones that span from a to b, bending toward `pole`. */
function bend(a: Vector3, b: Vector3, l1: number, l2: number, pole: Vector3, out: Vector3, give = 0.09) {
  w.subVectors(b, a);
  // a limb never locks quite straight, so it cannot snap
  const all = l1 + l2, soft = all * give; let d = w.length();
  if (d > all - soft) d = all - soft * Math.exp(-(d - all + soft) / soft);
  d = Math.max(d, Math.abs(l1 - l2) + 0.02);
  w.normalize();
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  q.copy(pole).addScaledVector(w, -pole.dot(w)).normalize();
  return out.copy(a).addScaledVector(w, k).addScaledVector(q, h);
}

/**
 * The Elderhorn: an elk so old that it is turning into a tree. It walks its round, stops to
 * listen, bugles, watches you, and goes down when its knees are broken. Its bones carry the
 * sculpted skin and the solids the elf holds, so what you see is what you climb.
 */
export class Beast {
  readonly pos = new Vector3();
  yaw = 0;
  u: number;
  speed = 0;
  alarm = 0;
  time = 0;
  mood: Mood = 'walk';
  buckled = false;
  legs: Leg[] = [];
  readonly bones = BONES.map(() => new Matrix4());
  readonly solids: Solid[] = [];
  readonly spine: Solid;
  blows: Blow[] = [];
  voices: Voice[] = [];
  /** 0..1: how hard the heart is beating, for the light in its ribs. */
  heat = 0;
  /** Running phase of the heartbeat, so a racing heart never skips. */
  pulse = 0;
  lungs = 0;
  /** 0..1 while it lies hurt: it breathes hard. */
  private pain = 0;
  blink = 0;
  /** 0..1 while it calls, and 0..1 while it draws the breath for it. */
  call = 0;
  inhale = 0;
  /** How far the crown trails behind the skull, in the head's own resting space. */
  readonly lag3 = new Vector3();
  /** How far the tree on its back trails behind, in the stump's own frame. */
  readonly lag4 = new Vector3(); private treeAt = new Vector3(1e6); private treeWas = new Vector3(); private treeV = new Vector3(); private lean = 0;
  /** How far the heavy hair on neck and chest swings behind them, in resting space. */
  readonly mane = new Vector3();
  /** How far the skin has taken its sitting shape: with the left hind leg broken, and with the right. */
  readonly slump = [0, 0];
  /** How far the ribs over its heart stand open, 0 to 1. */
  wide = 0;
  private wideV = 0;
  /** How far its mouth is open, 0 to 1. */
  gape = 0;
  private maneAt = new Vector3(); private maneWas = new Vector3(); private maneV = new Vector3();
  /** The leg that was hurt last: it carries it carefully for a while. */
  private quick = 1;
  private sore: Leg | null = null; private spare = new Vector3();
  /** How tightly the root foot is clenched. */
  readonly clench = [0, 0, 0, 0, 0];
  gait = 0.1;
  private moodT = 9;
  private bodyY = 0;
  private slope = 0;
  private bank = 0;
  private stride = 0;
  private blow = new Vector3();
  private drop = 0;
  private lag = 0;
  private kneel = 0;
  private sit = 0;
  private kneelV = 0;
  private sitV = 0;
  private lame = 0;
  private limp = 0;
  private shiver = 0;
  /** Seconds since a joint broke, and which: it throws up its head toward the wound before it falls. */
  private ouch = 9;
  private hurt: Leg | null = null;
  /** Heaving itself up: -1 while it gathers itself, +1 while it pushes. */
  private heave = 0;
  /** The stump is rooted in the withers, but a tree stands upright: which way it points, and how it rocks. */
  private post = new Vector3(0, 1, 0); private postV = new Vector3();
  private dropV = 0;
  private readonly clenchV = [0, 0, 0, 0, 0];
  private look = 0;
  private crownAt = new Vector3(1e6, 0, 0);
  private crownV = new Vector3();
  private crownWas = new Vector3();
  /** How far the weight has gone over to the right while the root foot is lifted for the stamp. */
  private raised = 0;
  private chestY = 0;
  private chestV = 0;
  /** The whole weight settling onto each foot that lands: down, tipping, rolling. */
  private give = new Vector3();
  private giveV = new Vector3();
  private due = false;
  private flinch = new Vector3();
  private flinchV = new Vector3();
  /** How far it is hauling itself up on the sound side only, 0 to 1. */
  private get haul() { let k = 0; for (const l of this.legs) if (l.down > 0 && l.down < RISE) { const t = RISE - l.down; k = Math.max(k, smooth(0.7, 1.7, t) * smooth(3.7, 2.4, t)); } return k; }
  private neckV = { yaw: 0, pitch: 0, lift: 0, nose: 0, tilt: 0, jaw: 0 };
  private neck = { yaw: 0, pitch: 0, lift: 0, nose: 0, tilt: 0, jaw: 0 };
  private ear = [0, 0];
  private earT = [2, 3];
  private blinkT = 2;
  private tailT = 0;
  private parts: Part[] = [];
  private seed = 1;

  constructor(readonly world: World, u0 = 0.2) {
    this.u = u0;
    trail(u0, this.pos);
    trail(u0 + 0.004, q);
    this.yaw = Math.atan2(q.x - this.pos.x, q.z - this.pos.z);
    const V = low;
    const part = (kind: Kind, ba: BoneName, a: Vector3, ra: number, b: Vector3, rb: number, bb = ba) => {
      const s = new Solid(kind, new Vector3(), new Vector3(), ra, rb);
      s.moving = true;
      this.solids.push(s); world.movers.push(s); this.parts.push({ s, ba, bb, a, b, bends: false });
      return s;
    };
    this.spine = part('beast', 'loin', V(0, 7.6, -2.2), 1.48, V(0, 8.03, 1.0), 1.57, 'chest');
    part('beast', 'loin', V(0, 6.85, -0.6), 1.42, V(0, 6.45, 3.2), 1.5, 'chest');
    part('beast', 'pelvis', V(0, 7.6, -2.2), 1.42, V(0, 7.72, -3.75), 1.28);
    part('beast', 'chest', V(-0.1, 8.2, 1.6), 1.45, V(0, 8.3, 3.6), 1.35, 'neck0');
    part('beast', 'neck1', V(0, 7.9, 3.9), 1.4, V(0, 9.6, 5.1), 1.1);
    part('beast', 'neck2', V(0, 9.8, 5.25), 1.05, V(0, 11.3, 6.4), 0.78, 'neck3');
    part('beast', 'head', onHead(0.2, 0, 0), 0.72, onHead(2.6, 0, 0), 0.4);
    part('beast', 'loin', V(-0.6, 7.1, -1.5), 1.36, V(-0.56, 7.2, 1.3), 1.42, 'chest');
    part('beast', 'jaw', new Vector3(0, 11.6, 7.45), 0.4, new Vector3(0, 10.98, 8.35), 0.3);
    part('beast', 'chest', V(0, 5.75, 3.55), 1.12, V(0, 7.3, 4.3), 1.2);
    part('beast', 'stump', STUMP.base, 1.05, STUMP.rim.clone().setY(STUMP.rim.y - 0.5), 0.95);
    // the bark that stands proud of its back, and the great bough beside its neck
    part('beast', 'pelvis', V(-0.66, 8.4, -3.5), 0.38, V(0.05, 8.72, -1.0), 0.42, 'loin');
    part('beast', 'pelvis', V(0.92, 8.2, -2.7), 0.55, V(0.8, 8.95, 0.7), 0.62, 'chest');
    part('beast', 'loin', V(0.1, 8.75, -1.0), 0.42, V(0.2, 9.55, 0.35), 0.5, 'chest');
    part('beast', 'neck0', V(0.98, 8.75, 3.0), 0.74, V(1.02, 9.75, 4.4), 0.66, 'neck1');
    part('beast', 'neck2', V(0.98, 10.0, 4.7), 0.64, V(0.62, 11.7, 6.35), 0.5, 'neck3');
    for (const [front, side, ph] of [[true, 1, 0.25], [true, -1, 0.75], [false, 1, 0], [false, -1, 0.5]] as [boolean, number, number][]) {
      const L = side > 0 ? 'L' : 'R', n = (b: string) => (b + L) as BoneName, at = (x: number, y: number, z: number) => V(x * side, y, z), trunk = front && side > 0, fat = trunk ? 0.2 : 0;
      if (front) part('beast', n('scap'), at(1.08, 8.0, 3.0), 0.66 + fat, at(1.3, 6.0, 3.05), 0.7 + fat, n('hum'));
      else part('beast', n('fem'), at(0.95, 7.2, -3.3), 0.85, at(1.25, 5.7, -2.75), 0.68);
      const upper = front ? part('beast', n('rad'), at(1.42, 5.35, 2.7), 0.62 + fat, at(1.38, 3.1, 2.95), 0.42 + fat) : part('beast', n('tib'), at(1.34, 5.5, -2.85), 0.62, at(1.22, 4.0, -4.5), 0.36);
      const lower = front ? part('beast', n('can'), at(1.38, 3.0, 2.95), 0.42 + fat, at(1.36, 0.35, 3.1), 0.38 + fat, n('hoofF')) : part('beast', n('met'), at(1.23, 3.85, -4.58), 0.4, at(1.24, 0.35, -4.0), 0.38, n('hoofH'));
      this.solids.at(-3)!.leads = upper.leads = lower.leads = this.spine;
      // the round of the shoulder and of the buttock, and the toes of the root foot
      const more = front ? [part('beast', n('scap'), at(1.02, 7.9, 3.5), 0.82 + fat * 0.4, at(1.15, 6.4, 3.6), 0.72)] : [part('beast', n('fem'), at(0.92, 6.9, -3.85), 0.98, at(1.02, 5.7, -3.9), 0.74)];
      if (trunk) TOES.forEach((t, i) => more.push(part('beast', ('toe' + i) as BoneName, t.a.clone().setY(0.4), 0.36, t.b.clone().setY(0.1), 0.16)));
      for (const s of more) s.leads = this.spine;
      const rest = front ? J.hoofF : J.hoofH;
      const leg: Leg = { front, side, foot: new Vector3(), from: new Vector3(), swing: -1, lift: 0, braced: false, high: 1, phase: 1 - ph, last: 0, load: 1, upper, lower, knot: new Vector3(), hits: 0, harm: 0, down: 0, miss: 0, heavy: trunk ? 1 : 0, land: 0, skid: null, doing: '', mix: 0, toe: [0, 0], fold: [0, 0], off: new Vector3(), offV: new Vector3(), was: new Vector3(), v: new Vector3() };
      this.flat(rest.x * side, rest.z, leg.foot);
      leg.foot.y = height(leg.foot.x, leg.foot.z);
      leg.last = (this.gait + leg.phase) % 1;
      this.legs.push(leg);
    }
    CROWN.forEach((b, i) => {
      if (!b.solid) return;
      const m = b.pts.length - 1;
      for (let k = 0; k < m; k++) part('antler', 'head', b.pts[k], girth(b, k / m) + 0.05, b.pts[k + 1], girth(b, (k + 1) / m) + 0.05).tree = -2 - i;
    });
    const palmRest = (a: number, b: number) => { const p = palmAt(a, b); return V(p.x, p.y, p.z); };
    for (const [a0, b0, a1, b1] of [[0.05, 0.1, 0.05, 3.2], [0.35, 0.5, 1.25, 1.0], [0.4, 0.9, 1.2, 2.3], [0.4, 1.4, 0.85, 3.0], [-0.1, 0.9, -0.85, 1.5], [-0.1, 1.5, -0.65, 2.7]]) part('antler', 'head', palmRest(a0, b0), 0.36, palmRest(a1, b1), 0.3).tree = -90;
    for (const [ba, ax, ay, az, ra, bb, bx, by, bz, rb] of FITTED) {
      const horn = ba === 'head' && ay > 14.2, s = part(horn ? 'antler' : 'beast', ba, new Vector3(ax, ay, az), ra, new Vector3(bx, by, bz), rb, bb);
      if (horn) s.tree = ax < 0 ? -90 : -2; else if (/^(fem|tib|met|hoof|hum|rad|can|scap)/.test(ba) && Math.min(ay, by) < 7.6) s.leads = this.spine;
      this.parts.at(-1)!.fitted = true;
    }
    for (const o of this.parts) o.bends = o.s.kind === 'antler';
    // the tree on its back and the stone ring it grew through, all of it to be climbed
    BOUGHS.forEach((b, i) => { const m = b.pts.length - 1; for (let k = 0; k < m; k += 3) part(i ? 'antler' : 'beast', 'stump', b.pts[k], boughAt(b, k / m), b.pts[k + 3], boughAt(b, (k + 3) / m)).tree = -200 - i; });
    for (const o of this.parts) if (o.s.tree !== undefined && o.s.tree <= -200 && o.s.tree > -300) o.sways = true;
    for (let k = 0; k < 12; k++) part('beast', 'loin', gateAt(lerp(GATE.from, GATE.to, k / 12)), 0.36, gateAt(lerp(GATE.from, GATE.to, (k + 1) / 12)), 0.36).tree = -300;
    this.bodyY = this.legs.reduce((a, l) => a + l.foot.y, 0) / 4;
    this.pose(0);
    this.place();
    for (const s of this.solids) s.remember();
  }

  private rnd() { return noise((this.seed += 1.618) * 7.3, 3.1); }
  /** A point beside the animal on flat ground, from its resting coordinates. */
  private flat(x: number, z: number, out: Vector3) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return out.set(this.pos.x + x * c + z * s, 0, this.pos.z - x * s + z * c);
  }

  /** An arrow in the knee: two bring that end down. */
  strike(leg: Leg, force = 1) {
    if (leg.down > 0) return false;
    // a full draw counts for one; a snap shot for about a third of that
    leg.harm += force;
    leg.hits = leg.harm >= 0.99 ? 1 : 0;
    this.alarm = 7;
    this.jolt(q.set(leg.side, 0, leg.front ? 1 : -1), 1.2 * Math.min(1.3, 0.3 + force * 0.7));
    if (leg.harm < 1.99) { this.voices.push('huff'); return false; }
    leg.hits = 0; leg.harm = 0; leg.down = DOWN; this.lame = leg.side; this.ouch = 0; this.hurt = leg; this.voices.push('huff');
    return true;
  }
  /** A blow anywhere: the body gives, then recovers. `from` points to where it came from. */
  jolt(from: Vector3, k = 0.6) { this.blow.addScaledVector(from, k); this.alarm = Math.max(this.alarm, 4); }

  update(dt: number, ridden: boolean, gaze: Vector3 | null = null) {
    this.time += dt;
    this.blows.length = 0; this.voices.length = 0;
    for (const s of this.solids) s.remember();
    if (ridden) this.alarm = Math.max(this.alarm, 2);
    this.ouch += dt; this.alarm = Math.max(0, this.alarm - dt); this.limp = Math.max(0, this.limp - dt); this.shiver = Math.max(0, this.shiver - dt);

    // ---- what it is doing
    let front = 0, hind = 0;
    for (const l of this.legs) {
      const was = l.down;
      l.down = Math.max(0, l.down - dt);
      if (was > RISE && l.down <= RISE) this.voices.push('rise');
      if (l.front) front = Math.max(front, l.down); else hind = Math.max(hind, l.down);
      if (was > 0 && l.down === 0) { this.alarm = Math.max(this.alarm, 9); this.limp = 12; this.shiver = 1.5; this.sore = l; }
    }
    this.heave = 0; this.kneel = this.sink(front, this.kneel, 'kneelV', FALL, dt); this.sit = this.sink(hind, this.sit, 'sitV', SEAT, dt);
    this.buckled = front > 0 || hind > 0;
    this.moodT -= dt;
    if (this.alarm > 0 || this.buckled) this.due = false;
    if (this.due) { this.moodT = 1; if (this.speed < 0.05 && this.legs.every((l) => l.swing < 0)) { this.due = false; this.mood = 'bugle'; this.moodT = CALL; } }
    if (this.alarm > 0 || this.buckled) { if (this.mood !== 'walk') { this.mood = 'walk'; this.moodT = 12; } }
    else if (this.moodT <= 0) {
      if (this.mood === 'walk') { this.mood = 'stand'; this.moodT = 2.6; }
      else if (this.mood === 'stand' && this.seed % 2 < 1.2) this.bugle();
      else { this.mood = 'walk'; this.moodT = 14 + this.rnd() * 9; }
      this.rnd();
    }
    const c = this.mood === 'bugle' ? CALL - this.moodT : -1;
    this.inhale = c < 0 ? lerp(this.inhale, 0, ease(4, dt)) : smooth(0.1, 1.4, c) * smooth(2.2, 1.45, c);
    this.call = c < 0 ? lerp(this.call, 0, ease(3, dt)) : smooth(1.5, 2.7, c) * smooth(6.1, 4.9, c);
    if (c >= 1.75 && c - dt < 1.75) this.voices.push('bugle');
    const going = this.mood === 'walk' && !this.buckled;
    this.speed = toward(this.speed, !going ? 0 : this.alarm > 0 ? (this.limp > 0 ? 2.7 : 3.5) : 2.35, dt * (this.buckled ? 5 : this.due ? 1.2 : 0.75));
    // the body waits for a leg that is trailing, and never outruns its own feet
    if (going) this.speed = Math.min(this.speed, Math.max(this.speed - dt * 3, lerp(4, 0.7, smooth(0.2, 1.3, this.lag))));
    this.stride = lerp(this.stride, this.speed, ease(3, dt));
    this.heat = lerp(this.heat, this.call > 0.3 ? 1.35 : this.buckled ? 1 : this.alarm > 0 ? 0.7 : 0.25, ease(this.call > 0.3 ? 4 : 1.5, dt));

    this.pulse += dt * (1.7 + this.heat * 4); this.lungs += dt * (1.2 + Math.min(1, this.heat) * 1.6) * (1 + this.pain); this.pain = lerp(this.pain, this.buckled ? 1 : 0, ease(2, dt));
    this.walk(dt);
    this.step(dt);
    this.mind(dt, gaze, ridden);
    this.pose(dt);
    this.whip(dt); this.bough(dt);
    this.swing(dt);
    this.gape = clamp(this.neck.jaw / 0.44, 0, 1);
    this.place();
  }

  /** It comes to a stand, plants its feet, and calls. */
  bugle() { this.due = true; this.mood = 'stand'; this.moodT = 1; }

  /**
   * One end of the animal going down and getting up: it falls under its own weight, strikes the
   * ground and rebounds, lies there breathing, then heaves itself up in two pushes.
   */
  private sink(down: number, now: number, key: 'kneelV' | 'sitV', far: number, dt: number) {
    if (down <= 0) { this[key] = 0; return now > 0.0005 ? lerp(now, 0, ease(9, dt)) : 0; }
    if (down > RISE) {
      const t = DOWN - down, late = t - 3.9;
      if (late > 0 && late < 2) {
        // it tries to get up once, too soon: the joint will not bear it, and it slumps back
        const up = smooth(0, 0.95, late), back = clamp((late - 1.1) / 0.45, 0, 1), k = 1 - 0.17 * up * (1 - back * back);
        this.heave = smooth(-0.1, 0.35, late) * smooth(1.2, 1.0, late);
        if (now < 0.999 && k >= 1) this.thud(far, 0.55);
        this[key] = 0;
        return k;
      }
      // the leg buckles, for a moment the animal fights to hold itself up, and then the whole weight comes down
      let v = this[key]; const pull = 17 * smooth(-0.02, 0.05, t) * smooth(0.22, 0.12, t) - 11.5 * smooth(0.14, 0.24, t) * smooth(0.42, 0.32, t) + 6.6 * smooth(0.38, 0.62, t);
      v += ((now < 1 ? pull * (key === 'sitV' ? lerp(1.35, 0.66, smooth(0.12, 0.3, t)) : 1) / far - (key === 'sitV' ? v * v * 0.9 : 0) : 0) - (now > 1 ? (now - 1) * 150 + v * 5 : 0)) * dt;
      let k = Math.max(0, now + v * dt);
      if (((k > 1 && now <= 1) || (k > 0.86 && now <= 0.86)) && v > 0.8) this.thud(far, k > 1 ? 1 : 0.45);
      if (now > 1 && k <= 1 && v < 0) v *= 0.6;
      if (Math.abs(v) < 0.06 && Math.abs(k - 1) < 0.02 && t > 2) { v = 0; k = lerp(k, 1, ease(4, dt)); }
      this[key] = v;
      return k;
    }
    const t = RISE - down;
    this[key] = 0;
    // up in three heaves: it gathers, sinks back, gathers again, and straightens last of all, trembling with the strain
    const strain = smooth(0.1, 0.8, t) * smooth(3.7, 2.6, t);
    this.heave = -smooth(0.6, 1.0, t) * smooth(1.4, 1.15, t) + smooth(1.2, 1.6, t) * smooth(2.1, 1.85, t) - smooth(1.95, 2.3, t) * smooth(2.7, 2.45, t) + smooth(2.5, 3.0, t) * smooth(3.8, 3.2, t);
    return lerp(1, 0.66, smooth(0, 0.8, t)) + 0.09 * smooth(0.75, 1.2, t) - 0.43 * smooth(1.05, 2.25, t) + 0.07 * smooth(2.05, 2.5, t) - 0.39 * smooth(2.5, 3.75, t) + strain * (0.007 * Math.sin(t * 27) + 0.004 * Math.sin(t * 41));
  }

  /** The body meets the ground. */
  private thud(far: number, force: number) {
    const knee = this.legs.find((l) => l.front && l.down > 0), at = far === FALL && knee ? knee.knot.clone() : this.flat(this.lame * 0.6, -6, new Vector3());
    at.y = height(at.x, at.z);
    this.blows.push({ at, force, kind: 'crash' });
  }

  private walk(dt: number) {
    let go = this.speed * dt;
    trail(this.u, p);
    for (let k = 0; k < 8 && go > 0; k++) {
      const du = 0.0006;
      trail((this.u + du) % 1, q);
      const d = Math.hypot(q.x - p.x, q.z - p.z), take = Math.min(1, go / d);
      this.u = (this.u + du * take) % 1;
      go -= d * take;
      trail(this.u, p);
    }
    trail((this.u + 0.014) % 1, q);
    const want = Math.atan2(q.x - p.x, q.z - p.z), k = clamp(this.speed / 2, 0, 1);
    this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * ease(0.9 * k, dt);
    this.pos.x = p.x; this.pos.z = p.z;
  }

  /** Each hoof stays exactly where it was set down until it is lifted. */
  private step(dt: number) {
    const cycle = lerp(3.3, 2.5, clamp((this.speed - 2.4) / 1.1, 0, 1));
    const moving = this.speed > 0.35;
    // standing still, the clock comes round to the moment before a hind leg leads off
    if (!moving && this.speed < 0.05) { const d = (((0.96 - this.gait) % 1) + 1) % 1; if (d > 0.01) { this.gait = (this.gait + Math.min(d, dt * 0.5)) % 1; for (const l of this.legs) l.last = (this.gait + l.phase) % 1; } }
    if (moving) {
      // four even beats: when the leg whose turn it is trails too far, the whole rhythm quickens; no leg steps out of turn
      let next = 9, hurry = 0;
      for (const l of this.legs) {
        const wait = (((1 - l.phase - this.gait) % 1) + 1) % 1; if (wait >= next || l.swing >= 0) continue;
        next = wait; hurry = -((l.foot.x - this.pos.x) * Math.sin(this.yaw) + (l.foot.z - this.pos.z) * Math.cos(this.yaw) - (l.front ? J.hoofF : J.hoofH).z) - (this.stride * cycle * (1 - SWING)) / 2 + this.speed * next * cycle;
      }
      this.quick = lerp(this.quick, clamp(1 + hurry * 0.8, 0.85, 1.9), ease(6, dt));
      this.gait = (this.gait + (dt / cycle) * clamp(this.speed / 2.2, 0.5, 1) * this.quick) % 1;
    }
    const busy = this.legs.some((l) => l.swing >= 0);
    this.lag = 0;
    // as it draws breath for the call it lifts the root foot high, and stamps it down as the call breaks out
    const sing = this.mood === 'bugle' ? (CALL - this.moodT - 0.5) / 1.5 : -1;
    this.legs.forEach((l, i) => {
      l.was.copy(l.foot);
      const rest = l.front ? J.hoofF : J.hoofH, ph = (this.gait + l.phase) % 1;
      const failed = Math.max(this.kneel, this.sit), brace = this.brace(l);
      const lead = (this.stride * smooth(0.1, 0.8, this.stride) * cycle * (1 - SWING)) / 2;
      const givesWay = !l.front && Math.max(this.legs[2].down, this.legs[3].down) > RISE, near = l.side === this.lame;
      // sitting down it steps its forefeet back under the chest, one after the other, to prop itself up
      const sits = l.front && Math.max(this.legs[2].down, this.legs[3].down) > RISE, stand = l.heavy ? 4.8 : 4.3;
      if (sits) this.flat(rest.x * l.side * 1.06, stand, p);
      else if (givesWay) this.flat(rest.x * l.side * (near ? 3.1 : 1.9), near ? SITAT + 0.9 : SITAT, p);
      else this.flat(rest.x * l.side * (0.92 + brace * (l.front ? 0.75 : 0.5)), rest.z + (brace > 0 ? 0 : l.front ? 0.42 * smooth(0.05, 0.9, this.stride) : 0.85 * smooth(0.8, 2.2, this.stride)) + lead * (brace > 0 ? 0 : 0.96) + brace * (l.front ? 6.9 : 3.2), p);
      p.y = clamp(height(p.x, p.z), this.bodyY - 2.2, this.bodyY + 2.2);
      const off = Math.hypot(p.x - l.foot.x, p.z - l.foot.z);
      // metres this hoof is behind (or already ahead of) where the stride would have it
      const along = (l.foot.x - this.pos.x) * Math.sin(this.yaw) + (l.foot.z - this.pos.z) * Math.cos(this.yaw) - rest.z;
      if (l.swing < 0) this.lag = Math.max(this.lag, -along - lead);
      const late = moving && -along > lead + LATE && this.legs[i ^ 1].swing < 0 && this.legs.filter((o) => o.swing >= 0).length < 2;
      const props = sits && this.sit > 0.03 && this.sit < 0.98 && !l.braced && this.legs[i ^ 1].swing < 0 && along + rest.z > stand + 0.35 && (l.foot.distanceTo(this.pos) >= this.legs[i ^ 1].foot.distanceTo(this.pos) || this.legs[i ^ 1].braced);
      // half way up, between one heave and the next, the leg that caught it is gathered back under the chest
      const mate = this.legs[i ^ 1], gathers = l.front ? mate.down > 0 && mate.down < RISE - 2.95 && brace <= 0 && l.down <= 0 : l.down > 0 && l.down < RISE - 2.2;
      if (ph < l.last) l.due = true; if (!moving || failed > 0.02) l.due = false; l.owed = l.due && along < lead * 0.35;
      const start = props || (gathers && l.swing < 0 && off > 0.9) || (brace > 0 && l.swing < 0 && off > 0.7 && !l.braced) ? true : failed > 0.02 ? false : moving ? l.owed || late : !busy && off > 0.55 && this.mood !== 'bugle' && this.legs.every((o) => o.swing < 0);
      l.last = ph;
      const stamps = l.heavy > 0 && sing >= 0 && sing < 1;
      if (l.swing < 0 && (start || stamps)) { l.swing = 0; l.due = false; l.from.copy(l.foot); l.high = props ? 0.7 : gathers ? 0.55 : brace > 0 ? 0.85 : l.heavy ? 1.12 : l.front ? 1.1 : 0.9; l.off.set(0, 0, 0); l.offV.set(0, 0, 0); l.doing = ''; }
      const doing = stamps ? 'stamp' : givesWay ? 'give' : sits ? 'prop' : gathers ? 'gather' : brace > 0 ? 'brace' : 'step';
      if (l.swing >= 0) {
        const path = (k: number, out: Vector3) => {
          if (stamps) { const on = 0.95 * smooth(0, 0.6, k) * smooth(0.98, 0.74, k); return out.set(l.from.x + Math.sin(this.yaw) * on, l.from.y + 1.75 * smooth(0, 0.62, k) * (1 - Math.pow(clamp((k - 0.78) / 0.22, 0, 1), 2)), l.from.z + Math.cos(this.yaw) * on); }
          const e = k * k * (3 - 2 * k), arc = Math.pow(Math.sin(Math.PI * Math.pow(k, 0.92)), 1.15) * smooth(0, 0.16, k);
          out.set(lerp(l.from.x, p.x, e), 0, lerp(l.from.z, p.z, e));
          return out.setY(Math.max(lerp(l.from.y, p.y, e), height(out.x, out.z)) + arc * l.high);
        };
        const pace = dt / (sits ? 0.52 : gathers ? (l.front ? 0.62 : 0.85) : brace > 0 ? (l.front ? 0.7 : 0.8) : cycle * SWING * (moving ? 1 : 0.8)), turned = l.doing && l.doing !== doing;
        // already in the air when everything changes: it goes on from where it is, as fast as it was, and reaches for the new place
        if (turned && !stamps) { const k = l.swing = Math.min(l.swing, 0.4), e = k * k * (3 - 2 * k); l.from.set((l.foot.x - p.x * e) / (1 - e), height(l.foot.x, l.foot.z), (l.foot.z - p.z * e) / (1 - e)); }
        if (turned) { l.mix = 1; l.toe[1] = l.toe[0]; l.fold[1] = l.fold[0]; }
        l.doing = doing; if (brace > 0 || sits) l.braced = true;
        const k0 = l.swing; l.swing = Math.min(1, stamps ? sing : l.swing + pace);
        path(l.swing, w);
        if (turned) { path(k0, q); l.off.subVectors(l.foot, q); l.offV.copy(l.v).addScaledVector(q.subVectors(w, q), -1 / dt); }
        const o = 13; l.offV.addScaledVector(l.off, -o * o * dt).multiplyScalar(Math.exp(-2 * o * dt)); l.off.addScaledVector(l.offV, dt);
        l.foot.copy(w).addScaledVector(l.off, 1 - smooth(0.8, 1, l.swing));
        l.foot.y = Math.max(l.foot.y, height(l.foot.x, l.foot.z));
        if (l.swing >= 1 || (stamps && sing + dt / 1.5 >= 1)) { l.swing = -1; l.doing = ''; l.land = 1; l.foot.y = height(l.foot.x, l.foot.z); this.blows.push({ at: l.foot.clone(), force: stamps ? 1 : 0.35 + l.heavy * 0.3 + brace * 0.2, kind: l.heavy ? 'root' : 'hoof' }); }
      }
      if (brace <= 0 && !sits) l.braced = false;
      l.v.subVectors(l.foot, l.was).divideScalar(dt); l.mix = Math.max(0, l.mix - dt / 0.26);
      l.land = Math.max(0, l.land - dt / 0.2);
      // sitting down, the hind hooves skid forward from under the falling haunches, and stay there
      if (!givesWay || l.swing >= 0) l.skid = null;
      else {
        l.skid ??= { at: l.foot.clone(), v: new Vector3(), done: false };
        const k = l.skid, e = smooth(0.02, 0.7, this.sit);
        if (!k.done) {
          // a heavy hoof gathers way and is stopped by the ground, however late it came down
          w.set(lerp(k.at.x, p.x, e) - l.foot.x, 0, lerp(k.at.z, p.z, e) - l.foot.z).multiplyScalar(11).clampLength(0, 9.5);
          k.v.lerp(w, ease(14, dt)); l.foot.addScaledVector(k.v, dt); l.foot.y = height(l.foot.x, l.foot.z);
          k.done = e >= 1 && k.v.length() < 0.05;
        }
      }
      l.load = lerp(l.load, l.swing >= 0 ? 0 : 1, ease(l.swing >= 0 ? 14 : 9, dt));
    });
  }

  /** When a knee gives way in front, the other foreleg is thrown forward to catch the weight. */
  private brace(l: Leg) {
    if (l.down > 0) return 0;
    if (l.front) { const o = this.legs[l === this.legs[0] ? 1 : 0]; return o.down > RISE - 1.3 && o.down < DOWN - 0.12 ? 1 : 0; }
    // and behind, the hoof on the sound side steps up under the belly
    const o = this.legs[l.side > 0 ? 1 : 0]; return o.down > RISE - 1.3 && o.down < DOWN - 0.5 && this.sit < 0.01 ? 0.8 : 0;
  }

  /** Where it looks, how it holds its head, and the small restless movements. */
  private mind(dt: number, gaze: Vector3 | null, ridden: boolean) {
    const n = this.neck, t = this.time;
    let yaw = (noise(t * 0.16, 1) - 0.5) * 0.7, pitch = 0.05, lift = this.alarm > 0 ? 0 : 0.17, nose = 0, tilt = (noise(t * 0.2, 9) - 0.5) * 0.14, jaw = 0, rate = 1.7;
    if (this.mood === 'stand') { yaw = Math.sin(t * 0.4) * 0.8; lift = -0.05; rate = 1.7; }
    if (gaze && !ridden && this.mood !== 'bugle') {
      const dx = gaze.x - this.pos.x, dz = gaze.z - this.pos.z, d = Math.hypot(dx, dz);
      const a = Math.atan2(dx, dz) - this.yaw, rel = Math.atan2(Math.sin(a), Math.cos(a));
      if (d < 34 && Math.abs(rel) < 2.2) {
        const near = smooth(34, 22, d) * (this.alarm > 0 ? 1 : 0.85);
        yaw = lerp(yaw, clamp(rel, -1.25, 1.25), near);
        pitch = lerp(pitch, clamp(Math.atan2(this.pos.y + 11.5 - gaze.y, d) * 0.55 - 0.1, -0.35, 0.45), near);
        tilt *= 1 - near;
      }
    }
    if (ridden) { yaw = Math.sin(t * 1.5) * 0.55; tilt = Math.sin(t * 1.9 + 1) * 0.16; rate = 3; }
    if (this.mood === 'bugle') {
      const c = this.call, i = this.inhale, wail = Math.sin(t * 5.3) * 0.5 + Math.sin(t * 3.1) * 0.5;
      const spent = smooth(4.9, 5.9, CALL - this.moodT);
      yaw = (0.08 + 0.3 * Math.sin((CALL - this.moodT - 1.4) * 0.95)) * c; lift = 0.26 * i - 0.2 * c + 0.02 * wail * c + 0.13 * spent + 0.15 * c * Math.sin((CALL - this.moodT - 2.5) * 5.2); nose = 0.3 * i - 0.3 * c; pitch = 0; tilt = 0.07 * wail * c; jaw = 0.12 * i + c * (0.42 + 0.07 * wail) + spent * 0.12; rate = lerp(1.8, 1.95, c);
    }
    if (this.buckled) {
      const K = Math.min(1, this.kneel), S = Math.min(1, this.sit), pant = Math.sin(this.lungs), effort = this.legs.some((l) => l.down > 0 && l.down < RISE) ? 1 : 0;
      lift = 0.16 * K - 0.02 * S - 0.12 * effort * K - 0.26 * this.heave; nose = 0.05 * K - 0.12 * S + pant * 0.08; { const o = this.legs.find((l) => l.down > 0), since = o ? DOWN - o.down : 0; lift += pant * 0.06 + 0.3 * K * smooth(1.3, 2.5, since) * (1 - above(this.heave)) * (effort ? smooth(RISE - 1.6, RISE, o!.down) : 1) + 0.13 * S * smooth(1.6, 2.9, since) * smooth(4.3, 3.7, since); } jaw = 0.13 + 0.07 * pant + effort * 0.08 + above(this.heave) * 0.16; tilt = this.lame * 0.2; yaw = clamp(yaw, -0.6, 0.6) - this.lame * 0.25; rate = 1.7;
    }
    if (this.shiver > 0) { const k = smooth(0, 0.7, this.shiver) * smooth(1.5, 0.9, this.shiver); tilt += Math.sin(t * 11.5) * 0.12 * k; yaw += Math.sin(t * 11.5 + 1) * 0.1 * k; rate = lerp(rate, 5, k); }
    // a joint has just burst: the head is flung up and round toward the wound, mouth open, before the fall
    const cry = smooth(0, 0.05, this.ouch) * smooth(0.95, 0.5, this.ouch);
    if (cry > 0 && this.hurt) { const o = this.hurt; lift = lerp(lift, o.front ? -0.3 : -0.24, cry); nose = lerp(nose, -0.32, cry); jaw = lerp(jaw, 0.4, cry); tilt = lerp(tilt, -o.side * 0.16, cry); rate = lerp(rate, 3.4, cry); }
    // so heavy a head turns slowly, and never starts or stops at once
    this.look = toward(this.look, yaw, dt * (this.shiver > 0 ? 4 : this.mood === 'bugle' ? 1.2 : 0.62)); yaw = this.look + cry * (this.hurt?.side ?? 0) * 0.42;
    const to = { yaw, pitch, lift, nose, tilt, jaw }, v = this.neckV;
    for (const k of Object.keys(to) as (keyof typeof to)[]) {
      const o = k === 'jaw' ? 13 : rate * 1.9, z = k === 'jaw' ? 1 : 0.72;
      v[k] += ((to[k] - n[k]) * o * o - 2 * z * o * v[k]) * dt; n[k] += v[k] * dt;
    }
    // a blow travels through the body like a struck branch
    const hit = ease(6, dt);
    this.flinchV.addScaledVector(this.blow, hit); this.blow.multiplyScalar(1 - hit);
    this.flinchV.addScaledVector(this.flinch, -60 * dt).multiplyScalar(Math.exp(-7 * dt));
    this.flinch.addScaledVector(this.flinchV, dt * 6);
    for (const k of [0, 1]) {
      this.earT[k] -= dt;
      if (this.earT[k] < 0) this.earT[k] = 0.7 + this.rnd() * 3.4;
      const flick = this.earT[k] < 0.5 ? Math.sin((this.earT[k] / 0.5) * Math.PI * 3) * 0.4 : 0;
      this.ear[k] = lerp(this.ear[k], flick + (cry > 0 || this.buckled ? -0.62 : this.alarm > 0 || this.mood === 'bugle' ? -0.5 : Math.sin(t * 0.4 + k * 2) * 0.18), ease(18, dt));
    }
    this.blinkT -= dt;
    if (this.blinkT < 0) this.blinkT = 1.6 + this.rnd() * 4;
    this.blink = this.call > 0.2 ? 0 : this.buckled ? 0.3 * (1 - cry) : smooth(0.16, 0.08, Math.abs(this.blinkT - 0.16));
    this.tailT = Math.sin(t * 1.1) * 0.12 + (Math.sin(t * 0.37) > 0.75 ? Math.sin(t * 13) * 0.35 : 0);
  }

  private bone(n: BoneName) { return this.bones[BONE_INDEX[n]]; }
  /** Set a bone from its parent, turned about a joint. */
  private turn(n: BoneName, parent: BoneName, pivot: Vector3, x: number, y: number, z: number, s = 1) {
    Q.setFromAxisAngle(UP, y).multiply(Q2.setFromAxisAngle(X, x)).multiply(Q2.setFromAxisAngle(q.set(0, 0, 1), z));
    this.bone(n).multiplyMatrices(this.bone(parent), about(pivot, Q, M, s));
  }

  private pose(dt: number) {
    const L = this.legs, g = this.gait * Math.PI * 2, go = clamp(this.speed / 2.2, 0, 1), t = this.time;
    // the ground under it
    const under = (l: Leg) => (l.swing >= 0 ? height(l.foot.x, l.foot.z) : l.foot.y);
    const front = (under(L[0]) + under(L[1])) / 2, back = (under(L[2]) + under(L[3])) / 2, left = (under(L[0]) + under(L[2])) / 2, right = (under(L[1]) + under(L[3])) / 2;
    const e = dt ? ease(3.2, dt) : 1;
    this.slope = lerp(this.slope, Math.atan2(back - front, 7.1) * 0.95, e);
    this.bank = lerp(this.bank, Math.atan2(left - right, 2.4) * 0.35, e);
    this.bodyY = lerp(this.bodyY, (front + back) / 2 - Math.abs(front - back) * 0.12, e);
    this.pos.y = this.bodyY;

    const K = this.kneel, S = this.sit;
    for (const k of [0, 1]) this.slump[k] = lerp(this.slump[k], this.lame === (k ? -1 : 1) ? Math.pow(smooth(0.12, 1, S), 1.3) : 0, dt ? ease(16, dt) : 1);
    if (dt) {
      const push = q.set(0, 0, 0), v = this.giveV, o = 6.2, k = Math.max(this.call, this.inhale, Math.min(1, this.stride / 2.2));
      for (const l of L) if (l.land > 0) { const b = l.land * (1 - l.land) * 4 * k * (1 + l.heavy * 0.7); push.x -= (l.front ? 21 : 13) * b; push.y += (l.front ? 0.72 : -0.56) * b; push.z -= l.side * (l.front ? 2.3 + l.heavy * 1.4 : 1.5) * b; }
      for (const a of ['x', 'y', 'z'] as const) { v[a] += (push[a] - o * o * this.give[a] - 2 * 0.36 * o * v[a]) * dt; this.give[a] += v[a] * dt; }
    }
    // a hurt leg is spared: the weight goes to the others, and the head comes up when it has to bear any
    if (dt) { const o = this.sore, k = o && this.limp > 0 ? Math.min(1, this.limp / 3) * (0.45 + 0.55 * o.load) : 0; this.spare.lerp(q.set(o ? o.side * 0.055 : 0, o?.front ? -0.02 : 0.02, o?.front ? 0.05 : 0).multiplyScalar(k), ease(5, dt)); }
    const sung = this.mood === 'bugle' ? CALL - this.moodT : -1, spent = smooth(4.9, 5.9, sung) * smooth(7, 6.2, sung), hitch = smooth(0, 0.16, this.ouch) * smooth(0.5, 0.2, this.ouch), gather = above(-this.heave), shove = above(this.heave);
    this.raised = lerp(this.raised, sung >= 0 && L[0].swing >= 0 ? 1 : 0, dt ? ease(5, dt) : 0);
    const pitch = this.slope - 0.035 * (1 - Math.min(1, K + S)) + Math.sin(g * 2 + 0.9) * 0.064 * go + this.give.y + K * TILT - S * LEAN + this.flinch.z * 0.05 + (K + S) * Math.sin(this.lungs) * 0.028 - this.inhale * 0.14 - spent * 0.045 + this.heave * (K > S ? 0.05 : -0.04) + hitch * (this.hurt?.front ? -0.05 : 0.05) + this.call * (-0.105 + 0.006 * Math.sin(t * 29) + 0.03 * Math.sin((CALL - this.moodT) * 2.2)) + this.spare.y;
    const shake = this.shiver > 0 ? Math.sin(t * 11.5 - 0.8) * 0.04 * smooth(0, 0.7, this.shiver) * smooth(1.5, 0.9, this.shiver) : 0;
    const roll = this.bank + this.give.z + Math.sin(g + 0.5) * 0.125 * go * (1 + Math.min(1, this.limp / 3) * 0.8) - this.lame * Math.max(0.33 * K, 0.17 * S) - this.lame * 0.085 * Math.max(K, S) * smooth(1.1, 1.9, this.ouch) * smooth(RISE + 3.6, RISE + 2.6, this.ouch) + this.lame * hitch * 0.06 + this.raised * 0.05 - this.flinch.x * 0.07 + shake + this.call * Math.sin((CALL - this.moodT) * 1.5) * 0.075 + this.spare.x - this.lame * 0.12 * this.haul;
    // a leg that breaks far out in front draws the falling chest after it
    const lost = L.find((l) => l.front && (l.down > 0 || (l.side === this.lame && K > 0))), ahead = lost ? clamp((lost.foot.x - this.pos.x) * Math.sin(this.yaw) + (lost.foot.z - this.pos.z) * Math.cos(this.yaw) - J.hoofF.z, 0, 2.6) : 0;
    const sway = Math.sin(g + 0.5) * 0.62 * go + this.flinch.x * -0.25 + this.lame * (0.25 * Math.max(K, S) - 0.55 * this.haul) - this.raised * 0.4 + this.call * 0.5 * Math.sin((CALL - this.moodT - 1.4) * 0.95), back2 = 0.2 - S * BACK - this.inhale * 1.2 + this.call * (0.62 - 0.7 * Math.sin((CALL - this.moodT - 1.7) * 1.35) + 0.2 * Math.sin((CALL - this.moodT) * 3.1 + 0.6)) - spent * 0.3 + K * (1.6 + 0.5 * ahead) - gather * 0.42 + shove * 0.2;
    const breath = Math.sin(this.lungs) * (1 + this.pain * 2.6), swell = this.inhale * 9 - this.call * (1.2 - 1.5 * Math.sin(t * 23) - 4.6 * Math.sin((CALL - this.moodT) * 2.2));
    f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    f.y = -Math.tan(pitch); f.normalize();
    r.y = Math.tan(roll); r.normalize();
    u.crossVectors(f, r).normalize(); r.crossVectors(u, f);
    let y = this.bodyY - 0.2 + go * 0.12 + Math.cos(g * 2) * 0.36 * go + this.give.x + breath * 0.025 - this.inhale * 0.72 - spent * 0.3 + hitch * 0.16 - gather * 0.3 + shove * 0.1 + this.call * (0.16 + 0.02 * Math.sin(t * 29) + 0.15 * Math.sin((CALL - this.moodT) * 2.2 + 0.9) + 0.07 * Math.sin((CALL - this.moodT) * 3.7)) - Math.max(FALL * K, SEAT * S);
    // it sits on the ground that is really there
    if (S > 0) { this.flat(0, -5, p); y += (height(p.x, p.z) - this.bodyY - Math.tan(this.slope) * 5) * smooth(0, 0.8, S); }
    const loin = this.bone('loin');
    const seat = () => {
      loin.makeBasis(r, u, f);
      p.set(0, 7, 0.2).applyMatrix4(loin);
      loin.setPosition(this.pos.x + Math.cos(this.yaw) * sway + Math.sin(this.yaw) * back2 - p.x, y + 7 - p.y, this.pos.z - Math.sin(this.yaw) * sway + Math.cos(this.yaw) * back2 - p.z);
    };
    seat();
    // sink until every standing hoof can reach the ground
    let need = 0;
    for (const l of L) {
      // a hoof lets go of the body gradually as it lifts, and takes hold as it lands
      const hold = (l.swing < 0 ? 1 : Math.max(1 - smooth(0, 0.45, l.swing), smooth(0.5, 1, l.swing))) * (1 - smooth(0, 0.3, Math.max(K, S)));
      if (hold <= 0) continue;
      const a = p.copy(l.front ? J.shoulder : J.hip); a.x *= l.side; a.applyMatrix4(loin);
      const reach = l.front ? FRONT_REACH : HIND_REACH, fx = l.foot.x - a.x, fz = l.foot.z - a.z, most = l.foot.y + J.fetF.y + Math.sqrt(Math.max(1, reach * reach - fx * fx - fz * fz));
      need = Math.max(need, (a.y - most) * hold);
    }
    // it settles onto a far-stretched leg like a loaded spring, never with a jerk
    if (!dt) this.drop = need; else { const o = 7.5; this.dropV += ((need - this.drop) * o * o - 2 * o * this.dropV) * dt; this.drop += this.dropV * dt; }
    y -= this.drop;
    seat();
    const n = this.neck, ch = 1 + (breath + swell) * 0.0085;
    // the neck is a long lever: it lags behind whatever the chest does
    const cy = p.copy(J.neck1).applyMatrix4(loin).y;
    if (dt) { const cv = (cy - this.chestY) / dt; if (this.chestY) this.neckV.lift += clamp(cv - this.chestV, -7, 7) * 0.17; this.chestV = cv; }
    this.chestY = cy;
    this.turn('chest', 'loin', J.chest, 0.015 * Math.sin(g * 2) * go, 0.085 * Math.sin(g + 0.9) * go + n.yaw * (0.06 + 0.12 * this.call), 0.06 * Math.sin(g - 0.4) * go, ch);
    this.turn('pelvis', 'loin', J.pelvis, 0.02 * Math.sin(g * 2 + 2) * go - S * 0.15, -0.1 * Math.sin(g + 1.2) * go, -0.19 * Math.sin(g + 0.3) * go, 1 + 0.14 * smooth(0, 1, S));
    this.turn('tail', 'pelvis', J.tail, -0.1 + S * 0.3 - this.call * 0.25, this.tailT, 0);
    // the neck levels what the body does, so the head travels smoothly
    const nod = Math.sin(g * 2 + 1.7) * 0.27 * go - this.spare.z + this.give.y * 1.4, level = -(this.slope + K * TILT) * 0.6 + S * LEAN * 0.86, fl = this.flinch;
    const bow = n.pitch * 0.35 + n.lift + nod + level * 0.4 + fl.z * 0.08, veer = n.yaw * 0.3 + fl.x * 0.1;
    this.turn('neck0', 'chest', J.neck0, bow * 0.42, veer * 0.4, n.tilt * 0.08, 1 / ch);
    this.turn('neck1', 'neck0', J.neck1, bow * 0.6, veer * 0.62, n.tilt * 0.12);
    this.turn('neck2', 'neck1', J.neck2, n.pitch * 0.3 + n.lift * 0.55 + nod * 0.6 + level * 0.3, n.yaw * 0.28 + fl.x * 0.1, n.tilt * 0.3);
    this.turn('neck3', 'neck2', J.neck3, n.pitch * 0.2 + n.lift * 0.3 - nod * 0.3 + level * 0.2, n.yaw * 0.22, n.tilt * 0.3);
    this.turn('head', 'neck3', J.head, n.pitch * 0.35 + n.nose - n.lift * 0.9 - nod * 0.6 + level * 0.1 + fl.y * 0.1, n.yaw * 0.2, n.tilt * 0.5);
    this.turn('jaw', 'head', J.jaw, Math.max(0, n.jaw) - JAW_REST - 0.035, 0, 0);
    for (const k of [0, 1]) { const s = k ? -1 : 1; const e = this.ear[k], back = above(-e - 0.12); this.turn(k ? 'earR' : 'earL', 'head', mirror(J.ear, s), e * 0.4, (e + back * 3) * s, e * 0.5 * s); }
    // once it is down the ribs over its heart spring open, and creak shut as it gets up
    if (dt) { const want = this.buckled && Math.max(K, S) > 0.8 && !L.some((l) => l.down > 0 && l.down < RISE - 0.8) ? 1 : 0, o = want ? 9 : 4; this.wideV += ((want - this.wide) * o * o - 0.9 * o * this.wideV) * dt; this.wide += this.wideV * dt; }
    for (const b of RIBS) this.bone(b.bone).multiplyMatrices(this.bone('loin'), about(b.a, Q.setFromAxisAngle(q.subVectors(b.b, b.a).normalize(), b.way * this.wide * 1.25), M));
    this.stand(dt);
    for (const l of L) if (l.front) this.foreleg(l, K, dt); else this.hindleg(l, S, K);
    this.toes(dt);
  }

  /** However the body tips, the broken trunk on its withers strains back toward the sky, slow and creaking. */
  private stand(dt: number) {
    const chest = this.bone('chest'), up = v.set(0, 1, 0).transformDirection(chest), to = w.copy(up).lerp(UP, 0.62).normalize();
    if (!dt || this.post.distanceTo(to) > 1) { this.post.copy(to); this.postV.set(0, 0, 0); }
    else { const o = 7.5; this.postV.addScaledVector(q.subVectors(to, this.post), o * o * dt).multiplyScalar(Math.exp(-2 * 0.42 * o * dt)); this.post.addScaledVector(this.postV, dt).normalize(); }
    Q.setFromUnitVectors(up, this.post);
    p.copy(STUMP.base).applyMatrix4(chest); M.makeRotationFromQuaternion(Q); q.copy(p).applyMatrix4(M); M.setPosition(p.x - q.x, p.y - q.y, p.z - q.z);
    this.bone('stump').multiplyMatrices(M, chest);
  }

  /** A bend that follows the step; when the step is broken off it passes over into the new one. */
  private ease(l: Leg, what: 'toe' | 'fold', now: number) { const o = l[what]; return (o[0] = lerp(now, o[1], smooth(0, 1, l.mix))); }

  /** The pastern gives under load and trails when the hoof is lifted. */
  private fetlock(l: Leg, rest: Vector3, hoof: Vector3, out: Vector3) {
    const k = l.swing, toe = this.ease(l, 'toe', k < 0 ? 0 : Math.sin(Math.PI * Math.min(1, k * 1.25)) * smooth(0, 0.34, k) * smooth(0.8, 0.56, k) * (l.heavy ? 0.42 : 1.1) - smooth(0.6, 0.8, k) * smooth(1, 0.88, k) * 0.12);
    const a = toe - 0.05 + (1 - l.load) * 0.1;
    // rotate the resting pastern about the animal's side axis
    const y = rest.y, z = rest.z - (l.front ? J.hoofF.z : J.hoofH.z) - (l.load * 0.05);
    const cy = Math.cos(a), sy = Math.sin(a);
    return out.copy(hoof).addScaledVector(UP, y * cy - z * sy).addScaledVector(q.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), z * cy + y * sy);
  }

  private foreleg(l: Leg, K: number, dt: number) {
    const s = l.side, L = s > 0 ? 'L' : 'R', bn = (b: string) => (b + L) as BoneName, R = (v: Vector3) => mirror(v, s);
    const fwd = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), chest = this.bone('chest');
    // the shoulder blade slides with the stride
    const a = R(J.shoulder).applyMatrix4(chest), rel = p.subVectors(l.foot, a).dot(fwd) - (J.hoofF.z - J.shoulder.z);
    this.turn(bn('scap'), 'chest', R(J.scap), (l.heavy ? 0.15 : 0.24) * Math.tanh(-rel * 0.42) * (1 - clamp(this.sit, 0, 1)) + 0.26 * clamp(this.sit, 0, 1.1) + (l.heavy ? 0.34 : 0.16) * smooth(0, 1, l.down > 0 ? K : 0), 0, 0);
    // under load the blade is pushed up past the withers, and drops as the leg swings
    { const m = this.bone(bn('scap')).elements, up = (l.lift = lerp(l.lift, l.swing < 0 ? 0.3 : -0.16, ease(6, dt))) * clamp(this.speed / 2.2, 0, 1) * (1 - Math.min(1, this.kneel + this.sit)); m[13] += up; }
    const S = R(J.shoulder).applyMatrix4(this.bone(bn('scap')));
    const hoof = l.foot.clone(), F = this.fetlock(l, J.fetF, hoof, new Vector3());
    const L1 = len(J.shoulder, J.elbow), L2 = len(J.elbow, J.carpus), L3 = len(J.carpus, J.fetF);
    // the leg that is a trunk swings stiffly
    const fold = this.ease(l, 'fold', l.swing < 0 ? 0 : Math.sin(Math.PI * Math.pow(l.swing, 0.8)) * smooth(0, 0.25, l.swing) * smooth(1, 0.8, l.swing) * (l.heavy ? (l.doing === 'stamp' ? 1.3 : 0.7) : 1));
    if (l.down <= 0 && !(l.side === this.lame && this.kneel > 0)) K = 0;
    // crouched low, the knee has to fold further
    const open = Math.sqrt(L2 * L2 + L3 * L3 + 2 * L2 * L3 * Math.cos(fold + 0.06)), near = S.distanceTo(F) + L1 * 0.62, gap = Math.max(0, 0.8 - Math.abs(open - near)), span = Math.min(open, near) - (gap * gap) / 3.2;
    const pole = u.clone().multiplyScalar(0.15).addScaledVector(fwd, -1);
    const give = lerp(0.09, 0.05, smooth(0, 0.5, this.kneel)), E = bend(S, F, L1, span, pole, new Vector3(), give);
    const C = bend(E, F, L2, L3, fwd, new Vector3(), give);
    if (K > 0) {
      // the hoof stays where it stands and the leg pitches forward over it, until the knee strikes the ground ahead
      const k = smooth(0, 0.96, K), LF = len(J.fetF, J.hoofF), R0 = 0.5;
      const lean = (d: Vector3) => Math.atan2(d.dot(fwd), d.dot(UP)), aside = (d: Vector3) => d.dot(r) * (1 - k);
      const F0 = F.clone(), E0 = E.clone(), C0 = C.clone(), join = smooth(0, 0.16, K);
      const splay = -s * (l.heavy ? 1.3 : 0.6) * k; hoof.addScaledVector(r, -splay * 0.42); if (l.heavy) hoof.y += 0.5 * smooth(0.35, 1, k); // rolled over, it rests on its side
      const f0 = F0.clone().sub(l.foot), c0 = C.clone().sub(F), out = (from: Vector3, ang: number, side: number, L: number) => { const t = Math.sqrt(Math.max(0.01, L * L - side * side)); return from.clone().addScaledVector(UP, Math.cos(ang) * t).addScaledVector(fwd, Math.sin(ang) * t).addScaledVector(r, side); };
      F.copy(out(hoof, lerp(lean(f0), 1.27, k), aside(f0), LF));
      const g = out(F, 1.5, splay, L3), flat = Math.acos(clamp((height(g.x, g.z) + R0 - F.y) / L3, -0.35, 0.6));
      C.copy(out(F, lerp(lean(c0), flat, k), aside(c0) + splay, L3));
      // it never reaches farther than the shoulder lets it: then the whole shin is dragged back
      const dy = C.y - S.y, dx = p.subVectors(C, S).dot(r), most = Math.sqrt(Math.max(0.2, Math.pow((L1 + L2) * 0.965, 2) - dy * dy - dx * dx)), over = p.dot(fwd) - most, drag = 0.5 * (over + Math.sqrt(over * over + 0.03));
      for (const v of [C, F, hoof]) v.addScaledVector(fwd, -drag * smooth(0, 0.3, k));
      E.copy(bend(S, C, L1, L2, pole, new Vector3(), 0.05));
      // it leaves the standing pose, and comes back to it, without a click
      F.lerpVectors(F0, F, join); C.lerpVectors(C0, C, join); E.lerpVectors(E0, E, join);
    }
    this.lay(l, bn, ['hum', 'rad', 'can', 'hoofF'], [J.shoulder, J.elbow, J.carpus, J.fetF, J.hoofF], [S, E, C, F, hoof]);
    if (s > 0) segment(J.elbow, LOG.top, E, p.copy(LOG.top).applyMatrix4(this.bone('scapL')), r, this.bone('log'));
  }

  private hindleg(l: Leg, Sit: number, K: number) {
    const s = l.side, L = s > 0 ? 'L' : 'R', bn = (b: string) => (b + L) as BoneName;
    const fwd = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const H = mirror(J.hip, s).applyMatrix4(this.bone('pelvis'));
    const hoof = l.foot.clone(), F = this.fetlock(l, J.fetH, hoof, new Vector3());
    const L1 = len(J.hip, J.stifle), L2 = len(J.stifle, J.hock), L3 = len(J.hock, J.fetH);
    // the cannon leans over the hoof as the body passes; stifle and hock close together in the swing
    const rel = p.subVectors(F, H).dot(fwd) - (J.fetH.z - J.hip.z);
    const lift = this.ease(l, 'fold', l.swing < 0 ? 0 : Math.sin(Math.PI * Math.pow(l.swing, 0.85)) * smooth(0, 0.34, l.swing) * smooth(1, 0.8, l.swing));
    const near = l.side === this.lame, k = smooth(0, 1, Sit);
    const lean = Math.min(0.5, -0.1 - rel * 0.16 - lift * 0.42 - (0.3 * K + 0.22 * above(-this.heave) + 0.2 * this.inhale) * (1 - Sit)), stand = lean > -0.55 ? lean : -0.55 - 0.4 * Math.tanh((-0.55 - lean) / 0.4), C = new Vector3().copy(F).addScaledVector(UP, Math.cos(stand) * L3).addScaledVector(fwd, Math.sin(stand) * L3);
    // keep the hock within the thigh's reach
    const far = (L1 + L2) * 0.985, over = C.distanceTo(H) - far;
    if (over > 0) { const C2 = bend(H, F, far, L3, w.copy(fwd).negate().clone(), new Vector3()); C.lerp(C2, smooth(0, 0.9, over)); }
    const T = bend(H, C, L1, L2, fwd.clone().addScaledVector(r, s * 0.18), new Vector3());
    if (k > 0) {
      // on its haunches: the thigh swings up beside the belly, the hoof stays flat, and the hock folds down behind them
      const line = T.clone().sub(F).normalize(), back = C.clone().sub(F); back.addScaledVector(line, -back.dot(line)).normalize().lerp(fwd.clone().multiplyScalar(-0.6).addScaledVector(UP, -0.8).addScaledVector(r, s * 0.16), smooth(0, 0.4, k));
      const LF = len(J.fetH, J.hoofH), on = fwd.clone().applyAxisAngle(UP, s * (near ? 0.75 : 0.38) * k), side = new Vector3().crossVectors(UP, on), f0 = F.clone().sub(hoof);
      const a = lerp(Math.atan2(f0.dot(on), f0.dot(UP)), -1.0, k), b = f0.dot(side) * (1 - k), t = Math.sqrt(Math.max(0.01, LF * LF - b * b));
      F.copy(hoof).addScaledVector(UP, Math.cos(a) * t).addScaledVector(on, Math.sin(a) * t).addScaledVector(side, b);
      // the thigh is raised just far enough for the hock to rest on the ground
      const from = T.clone().sub(H).normalize(), to = new Vector3(), turn = new Quaternion(), low = 0.24 * smooth(0.4, 0.9, k), soon = Math.max(0, 0.97 - Sit), rest = 0.5 + Math.min(4, (9.5 * soon * soon) / (soon + 0.14)), early = smooth(0, 0.62, Sit);
      for (let n = 0, up = near ? 0.42 : 0.5; n < 6; n++) {
        to.copy(fwd).addScaledVector(UP, up).addScaledVector(r, s * (near ? 0.72 : 0.5)).normalize();
        turn.identity().slerp(new Quaternion().setFromUnitVectors(from, to), early);
        T.copy(H).addScaledVector(to.copy(from).applyQuaternion(turn), L1);
        bend(T, F, L2, L3, back, C);
        // the knee rides over the hoof, never through it: folded tighter than this, the hock would whip round
        const tight = 2.0 - T.distanceTo(F), room = 0.5 * (tight + Math.sqrt(tight * tight + 0.09));
        up = Math.min(0.9 + room * 0.5, up + (height(C.x, C.z) + rest - C.y) * low * Math.exp(-room * 3) + room * 0.45 * smooth(0, 0.6, k)); if (up < -0.1) up = -0.1 - 0.3 * Math.tanh((-0.1 - up) / 0.3);
      }
    }
    this.lay(l, bn, ['fem', 'tib', 'met', 'hoofH'], [J.hip, J.stifle, J.hock, J.fetH, J.hoofH], [H, T, C, F, hoof]);
    // folded up under its weight, the great muscle of the thigh spreads
    if (k > 0) this.bone(bn('fem')).multiply(spread(mirror(J.hip, s), mirror(J.stifle, s), 1 + 0.42 * k, M));
  }

  private lay(l: Leg, bn: (b: string) => BoneName, names: string[], rest: Vector3[], at: Vector3[]) {
    for (let i = 0; i < 4; i++) segment(mirror(rest[i], l.side), mirror(rest[i + 1], l.side), at[i], at[i + 1], r, this.bone(bn(names[i])));
    const tip = mirror(rest[4], l.side).applyMatrix4(this.bone(bn(names[3])));
    l.miss = l.swing < 0 && l.down <= 0 ? tip.distanceTo(l.foot) : 0;
    l.knot.copy(knotOf(l.front, l.side).at); l.knot.x *= l.side; l.knot.applyMatrix4(this.bone(bn(names[l.front ? 1 : 2])));
  }

  /** The root foot clutches as it lifts, spreads to land, and lies along the ground it takes hold of. */
  private toes(dt: number) {
    const l = this.legs[0], k = l.swing, tipped = l.down > 0 || (this.lame === 1 && this.kneel > 0) ? smooth(0.3, 0.8, this.kneel) : 0, want = tipped > 0 || k < 0 ? 0.6 * tipped : 0;
    const foot = this.bone('hoofFL');
    TOES.forEach((e, i) => {
      const d = q.subVectors(e.b, e.a).setY(0), reach = d.length(); d.divideScalar(reach);
      p.copy(e.b).applyMatrix4(foot);
      const lie = k < 0 && this.kneel < 0.05 ? clamp((height(p.x, p.z) + 0.03 - p.y) / reach, -0.25, 0.25) : 0;
      // the roots let go of the soil one after another, hang stiffly, and spread before they land
      const k2 = k - ((i * 2) % 5) * 0.035, hang = k < 0 || tipped > 0 ? 0 : (l.doing === 'stamp' ? 0.85 : 0.42) * smooth(0.02, 0.26, k2) * smooth(0.8, 0.52, k2) - 0.24 * smooth(0.6, 0.85, k);
      let turn = want * (0.85 + (i % 3) * 0.12) + hang * (0.75 + ((i * 3) % 5) * 0.14) - lie;
      if (tipped > 0) {
        // the foot lies on its side: a toe that would be driven into the soil is bent back by it instead
        const along = v.copy(d).transformDirection(foot).y, down = -UPF.setFromMatrixColumn(foot, 1).normalize().y, m = Math.hypot(along, down), best = Math.atan2(down, along);
        p.copy(e.a).applyMatrix4(foot);
        const c = clamp((height(p.x, p.z) + 0.8 - p.y) / (reach * m), -1, 1), free = Math.acos(c), off = ((((turn - best + 1.2) % 6.2832) + 6.2832) % 6.2832) - 1.2; // always the same way round, toward the sole
        turn = clamp(lerp(turn, turn + clamp(off, -free, free) - off, tipped), -2.1, 1.6);
      }
      // each toe is a stiff root of its own: it never snaps from one place to another
      if (dt) { const o = 10; this.clenchV[i] += ((turn - this.clench[i]) * o * o - 1.5 * o * this.clenchV[i]) * dt; this.clench[i] += this.clenchV[i] * dt; } else this.clench[i] = turn;
      turn = this.clench[i];
      Q.setFromAxisAngle(w.set(d.z, 0, -d.x), turn);
      this.bones[BONE_INDEX[('toe' + i) as BoneName]].multiplyMatrices(foot, about(e.a, Q, M));
    });
  }

  /** The crown is a tree on a moving hill: it trails the head, swings past it and settles. */
  private whip(dt: number) {
    const head = this.bone('head'), at = p.set(POLL.x - 0.3, POLL.y + 6, POLL.z - 1).applyMatrix4(head);
    if (!dt || this.crownAt.distanceTo(at) > 9) { this.crownAt.copy(at); this.crownWas.copy(at); this.crownV.set(0, 0, 0); this.lag3.set(0, 0, 0); return; }
    // carried along with most of the skull's own speed, so steady walking does not drag it back
    const carry = q.subVectors(at, this.crownWas).multiplyScalar(this.buckled ? 0.45 : 0.72); this.crownWas.copy(at); this.crownAt.add(carry);
    const o = 5.2, gust = Math.sin(this.time * 1.1) * 0.05 + Math.sin(this.time * 2.7) * 0.02 + this.call * (Math.sin(this.time * 31) * 0.05 + Math.sin(this.time * 9.5) * 0.16);
    // every footfall comes up through the neck a moment later, the root foot's most of all
    for (const o of this.blows) if (o.kind !== 'crash') this.crownV.y -= o.kind === 'root' ? 3.4 : 1.3;
    w.subVectors(at, this.crownAt);
    this.crownV.addScaledVector(w, o * o * dt).multiplyScalar(Math.exp(-2 * 0.26 * o * dt)); this.crownAt.addScaledVector(this.crownV, dt);
    this.lag3.subVectors(this.crownAt, at).addScaledVector(r, gust); { const l = this.lag3.length(); if (l > 0.001) this.lag3.multiplyScalar((2.3 * Math.tanh(l / 2.3)) / l); }
    M.copy(head).invert(); M.setPosition(0, 0, 0); this.lag3.applyMatrix4(M);
  }

  /** The tree on its back trails the back it stands on, takes every footfall, and leans out of the way when the head is thrown up. */
  private bough(dt: number) {
    const bone = this.bone('stump'), at = p.set(0.2, 18.5, -2).applyMatrix4(bone);
    if (!dt || this.treeAt.distanceTo(at) > 12) { this.treeAt.copy(at); this.treeWas.copy(at); this.treeV.set(0, 0, 0); this.lag4.set(0, 0, 0); return; }
    this.treeAt.addScaledVector(q.subVectors(at, this.treeWas), 0.6); this.treeWas.copy(at);
    this.lean = lerp(this.lean, Math.max(this.call, this.inhale * 0.3, smooth(0, 0.05, this.ouch) * smooth(0.95, 0.5, this.ouch) * 0.8), ease(4.5, dt));
    for (const o of this.blows) { this.treeV.addScaledVector(r, (o.at.x - this.pos.x) * r.x + (o.at.z - this.pos.z) * r.z > 0 ? 1.5 : -1.5); this.treeV.y -= o.kind === 'crash' ? 5 : o.kind === 'root' ? 2.2 : 1.1; }
    w.subVectors(at, this.treeAt).addScaledVector(f, -2.5 * this.lean).addScaledVector(r, -0.7 * this.lean);
    this.treeV.addScaledVector(w, 16 * dt).multiplyScalar(Math.exp(-1.7 * dt)); this.treeAt.addScaledVector(this.treeV, dt);
    this.lag4.subVectors(this.treeAt, at); { const l = this.lag4.length(); if (l > 0.001) this.lag4.multiplyScalar((3.2 * Math.tanh(l / 3.2)) / l); }
    M.copy(bone).invert(); M.setPosition(0, 0, 0); this.lag4.applyMatrix4(M);
  }

  /** Neck and chest are hung with heavy hair, which comes along late and swings on after they stop. */
  private swing(dt: number) {
    const bone = this.bone('neck1'), at = p.set(0, 8.4, 5.6).applyMatrix4(bone);
    if (!dt || this.maneAt.distanceTo(at) > 6) { this.maneAt.copy(at); this.maneWas.copy(at); this.maneV.set(0, 0, 0); this.mane.set(0, 0, 0); return; }
    const carry = q.subVectors(at, this.maneWas).multiplyScalar(0.62); this.maneWas.copy(at); this.maneAt.add(carry);
    const o = 5.8; w.subVectors(at, this.maneAt);
    this.maneV.addScaledVector(w, o * o * dt).multiplyScalar(Math.exp(-2 * 0.2 * o * dt)); this.maneAt.addScaledVector(this.maneV, dt);
    this.mane.subVectors(this.maneAt, at).multiplyScalar(1.5); this.mane.y *= 0.75; this.mane.clampLength(0, 1.15);
    M.copy(bone).invert(); M.setPosition(0, 0, 0); this.mane.applyMatrix4(M);
  }

  /** Where the gate stands: its foot on the back, itself strained halfway upright by the roots that hold it to the trunk. */
  readonly gate = new Matrix4();
  private hold() {
    const loin = this.bone('loin'), a = gateQ1.setFromRotationMatrix(M.extractRotation(loin)), b = gateQ2.setFromRotationMatrix(M.extractRotation(this.bone('stump'))); a.slerp(b, 0.62);
    q.set(0.2, 9.8, -2.2); p.copy(q).applyMatrix4(loin); this.gate.makeRotationFromQuaternion(a); w.copy(q).applyMatrix4(this.gate); this.gate.setPosition(p.x - w.x, p.y - w.y, p.z - w.z);
  }

  /** Carry every solid from its resting place on its bone. */
  private place() {
    this.hold();
    for (const o of this.parts) {
      if (o.s.tree === -300) { o.s.a.copy(o.a).applyMatrix4(this.gate); o.s.b.copy(o.b).applyMatrix4(this.gate); }
      else if (o.sways) { swung(o.a, this.lag4, o.s.a).applyMatrix4(this.bone(o.ba)); swung(o.b, this.lag4, o.s.b).applyMatrix4(this.bone(o.bb)); }
      else if (o.bends) { flex(o.a, this.lag3, o.s.a).applyMatrix4(this.bone(o.ba)); flex(o.b, this.lag3, o.s.b).applyMatrix4(this.bone(o.bb)); } else {
        o.s.a.copy(o.a).applyMatrix4(this.bone(o.ba));
        o.s.b.copy(o.b).applyMatrix4(this.bone(o.bb));
      }
      o.s.side.set(1, 0, 0).transformDirection(this.bone(o.ba));
    }
  }
}
