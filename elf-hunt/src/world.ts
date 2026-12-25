import { Vector3 } from 'three';
import { clamp, fbm, lerp, rng, smooth } from './math';
import { Solid, SolidGrid } from './solids';

export const WATER = -3.3;
export const EDGE = 128;
export const HIGH_ROCK = { x: -52, z: -46, r: 17, h: 23 };
export const START = { x: 4, z: 30 };

export interface Tree { x: number; z: number; y: number; h: number; r: number; trunk: Solid }
export interface Lantern { p: Vector3; lit: boolean }

/** Distance to the stream that winds across the forest. */
const streamDist = (x: number, z: number) => Math.abs(z - (Math.sin(x / 27) * 13 + Math.sin(x / 11) * 3 - 4));

const fords: number[] = [];

/** The land as it would be if nothing had ever walked on it. */
function wild(x: number, z: number) {
  let h = (fbm(x / 34 + 20, z / 34 + 20) - 0.5) * 17 + (fbm(x / 9, z / 9) - 0.5) * 1.4 + 1.2;
  h = Math.max(h, -2.4 + h * 0.12);
  h = lerp(-5, h, smooth(1.8, 9, streamDist(x, z)));
  // where the beast's trail crosses, the banks are worn down to a wide shallow ford
  for (let i = 0; i < fords.length; i += 2) {
    const d = Math.hypot(x - fords[i], z - fords[i + 1]);
    if (d < 26) h = lerp(clamp(h, WATER - 0.55, WATER + 0.9), h, smooth(6, 26, d));
  }
  // the high rock: sheer sides you cannot climb yet, so the way up is through the trees
  const dr = Math.hypot(x - HIGH_ROCK.x, z - HIGH_ROCK.z) + (fbm(x / 7, z / 7) - 0.5) * 7;
  return lerp(HIGH_ROCK.h + fbm(x / 6, z / 6) * 1.6, h, smooth(HIGH_ROCK.r - 2.5, HIGH_ROCK.r + 2.5, dr));
}

/** The beast's round: a wide wandering loop, kept clear of trees and well away from the high rock. */
function path(u: number, out: Vector3) {
  const a = u * Math.PI * 2, r = 63 + Math.sin(a * 3 + 0.6) * 11 + Math.sin(a * 2) * 5;
  const dx = Math.cos(a) * r + 14 - HIGH_ROCK.x, dz = Math.sin(a) * r + 6 - HIGH_ROCK.z, d = Math.hypot(dx, dz);
  const k = Math.max(16 - Math.abs(d - 31), 0) / 16, away = (Math.max(d, 31) + k * k * 4) / d;
  return out.set(HIGH_ROCK.x + dx * away, 0, HIGH_ROCK.z + dz * away);
}
export function trail(u: number, out: Vector3) {
  path(u, out);
  out.y = height(out.x, out.z);
  return out;
}

