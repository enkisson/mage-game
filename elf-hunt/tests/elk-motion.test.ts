import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { World, height } from '../src/world';
import { Beast } from '../src/beast';
import { elkGeometry } from '../src/elk-skin';
import { BONE_INDEX, BoneName, J, mirror } from '../src/elk-rig';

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
      since = b.blows.some((o) => o.kind === 'crash' || o.force >= 1) || b.legs[0].doing === 'stamp' ? 0 : since + DT;
      // a knee giving way, the ground stopping the fall and the stamp of the root foot are meant to be sudden; everything else is not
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
    expect(o.step, o.at).toBeLessThan(0.44); // the tip of a root toe at a run, 1.5 m out from the foot that swings it
    expect(o.spread, 'hooves at very different heights').toBeLessThan(4);
  });
  for (const leg of [0, 1, 2, 3]) it(`falls, rises and calls without a glitch, leg ${leg}`, () => {
    const b = new Beast(new World(), 0.2 + leg * 0.13);
    const o = watch(b, 38, (k) => { if (k === 400) { b.strike(b.legs[leg]); b.strike(b.legs[leg]); } if (k === 1680) { b.alarm = 0; b.bugle(); } return false; });
    console.log('leg', leg, JSON.stringify(o));
    expect(o.jerk, `sudden change of speed, ${o.jerkAt}`).toBeLessThan(0.13);
    expect(o.fall, `in the fall, ${o.fallAt}`).toBeLessThan(0.4);
    expect(o.step, o.at).toBeLessThan(0.55);
  });

  it('goes right down on its haunches when a hock breaks, and gets up from there', () => {
    for (const leg of [2, 3]) {
      const b = new Beast(new World(), 0.3 + leg * 0.1), at = (n: BoneName, v: Vector3) => v.clone().applyMatrix4(b.bones[BONE_INDEX[n]]), over = (v: Vector3) => v.y - height(v.x, v.z);
      for (let k = 0; k < 400; k++) b.update(DT, false);
      b.strike(b.legs[leg]); b.strike(b.legs[leg]);
      for (let k = 0; k < 60 * 6; k++) {
        b.update(DT, false);
        if (k < 150 || (k > 230 && k < 356)) continue; // in between it tries once to get up, and slumps back
        for (const s of ['L', 'R']) expect(over(at(('met' + s) as BoneName, mirror(J.hock, s === 'L' ? 1 : -1))), 'hock on the ground').toBeLessThan(0.75);
        expect(over(at('pelvis', J.hip)), 'haunches on the ground').toBeLessThan(2.6);
        for (const l of b.legs) expect(at(((l.front ? 'hoofF' : 'hoofH') + (l.side > 0 ? 'L' : 'R')) as BoneName, mirror(l.front ? J.hoofF : J.hoofH, l.side)).distanceTo(l.foot)).toBeLessThan(0.05);
      }
    }
  });

  it('kneels over a hoof that stays where it stood', () => {
    for (const leg of [0, 1]) {
      const b = new Beast(new World(), 0.3 + leg * 0.1), l = b.legs[leg], hoof = (l.side > 0 ? 'hoofFL' : 'hoofFR') as BoneName, p = new Vector3();
      for (let k = 0; k < 400 || l.swing >= 0; k++) b.update(DT, false);
      b.strike(l); b.strike(l);
      const from = l.foot.clone(); let drag = 0;
      for (let k = 0; k < 60 * 10.5; k++) { b.update(DT, false); p.copy(mirror(J.hoofF, l.side)).applyMatrix4(b.bones[BONE_INDEX[hoof]]); drag = Math.max(drag, Math.hypot(p.x - from.x, p.z - from.z)); /* it may roll onto its side, but not slide */ }
      expect(drag).toBeLessThan(1.1);
    }
  });

  it('plants its feet before it calls and keeps them there, but for one stamp of the root foot on the spot', () => {
    const b = new Beast(new World(), 0.3); let steps = 0, stamped = 0, called = false; const at = new Vector3();
    for (let k = 0; k < 300; k++) b.update(DT, false);
    b.bugle();
    for (let k = 0; k < 60 * 14; k++) {
      b.update(DT, false);
      if (b.mood === 'bugle') { if (!called) at.copy(b.legs[0].foot); called = true; if (b.legs.some((l, i) => i > 0 && l.swing >= 0)) steps++; stamped += b.blows.filter((o) => o.kind === 'root').length; } else if (called) break;
    }
    expect(called).toBe(true); expect(steps).toBe(0); expect(stamped).toBe(1);
    expect(Math.hypot(b.legs[0].foot.x - at.x, b.legs[0].foot.z - at.z)).toBeLessThan(0.01);
  });

  it('breaks a leg at any place and any moment of the step without a joint leaping', () => {
    const joints: [string, Vector3, BoneName][] = [1, -1].flatMap((s) => (['elbow:rad', 'carpus:can', 'fetF:hoofF', 'hoofF:hoofF', 'stifle:tib', 'hock:met', 'fetH:hoofH', 'hoofH:hoofH']).map((n) => { const [j, bone] = n.split(':'); return [n, mirror(J[j as keyof typeof J], s), (bone + (s > 0 ? 'L' : 'R')) as BoneName] as [string, Vector3, BoneName]; }));
    let worst = 0, where = '';
    for (const leg of [0, 1, 2, 3]) for (let i = 0; i < 9; i++) {
      const b = new Beast(new World(), (0.03 + i * 0.113 + leg * 0.027) % 1), at = 300 + ((i * 37) % 200), h = joints.map(() => [new Vector3(), new Vector3()]), q = new Vector3();
      for (let k = 0; k < at + 60 * 12; k++) {
        if (k === at) { b.strike(b.legs[leg]); b.strike(b.legs[leg]); }
        b.update(DT, false);
        joints.forEach(([n, v, bone], j) => { q.copy(v).applyMatrix4(b.bones[BONE_INDEX[bone]]); const [a, c] = h[j]; if (k > at - 60) { const d = Math.hypot(q.x - 2 * c.x + a.x, q.y - 2 * c.y + a.y, q.z - 2 * c.z + a.z); if (d > worst) { worst = d; where = `${n} ${bone}, leg ${leg}, place ${i}, ${((k - at) / 60).toFixed(2)} s after`; } } a.copy(c); c.copy(q); });
      }
    }
    console.log('worst change of speed when a leg breaks', worst.toFixed(3), where);
    expect(worst, where).toBeLessThan(0.2);
  });

  it('has no torn or stray piece of skin, and carries the elf on top of its back, not inside it', () => {
    const g = elkGeometry(), P = g.attributes.position, I = g.index!, a = new Vector3(), b = new Vector3(); let long = 0;
    for (let i = 0; i < I.count; i++) long = Math.max(long, a.fromBufferAttribute(P, I.getX(i)).distanceTo(b.fromBufferAttribute(P, I.getX(i % 3 === 2 ? i - 2 : i + 1))));
    expect(long).toBeLessThan(0.8);
    // every piece of the sculpture hangs together: apart from the locks of hair and the seams between the meshes, nothing floats
    const up = Int32Array.from({ length: P.count }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < I.count; i += 3) for (const k of [1, 2]) up[root(I.getX(i + k))] = root(I.getX(i));
    const size = new Map<number, number>(); for (let i = 0; i < P.count; i++) size.set(root(i), (size.get(root(i)) ?? 0) + 1);
    expect([...size.values()].filter((n) => n > 105 && n < 2000)).toEqual([]);
    const beast = new Beast(new World(), 0.3) as unknown as { parts: { a: Vector3; b: Vector3; s: { ra: number; rb: number } }[] }, d = new Vector3();
    const depth = (p: Vector3) => Math.min(...beast.parts.map((o) => { d.subVectors(o.b, o.a); const t = Math.max(0, Math.min(1, b.subVectors(p, o.a).dot(d) / d.lengthSq())); return b.addScaledVector(d, -t).length() - (o.s.ra + (o.s.rb - o.s.ra) * t); }));
    // along the way the elf walks, from the rump to the stump
    let sunk = 0, where = ""; for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); if (g.attributes.normal.getY(i) > 0.7 && Math.abs(a.x) < 0.9 && a.z > -4.4 && a.z < 0.2 && a.y > 9.9 && a.y < 11.4) { const k = depth(a); if (k > sunk) { sunk = k; where = a.toArray().map((v) => v.toFixed(2)).join(" "); } } }
    console.log('longest edge', long.toFixed(2), 'deepest the feet sink', sunk.toFixed(2), "at", where); expect(sunk).toBeLessThan(0.4);
  });

  it('never folds a leg flat or tears the bark open, whichever leg breaks', () => {
    const g = elkGeometry(), P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index!, t = new Vector3(), a = new Vector3(), c = new Vector3();
    const rest = (v: number, o: Vector3) => o.set(P.getX(v), P.getY(v), P.getZ(v));
    for (const leg of [0, 1, 2, 3]) {
      const b = new Beast(new World()), skin = (v: number, o: Vector3) => { const s = rest(v, new Vector3()); o.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = SW.getComponent(v, j); if (w) o.addScaledVector(t.copy(s).applyMatrix4(b.bones[SI.getComponent(v, j)]), w); } return o; };
      for (let k = 0; k < 660; k++) b.update(DT, false);
      b.strike(b.legs[leg]); b.strike(b.legs[leg]);
      for (let k = 0; k < 198; k++) b.update(DT, false);
      let torn = 0, all = 0;
      for (let i = 0; i < I.count; i += 3) { const v = I.getX(i), w = I.getX(i + 1), l0 = rest(v, a).distanceTo(rest(w, c)); if (l0 < 0.02) continue; all++; if (skin(v, a).distanceTo(skin(w, c)) / l0 > 3) torn++; }
      expect(torn / all, `leg ${leg}`).toBeLessThan(0.006);
      for (const s of [1, -1]) {
        const at = (n: BoneName, p: Vector3) => mirror(p, s).applyMatrix4(b.bones[BONE_INDEX[(n + (s > 0 ? 'L' : 'R')) as BoneName]]), S = at('hum' as BoneName, J.shoulder), E = at('rad' as BoneName, J.elbow), C = at('can' as BoneName, J.carpus);
        expect(S.sub(E).angleTo(C.sub(E)), `elbow, leg ${leg}, side ${s}`).toBeGreaterThan(0.7);
      }
    }
  });

  it('never drives its antlers through the tree or the gate on its back', () => {
    const near = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => { let m = 9; const p = new Vector3(), e = new Vector3().subVectors(d, c), q = new Vector3(); for (let i = 0; i <= 6; i++) { p.lerpVectors(a, b, i / 6); const t = Math.max(0, Math.min(1, q.subVectors(p, c).dot(e) / e.lengthSq())); m = Math.min(m, q.copy(c).addScaledVector(e, t).distanceTo(p)); } return m; };
    let worst = 0, where = '';
    for (const how of ['walk', 'call', 0, 1, 2, 3] as const) for (const u of [0.1, 0.47, 0.8]) {
      const b = new Beast(new World(), u), horns = b.solids.filter((s) => s.kind === 'antler' && s.tree! > -200), own = b.solids.filter((s) => s.tree !== undefined && s.tree <= -200);
      for (let k = 0; k < 240; k++) b.update(DT, false);
      if (how === 'call') b.bugle(); else if (how !== 'walk') { b.strike(b.legs[how]); b.strike(b.legs[how]); }
      for (let k = 0; k < 60 * 13; k++) {
        b.update(DT, false); if (k % 6) continue;
        for (const h of horns) for (const o of own) { const deep = (h.ra + h.rb) / 2 + (o.ra + o.rb) / 2 - near(h.a, h.b, o.a, o.b); if (deep > worst) { worst = deep; where = `${how} at ${(k / 60).toFixed(1)} s, horn ${h.tree}, own ${o.tree}`; } }
      }
    }
    console.log('antlers into its own tree', worst.toFixed(2), where);
    expect(worst, where).toBeLessThan(0.05);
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
