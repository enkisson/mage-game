import { Vector3 } from 'three';
import { clamp, lerp } from './math';

export type Kind = 'trunk' | 'branch' | 'log' | 'rock' | 'beast' | 'antler';
export interface Hit { t: number; dist: number; n: Vector3; c: Vector3 }

const ab = new Vector3(), ax = new Vector3(), sd = new Vector3(), th = new Vector3(), rel = new Vector3();

/**
 * Everything you can stand on or climb is a tapered capsule: trunk, branch, boulder or a giant's leg.
 * One shape means one set of rules, and a moving monster works exactly like a tree that walks.
 */
export class Solid {
  readonly pa = new Vector3();
  readonly pb = new Vector3();
  readonly side = new Vector3(1, 0, 0);
  readonly pside = new Vector3(1, 0, 0);
  moving = false;
  /** Tree this belongs to, so a climber can find the branches on their own trunk. */
  tree = -1;
  /** A leg: climbed, never stood on. Holds the body it leads up to. */
  leads: Solid | null = null;

  constructor(readonly kind: Kind, readonly a: Vector3, readonly b: Vector3, readonly ra: number, readonly rb: number) {}

  get climbable() { return this.kind === 'trunk' || this.kind === 'beast'; }

  closest(p: Vector3, out: Hit): Hit {
    ab.subVectors(this.b, this.a);
    const t = clamp(rel.subVectors(p, this.a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1);
    out.t = t;
    out.c.copy(this.a).addScaledVector(ab, t);
    out.n.subVectors(p, out.c);
    const d = out.n.length();
    if (d > 1e-5) out.n.multiplyScalar(1 / d); else out.n.set(0, 1, 0);
    out.dist = d - lerp(this.ra, this.rb, t);
    return out;
  }

  /** Height of the walkable top above (x, z), or -Infinity. `slack` forgives near misses. */
  topAt(x: number, z: number, slack = 0): number {
    const dx = this.b.x - this.a.x, dy = this.b.y - this.a.y, dz = this.b.z - this.a.z;
    const h2 = dx * dx + dz * dz, len2 = h2 + dy * dy;
    if (h2 < len2 * 0.35) {
      const l = Math.hypot(x - this.b.x, z - this.b.z);
      return l > this.rb + slack ? -Infinity : this.b.y + Math.sqrt(Math.max(0, this.rb * this.rb - l * l));
    }
    const t = clamp(((x - this.a.x) * dx + (z - this.a.z) * dz) / h2, 0, 1);
    const l = Math.hypot(x - this.a.x - dx * t, z - this.a.z - dz * t);
    const r = lerp(this.ra, this.rb, t);
    if (l > r + slack) return -Infinity;
    return this.a.y + dy * t + Math.sqrt(Math.max(0, r * r - l * l)) * Math.sqrt(len2 / h2);
  }

  /** The standing point a fraction `t` along the top. */
  perch(t: number, out: Vector3) {
    out.lerpVectors(this.a, this.b, t);
    out.y = this.topAt(out.x, out.z);
    return out;
  }

  remember() {
    this.pa.copy(this.a); this.pb.copy(this.b); this.pside.copy(this.side);
  }

  /** Express a point relative to this solid, and back, so arrows and climbers ride along. */
  toLocal(p: Vector3, out: Vector3, prev = false) {
    const a = prev ? this.pa : this.a, b = prev ? this.pb : this.b, s = prev ? this.pside : this.side;
    this.frame(a, b, s);
    rel.subVectors(p, a);
    return out.set(rel.dot(ax) / a.distanceTo(b), rel.dot(sd), rel.dot(th));
  }
  toWorld(l: Vector3, out: Vector3) {
    const { x, y, z } = l;
    this.frame(this.a, this.b, this.side);
    return out.copy(this.a).addScaledVector(ax, x * this.a.distanceTo(this.b)).addScaledVector(sd, y).addScaledVector(th, z);
  }
  dirToLocal(d: Vector3, out: Vector3) {
    this.frame(this.a, this.b, this.side);
    return out.set(d.dot(ax), d.dot(sd), d.dot(th));
  }
  dirToWorld(l: Vector3, out: Vector3) {
    const { x, y, z } = l;
    this.frame(this.a, this.b, this.side);
    return out.set(0, 0, 0).addScaledVector(ax, x).addScaledVector(sd, y).addScaledVector(th, z);
  }
  private frame(a: Vector3, b: Vector3, s: Vector3) {
    ax.subVectors(b, a).normalize();
    sd.copy(s).addScaledVector(ax, -s.dot(ax)).normalize();
    th.crossVectors(ax, sd);
  }
}

const CELL = 8, REACH = 2.6;
/** Static solids bucketed by ground cell. One lookup finds everything within REACH metres. */
export class SolidGrid {
  readonly all: Solid[] = [];
  private cells = new Map<number, Solid[]>();
  private none: Solid[] = [];
  private key = (i: number, j: number) => (i + 500) * 1000 + j + 500;

  add(s: Solid) {
    this.all.push(s);
    const r = Math.max(s.ra, s.rb) + REACH;
    const x0 = Math.floor((Math.min(s.a.x, s.b.x) - r) / CELL), x1 = Math.floor((Math.max(s.a.x, s.b.x) + r) / CELL);
    const z0 = Math.floor((Math.min(s.a.z, s.b.z) - r) / CELL), z1 = Math.floor((Math.max(s.a.z, s.b.z) + r) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = this.key(i, j);
      const c = this.cells.get(k);
      if (c) c.push(s); else this.cells.set(k, [s]);
    }
    return s;
  }
  near(x: number, z: number) {
    return this.cells.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? this.none;
  }
}
