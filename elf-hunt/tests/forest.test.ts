import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { World, height, START, HIGH_ROCK } from '../src/world';
import { Mover, Intent } from '../src/mover';
import { Beast } from '../src/beast';

const still = (o: Partial<Intent> = {}): Intent => ({ x: 0, y: 0, yaw: 0, pitch: 0, sprint: false, jump: false, jumpHeld: false, drop: false, aiming: false, ...o });
const yawTo = (m: Mover, p: Vector3) => Math.atan2(p.x - m.pos.x, p.z - m.pos.z);
const world = new World();

describe('the forest', () => {
  it('has enough trees, boughs, ramps and lanterns', () => {
    const n = (k: string) => world.grid.all.filter((s) => s.kind === k).length;
    console.log('trees', world.trees.length, 'branches', n('branch'), 'logs', n('log'), 'rocks', n('rock'), 'lanterns', world.lanterns.length);
    expect(world.trees.length).toBeGreaterThan(60);
    expect(n('branch')).toBeGreaterThan(250);
    expect(world.lanterns.length).toBeGreaterThanOrEqual(10);
  });
});