const STEPS = 240, CELL = 20, trailX: number[] = [], trailZ: number[] = [], trailY: number[] = [], near = new Map<number, number[]>();
const cell = (i: number, j: number) => (i + 64) * 256 + j + 64;
{
  const p = new Vector3();
  for (let i = 0; i < STEPS; i++) {
    path(i / STEPS, p); trailX.push(p.x); trailZ.push(p.z);
    const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = cell(cx + a, cz + b), l = near.get(k); if (l) l.push(i); else near.set(k, [i]); }
  }
  for (let i = 0, was = 0; i <= STEPS; i++) {
    const x = trailX[i % STEPS], z = trailZ[i % STEPS], side = z - (Math.sin(x / 27) * 13 + Math.sin(x / 11) * 3 - 4);
    if (was * side < 0) fords.push(x, z);
    was = side;
  }
  // centuries of the same walk have worn the way smooth: it cuts through the rises and is never steep
  const step = (i: number) => Math.hypot(trailX[(i + 1) % STEPS] - trailX[i % STEPS], trailZ[(i + 1) % STEPS] - trailZ[i % STEPS]), GRADE = 0.24;
  let y = trailX.map((x, i) => wild(x, trailZ[i]));
  for (let k = 0; k < STEPS * 2; k++) { const i = k % STEPS, j = (i + 1) % STEPS; y[j] = Math.min(y[j], y[i] + step(i) * GRADE); }
  for (let k = STEPS * 2; k > 0; k--) { const j = k % STEPS, i = (k - 1) % STEPS; y[i] = Math.min(y[i], y[j] + step(i) * GRADE); }
  for (let k = 0; k < 14; k++) y = y.map((v, i) => (y[(i + STEPS - 1) % STEPS] + v * 2 + y[(i + 1) % STEPS]) / 4);
  trailY.push(...y);
}
const at = { d: 1e9, y: 0 };
/** Nearest place on the trail, looked for no farther than 20 m away. */
function nearest(x: number, z: number) {
  at.d = 1e18;
  const list = near.get(cell(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (list) for (const i of list) {
    const j = (i + 1) % STEPS, ex = trailX[j] - trailX[i], ez = trailZ[j] - trailZ[i], t = clamp(((x - trailX[i]) * ex + (z - trailZ[i]) * ez) / (ex * ex + ez * ez), 0, 1);
    const d = (trailX[i] + ex * t - x) ** 2 + (trailZ[i] + ez * t - z) ** 2;
    if (d < at.d) { at.d = d; at.y = lerp(trailY[i], trailY[j], t); }
  }
  at.d = Math.sqrt(at.d);
  return at;
}
export const trailDist = (x: number, z: number) => nearest(x, z).d;

export function height(x: number, z: number) {
  const n = nearest(x, z);
  let h = n.d < 3 ? n.y : wild(x, z);
  if (n.d >= 3 && n.d < 16) h = lerp(n.y, h, smooth(3, 16, n.d));
  // the forest climbs into hills at the edge
  return h + smooth(EDGE - 18, EDGE + 30, Math.hypot(x, z)) * 46;
}
export function normalAt(x: number, z: number, out: Vector3) {
  const e = 0.35;
  return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
}

export class World {
  readonly grid = new SolidGrid();
  readonly trees: Tree[] = [];
  readonly branches: Solid[][] = [];
  readonly lanterns: Lantern[] = [];
  /** Moving solids, added by monsters. */
  readonly movers: Solid[] = [];

  constructor(seed = 11) {
    const r = rng(seed);
    this.plantTrees(r);
    this.growBranches(r);
    this.rockRoute();
    this.fallenWood(r);
    this.boulders(r);
    this.hangLanterns(r);
  }

  private plantTrees(r: () => number) {
    for (let i = 0; i < 6000 && this.trees.length < 105; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 116;
      let x = Math.cos(a) * d, z = Math.sin(a) * d;
      const rad = lerp(1.15, 2.15, r() ** 1.6);
      if (trailDist(x, z) < 9.5 + rad || streamDist(x, z) < 5) continue;
      if (Math.hypot(x - START.x, z - START.z) < 8) continue;
      if (Math.hypot(x - HIGH_ROCK.x, z - HIGH_ROCK.z) < HIGH_ROCK.r + 5.5) continue;
      if (this.trees.some((t) => Math.hypot(t.x - x, t.z - z) < 11.5 + rad * 1.5)) continue;
      // the giant carries a whole tree on its back: whatever stands close to its trail stands a step further off
      { const room = 11.2 + rad - trailDist(x, z); if (room > 0) { const gx = trailDist(x + 0.5, z) - trailDist(x - 0.5, z), gz = trailDist(x, z + 0.5) - trailDist(x, z - 0.5), m = Math.hypot(gx, gz) || 1; x += (gx / m) * room; z += (gz / m) * room; } }
      const y = height(x, z), h = lerp(34, 52, r());
      const trunk = new Solid('trunk', new Vector3(x, y - 1.5, z), new Vector3(x + (r() - 0.5) * 3, y + h, z + (r() - 0.5) * 3), rad, rad * 0.42);
      trunk.tree = this.trees.length;
      this.trees.push({ x, z, y, h, r: rad, trunk });
      this.branches.push([]);
      this.grid.add(trunk);
    }
  }

  private branch(i: number, dir: number, y: number, len: number, rise: number, thick: number) {
    const t = this.trees[i], k = clamp((y - t.trunk.a.y) / (t.trunk.b.y - t.trunk.a.y), 0, 1);
    const a = new Vector3().lerpVectors(t.trunk.a, t.trunk.b, k);
    const reach = lerp(t.trunk.ra, t.trunk.rb, k) + len;
    const b = new Vector3(a.x + Math.cos(dir) * reach, a.y + rise, a.z + Math.sin(dir) * reach);
    for (let s = 0.2; s <= 1; s += 0.2) {
      const x = lerp(a.x, b.x, s), z = lerp(a.z, b.z, s), yy = lerp(a.y, b.y, s);
      if (yy < height(x, z) + 2.5) return false;
      if (trailDist(x, z) < (yy > height(x, z) + 14.2 ? 10.6 : 7.2)) return false;
      if (this.trees.some((o, j) => j !== i && Math.hypot(o.x - x, o.z - z) < o.r + 0.8)) return false;
    }
    for (const o of this.branches[i]) {
      const od = Math.atan2(o.b.z - o.a.z, o.b.x - o.a.x);
      if (Math.abs(o.a.y - a.y) < 2.6 && Math.cos(od - dir) > 0.55) return false;
    }
    const s = new Solid('branch', a, b, thick, thick * 0.5);
    s.tree = i;
    this.branches[i].push(s);
    this.grid.add(s);
    return true;
  }

  private growBranches(r: () => number) {
    const T = this.trees;
    // branches of neighbouring trees reach for each other, which makes roads through the canopy
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
      const d = Math.hypot(T[i].x - T[j].x, T[i].z - T[j].z);
      if (d > 29) continue;
      const dir = Math.atan2(T[j].z - T[i].z, T[j].x - T[i].x);
      const base = (T[i].y + T[j].y) / 2;
      for (const lvl of [lerp(8, 12, r()), lerp(16, 24, r())]) {
        const gap = lerp(4, 6.5, r());
        const len = clamp((d - T[i].r - T[j].r - gap) / 2, 3.2, 10.5);
        this.branch(i, dir + (r() - 0.5) * 0.16, base + lvl + r() * 1.4, len, r() * 1.2, lerp(0.42, 0.6, r()));
        this.branch(j, dir + Math.PI + (r() - 0.5) * 0.16, base + lvl + r() * 1.4, len, r() * 1.2, lerp(0.42, 0.6, r()));
      }
    }
    const p = new Vector3();
    for (let i = 0; i < T.length; i++) {
      // boughs over the beast's trail, to drop from
      if (trailDist(T[i].x, T[i].z) < 17) {
        let best = 0, bd = 1e9;
        for (let u = 0; u < 1; u += 1 / 240) {
          trail(u, p);
          const d = Math.hypot(p.x - T[i].x, p.z - T[i].z);
          if (d < bd) { bd = d; best = Math.atan2(p.z - T[i].z, p.x - T[i].x); }
        }
        this.branch(i, best, T[i].y + 12.9, Math.max(3, bd - 7.4 - T[i].r), 0.4, 0.55);
      }
      for (let k = 0; k < 5; k++) this.branch(i, r() * 6.28, T[i].y + (k < 2 ? lerp(4.5, 7.5, r()) : lerp(10, 30, r())), lerp(4, 7.5, r()), r() * 1.6, lerp(0.36, 0.5, r()));
    }
  }

  /** Old roots hang over the rim of the high rock, each facing a bough you can leap from. */
  private rockRoute() {
    const { x: cx, z: cz, r: R, h } = HIGH_ROCK;
    this.trees.forEach((t, i) => {
      const dir = Math.atan2(cz - t.z, cx - t.x), d = Math.hypot(t.x - cx, t.z - cz), out = dir + Math.PI;
      if (d > R + 21) return;
      const tip = R + 4, len = d - t.r - tip - 4.5;
      const reach = Math.max(2.5, len);
      if (!this.branch(i, dir, h + 3.2, reach, 0.5, 0.5)) return;
      const at = (q: number) => new Vector3(cx + Math.cos(out) * q, 0, cz + Math.sin(out) * q);
      const a = at(R - 8), b = at(tip);
      a.y = height(a.x, a.z) + 0.05; b.y = a.y + 0.3;
      this.grid.add(new Solid('log', a, b, 0.5, 0.36));
    });
  }

  private open(x: number, z: number, m: number) {
    return !this.trees.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + m) && trailDist(x, z) > 5 &&
      Math.hypot(x - HIGH_ROCK.x, z - HIGH_ROCK.z) > HIGH_ROCK.r + 6 && Math.hypot(x, z) < EDGE - 20;
  }

  private fallenWood(r: () => number) {
    let logs = 0;
    for (let i = 0; i < 900 && logs < 24; i++) {
      const x = (r() - 0.5) * 200, z = (r() - 0.5) * 200, d = r() * 6.28, len = lerp(7, 13, r()), rad = lerp(0.45, 0.8, r());
      const x2 = x + Math.cos(d) * len, z2 = z + Math.sin(d) * len;
      if (!this.open(x, z, 2) || !this.open(x2, z2, 2) || !this.open((x + x2) / 2, (z + z2) / 2, 2)) continue;
      this.grid.add(new Solid('log', new Vector3(x, height(x, z) + rad * 0.6, z), new Vector3(x2, height(x2, z2) + rad * 0.55, z2), rad, rad * 0.8));
      logs++;
    }
    // trees that fell against their neighbours: running ramps up to the first boughs
    let ramps = 0;
    for (let i = 0; i < 1500 && ramps < 16; i++) {
      const t = this.trees[Math.floor(r() * this.trees.length)];
      const d = r() * 6.28, run = lerp(11, 15, r()), top = lerp(6.5, 9, r());
      const x = t.x + Math.cos(d) * run, z = t.z + Math.sin(d) * run;
      if (!this.open(x, z, 1.5) || !this.open((x + t.x * 0.6) / 1.6, (z + t.z * 0.6) / 1.6, 0.4)) continue;
      const s = new Solid('log', new Vector3(x, height(x, z) - 0.1, z), new Vector3(t.x + Math.cos(d) * t.r * 0.8, t.y + top, t.z + Math.sin(d) * t.r * 0.8), 0.62, 0.45);
      s.tree = t.trunk.tree;
      this.grid.add(s);
      ramps++;
    }
  }

  private boulders(r: () => number) {
    let n = 0;
    for (let i = 0; i < 900 && n < 46; i++) {
      const x = (r() - 0.5) * 210, z = (r() - 0.5) * 210, rad = lerp(0.8, 2.6, r() ** 2);
      if (!this.open(x, z, rad)) continue;
      const y = height(x, z) - rad * 0.35;
      this.grid.add(new Solid('rock', new Vector3(x, y - 0.02, z), new Vector3(x, y, z), rad, rad));
      n++;
    }
  }

  private hangLanterns(r: () => number) {
    const pool = this.branches.flat().filter((b) => b.b.y > height(b.b.x, b.b.z) + 7 && Math.hypot(b.b.x, b.b.z) < 80);
    while (this.lanterns.length < 12 && pool.length) {
      const b = pool.splice(Math.floor(r() * pool.length), 1)[0];
      const p = new Vector3().lerpVectors(b.a, b.b, 0.86);
      p.y -= 2.1;
      if (this.lanterns.every((l) => l.p.distanceTo(p) > 17)) this.lanterns.push({ p, lit: false });
    }
  }
}
