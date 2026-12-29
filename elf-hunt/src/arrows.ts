import * as THREE from 'three';
import { TUNE } from './bow';
import { Hit, Solid } from './solids';
import { World, height } from './world';
import type { Beast } from './beast';
import type { Range } from './range';

const hit: Hit = { t: 0, dist: 0, n: new THREE.Vector3(), c: new THREE.Vector3() };
const p = new THREE.Vector3(), dir = new THREE.Vector3(), side = new THREE.Vector3(), Zv = new THREE.Vector3(0, 0, 1);

interface Arrow {
  g: THREE.Group; trail: THREE.Mesh; pos: THREE.Vector3; vel: THREE.Vector3; flying: boolean; age: number; solid: Solid | null; at: THREE.Vector3; way: THREE.Vector3; rest: THREE.Quaternion;
  /** How hard it was shot: a snap is about a third, a full draw 1, a perfect release more. */
  force: number; perfect: boolean; air: boolean;
  /** It has glanced off stone and is only tumbling now. */
  spent: boolean; flown: number; stuck: number; lies: boolean;
}
export type Struck = { kind: 'wood' | 'ground' | 'hide' | 'lantern' | 'knot' | 'knee' | 'stone' | 'target'; at: THREE.Vector3; index: number; force: number; perfect: boolean; air: boolean; ring: number };

/** One arrow's worth of meshes: the point is at the origin and the shaft runs back along -z. */
export function arrowMesh() {
  // a real arrow's size, point at the origin and the nock 0.72 m behind it
  const shaft = new THREE.CylinderGeometry(0.011, 0.011, 0.72, 5).rotateX(Math.PI / 2).translate(0, 0, -0.36);
  const head = new THREE.ConeGeometry(0.024, 0.1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.05);
  const fl = new THREE.PlaneGeometry(0.085, 0.15).rotateX(Math.PI / 2).translate(0, 0, -0.62);
  const ms = new THREE.MeshLambertMaterial({ color: '#d8c18c', emissive: '#40351a' }), mh = new THREE.MeshLambertMaterial({ color: '#cfd6d2' }), mf = new THREE.MeshLambertMaterial({ color: '#d65a3a', side: THREE.DoubleSide, emissive: '#4a1509' });
  return () => { const g = new THREE.Group(); g.add(new THREE.Mesh(shaft, ms), new THREE.Mesh(head, mh), new THREE.Mesh(fl, mf), new THREE.Mesh(fl.clone().rotateZ(Math.PI / 2), mf)); return g; };
}

/**
 * The velocity that sends an arrow from `from` at the thing under the crosshair. Out to the
 * bow's zero distance it lands exactly there; farther off it gets the same lift and no more,
 * so it falls short and you aim higher. Nothing steers it once it has left.
 */
export function launch(from: THREE.Vector3, aim: THREE.Vector3, speed: number, out: THREE.Vector3) {
  out.subVectors(aim, from);
  const d = Math.max(0.01, out.length()), T = Math.min(d, TUNE.zero) / speed;
  out.multiplyScalar(speed / d);
  out.y += 0.5 * TUNE.drop * T;
  return out;
}

export class Arrows {
  private list: Arrow[] = [];
  private next = 0;
  private scene: THREE.Scene;
  range: Range | null = null;

  constructor(scene: THREE.Scene, readonly world: World, readonly beast: Beast) {
    this.scene = scene;
    const make = arrowMesh();
    const mt = new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
    const tg = new THREE.CylinderGeometry(0.022, 0.001, 1, 4).rotateX(Math.PI / 2).translate(0, 0, -0.5);
    for (let i = 0; i < 70; i++) {
      const g = make(), trail = new THREE.Mesh(tg, mt.clone());
      trail.visible = false; g.add(trail);
      g.visible = false; scene.add(g);
      this.list.push({ g, trail, pos: new THREE.Vector3(), vel: new THREE.Vector3(), flying: false, age: 0, solid: null, at: new THREE.Vector3(), way: new THREE.Vector3(), rest: new THREE.Quaternion(), force: 1, perfect: false, air: false, spent: false, flown: 0, stuck: 9, lies: false });
    }
  }

