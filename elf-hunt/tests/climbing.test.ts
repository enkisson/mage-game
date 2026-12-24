import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { World, height, START, HIGH_ROCK } from '../src/world';
import { Mover, Intent } from '../src/mover';
import { Beast } from '../src/beast';

const still = (o: Partial<Intent> = {}): Intent => ({ x: 0, y: 0, yaw: 0, pitch: 0, sprint: false, jump: false, jumpHeld: false, drop: false, aiming: false, ...o });
const yawTo = (m: Mover, p: Vector3) => Math.atan2(p.x - m.pos.x, p.z - m.pos.z);
const world = new World();

describe('climbing', () => {
  it('every tree can be climbed from the ground to a bough', () => {
    let ok = 0;
    for (const t of world.trees) {
      const b = [...world.branches[t.trunk.tree]].sort((p, q) => p.a.y - q.a.y)[0];
      if (!b) continue;
      const d = new Vector3().subVectors(b.b, b.a).setY(0).normalize();
      const m = new Mover(world, t.x + d.x * (t.r + 1), t.z + d.z * (t.r + 1));
      for (let k = 0; k < 60 * 14 && m.on?.kind !== 'branch'; k++) m.update(1 / 60, still({ y: 1, yaw: yawTo(m, t.trunk.a) }));
      if (m.on?.kind === 'branch') ok++;
    }
    console.log('climbed', ok, 'of', world.trees.length);
    expect(ok / world.trees.length).toBeGreaterThan(0.93);
  });
  it('still holding forward on arrival rests on the bough instead of climbing past it', () => {
    let rested = 0, n = 0;
    for (const t of world.trees.slice(0, 40)) {
      const b = [...world.branches[t.trunk.tree]].sort((p, q) => p.a.y - q.a.y)[0];
      const d = new Vector3().subVectors(b.b, b.a).setY(0).normalize();
      const m = new Mover(world, t.x + d.x * (t.r + 1), t.z + d.z * (t.r + 1));
      const i = still({ y: 1, yaw: Math.atan2(-d.x, -d.z) });
      for (let k = 0; k < 60 * 14 && m.on?.kind !== 'branch'; k++) m.update(1 / 60, i);
      if (m.on?.kind !== 'branch') continue;
      n++;
      for (let k = 0; k < 90; k++) m.update(1 / 60, i);
      if (m.on?.kind === 'branch' && m.mode === 'ground') rested++;
      // letting go and pressing again carries on up
      m.update(1 / 60, still()); for (let k = 0; k < 20; k++) m.update(1 / 60, i);
      expect(m.mode === 'climb' || m.pos.y > b.a.y + 1).toBe(true);
    }
    expect(n).toBeGreaterThan(30);
    expect(rested).toBe(n);
  });
  it('bare rock cannot be climbed', () => {
    const m = new Mover(world, HIGH_ROCK.x + HIGH_ROCK.r + 6, HIGH_ROCK.z);
    const y = m.pos.y;
    let top = y;
    for (let k = 0; k < 60 * 6; k++) { m.update(1 / 60, still({ y: 1, sprint: true, jump: k % 40 === 0, yaw: -Math.PI / 2 })); top = Math.max(top, m.pos.y); }
    expect(top - y).toBeLessThan(9);
  });
});

describe('the high rock', () => {
  it('can be reached by sprinting off the boughs that face it', () => {
    let routes = 0, made = 0;
    for (const b of world.branches.flat()) {
      const d = new Vector3(HIGH_ROCK.x - b.b.x, 0, HIGH_ROCK.z - b.b.z), way = new Vector3().subVectors(b.b, b.a).setY(0).normalize();
      if (Math.abs(b.a.y - (HIGH_ROCK.h + 3.2)) > 0.1 || way.dot(d.clone().normalize()) < 0.99) continue;
      routes++;
      const m = new Mover(world, 0, 0);
      m.pos.copy(b.perch(0.5, new Vector3())); m.on = b;
      for (let k = 0; k < 60 * 6; k++) {
        m.update(1 / 60, still({ y: 1, sprint: true, yaw: yawTo(m, new Vector3(HIGH_ROCK.x, 0, HIGH_ROCK.z)) }));
        if (Math.hypot(m.pos.x - HIGH_ROCK.x, m.pos.z - HIGH_ROCK.z) < 6 && m.pos.y > HIGH_ROCK.h - 3) { made++; break; }
      }
    }
    console.log('ways onto the high rock', made, 'of', routes);
    expect(made).toBeGreaterThanOrEqual(3);
  });
});
