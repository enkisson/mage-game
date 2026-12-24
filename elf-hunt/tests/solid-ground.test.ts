import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { World, height, START, HIGH_ROCK } from '../src/world';
import { Mover, Intent } from '../src/mover';
import { Beast } from '../src/beast';

const still = (o: Partial<Intent> = {}): Intent => ({ x: 0, y: 0, yaw: 0, pitch: 0, sprint: false, jump: false, jumpHeld: false, drop: false, aiming: false, ...o });
const yawTo = (m: Mover, p: Vector3) => Math.atan2(p.x - m.pos.x, p.z - m.pos.z);
const world = new World();

describe('solid ground', () => {
  it('nobody falls through the world on a random run', () => {
    const w2 = new World(), beast = new Beast(w2);
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let run = 0; run < 6; run++) {
      const m = new Mover(w2, START.x, START.z);
      let i = still();
      for (let k = 0; k < 60 * 60; k++) {
        if (k % 25 === 0) i = still({ x: Math.round(rnd() * 2 - 1), y: rnd() < 0.85 ? 1 : 0, yaw: i.yaw + (rnd() - 0.5) * 2, pitch: (rnd() - 0.5), sprint: rnd() < 0.6 });
        beast.update(1 / 60, m.on?.kind === 'beast');
        m.update(1 / 60, { ...i, jump: rnd() < 0.02, drop: rnd() < 0.002 });
        expect(Number.isFinite(m.pos.x + m.pos.y + m.pos.z)).toBe(true);
        expect(m.pos.y).toBeGreaterThan(height(m.pos.x, m.pos.z) - 1.3);
      }
    }
  });
});
