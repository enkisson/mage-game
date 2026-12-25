import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { World, height } from '../src/world';
import { Beast } from '../src/beast';

const DT = 1 / 60;

describe('the Elderhorn moves without glitches', () => {
  it('keeps every standing hoof exactly where it was planted, for a whole round of the forest', () => {
    const b = new Beast(new World()), prev = b.legs.map((l) => l.foot.clone()), was = b.legs.map(() => false), from = b.u;
    let slide = 0, miss = 0, air = 0, t = 0, round = 0, u = from;
    while (round < 1 && t < 900) {
      b.update(DT, false); t += DT;
      round += (b.u - u + 1) % 1; u = b.u;
      b.legs.forEach((l, i) => {
        const down = l.swing < 0;
        if (down && was[i]) { slide = Math.max(slide, l.foot.distanceTo(prev[i])); air = Math.max(air, Math.abs(l.foot.y - height(l.foot.x, l.foot.z))); }
        was[i] = down; prev[i].copy(l.foot); miss = Math.max(miss, l.miss);
      });
    }
    expect(round).toBeGreaterThanOrEqual(1);
    expect(slide).toBeLessThan(0.001);
    expect(air).toBeLessThan(0.001);
    expect(miss).toBeLessThan(0.04);
  });

  it('never jumps: bones move smoothly through walking, falling and rising', () => {
    const b = new Beast(new World());
    // both ends of every solid, and every hoof: between them they follow every bone
    const pts = [...b.solids.flatMap((s) => [s.a, s.b]), ...b.legs.map((l) => l.knot)], last = pts.map((p) => p.clone()), v = pts.map(() => new Vector3()), nv = new Vector3();
    let worst = 0, when = '', jerk = 0, jerkAt = '', fall = 0;
    for (let k = 0; k < 60 * 70; k++) {
      if (k === 600) { b.strike(b.legs[0]); b.strike(b.legs[0]); }
      if (k === 1900) { b.strike(b.legs[3]); b.strike(b.legs[3]); }
      b.update(DT, k > 3000 && k < 3600);
      pts.forEach((p, i) => {
        nv.subVectors(p, last[i]); last[i].copy(p);
        const d = nv.length(), j = nv.distanceTo(v[i]); v[i].copy(nv);
        const name = i < b.solids.length * 2 ? `solid ${i >> 1} end ${i & 1}` : `knee ${i - b.solids.length * 2}`;
        if (d > worst) { worst = d; when = `${name} at ${(k / 60).toFixed(2)} s`; }
        // a leg giving way is meant to be sudden; everything else is not
        const falling = b.legs.some((l) => l.down > 9.5);
        if (falling) fall = Math.max(fall, j);
        else if (k > 1 && j > jerk) { jerk = j; jerkAt = `${name} at ${(k / 60).toFixed(2)} s`; }
      });
    }
    expect(jerk, `sudden change of speed, ${jerkAt}`).toBeLessThan(0.15);
    expect(fall).toBeLessThan(0.36);
    expect(worst, when).toBeLessThan(0.4);
  });

  it('carries its crown clear of every trunk and bough', () => {
    const w = new World(), b = new Beast(w);
    const horns = b.solids.filter((s) => s.kind === 'antler'), wood = [...w.trees.map((t) => t.trunk), ...w.branches.flat()];
    const p = new Vector3(), q = new Vector3(), e = new Vector3();
    let hits = 0, sample = '';
    for (let k = 0; k < 60 * 420; k++) {
      b.update(DT, false);
      if (k % 45) continue;
      for (const s of wood) {
        if (Math.min(s.a.distanceTo(b.pos), s.b.distanceTo(b.pos)) > 40) continue;
        for (const h of horns) for (const t of [0.3, 1]) {
          p.lerpVectors(h.a, h.b, t); e.subVectors(s.b, s.a);
          const m = Math.max(0, Math.min(1, q.subVectors(p, s.a).dot(e) / e.lengthSq()));
          if (q.copy(s.a).addScaledVector(e, m).distanceTo(p) < s.ra + (s.rb - s.ra) * m + 0.1) { hits++; sample = `${s.kind} at u=${b.u.toFixed(3)}`; }
        }
      }
    }
    expect(hits, sample).toBe(0);
  });
});
