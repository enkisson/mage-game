import { Vector3 } from 'three';
import { UP, clamp, ease, lerp, toward } from './math';
import { Hit, Solid } from './solids';
import { EDGE, World, height, normalAt } from './world';

export interface Intent {
  /** Stick: x right, y forward, each -1..1. */
  x: number; y: number;
  yaw: number; pitch: number;
  sprint: boolean; jump: boolean; jumpHeld: boolean; drop: boolean; aiming: boolean;
  /** How far a heavy draw has slowed the feet, 0 to 1. Left out, any aiming slows them fully. */
  heavy?: number; glide?: number;
}
export type Mode = 'ground' | 'air' | 'climb' | 'mantle';
export type MoveEvent = 'jump' | 'leap' | 'land' | 'hard' | 'climb' | 'hop' | 'vault' | 'mantle' | 'slip' | 'sheer';
export interface Leap { solid: Solid; t: number; grab: Vector3 | null; point: Vector3; time: number }

export const G = 22;
const RUN = 6.8, SPRINT = 11.5, RADIUS = 0.35, LEAP_H = 14.5, LEAP_V = 13;
const hit: Hit = { t: 0, dist: 0, n: new Vector3(), c: new Vector3() };
const v = new Vector3(), w = new Vector3(), q = new Vector3(), n = new Vector3(), up = new Vector3(), right = new Vector3(), loc = new Vector3();

/** The elf's body in the world. Pure logic, no rendering, so the tests can run it. */
export class Mover {
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  readonly look = new Vector3();
  /** Way the body faces, and the surface it clings to. */
  facing = 0;
  readonly surfN = new Vector3(0, 0, 1);
  mode: Mode = 'ground';
  on: Solid | null = null;
  target: Leap | null = null;
  guided: Leap | null = null;
  stamina = 1;
  stun = 0;
  roll = 0;
  events: MoveEvent[] = [];
  private coyote = 0;
  private cling = 0;
  private push = 0;
  private burst = 0;
  private hopT = 0;
  /** Set on arriving at a bough: the trunk is not climbed again until you let go or turn away. */
  private arrived = false;
  private from = new Vector3();
  private tween = 0;
  private mantleTo: { solid: Solid; t: number } | null = null;
  private sheerHint = 0;
  private perches: { s: Solid; t: number; p: Vector3 }[] = [];

  constructor(readonly world: World, x: number, z: number) {
    this.pos.set(x, height(x, z), z);
    for (const s of world.grid.all) {
      if (s.kind !== 'branch' && s.kind !== 'log') continue;
      for (const t of [0.3, 0.45, 0.6, 0.75, 0.9]) this.perches.push({ s, t, p: s.perch(t, new Vector3()) });
    }
  }

  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  /** Standing on something thin enough to need balance. */
  get beam() { return this.mode === 'ground' && !!this.on && this.isBeam(this.on); }
  private isBeam(s: Solid) {
    if (s.kind === 'antler' || s.kind === 'branch') return true;
    return s.kind === 'log' && this.pos.y - height(this.pos.x, this.pos.z) > 1.7;
  }

  update(dt: number, i: Intent) {
    this.events.length = 0;
    const steps = Math.max(1, Math.ceil(dt / (1 / 90)));
    const h = dt / steps;
    // giants have already moved this frame: ride along before doing anything else
    if (this.on?.moving && this.mode !== 'air') {
      const facing = q.set(Math.sin(this.facing), 0, Math.cos(this.facing)).clone();
      const a = this.on.pside.clone(), b = this.on.side;
      this.on.toWorld(this.on.toLocal(this.pos, loc, true), this.pos);
      const turn = Math.atan2(b.x, b.z) - Math.atan2(a.x, a.z);
      this.facing = Math.atan2(facing.x, facing.z) + turn;
      if (this.mode === 'mantle') this.from.add(v.subVectors(this.on.a, this.on.pa));
    }
    this.look.set(Math.sin(i.yaw) * Math.cos(i.pitch), Math.sin(i.pitch), Math.cos(i.yaw) * Math.cos(i.pitch));
    this.target = this.mode === 'air' || this.mode === 'mantle' ? null : this.findLeap(i);
    for (let k = 0; k < steps; k++) {
      this.step(h, k ? { ...i, jump: false, drop: false } : i);
    }
  }

