import { Vector3 } from 'three';
import { clamp, ease, smooth, toward } from './math';
import { Solid } from './solids';
import { height, trail, World } from './world';

const f = new Vector3(), r = new Vector3(), u = new Vector3(), p = new Vector3(), q = new Vector3();

interface Leg {
  hip: Vector3; foot: Vector3; from: Vector3; to: Vector3; knee: Vector3;
  phase: number; swing: number; upper: Solid; lower: Solid;
  hits: number; down: number; knot: Vector3;
}

/**
 * The Elderhorn, for now a gentle giant: it walks its round and can be ridden, climbed and
 * brought to its knees. Every part is a Solid the elf can hold, moved by the same skeleton
 * that will carry the real monster.
 */
export class Beast {
  readonly pos = new Vector3();
  yaw = 0;
  u: number;
  speed = 0;
  sink = 0;
  roll = 0;
  pitch = 0;
  alarm = 0;
  time = 0;
  legs: Leg[] = [];
  readonly spine: Solid; readonly rump: Solid; readonly neck: Solid; readonly head: Solid;
  readonly antlers: Solid[] = [];
  readonly solids: Solid[] = [];
  footfalls: Vector3[] = [];
  buckled = false;
  private gait = 0;

  constructor(world: World, u = 0.2) {
    this.u = u;
    trail(u, this.pos);
    trail(u + 0.002, q);
    this.yaw = Math.atan2(q.x - this.pos.x, q.z - this.pos.z);
    const make = (kind: 'beast' | 'antler', ra: number, rb: number) => {
      const s = new Solid(kind, new Vector3(), new Vector3(), ra, rb);
      s.moving = true;
      this.solids.push(s); world.movers.push(s);
      return s;
    };
    this.spine = make('beast', 2.0, 2.45);
    this.rump = make('beast', 1.75, 1.95);
    this.neck = make('beast', 1.65, 1.0);
    this.head = make('beast', 0.95, 0.5);
    for (const side of [1, -1]) for (let k = 0; k < 4; k++) {
      const a = make('antler', [0.36, 0.3, 0.24, 0.24][k], [0.3, 0.2, 0.12, 0.12][k]);
      a.tree = -2 - (side > 0 ? k : k + 10);
      this.antlers.push(a);
    }
    for (const [x, z, ph] of [[1.5, 3.1, 0], [-1.5, 3.1, 0.5], [1.4, -3.7, 0.75], [-1.4, -3.7, 0.25]]) {
      const leg: Leg = {
        hip: new Vector3(x, -0.5, z), foot: new Vector3(), from: new Vector3(), to: new Vector3(), knee: new Vector3(),
        phase: ph, swing: -1, upper: make('beast', 1.0, 0.62), lower: make('beast', 0.6, 0.5), hits: 0, down: 0, knot: new Vector3(),
      };
      this.world(q.set(x * 1.05, 0, z), leg.foot);
      leg.foot.y = height(leg.foot.x, leg.foot.z);
      this.legs.push(leg);
    }
    this.pose();
    for (const s of this.solids) s.remember();
  }

