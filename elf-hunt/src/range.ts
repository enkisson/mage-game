import * as THREE from 'three';
import { TUNE } from './bow';
import { clamp } from './math';
import { Hit } from './solids';
import { START, WATER, World, height, trailDist } from './world';

const hit: Hit = { t: 0, dist: 0, n: new THREE.Vector3(), c: new THREE.Vector3() };
const p = new THREE.Vector3(), q = new THREE.Vector3(), CENTRE = new THREE.Vector3();
const BUTTS = [12, 20, 30, 45, 60, 80];

export interface Target {
  index: number; kind: 'butt' | 'swing' | 'runner';
  /** The part that rocks or swings: arrows that hit are fastened to it. */
  g: THREE.Group; root: THREE.Group;
  /** Middle of the face and the way it looks, in the world, kept up to date. */
  c: THREE.Vector3; n: THREE.Vector3; mid: THREE.Vector3;
  r: number; dist: number; hits: number;
  tilt: number; tiltV: number; twist: number; twistV: number; phase: number; rope: number;
  a: THREE.Vector3; b: THREE.Vector3;
}

/**
 * The practice ground: a shooting place with straw targets set out through the trees. Some
 * stand still at measured distances, some hang and swing from boughs, and one runs along a line.
 */
export class Range {
  readonly root = new THREE.Group();
  readonly targets: Target[] = [];
  /** Where to stand, and which way the targets lie. */
  readonly stand = new THREE.Vector3();
  yaw = 0;
  private time = 0;
  private straw = new THREE.MeshLambertMaterial({ color: '#b98f4e' });
  private wood = new THREE.MeshLambertMaterial({ color: '#6b4a2c' });
  private rings = [new THREE.MeshLambertMaterial({ color: '#efe6cf', emissive: '#3b372c' }), new THREE.MeshLambertMaterial({ color: '#c9532f', emissive: '#4a1509' }), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.25, 0.5), fog: false })];

  constructor(readonly world: World) {
    this.place();
    this.update(0);
  }

  /** Nothing between the eye and the point: no ground, trunk, bough or rock. */
  private clear(eye: THREE.Vector3, t: THREE.Vector3) {
    const d = eye.distanceTo(t);
    for (let s = 1; s < d - 0.5; s += 0.5) {
      p.lerpVectors(eye, t, s / d);
      if (p.y < height(p.x, p.z) + 0.3) return false;
      for (const o of this.world.grid.near(p.x, p.z)) if (o.closest(p, hit).dist < 0.45) return false;
    }
    return true;
  }
  private roomAt(t: THREE.Vector3, r: number) {
    for (const o of this.world.grid.near(t.x, t.z)) if (o.closest(t, hit).dist < r) return false;
    return true;
  }

  private place() {
    // the nearest spot to the start from which every distance can be seen down its own lane
    const spots: [number, number][] = [];
    for (let dx = -10; dx <= 10; dx += 2) for (let dz = -10; dz <= 10; dz += 2) spots.push([dx, dz]);
    spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    let best: { n: number; x: number; z: number; yaw: number; lanes: number[]; dists: number[] } | null = null;
    const eye = new THREE.Vector3(), t = new THREE.Vector3(), over = new THREE.Vector3();
    for (const [dx, dz] of spots) {
      const x = START.x + dx, z = START.z + dz, g = height(x, z);
      if (g < WATER + 0.5 || trailDist(x, z) < 12 || this.world.trees.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 3)) continue;
      eye.set(x, g + 1.6, z);
      const seen = new Map<number, boolean>();
      const lane = (d: number, k: number) => {
        const key = d * 100 + k; let ok = seen.get(key);
        if (ok === undefined) {
          const y = k * 0.1, tx = x + Math.sin(y) * d, tz = z + Math.cos(y) * d, tg = height(tx, tz);
          ok = !(tg < WATER + 0.3 || trailDist(tx, tz) < 9 || Math.hypot(tx, tz) > 112 || Math.abs(tg - g) > d * 0.07 + 1.2);
          // the nearer lanes never cross the Elderhorn's path; only the long shots may, and then it is sometimes in the way
          for (let m = 4; ok && d <= 45 && m < d; m += 4) ok = trailDist(x + Math.sin(y) * m, z + Math.cos(y) * m) > 8;
          if (ok) {
            // clear from the archer's eye and from the view over the shoulder, both straight at it and along the higher line a long shot is aimed on
            t.set(tx, tg + 1.5, tz); over.set(eye.x - Math.cos(y) * 0.6, eye.y, eye.z + Math.sin(y) * 0.6);
            const T = d / TUNE.heavySpeed, up = Math.max(0, 0.5 * TUNE.drop * T * (T - TUNE.zero / TUNE.heavySpeed));
            ok = this.roomAt(t, 1.3) && this.clear(eye, t) && this.clear(over, t);
            if (ok && up > 0.3) { t.y += up; ok = this.clear(eye, t) && this.clear(over, t); }
          }
          seen.set(key, ok);
        }
        return ok;
      };
      for (let c = 0; c < 63; c += 2) {
        // room behind the archer for the view: no rising bank, no trunk at their back
        over.set(x - Math.sin(c * 0.1) * 5.4, g + 2, z - Math.cos(c * 0.1) * 5.4);
        if (height(over.x, over.z) > g + 0.8 || !this.clear(eye, over)) continue;
        const lanes: number[] = [], dists: number[] = []; let n = 0;
        for (const d of BUTTS) {
          let got = NaN;
          // the longest shot may sit a little nearer or farther if that is where the trees open
          far: for (const dd of d < 80 ? [d] : [80, 76, 84, 72]) for (const off of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8]) {
            const k = (c + off + 63) % 63;
            if (lanes.some((o) => Math.abs(Math.atan2(Math.sin((o - k) * 0.1), Math.cos((o - k) * 0.1))) < 0.15)) continue;
            if (lane(dd, k)) { got = k; dists.push(dd); break far; }
          }
          if (isNaN(got)) dists.push(d);
          lanes.push(got); if (!isNaN(got)) n++;
        }
        if (!best || n > best.n) best = { n, x, z, yaw: c * 0.1, lanes, dists };
      }
      if (best && best.n === BUTTS.length) break;
    }
    if (!best) best = { n: 0, x: START.x, z: START.z, yaw: Math.PI * 0.94, lanes: [], dists: [] };
    this.stand.set(best.x, height(best.x, best.z), best.z); this.yaw = best.yaw;
    eye.copy(this.stand); eye.y += 1.6;
    const taken: number[] = [];
    best.lanes.forEach((k, i) => {
      if (isNaN(k)) return;
      const d = best!.dists[i], y = k * 0.1; taken.push(y);
      this.butt(this.stand.x + Math.sin(y) * d, this.stand.z + Math.cos(y) * d, y + Math.PI, d);
    });
    const off = (y: number) => Math.abs(Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)));
    // hanging targets: under boughs in front of the stand, at many heights
    const hung: { at: THREE.Vector3; d: number; y: number }[] = [];
    for (const b of this.world.branches.flat()) {
      const at = new THREE.Vector3().lerpVectors(b.a, b.b, 0.6); at.y -= 0.45;
      const d = Math.hypot(at.x - this.stand.x, at.z - this.stand.z), y = Math.atan2(at.x - this.stand.x, at.z - this.stand.z);
      if (d < 9 || d > 40 || off(y) > 1.25 || at.y - 3.2 < height(at.x, at.z) + 1.4) continue;
      if (this.world.lanterns.some((l) => l.p.distanceTo(at) < 6)) continue;
      t.copy(at); t.y -= 2.9;
      if (!this.roomAt(t, 1.2) || !this.clear(eye, t)) continue;
      hung.push({ at, d, y });
    }
    hung.sort((a, b) => a.d - b.d);
    const kept: typeof hung = [];
    for (const h of hung) {
      if (kept.length >= 4) break;
      if (kept.some((o) => o.at.distanceTo(h.at) < 7)) continue;
      kept.push(h); this.swing(h.at, h.y + Math.PI, h.d);
    }
    // the runner: a line strung between two posts, across the view
    find: for (const half of [6, 5, 4]) for (const d of [16, 20, 24, 18, 22, 26, 14, 28, 30]) each: for (let j = 0; j < 19; j++) {
      const o = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.14, y = this.yaw + o, cx = this.stand.x + Math.sin(y) * d, cz = this.stand.z + Math.cos(y) * d, tx = Math.cos(y), tz = -Math.sin(y);
      const ga = height(cx - tx * half, cz - tz * half), gb = height(cx + tx * half, cz + tz * half);
      if (Math.abs(ga - gb) > 1.4 || Math.min(ga, gb) < WATER + 0.4 || trailDist(cx, cz) < 10) continue;
      const top = Math.max(ga, gb) + 3.3;
      for (let s = -1; s <= 1; s += 0.25) {
        t.set(cx + tx * half * s, top - 1.25, cz + tz * half * s);
        if (t.y < height(t.x, t.z) + 1.2 || !this.roomAt(t, 1.1) || !this.clear(eye, t)) continue each;
        t.y = top; if (!this.roomAt(t, 0.6)) continue each;
      }
      if (taken.some((b, i) => Math.abs(BUTTS[i] - d) < 5 && Math.abs(Math.atan2(Math.sin(b - y), Math.cos(b - y))) < Math.atan(half / d) + 0.05)) continue;
      this.runner(new THREE.Vector3(cx - tx * half, top, cz - tz * half), new THREE.Vector3(cx + tx * half, top, cz + tz * half), y + Math.PI, d);
      break find;
    }
  }

  private stick(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material = this.wood) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 5), m);
    o.position.lerpVectors(a, b, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3().subVectors(b, a).normalize());
    o.castShadow = true; parent.add(o); return o;
  }
  /** A round straw face with three painted rings, looking down +z. */
  private face(parent: THREE.Object3D, r: number, y: number) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 22).rotateX(Math.PI / 2), this.straw);
    body.position.y = y; body.castShadow = true; parent.add(body);
    [1, 0.62, 0.26].forEach((k, i) => { const c = new THREE.Mesh(new THREE.CircleGeometry(r * k, 22), this.rings[i]); c.position.set(0, y, 0.092 + i * 0.003); parent.add(c); });
  }
  private add(kind: Target['kind'], root: THREE.Group, g: THREE.Group, mid: THREE.Vector3, r: number, dist: number, more: Partial<Target> = {}) {
    root.add(g); this.root.add(root);
    const t: Target = { index: this.targets.length, kind, g, root, c: new THREE.Vector3(), n: new THREE.Vector3(0, 0, 1), mid, r, dist, hits: 0, tilt: 0, tiltV: 0, twist: 0, twistV: 0, phase: this.targets.length * 1.7, rope: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), ...more };
    this.targets.push(t);
    return t;
  }

  private butt(x: number, z: number, facing: number, dist: number) {
    const root = new THREE.Group(), g = new THREE.Group(), r = clamp(0.5 + dist * 0.006, 0.55, 0.95), y = r + 0.85;
    root.position.set(x, height(x, z) - 0.05, z); root.rotation.y = facing;
    this.face(g, r, y);
    for (const [sx, sz] of [[-0.55, 0.25], [0.55, 0.25], [0, -0.85]]) this.stick(g, new THREE.Vector3(sx * 0.3, y + r * 0.5, -0.1), new THREE.Vector3(sx * r * 1.6, -0.2, sz), 0.035);
    this.add('butt', root, g, new THREE.Vector3(0, y, 0), r, dist);
  }
  private swing(at: THREE.Vector3, facing: number, dist: number) {
    const root = new THREE.Group(), g = new THREE.Group(), r = 0.45, rope = 2.4;
    root.position.copy(at); root.rotation.y = facing;
    this.stick(g, new THREE.Vector3(), new THREE.Vector3(0, -rope, 0), 0.012, this.straw);
    this.face(g, r, -rope - r);
    this.add('swing', root, g, new THREE.Vector3(0, -rope - r, 0), r, dist, { rope });
  }
  private runner(a: THREE.Vector3, b: THREE.Vector3, facing: number, dist: number) {
    const root = new THREE.Group(), g = new THREE.Group(), r = 0.5, rope = 0.7;
    root.rotation.y = facing;
    for (const e of [a, b]) this.stick(this.root, new THREE.Vector3(e.x, height(e.x, e.z) - 0.3, e.z), new THREE.Vector3(e.x, e.y + 0.15, e.z), 0.07);
    this.stick(this.root, a, b, 0.012, this.straw);
    this.stick(g, new THREE.Vector3(), new THREE.Vector3(0, -rope, 0), 0.012, this.straw);
    this.face(g, r, -rope - r);
    this.add('runner', root, g, new THREE.Vector3(0, -rope - r, 0), r, dist, { rope, a: a.clone(), b: b.clone() });
  }

  /** How many different targets have an arrow in them. */
  get struck() { return this.targets.filter((t) => t.hits > 0).length; }

  update(dt: number) {
    this.time += dt;
    for (const t of this.targets) {
      // a blow sets it rocking; it settles on its own
      const stiff = t.kind === 'butt' ? 60 : 9.8 / (t.rope + t.r), damp = t.kind === 'butt' ? 4.5 : 0.9;
      t.tiltV += (-stiff * t.tilt - damp * t.tiltV) * dt; t.tilt += t.tiltV * dt;
      t.twistV += (-7 * t.twist - 1.1 * t.twistV) * dt; t.twist += t.twistV * dt;
      let idle = 0;
      if (t.kind === 'swing') idle = Math.sin(this.time * Math.sqrt(9.8 / (t.rope + t.r)) + t.phase) * 0.3;
      if (t.kind === 'runner') {
        const span = t.a.distanceTo(t.b), u = 0.5 - 0.5 * Math.cos((this.time * Math.PI * 2 * 4.2) / (2 * span) + t.phase);
        t.root.position.lerpVectors(t.a, t.b, u);
        idle = Math.sin(this.time * 2.6) * 0.06;
      }
      // every target faces +z; a lean back is a turn about x the negative way
      t.g.rotation.set(t.kind === 'butt' ? -0.14 + t.tilt : 0, t.twist, t.kind === 'butt' ? 0 : idle, 'YZX');
      if (t.kind !== 'butt') t.g.rotation.x = t.tilt;
      t.root.updateMatrixWorld(true);
      t.c.copy(t.mid).applyMatrix4(t.g.matrixWorld);
      t.n.set(0, 0, 1).transformDirection(t.g.matrixWorld);
    }
  }

  /** Distance from a point to the nearest target face, for the crosshair. */
  nearest(at: THREE.Vector3) {
    let m = 99;
    for (const t of this.targets) {
      const d = p.subVectors(at, t.c).dot(t.n), side = Math.sqrt(Math.max(0, p.lengthSq() - d * d));
      m = Math.min(m, Math.hypot(Math.max(0, side - t.r), Math.max(0, Math.abs(d) - 0.09)));
    }
    return m;
  }

  /** An arrow at `at` moving with `vel`: the target it has struck, and how near the middle (0 centre, 1 rim). */
  strike(at: THREE.Vector3, vel: THREE.Vector3, force: number) {
    for (const t of this.targets) {
      const d = p.subVectors(at, t.c).dot(t.n);
      if (Math.abs(d) > 0.16) continue;
      q.copy(p).addScaledVector(t.n, -d);
      const side = q.length();
      if (side > t.r) continue;
      const push = Math.sign(vel.dot(t.n)) * Math.min(1.3, force);
      t.g.worldToLocal(CENTRE.copy(at)).sub(t.mid);
      if (t.kind === 'butt') t.tiltV += push * 1.7;
      else { t.tiltV += push * 2.4; t.twistV += -CENTRE.x / t.r * push * 5; }
      t.hits++;
      return { target: t, ring: side / t.r };
    }
    return null;
  }
}