  private wish(i: Intent, out: Vector3) {
    const m = Math.hypot(i.x, i.y), s = m > 1 ? 1 / m : 1, sy = Math.sin(i.yaw), cy = Math.cos(i.yaw);
    return out.set((sy * i.y - cy * i.x) * s, 0, (cy * i.y + sy * i.x) * s);
  }

  private step(dt: number, i: Intent) {
    this.cling -= dt;
    this.stun = Math.max(0, this.stun - dt);
    this.roll = Math.max(0, this.roll - dt);
    this.sheerHint -= dt;
    this.hopT -= dt;
    if (this.mode === 'ground') this.stamina = Math.min(1, this.stamina + dt * 0.55);
    if (this.mode === 'ground') this.ground(dt, i);
    else if (this.mode === 'air') this.air(dt, i);
    else if (this.mode === 'climb') this.climb(dt, i);
    else this.mantling(dt);
    // the forest's edge
    const d = Math.hypot(this.pos.x, this.pos.z);
    if (d > EDGE + 4) { this.pos.x *= (EDGE + 4) / d; this.pos.z *= (EDGE + 4) / d; }
  }

  // ---- on foot -------------------------------------------------------------------------------

  private ground(dt: number, i: Intent) {
    this.wish(i, w);
    if (this.stun > 0) w.multiplyScalar(0.15);
    if (w.lengthSq() < 0.02 || w.x * this.surfN.x + w.z * this.surfN.z > -0.2) this.arrived = false;
    if (i.jump && this.stun <= 0) return this.jump(i);
    const free = i.sprint ? SPRINT : RUN, top = lerp(free, Math.min(free, i.glide ?? 3.6), i.heavy ?? (i.aiming ? 1 : 0));
    const s = this.on;
    if (s && this.isBeam(s)) {
      if (this.runBeam(dt, i, s, top)) return;
    } else {
      const cur = Math.hypot(this.vel.x, this.vel.z), rate = w.lengthSq() > 0.01 ? (cur > top ? 22 : 48) : 40;
      v.set(w.x * top - this.vel.x, 0, w.z * top - this.vel.z);
      const d = v.length();
      if (d > 0) this.vel.addScaledVector(v, Math.min(1, (rate * dt) / d));
      this.vel.y = 0;
      const ox = this.pos.x, oz = this.pos.z;
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
      if (!s) this.slope(dt, ox, oz);
    }
    if (this.walls(dt, i)) return;
    this.turn(dt, w.lengthSq() > 0.02 ? Math.atan2(w.x, w.z) : null, i);

    const sup = this.support(this.pos.y + 0.8, this.pos.y - (this.on ? 0.9 : 0.75), this.on ? 0.05 : 0);
    if (sup.y === -Infinity) {
      this.on = null; this.mode = 'air'; this.coyote = 0.14;
      return;
    }
    this.on = sup.s;
    this.pos.y = lerp(this.pos.y, sup.y, sup.s?.moving ? 1 : ease(28, dt));
    if (this.pos.y < sup.y - 0.25) this.pos.y = sup.y - 0.25;
  }

  /** Branch running: the elf keeps to the middle and never slips off the side. */
  private runBeam(dt: number, i: Intent, s: Solid, top: number) {
    v.subVectors(s.b, s.a);
    const len2 = v.x * v.x + v.z * v.z, len = Math.sqrt(len2);
    const ax = v.x / len, az = v.z / len;
    let along = w.x * ax + w.z * az;
    if (Math.abs(along) < 0.3) along = 0;
    else along = Math.sign(along) * w.length();
    const speed = toward(this.vel.x * ax + this.vel.z * az, along * Math.min(top, 10.5), 55 * dt);
    this.vel.set(ax * speed, 0, az * speed);
    let d = (this.pos.x - s.a.x) * ax + (this.pos.z - s.a.z) * az;
    const lat = ease(14, dt);
    const cx = s.a.x + ax * d, cz = s.a.z + az * d;
    this.pos.x = lerp(this.pos.x, cx, lat) + ax * speed * dt;
    this.pos.z = lerp(this.pos.z, cz, lat) + az * speed * dt;
    d += speed * dt;
    const out = d > len - 0.25 ? 1 : d < 0.1 ? -1 : 0;
    if (out && speed * out > 0) {
      // a sprint off the end becomes a leap, so a run through the canopy never has to stop
      if (i.sprint && this.target && this.target.solid !== s) { this.startLeap(this.target); return true; }
      const ground = height(this.pos.x, this.pos.z);
      if (s.kind === 'log' && this.pos.y - ground < 2.4) return false;
      d = clamp(d, 0.1, len - 0.25);
      this.pos.x = s.a.x + ax * d; this.pos.z = s.a.z + az * d;
      this.vel.set(0, 0, 0);
    }
    return false;
  }

