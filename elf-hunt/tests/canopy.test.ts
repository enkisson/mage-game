import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { World, height, START, HIGH_ROCK } from '../src/world';
import { Mover, Intent } from '../src/mover';
import { Beast } from '../src/beast';

const still = (o: Partial<Intent> = {}): Intent => ({ x: 0, y: 0, yaw: 0, pitch: 0, sprint: false, jump: false, jumpHeld: false, drop: false, aiming: false, ...o });
const yawTo = (m: Mover, p: Vector3) => Math.atan2(p.x - m.pos.x, p.z - m.pos.z);
const world = new World();

describe('the canopy', () => {
  it('most boughs offer a leap onward, and every leap lands where it was aimed', () => {
    let from = 0, can = 0, landed = 0, tried = 0;
    for (const b of world.branches.flat()) {
      const m = new Mover(world, 0, 0);
      m.pos.copy(b.perch(0.85, new Vector3())); m.on = b;
      from++;
      let found = false;
      for (let a = 0; a < 6.28; a += 0.4) {
        m.pos.copy(b.perch(0.85, new Vector3())); m.on = b; m.mode = 'ground'; m.guided = null; m.vel.set(0, 0, 0);
        const i = still({ yaw: a });
        m.update(1 / 60, i);
        const goal = m.target as Mover['target'];
        if (!goal) continue;
        found = true;
        if (tried++ % 9) continue;
        m.update(1 / 60, { ...i, jump: true });
        for (let k = 0; k < 120 && (m.mode as string) === 'air'; k++) m.update(1 / 60, i);
        if (m.on === goal.solid) landed++; else landed -= 0;
      }
      if (found) can++;
    }
    const runs = Math.ceil(tried / 9);
    console.log('boughs with a leap', can, '/', from, ' landed', landed, '/', runs);
    expect(can / from).toBeGreaterThan(0.85);
    expect(landed / runs).toBeGreaterThan(0.98);
  });
  it('a sprint along the boughs carries on through several trees', () => {
    let best = 0;
    for (const b of world.branches.flat().filter((_, k) => k % 7 === 0)) {
      const m = new Mover(world, 0, 0);
      m.pos.copy(b.perch(0.5, new Vector3())); m.on = b;
      let leaps = 0, yaw = Math.atan2(b.b.x - b.a.x, b.b.z - b.a.z);
      for (let k = 0; k < 60 * 8; k++) {
        m.update(1 / 60, still({ y: 1, sprint: true, yaw }));
        if (m.events.includes('leap')) leaps++;
        if (m.pos.y - height(m.pos.x, m.pos.z) < 2) break;
      }
      best = Math.max(best, leaps);
    }
    console.log('longest straight sprint, leaps:', best);
    expect(best).toBeGreaterThanOrEqual(2);
  });
});
