import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { World, height, START, HIGH_ROCK } from '../src/world';
import { Mover, Intent } from '../src/mover';
import { Beast } from '../src/beast';

const still = (o: Partial<Intent> = {}): Intent => ({ x: 0, y: 0, yaw: 0, pitch: 0, sprint: false, jump: false, jumpHeld: false, drop: false, aiming: false, ...o });
const yawTo = (m: Mover, p: Vector3) => Math.atan2(p.x - m.pos.x, p.z - m.pos.z);
const world = new World();

describe('the beast', () => {
  it('can be leapt onto from above, stood on while it walks, and climbed from the ground', () => {
    const w2 = new World(), beast = new Beast(w2);
    const m = new Mover(w2, 0, 0);
    // drop onto its back
    m.pos.copy(beast.spine.perch(0.5, new Vector3())).add(new Vector3(0, 4, 0)); m.mode = 'air';
    for (let k = 0; k < 60; k++) { beast.update(1 / 60, true); m.update(1 / 60, still()); }
    expect(m.on?.kind).toBe('beast');
    const start = m.pos.clone();
    for (let k = 0; k < 60 * 20; k++) { beast.update(1 / 60, true); m.update(1 / 60, still()); }
    expect(m.on?.kind).toBe('beast');
    expect(m.pos.distanceTo(start)).toBeGreaterThan(30);
    // from the ground, up a hind leg to the back
    const g = new Mover(w2, beast.legs[2].foot.x + 2, beast.legs[2].foot.z + 1);
    let top = 0;
    for (let k = 0; k < 60 * 25; k++) {
      beast.update(1 / 60, true);
      const s = g.mode === 'ground' && !g.on ? beast.legs[2].lower.a : beast.spine.a;
      g.update(1 / 60, still({ y: 1, sprint: g.mode === 'ground', yaw: yawTo(g, s) }));
      if (g.mode === 'ground' && g.on?.kind === 'beast') { top = g.pos.y - beast.pos.y; break; }
    }
    console.log('climbed to', top.toFixed(1), 'above its feet');
    expect(top).toBeGreaterThan(5);
  });
  it('two arrows in a knee bring it down, and it gets up again', () => {
    const beast = new Beast(new World());
    for (let k = 0; k < 60; k++) beast.update(1 / 60, false);
    const before = beast.spine.a.y;
    beast.strike(beast.legs[0]);
    expect(beast.strike(beast.legs[0])).toBe(true);
    for (let k = 0; k < 180; k++) beast.update(1 / 60, false);
    expect(beast.spine.a.y).toBeLessThan(before - 1.5);
    for (let k = 0; k < 60 * 14; k++) beast.update(1 / 60, false);
    expect(beast.speed).toBeGreaterThan(1.5);
  });
});