  /** Ground too steep to stand on is bare rock: it stops you and slides you back. */
  private slope(dt: number, ox: number, oz: number) {
    normalAt(this.pos.x, this.pos.z, n);
    if (n.y > 0.62) return;
    const h = Math.hypot(n.x, n.z) || 1, nx = n.x / h, nz = n.z / h;
    const into = this.vel.x * nx + this.vel.z * nz;
    if (into < 0) {
      this.vel.x -= nx * into; this.vel.z -= nz * into;
      this.pos.x = ox + this.vel.x * dt; this.pos.z = oz + this.vel.z * dt;
      if (this.sheerHint <= 0 && into < -2) { this.events.push('sheer'); this.sheerHint = 6; }
    }
    if (height(this.pos.x, this.pos.z) > this.pos.y + 0.5) { this.pos.x = ox; this.pos.z = oz; }
    this.pos.x += nx * 7 * dt; this.pos.z += nz * 7 * dt;
  }

  private turn(dt: number, to: number | null, i: Intent) {
    if (i.aiming) to = i.yaw;
    if (to === null) return;
    const d = Math.atan2(Math.sin(to - this.facing), Math.cos(to - this.facing));
    this.facing += d * ease(i.aiming ? 22 : 13, dt);
  }

  /** Highest thing to stand on between two heights. */
  private support(hi: number, lo: number, slack: number): { s: Solid | null; y: number } {
    let y = height(this.pos.x, this.pos.z), s: Solid | null = null;
    if (y > hi + 1 || y < lo) y = -Infinity;
    const look = (o: Solid) => {
      const t = o.topAt(this.pos.x, this.pos.z, o.kind === 'branch' || o.kind === 'antler' ? slack + 0.1 : slack);
      if (t <= hi && t >= lo && t > y) { y = t; s = o; }
    };
    for (const o of this.world.grid.near(this.pos.x, this.pos.z)) look(o);
    for (const o of this.world.movers) if (!o.leads) look(o);
    return { s, y };
  }

  /** Push out of trunks, rocks and giants. Returns true when it changed the mode. */
  private walls(dt: number, i: Intent) {
    let touching: Solid | null = null, deep = -0.25;
    const test = (o: Solid) => {
      if (o === this.on || o.kind === 'branch' || o.kind === 'antler') return;
      if (o.kind === 'log' && o.tree >= 0 && this.on?.kind === 'branch') return;
      for (const h of [0.45, 1.0, 1.5]) {
        o.closest(q.copy(this.pos).setY(this.pos.y + h), hit);
        if (hit.dist > RADIUS + 0.04 || hit.n.y > 0.72) continue;
        const l = Math.hypot(hit.n.x, hit.n.z);
        if (l < 0.05) continue;
        const nx = hit.n.x / l, nz = hit.n.z / l, pen = RADIUS - hit.dist;
        if (pen > 0) { this.pos.x += nx * pen; this.pos.z += nz * pen; }
        const into = this.vel.x * nx + this.vel.z * nz;
        const want = w.x * nx + w.z * nz;
        if (want < deep) { deep = want; touching = o; }
        if (into < 0 && this.mode === 'ground') { this.vel.x -= nx * into; this.vel.z -= nz * into; }
      }
    };
    for (const o of this.world.grid.near(this.pos.x, this.pos.z)) test(o);
    for (const o of this.world.movers) test(o);
    const t = touching as Solid | null;
    if (!t) { this.push = 0; return false; }
    if (this.mode === 'ground' && (t.kind === 'log' || t.kind === 'rock')) {
      const m = w.length() || 1;
      let rise = -Infinity;
      for (const f of [0.6, 1.1, 1.7]) rise = Math.max(rise, t.topAt(this.pos.x + (w.x / m) * f, this.pos.z + (w.z / m) * f) - this.pos.y);
      if (rise > 0.3 && rise < 3.4) {
        this.vel.set(w.x * Math.max(this.speed, 6), Math.sqrt(2 * G * (rise + 0.35)), w.z * Math.max(this.speed, 6));
        this.mode = 'air'; this.on = null; this.coyote = 0; this.cling = 0.2;
        this.events.push('vault');
        return true;
      }
    }
    if (this.arrived && this.mode === 'ground') return false;
    this.push += dt;
    if (t.climbable && this.cling <= 0 && this.stamina > 0.08 && !i.aiming && (i.sprint || i.jumpHeld || this.push > 0.08 || this.mode === 'air')) {
      this.grab(t, this.mode === 'air' ? clamp(this.vel.y * 0.5, 0, 5) : i.sprint ? 8 : 3.5);
      return true;
    }
    return false;
  }