  /** Loose an arrow at `aim`, the point under the crosshair. */
  loose(from: THREE.Vector3, aim: THREE.Vector3, speed: number, force = 1, perfect = false, air = false) {
    const a = this.list[this.next++ % this.list.length];
    launch(from, aim, speed, a.vel);
    if (a.g.parent !== this.scene) this.scene.add(a.g);
    a.pos.copy(from); a.flying = true; a.age = 0; a.solid = null; a.g.visible = true;
    a.force = force; a.perfect = perfect; a.air = air; a.spent = false; a.flown = 0; a.stuck = 9; a.lies = false;
    a.g.scale.setScalar(1.25);
    const m = a.trail.material as THREE.MeshBasicMaterial;
    m.color.set(perfect ? '#fff6d0' : '#ffe9a8'); m.opacity = perfect ? 0.6 : 0.16 + 0.2 * Math.min(1, force);
    a.trail.scale.set(0.6 + 0.6 * Math.min(1.3, force), 0.6 + 0.6 * Math.min(1.3, force), 0.01);
    return a.vel;
  }

  /** First thing along a ray, for the crosshair. */
  probe(from: THREE.Vector3, d: THREE.Vector3, far: number, out: THREE.Vector3) {
    for (let s = 0.5; s < far;) {
      out.copy(from).addScaledVector(d, s);
      const near = this.nearest(out);
      if (near < 0.03) return out;
      s += Math.min(2.2, Math.max(0.06, near * 0.85));
    }
    return out.copy(from).addScaledVector(d, far);
  }
  private nearest(q: THREE.Vector3) {
    let m = (q.y - height(q.x, q.z)) * 0.55;
    for (const s of this.world.grid.near(q.x, q.z)) m = Math.min(m, s.closest(q, hit).dist);
    for (const s of this.world.movers) m = Math.min(m, s.closest(q, hit).dist);
    for (const l of this.world.lanterns) m = Math.min(m, q.distanceTo(l.p) - 0.5);
    if (this.range) m = Math.min(m, this.range.nearest(q));
    return m;
  }

  update(dt: number, struck: (s: Struck) => void) {
    for (const a of this.list) {
      if (!a.g.visible) continue;
      a.stuck += dt;
      if (a.flying) {
        a.age += dt;
        const v = a.vel.length(), n = Math.max(1, Math.ceil((v * dt) / 0.22)), h = dt / n;
        for (let k = 0; k < n && a.flying; k++) {
          a.vel.y -= TUNE.drop * h;
          a.pos.addScaledVector(a.vel, h);
          this.strike(a, struck);
        }
        a.flown += v * dt;
        if (a.age > 6) { a.flying = false; a.g.visible = false; }
        dir.copy(a.vel).normalize();
      } else if (a.solid) { a.solid.toWorld(a.at, a.pos); a.solid.dirToWorld(a.way, dir); }
      // the trail is drawn out behind a flying arrow and is gone a moment after it lands
      if (a.flying && !a.spent) { a.trail.visible = TUNE.trail > 0; a.trail.scale.z = Math.max(0.01, Math.min(TUNE.trail, a.flown) / 1.25); }
      else if (a.trail.visible) { a.trail.scale.z *= Math.exp(-dt * 22); if (a.trail.scale.z < 0.05) a.trail.visible = false; }
      if (!a.flying && !a.solid) {
        // lodged in something that does not move, or riding on a target: only the shiver is left to draw
        if (a.stuck < 0.6 && !a.lies) this.shiver(a);
        continue;
      }
      a.g.position.copy(a.pos);
      a.g.quaternion.setFromUnitVectors(Zv, dir.normalize());
      if (a.flying) {
        // it leaves the string bent and whipping, straightens within a few lengths, and spins all the way
        const w = a.spent ? a.age * 21 : Math.sin(a.age * 62) * 0.11 * Math.exp(-a.age * 9);
        if (a.spent) a.g.rotateX(w); else { a.g.rotateY(w); a.g.rotateZ(a.age * 34); }
      } else if (a.stuck < 0.6) this.shiver(a, true);
    }
  }
  /** A fresh arrow quivers where it stands. */
  private shiver(a: Arrow, placed = false) {
    const k = Math.sin(a.stuck * 78) * Math.exp(-a.stuck * 9) * 0.13 * Math.min(1.3, 0.4 + a.force);
    // from where it came to rest, in whatever it is fastened to
    if (!placed) a.g.quaternion.copy(a.rest);
    a.g.rotateX(k); a.g.rotateY(k * 0.6);
  }

