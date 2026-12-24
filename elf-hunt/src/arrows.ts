import * as THREE from 'three';
import { Hit, Solid } from './solids';
import { World, height } from './world';
import type { Beast } from './beast';

const DROP = 9;
const hit: Hit = { t: 0, dist: 0, n: new THREE.Vector3(), c: new THREE.Vector3() };
const p = new THREE.Vector3(), dir = new THREE.Vector3(), Zv = new THREE.Vector3(0, 0, 1);

interface Arrow { g: THREE.Group; trail: THREE.Mesh; pos: THREE.Vector3; vel: THREE.Vector3; flying: boolean; age: number; solid: Solid | null; at: THREE.Vector3; way: THREE.Vector3 }
export type Struck = { kind: 'wood' | 'ground' | 'hide' | 'lantern' | 'knot' | 'knee'; at: THREE.Vector3; index: number };

export class Arrows {
  private list: Arrow[] = [];
  private next = 0;

  constructor(scene: THREE.Scene, readonly world: World, readonly beast: Beast) {
    const shaft = new THREE.CylinderGeometry(0.016, 0.016, 0.95, 5).rotateX(Math.PI / 2).translate(0, 0, -0.42);
    const head = new THREE.ConeGeometry(0.035, 0.13, 5).rotateX(Math.PI / 2).translate(0, 0, 0.1);
    const fl = new THREE.PlaneGeometry(0.13, 0.2).rotateX(Math.PI / 2).translate(0, 0, -0.8);
    const ms = new THREE.MeshLambertMaterial({ color: '#d8c18c', emissive: '#40351a' }), mh = new THREE.MeshLambertMaterial({ color: '#cfd6d2' }), mf = new THREE.MeshLambertMaterial({ color: '#d65a3a', side: THREE.DoubleSide, emissive: '#4a1509' });
    const mt = new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
    const tg = new THREE.CylinderGeometry(0.02, 0.002, 1, 4).rotateX(Math.PI / 2).translate(0, 0, -0.5);
    for (let i = 0; i < 70; i++) {
      const g = new THREE.Group(), trail = new THREE.Mesh(tg, mt);
      g.add(new THREE.Mesh(shaft, ms), new THREE.Mesh(head, mh), new THREE.Mesh(fl, mf), new THREE.Mesh(fl.clone().rotateZ(Math.PI / 2), mf), trail);
      g.visible = false; scene.add(g);
      this.list.push({ g, trail, pos: new THREE.Vector3(), vel: new THREE.Vector3(), flying: false, age: 0, solid: null, at: new THREE.Vector3(), way: new THREE.Vector3() });
    }
  }

  /** Loose an arrow so that it passes through `aim`, up to the range the bow can manage. */
  loose(from: THREE.Vector3, aim: THREE.Vector3, power: number) {
    const a = this.list[this.next++ % this.list.length], speed = 26 + 42 * power;
    dir.subVectors(aim, from);
    const d = dir.length(), T = Math.min(d, 45) / speed;
    a.vel.copy(dir).multiplyScalar(speed / d);
    a.vel.y += 0.5 * DROP * T;
    a.pos.copy(from); a.flying = true; a.age = 0; a.solid = null; a.g.visible = true;
    a.g.scale.setScalar(1.25);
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
    return m;
  }

  update(dt: number, struck: (s: Struck) => void) {
    for (const a of this.list) {
      if (!a.g.visible) continue;
      if (a.flying) {
        a.age += dt;
        const n = Math.max(1, Math.ceil((a.vel.length() * dt) / 0.22)), h = dt / n;
        for (let k = 0; k < n && a.flying; k++) {
          a.vel.y -= DROP * h;
          a.pos.addScaledVector(a.vel, h);
          this.strike(a, struck);
        }
        if (a.age > 6) { a.flying = false; a.g.visible = false; }
        a.trail.visible = a.flying;
        a.trail.scale.z = Math.min(7, a.age * a.vel.length());
        dir.copy(a.vel).normalize();
      } else if (a.solid) { a.solid.toWorld(a.at, a.pos); a.solid.dirToWorld(a.way, dir); } else continue;
      a.g.position.copy(a.pos);
      a.g.quaternion.setFromUnitVectors(Zv, dir.normalize());
    }
  }

  private strike(a: Arrow, struck: (s: Struck) => void) {
    const q = a.pos, stick = (s: Solid | null) => {
      a.flying = false; a.trail.visible = false; a.solid = s;
      dir.copy(a.vel).normalize();
      a.g.position.copy(q); a.g.quaternion.setFromUnitVectors(Zv, dir);
      if (s) { s.toLocal(q, a.at); s.dirToLocal(dir, a.way); }
      if (s && !s.moving) a.solid = null;
    };
    for (let i = 0; i < this.world.lanterns.length; i++) {
      const l = this.world.lanterns[i];
      if (!l.lit && q.distanceTo(l.p) < 0.62) { l.lit = true; a.flying = false; a.g.visible = false; struck({ kind: 'lantern', at: l.p, index: i }); return; }
    }
    for (let i = 0; i < 4; i++) {
      const l = this.beast.legs[i];
      if (l.down <= 0 && q.distanceTo(l.knot) < 0.85) { stick(l.lower); struck({ kind: this.beast.strike(l) ? 'knee' : 'knot', at: p.copy(q), index: i }); return; }
    }
    for (const s of this.world.movers) if (s.closest(q, hit).dist < 0) { stick(s); struck({ kind: 'hide', at: p.copy(q), index: 0 }); return; }
    for (const s of this.world.grid.near(q.x, q.z)) if (s.closest(q, hit).dist < 0.02) { stick(s); struck({ kind: 'wood', at: p.copy(q), index: 0 }); return; }
    if (q.y < height(q.x, q.z)) { stick(null); struck({ kind: 'ground', at: p.copy(q), index: 0 }); }
  }
}