  // ---- in the air ----------------------------------------------------------------------------

  private jump(i: Intent) {
    if (this.target) return this.startLeap(this.target);
    this.wish(i, w);
    const s = Math.max(this.speed, w.lengthSq() > 0.02 ? RUN : 0);
    this.vel.set(w.x * s, 9.2, w.z * s);
    this.mode = 'air'; this.on = null; this.coyote = 0; this.cling = 0.15;
    this.events.push('jump');
  }

  private startLeap(l: Leap) {
    this.guided = { ...l, point: l.point.clone() };
    this.mode = 'air'; this.on = null; this.coyote = 0; this.cling = 0;
    this.facing = Math.atan2(l.point.x - this.pos.x, l.point.z - this.pos.z);
    this.events.push('leap');
  }

  private air(dt: number, i: Intent) {
    if (this.guided) return this.fly(dt, i);
    this.wish(i, w);
    this.coyote -= dt;
    if (i.jump && this.coyote > 0) return this.jump(i);
    this.vel.y = Math.max(-42, this.vel.y - G * dt);
    const sp = Math.max(this.speed, RUN);
    this.vel.x += w.x * 20 * dt; this.vel.z += w.z * 20 * dt;
    const now = this.speed;
    if (now > sp) { this.vel.x *= sp / now; this.vel.z *= sp / now; }
    const was = this.pos.y, ox = this.pos.x, oz = this.pos.z;
    this.pos.addScaledVector(this.vel, dt);
    this.turn(dt, this.speed > 1 ? Math.atan2(this.vel.x, this.vel.z) : null, i);
    // giants are always caught hold of; trees only when you reach for them
    if (this.cling <= 0 && this.stamina > 0.08 && !i.aiming) {
      for (const o of this.world.movers) {
        if (!o.climbable) continue;
        o.closest(q.copy(this.pos).setY(this.pos.y + 1), hit);
        if (hit.dist < 0.55 && hit.n.y < 0.72) return this.grab(o, 0);
      }
    }
    if (this.walls(dt, i)) return;
    const gy = height(this.pos.x, this.pos.z);
    if (gy > this.pos.y && normalAt(this.pos.x, this.pos.z, n).y < 0.62) {
      const h = Math.hypot(n.x, n.z) || 1;
      const into = (this.vel.x * n.x + this.vel.z * n.z) / h;
      if (into < 0) { this.vel.x -= (n.x / h) * into; this.vel.z -= (n.z / h) * into; }
      if (gy > this.pos.y + 0.3) { this.pos.x = ox; this.pos.z = oz; }
      this.pos.x += (n.x / h) * 0.12; this.pos.z += (n.z / h) * 0.12;
      if (this.sheerHint <= 0) { this.events.push('sheer'); this.sheerHint = 6; }
      if (gy - this.pos.y < 1.2) return;
    }
    if (this.vel.y <= 0) {
      const sup = this.support(was + 0.35, this.pos.y - 0.02, 0.4);
      if (sup.y !== -Infinity) this.land(sup.s, sup.y);
      else if (this.pos.y < gy) this.land(null, gy);
    } else if (this.pos.y < gy) this.pos.y = gy;
  }