  /** Flat ground frame: where a point beside the beast lies, ignoring its tilt. */
  private world(l: Vector3, out: Vector3) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return out.set(this.pos.x + l.x * c + l.z * s, 0, this.pos.z - l.x * s + l.z * c);
  }

  /** An arrow in the knee: two bring the leg down. */
  strike(leg: Leg) {
    if (leg.down > 0) return false;
    leg.hits++;
    this.alarm = 6;
    if (leg.hits < 2) return false;
    leg.hits = 0; leg.down = 11;
    return true;
  }

  update(dt: number, ridden: boolean) {
    this.time += dt;
    this.footfalls.length = 0;
    for (const s of this.solids) s.remember();
    if (ridden) this.alarm = Math.max(this.alarm, 2);
    this.alarm = Math.max(0, this.alarm - dt);
    let worst: Leg | null = null;
    for (const l of this.legs) { l.down = Math.max(0, l.down - dt); if (l.down > 0 && (!worst || l.down > worst.down)) worst = l; }
    this.buckled = !!worst;
    this.speed = toward(this.speed, worst ? 0 : this.alarm > 0 ? 3.4 : 2.1, dt * (worst ? 4 : 0.9));
    const hurt = worst ? smooth(0, 1.6, worst.down) * smooth(11, 10, worst.down) : 0;
    this.sink += (hurt * 3 - this.sink) * ease(5, dt);
    this.roll += ((worst ? Math.sign(worst.hip.x) * -0.13 * hurt : Math.sin(this.gait * Math.PI * 2) * 0.03 + (ridden ? Math.sin(this.time * 2.1) * 0.045 : 0)) - this.roll) * ease(4, dt);
    this.pitch += ((worst ? Math.sign(worst.hip.z) * 0.13 * hurt : 0) - this.pitch) * ease(4, dt);

    // walk the round
    let step = this.speed * dt;
    trail(this.u, p);
    for (let k = 0; k < 8 && step > 0; k++) {
      const du = 0.0006;
      trail((this.u + du) % 1, q);
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      const take = Math.min(1, step / d);
      this.u = (this.u + du * take) % 1;
      step -= d * take;
      trail(this.u, p);
    }
    trail((this.u + 0.012) % 1, q);
    const want = Math.atan2(q.x - p.x, q.z - p.z);
    this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * ease(1.6, dt);
    this.pos.x = p.x; this.pos.z = p.z;

    const cycle = 2.4 / clamp(this.speed / 2.1, 0.5, 1.7);
    if (this.speed > 0.15) this.gait += dt / cycle;
    let ground = 0;
    for (const l of this.legs) {
      const ph = (this.gait + l.phase) % 1, SW = 0.26;
      this.world(q.set(l.hip.x * (l.down > 0 ? 1.5 : 1.05), 0, l.hip.z + (this.speed * cycle * (1 - SW)) / 2), p);
      p.y = height(p.x, p.z);
      if (ph < SW && this.speed > 0.15) {
        if (l.swing < 0) l.from.copy(l.foot);
        l.swing = ph / SW;
        const k = l.swing * l.swing * (3 - 2 * l.swing);
        l.foot.lerpVectors(l.from, p, k);
        l.foot.y += Math.sin(l.swing * Math.PI) * 1.1;
      } else if (l.swing >= 0) {
        l.swing = -1;
        l.foot.y = height(l.foot.x, l.foot.z);
        this.footfalls.push(l.foot.clone());
      }
      ground += (l.swing >= 0 ? height(l.foot.x, l.foot.z) : l.foot.y) / 4;
    }
    this.pos.y += (ground - this.pos.y) * ease(3, dt);
    this.pose();
  }

  /** Place every solid from the skeleton. */
  private pose() {
    f.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    // pitch, then roll
    f.y = -Math.sin(this.pitch); f.normalize();
    r.y = Math.sin(this.roll); r.normalize();
    u.crossVectors(f, r).normalize();
    r.crossVectors(u, f);
    const bob = Math.sin(this.gait * Math.PI * 4) * 0.12 + Math.sin(this.time * 1.3) * 0.05;
    const base = this.pos.y + 6.5 - this.sink + bob;
    const at = (x: number, y: number, z: number, out: Vector3) =>
      out.set(this.pos.x, base, this.pos.z).addScaledVector(r, x).addScaledVector(u, y).addScaledVector(f, z);
    const sway = Math.sin(this.gait * Math.PI * 2 + 0.6) * 0.35 + Math.sin(this.time * 0.5) * 0.5;
    const nod = Math.sin(this.gait * Math.PI * 4 + 1) * 0.25 - this.sink * 0.3;
    at(0, 0, -2.2, this.spine.a); at(0, 0.45, 2.7, this.spine.b);
    at(0, -0.25, -4.3, this.rump.a); at(0, -0.05, -2.4, this.rump.b);
    at(sway * 0.2, 0.7, 3.6, this.neck.a); at(sway * 0.8, 2.6 + nod, 7.0, this.neck.b);
    at(sway * 0.9, 2.7 + nod, 7.4, this.head.a); at(sway * 1.25, 1.6 + nod * 1.3, 9.7, this.head.b);
    const A: [number, number, number, number, number, number][] = [
      [0.5, 3.3, 7.3, 2.6, 5.0, 6.0], [2.6, 5.0, 6.0, 5.0, 7.0, 6.6], [2.6, 5.0, 6.0, 3.4, 7.6, 4.6], [1.7, 4.3, 6.5, 2.4, 5.6, 8.6],
    ];
    this.antlers.forEach((s, k) => {
      const side = k < 4 ? 1 : -1, c = A[k % 4];
      at(c[0] * side + sway, c[1] + nod, c[2], s.a); at(c[3] * side + sway, c[4] + nod, c[5], s.b);
    });
    for (const s of this.solids) s.side.copy(r);
    for (const l of this.legs) {
      const hip = at(l.hip.x, l.hip.y, l.hip.z, l.upper.a);
      q.copy(l.foot).setY(l.foot.y + 0.45);
      const L1 = 3.35, L2 = 3.35;
      p.subVectors(q, hip);
      const d = clamp(p.length(), 0.5, L1 + L2 - 0.02);
      p.normalize();
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      // front knees bend forward, hocks bend back; a failing leg folds outward
      const bend = new Vector3().copy(f).multiplyScalar(l.hip.z > 0 ? 1 : -1).addScaledVector(r, Math.sign(l.hip.x) * (l.down > 0 ? 0.9 : 0.12));
      bend.addScaledVector(p, -bend.dot(p)).normalize();
      l.knee.copy(hip).addScaledVector(p, a).addScaledVector(bend, h);
      l.upper.b.copy(l.knee);
      l.lower.a.copy(l.knee);
      l.lower.b.copy(hip).addScaledVector(p, d);
      l.knot.copy(l.knee).addScaledVector(r, Math.sign(l.hip.x) * 0.5);
    }
  }
}
