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

  /** Follows both ends of every solid and every knee: between them they follow every bone. */
  function watch(b: Beast, seconds: number, act: (k: number) => boolean) {
    const pts = [...b.solids.flatMap((s) => [s.a, s.b]), ...b.legs.map((l) => l.knot)], last = pts.map((p) => p.clone()), v = pts.map(() => new Vector3()), nv = new Vector3();
    const out = { step: 0, at: '', jerk: 0, jerkAt: '', fall: 0, fallAt: '', spread: 0 };
    let since = 9;
    for (let k = 0; k < 60 * seconds; k++) {
      const ridden = act(k);
      b.update(DT, ridden);
      since = b.blows.some((o) => o.kind === 'crash') ? 0 : since + DT;
      // a knee giving way and the ground stopping the fall are meant to be sudden; everything else is not
      const falling = since < 0.6 || b.legs.some((l) => l.down > 8.8);
      const ys = b.legs.map((l) => l.foot.y); out.spread = Math.max(out.spread, Math.max(...ys) - Math.min(...ys));
      pts.forEach((p, i) => {
        nv.subVectors(p, last[i]); last[i].copy(p);
        const d = nv.length(), j = nv.distanceTo(v[i]); v[i].copy(nv);
        const name = `${i < b.solids.length * 2 ? `solid ${i >> 1} end ${i & 1}` : `knee ${i - b.solids.length * 2}`} at ${(k / 60).toFixed(2)} s, u ${b.u.toFixed(3)}`;
        if (k > 0 && d > out.step) { out.step = d; out.at = name; }
        if (falling) { if (j > out.fall) { out.fall = j; out.fallAt = name; } } else if (k > 1 && j > out.jerk) { out.jerk = j; out.jerkAt = name; }
      });
    }
    return out;
  }
  for (const [name, ridden, speed] of [['walking', false, 0], ['ridden', true, 0]] as [string, boolean, number][]) it(`never jumps in a whole round of the forest, ${name}`, () => {
    const b = new Beast(new World()), o = watch(b, ridden ? 150 : 215, () => ridden);
    console.log(name, JSON.stringify(o));
    expect(o.jerk, `sudden change of speed, ${o.jerkAt}`).toBeLessThan(0.1 + speed);
    expect(o.step, o.at).toBeLessThan(0.36);
    expect(o.spread, 'hooves at very different heights').toBeLessThan(4);
  });
  for (const leg of [0, 1, 2, 3]) it(`falls, rises and calls without a glitch, leg ${leg}`, () => {
    const b = new Beast(new World(), 0.2 + leg * 0.13);
    const o = watch(b, 34, (k) => { if (k === 400) { b.strike(b.legs[leg]); b.strike(b.legs[leg]); } if (k === 1680) { b.alarm = 0; b.bugle(); } return false; });
    console.log('leg', leg, JSON.stringify(o));
    expect(o.jerk, `sudden change of speed, ${o.jerkAt}`).toBeLessThan(0.13);
    expect(o.fall, `in the fall, ${o.fallAt}`).toBeLessThan(0.4);
    expect(o.step, o.at).toBeLessThan(0.55);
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