  /** A guided leap is solved again every step, so it still lands on something that is moving. */
  private fly(dt: number, i: Intent) {
    const g = this.guided!;
    if (i.drop) { this.guided = null; this.cling = 0.5; return; }
    this.leapPoint(g);
    g.time -= dt;
    if (g.time <= 0.02) {
      this.guided = null;
      if (g.grab) { this.pos.copy(g.point); this.grab(g.solid, 2.5); return; }
      this.pos.copy(g.point);
      this.land(g.solid, g.point.y);
      return;
    }
    const T = g.time + dt;
    this.vel.set((g.point.x - this.pos.x) / T, (g.point.y - this.pos.y) / T + 0.5 * G * T, (g.point.z - this.pos.z) / T);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    this.pos.y += this.vel.y * dt - 0.5 * G * dt * dt;
    this.vel.y -= G * dt;
    this.turn(dt, Math.atan2(this.vel.x, this.vel.z), i);
  }

  private land(s: Solid | null, y: number) {
    const fall = -this.vel.y;
    this.pos.y = y;
    this.on = s; this.mode = 'ground'; this.vel.y = 0;
    if (fall > 25) { this.stun = 0.8; this.vel.multiplyScalar(0.2); this.events.push('hard'); }
    else {
      if (fall > 13 && this.speed > 3) this.roll = 0.45;
      this.events.push('land');
    }
  }

  // ---- choosing where to leap ----------------------------------------------------------------

  private leapPoint(l: Leap) {
    if (l.grab) l.solid.toWorld(l.grab, l.point); else l.solid.perch(l.t, l.point);
    return l.point;
  }

