import { describe, expect, it } from 'vitest';
import { Scene, Vector3 } from 'three';
import { Elf } from '../src/elf';

const mover = (speed = 0): any => ({ mode: 'ground', pos: new Vector3(0, 0, 0), vel: new Vector3(0, 0, speed), speed, facing: 0, roll: 0, stun: 0, beam: false, surfN: new Vector3(0, 0, 1) });

describe('the hero', () => {
  it('keeps the string hand on the string through the whole draw, wherever he aims', () => {
    for (const pitch of [-0.5, 0, 0.4, 0.9]) for (const speed of [0, 6]) {
      const e = new Elf(new Scene()), m = mover(speed), aim = new Vector3(0.2, Math.sin(pitch), Math.cos(pitch)).normalize();
      let worst = 0;
      for (let i = 0; i < 90; i++) {
        const draw = Math.min(1, i / 50);
        e.update(1 / 60, m, { raised: true, draw, since: i / 60, was: draw, heft: draw, aim, pitch }, i / 60);
        // a fifth of a second to bring the hand up; after that it may not leave
        if (i > 12) worst = Math.max(worst, e.hook.distanceTo(e.nockAt));
      }
      expect(worst, `pitch ${pitch}, speed ${speed}`).toBeLessThan(0.012);
    }
  });
  it('lets go at once, and fetches the next arrow from the hip', () => {
    const e = new Elf(new Scene()) as any, m = mover(), aim = new Vector3(0, 0, 1);
    for (let i = 0; i < 60; i++) e.update(1 / 60, m, { raised: true, draw: 1, since: i / 60, was: 1, heft: 1, aim, pitch: 0 }, i / 60);
    let low = 9, shown = false;
    for (let i = 1; i < 70; i++) {
      e.update(1 / 60, m, { raised: false, draw: 0, since: i / 60, was: 1, heft: 1, aim, pitch: 0 }, 1 + i / 60);
      low = Math.min(low, e.j.handR.y); shown ||= e.spare.visible;
    }
    expect(low).toBeLessThan(1.12);
    expect(shown).toBe(true);
  });
});