  private strike(a: Arrow, struck: (s: Struck) => void) {
    const q = a.pos, out = (kind: Struck['kind'], at: THREE.Vector3, index = 0, ring = 1) => struck({ kind, at, index, force: a.force, perfect: a.perfect, air: a.air, ring });
    const stick = (s: Solid | null, deep = 0) => {
      a.flying = false; a.solid = s; a.stuck = 0;
      dir.copy(a.vel).normalize();
      // a harder shot drives in deeper
      q.addScaledVector(dir, deep * Math.min(1.3, a.force));
      a.g.position.copy(q); a.g.quaternion.setFromUnitVectors(Zv, dir); a.way.copy(dir); a.rest.copy(a.g.quaternion);
      if (s) { s.toLocal(q, a.at); s.dirToLocal(dir, a.way); }
      if (s && !s.moving) { a.solid = null; a.way.copy(dir); }
    };
    if (a.spent) {
      // a glanced arrow falls and lies where it drops
      if (q.y < height(q.x, q.z) + 0.03) { a.vel.y = 0; if (a.vel.lengthSq() < 0.01) a.vel.set(1, 0, 0); q.y = height(q.x, q.z) + 0.03; stick(null); a.lies = true; }
      return;
    }
    for (let i = 0; i < this.world.lanterns.length; i++) {
      const l = this.world.lanterns[i];
      if (!l.lit && q.distanceTo(l.p) < 0.62) { l.lit = true; a.flying = false; a.g.visible = false; out('lantern', l.p, i); return; }
    }
    if (this.range) {
      const t = this.range.strike(q, a.vel, a.force);
      if (t) { stick(null, 0.1); t.target.g.attach(a.g); a.rest.copy(a.g.quaternion); out('target', p.copy(q), t.target.index, t.ring); return; }
    }
    for (let i = 0; i < 4; i++) {
      const l = this.beast.legs[i];
      if (l.down <= 0 && q.distanceTo(l.knot) < 0.85) { stick(l.lower, 0.12); out(this.beast.strike(l, a.force) ? 'knee' : 'knot', p.copy(q), i); return; }
    }
    for (const s of this.world.movers) if (s.closest(q, hit).dist < 0) { stick(s, 0.1); out('hide', p.copy(q)); return; }
    for (const s of this.world.grid.near(q.x, q.z)) if (s.closest(q, hit).dist < 0.02) {
      if (s.kind === 'rock') {
        // stone turns an arrow: it springs off and tumbles away
        const along = a.vel.dot(hit.n);
        a.vel.addScaledVector(hit.n, -2 * along).multiplyScalar(0.16);
        a.vel.addScaledVector(side.set(Math.sin(a.age * 91), 0.4, Math.cos(a.age * 57)), 1.4);
        q.addScaledVector(hit.n, 0.06); a.spent = true; a.age = 0;
        out('stone', p.copy(q));
      } else { stick(s, 0.08); out('wood', p.copy(q)); }
      return;
    }
    if (q.y < height(q.x, q.z)) { stick(null); out('ground', p.copy(q)); }
  }
}