  /** The best thing to leap to in the direction the player means to go. */
  private findLeap(i: Intent): Leap | null {
    if (i.aiming && this.mode !== 'climb') return null;
    this.wish(i, w);
    const climbing = this.mode === 'climb';
    if (climbing) {
      if (this.look.x * this.surfN.x + this.look.z * this.surfN.z < 0.15) return null;
      w.set(this.look.x, 0, this.look.z);
    } else if (w.lengthSq() < 0.05) w.set(this.look.x, 0, this.look.z);
    w.normalize();
    const pitch = i.pitch + 0.16;
    const found: { s: Solid; t: number; grab: boolean; score: number; p: Vector3 }[] = [];
    const consider = (s: Solid, t: number, p: Vector3, bias: number, grab = false) => {
      const dx = p.x - this.pos.x, dy = p.y - this.pos.y, dz = p.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 2.4 || d > 17 || dy > 3.7 || dy < -15) return;
      const turn = Math.acos(clamp((dx * w.x + dz * w.z) / d, -1, 1));
      if (turn > 0.5) return;
      if (!this.on && !climbing && dy < 1.2) return;
      const score = turn * 1.5 + Math.abs(Math.atan2(dy, d) - pitch) * 0.7 + Math.abs(d - 7.5) * 0.02 + bias;
      if (found.length < 6 || score < found[found.length - 1].score) {
        found.push({ s, t, grab, score, p: p.clone() });
        found.sort((a, b) => a.score - b.score);
        if (found.length > 6) found.pop();
      }
    };
    for (const c of this.perches) {
      if (c.s === this.on || Math.abs(c.p.x - this.pos.x) > 17 || Math.abs(c.p.z - this.pos.z) > 17) continue;
      consider(c.s, c.t, c.p, 0);
    }
    for (const s of this.world.movers) {
      if (s === this.on || s.leads) continue;
      v.subVectors(s.b, s.a);
      if (Math.abs(v.y) > v.length() * 0.75) continue;
      for (const t of [0.2, 0.5, 0.8]) consider(s, t, s.perch(t, q), -0.25);
    }
    if (this.on || climbing) for (const tr of this.world.trees) {
      const s = tr.trunk;
      if (s === this.on || Math.hypot(tr.x - this.pos.x, tr.z - this.pos.z) > 15) continue;
      const y = this.pos.y + 1 + clamp(pitch * 8, -4, 2.2);
      if (y > s.b.y - 4 || y < tr.y + 2) continue;
      s.closest(q.set(this.pos.x, y, this.pos.z), hit);
      q.copy(hit.c).addScaledVector(hit.n, y ? lerp(s.ra, s.rb, hit.t) + 0.42 : 0);
      q.y -= 1;
      consider(s, 0, q, 0.32, true);
    }
    for (const f of found) {
      const T = this.solve(f.p);
      if (T < 0 || this.blocked(f.p, T, f.s)) continue;
      const l: Leap = { solid: f.s, t: f.t, grab: f.grab ? f.s.toLocal(f.p, new Vector3()) : null, point: f.p, time: T };
      if (f.s.moving) this.lead(l);
      return l;
    }
    return null;
  }
  private lead(l: Leap) {
    const T = this.solve(l.point);
    if (T > 0) l.time = T;
  }

  /** Shortest flight the elf can make to a point, or -1 if it is out of reach. */
  private solve(p: Vector3) {
    const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z), dy = p.y - this.pos.y;
    for (let T = 0.38; T < 1.6; T += 0.04) {
      const vy = (dy + 0.5 * G * T * T) / T;
      if (d / T <= LEAP_H && vy <= LEAP_V && vy >= (dy < -4 ? 1.5 : 4)) return T;
    }
    return -1;
  }

  private blocked(p: Vector3, T: number, goal: Solid) {
    const vx = (p.x - this.pos.x) / T, vz = (p.z - this.pos.z) / T, vy = (p.y - this.pos.y + 0.5 * G * T * T) / T;
    for (let k = 2; k < 12; k++) {
      const t = (k / 12) * T;
      v.set(this.pos.x + vx * t, this.pos.y + 1 + vy * t - 0.5 * G * t * t, this.pos.z + vz * t);
      if (height(v.x, v.z) > v.y - 0.8) return true;
      for (const o of this.world.grid.near(v.x, v.z)) {
        if (o === goal || o === this.on || o.kind !== 'trunk') continue;
        if (o.closest(v, hit).dist < 0.4) return true;
      }
    }
    return false;
  }

  // ---- climbing ------------------------------------------------------------------------------

  private grab(s: Solid, burst: number) {
    this.mode = 'climb'; this.on = s; this.burst = burst; this.guided = null;
    s.closest(q.copy(this.pos).setY(this.pos.y + 1), hit);
    this.surfN.copy(hit.n);
    this.vel.set(0, 0, 0);
    this.push = 0;
    this.events.push('climb');
  }

  private climb(dt: number, i: Intent) {
    let s = this.on!;
    const chest = q.copy(this.pos).setY(this.pos.y + 1).clone();
    // a giant's body is many solids: always hold the nearest
    if (s.kind === 'beast') {
      let best = 1e9;
      for (const o of this.world.movers) {
        if (!o.climbable) continue;
        const d = o.closest(chest, hit).dist;
        if (d < best) { best = d; s = o; }
      }
      this.on = s;
    }
    s.closest(chest, hit);
    n.copy(hit.n);
    this.surfN.lerp(n, ease(16, dt)).normalize();
    up.copy(UP);
    // on a leg, up means along it toward the body, so a bent hock is climbed over and not circled
    if (s.leads) { v.lerpVectors(s.leads.a, s.leads.b, 0.5).sub(chest).normalize(); up.addScaledVector(v, 0.9); }
    up.addScaledVector(n, -up.dot(n));
    if (up.lengthSq() < 0.02) up.set(n.z, 0, -n.x).setY(0.2);
    up.normalize();
    right.crossVectors(up, n);
    this.facing = Math.atan2(-this.surfN.x, -this.surfN.z);

    if (i.drop) return this.letGo(2);
    if (i.jump) {
      if (this.look.x * n.x + this.look.z * n.z > 0.15) {
        if (this.target) return this.startLeap(this.target);
        this.vel.set(n.x * 4 + this.look.x * 5, 8.5, n.z * 4 + this.look.z * 5);
        this.mode = 'air'; this.on = null; this.cling = 0.35; this.events.push('jump');
        return;
      }
      if (this.stamina > 0.12) { this.burst = 9.5; this.stamina -= 0.1; this.hopT = 0.3; this.events.push('hop'); }
    }
    // sideways follows the camera, whichever way round you are looking
    const camRight = -Math.cos(i.yaw) * right.x + Math.sin(i.yaw) * right.z;
    const flip = camRight < -0.2 ? -1 : 1;
    const m = Math.max(1, Math.hypot(i.x, i.y)), ix = (i.x / m) * flip, iy = i.y / m;
    const moving = Math.hypot(ix, iy);
    this.stamina -= dt * (s.kind === 'beast' ? 0.03 : 0.022) * (1 + moving * (i.sprint ? 1.6 : 0.7));
    const tired = this.stamina <= 0;
    if (tired) { this.stamina = 0; if (this.hopT < -1.5) { this.events.push('slip'); this.hopT = 0; } }
    const rise = tired ? -3.5 : iy * (iy > 0 ? (i.sprint ? 6 : 4) : 5.5);
    this.burst = Math.max(0, this.burst - 20 * dt);
    this.vel.copy(up).multiplyScalar(rise + this.burst).addScaledVector(right, ix * 3.6);
    chest.addScaledVector(this.vel, dt);
    s.closest(chest, hit);
    const r = lerp(s.ra, s.rb, hit.t);
    chest.copy(hit.c).addScaledVector(hit.n, r + 0.42);
    this.pos.copy(chest).setY(chest.y - 1);

    const gy = height(this.pos.x, this.pos.z);
    if (this.pos.y < gy + 0.03) {
      this.pos.y = gy;
      if (rise < 0) { this.mode = 'ground'; this.on = null; this.cling = 0.3; this.vel.set(0, 0, 0); return; }
    }
    if (hit.n.y > 0.7 && !s.leads) {
      const y = s.topAt(this.pos.x, this.pos.z, 0.5);
      if (y > -Infinity) { this.beginMantle(s, -1, y); return; }
    }
    if (rise + this.burst > 0.5) this.reachBranch(s);
  }

  private letGo(out: number) {
    this.vel.copy(this.surfN).multiplyScalar(out);
    this.mode = 'air'; this.on = null; this.cling = 0.6; this.coyote = 0;
  }

  /** Climbing up to a bough swings you onto it. */
  private reachBranch(s: Solid) {
    const list = s.kind === 'trunk' ? this.world.branches[s.tree] : null;
    if (!list) return;
    for (const b of list) {
      const dx = b.b.x - b.a.x, dz = b.b.z - b.a.z, l = Math.hypot(dx, dz);
      if ((dx * this.surfN.x + dz * this.surfN.z) / l < 0.72) continue;
      s.closest(b.a, hit);
      const t = clamp((lerp(s.ra, s.rb, hit.t) + 0.9) / l, 0, 0.8);
      const y = b.perch(t, v).y - this.pos.y;
      if (y > 0.2 && y < 2.2) return this.beginMantle(b, t, 0);
    }
  }

  private beginMantle(s: Solid, t: number, y: number) {
    this.from.copy(this.pos);
    if (t < 0) {
      // over the top of the thing being climbed: step in toward its middle
      s.closest(q.copy(this.pos).setY(y), hit);
      v.set(lerp(this.pos.x, hit.c.x, 0.35), 0, lerp(this.pos.z, hit.c.z, 0.35));
      const a = s.b.x - s.a.x, c = s.b.z - s.a.z, l2 = a * a + c * c;
      t = l2 < 0.5 ? 1 : clamp(((v.x - s.a.x) * a + (v.z - s.a.z) * c) / l2, 0, 1);
    }
    this.mantleTo = { solid: s, t };
    this.on = s; this.tween = 0; this.mode = 'mantle'; this.vel.set(0, 0, 0);
    this.events.push('mantle');
  }

  private mantling(dt: number) {
    const m = this.mantleTo!;
    this.tween = Math.min(1, this.tween + dt / 0.3);
    const k = this.tween, to = m.solid.perch(m.t, v);
    this.pos.lerpVectors(this.from, to, k * k * (3 - 2 * k));
    this.pos.y = lerp(this.from.y, to.y, 1 - (1 - k) ** 3);
    if (k >= 1) { this.mode = 'ground'; this.on = m.solid; this.cling = 0.25; this.arrived = m.solid.kind === 'branch'; }
  }
}
