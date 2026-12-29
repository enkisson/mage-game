import { describe, expect, it } from 'vitest';
import { Scene, Vector3 } from 'three';
import { Bow, DEFAULTS, Pull, TUNE, shotFor } from '../src/bow';
import { Arrows, Struck, launch } from '../src/arrows';
import { Beast } from '../src/beast';
import { Range } from '../src/range';
import { World, height } from '../src/world';

const idle: Pull = { held: false, pressed: false, loosed: false, cancel: false };
/** Hold the string for `secs`, let go, and return every arrow that leaves in the next half second. */
function pull(bow: Bow, secs: number, dt = 1 / 60, able = true) {
  const shots = [bow.update(dt, { ...idle, held: true, pressed: true }, able)];
  let t = dt;
  for (; t < secs; t += dt) shots.push(bow.update(dt, { ...idle, held: true }, able));
  shots.push(bow.update(dt, { ...idle, loosed: true }, able));
  for (let k = 0; k < 30; k++) shots.push(bow.update(dt, idle, able));
  return shots.filter((s) => s);
}

describe('the string hand', () => {
  it('looses an arrow for every click, however short, and within a twentieth of a second of letting go', () => {
    for (const fps of [30, 60, 144]) {
      const bow = new Bow(), dt = 1 / fps;
      // pressed and let go inside one frame
      expect(bow.update(dt, { held: false, pressed: true, loosed: true, cancel: false }, true)).toBeNull();
      let waited = 0, shot = null;
      while (!shot && waited < 1) { shot = bow.update(dt, idle, true); waited += dt; }
      expect(shot?.kind, `${fps} fps`).toBe('snap');
      expect(waited).toBeLessThanOrEqual(0.05 + dt + 1e-9);
      // and a hold of any length
      for (const secs of [0.03, 0.08, 0.12, 0.3, 0.6, 0.8, 2]) expect(pull(new Bow(), secs, dt).length, `${secs} s at ${fps} fps`).toBe(1);
    }
  });

  it('has two gears and a perfect moment', () => {
    expect(pull(new Bow(), 0.15)[0]!.kind).toBe('snap');
    expect(pull(new Bow(), 0.5)[0]!.kind).toBe('early');
    expect(pull(new Bow(), TUNE.full + 0.06)[0]!.kind).toBe('perfect');
    expect(pull(new Bow(), TUNE.full + TUNE.perfect + 0.2)[0]!.kind).toBe('heavy');
    const snap = shotFor(0.1), heavy = shotFor(1.5), perfect = shotFor(TUNE.full + 0.01);
    expect(heavy.speed).toBeGreaterThan(snap.speed + 15);
    // a heavy shot does what several snap shots do; a perfect one is a bonus on top, and a late one loses nothing else
    expect(heavy.force / snap.force).toBeGreaterThan(2.5);
    expect(perfect.force).toBeGreaterThan(heavy.force);
    // nearly full is never worth more than full
    for (let t = 0; t < TUNE.full; t += 0.01) expect(shotFor(t).force).toBeLessThan(heavy.force);
  });

  it('draws faster straight after a perfect release, and only then', () => {
    const bow = new Bow();
    pull(bow, TUNE.full + 0.05);
    bow.update(1 / 60, { ...idle, held: true, pressed: true }, true);
    expect(bow.span).toBeCloseTo(TUNE.full * TUNE.quick, 5);
    pull(bow, 0.1);
    bow.update(1 / 60, { ...idle, held: true, pressed: true }, true);
    expect(bow.span).toBeCloseTo(TUNE.full, 5);
  });

  it('lowers the bow on a right click without shooting, and remembers a click made a moment too soon', () => {
    const bow = new Bow();
    bow.update(1 / 60, { ...idle, held: true, pressed: true }, true);
    for (let k = 0; k < 30; k++) bow.update(1 / 60, { ...idle, held: true }, true);
    expect(bow.update(1 / 60, { ...idle, cancel: true }, true)).toBeNull();
    expect(bow.raised).toBe(false);
    for (let k = 0; k < 30; k++) expect(bow.update(1 / 60, idle, true)).toBeNull();
    // a tap while the hands are busy, a tenth of a second before they are free
    const b2 = new Bow(); let shots = 0;
    b2.update(1 / 60, { held: false, pressed: true, loosed: true, cancel: false }, false);
    for (let k = 0; k < 6; k++) if (b2.update(1 / 60, idle, false)) shots++;
    for (let k = 0; k < 30; k++) if (b2.update(1 / 60, idle, true)) shots++;
    expect(shots).toBe(1);
    // but not one made long before
    const b3 = new Bow(); shots = 0;
    b3.update(1 / 60, { held: false, pressed: true, loosed: true, cancel: false }, false);
    for (let k = 0; k < 60; k++) if (b3.update(1 / 60, idle, false)) shots++;
    for (let k = 0; k < 30; k++) if (b3.update(1 / 60, idle, true)) shots++;
    expect(shots).toBe(0);
  });

  it('shows the string coming back steadily, never jumping', () => {
    const bow = new Bow(); let was = 0;
    bow.update(1 / 120, { ...idle, held: true, pressed: true }, true);
    for (let k = 0; k < 200; k++) { bow.update(1 / 120, { ...idle, held: true }, true); expect(bow.draw).toBeGreaterThanOrEqual(was - 1e-9); expect(bow.draw - was).toBeLessThan(0.07); was = bow.draw; }
    expect(bow.draw).toBeCloseTo(1, 5);
  });
});

describe('the arrow', () => {
  const world = new World(), beast = new Beast(world);
  const fly = (arrows: Arrows, secs: number, each?: (s: Struck) => void) => { const got: Struck[] = []; for (let k = 0; k < secs * 120; k++) arrows.update(1 / 120, (s) => { got.push({ ...s, at: s.at.clone() }); each?.(s); }); return got; };

  it('lands on the crosshair out to the zero distance, and honestly low beyond it', () => {
    const v = new Vector3(), from = new Vector3(0, 50, 0);
    for (const [speed, d, low, tol] of [[95, 10, 0, 0.01], [95, 25, 0, 0.01], [95, 30, 0.12, 0.03], [95, 80, 3.41, 0.1], [70, 20, 0, 0.01], [70, 45, 1.29, 0.05]]) {
      launch(from, new Vector3(0, 50, d), speed, v);
      const t = d / v.z, y = from.y + v.y * t - 0.5 * TUNE.drop * t * t;
      expect(50 - y, `${speed} m/s at ${d} m`).toBeGreaterThan(low - tol);
      expect(50 - y, `${speed} m/s at ${d} m`).toBeLessThan(low + tol);
    }
  });

  it('flies on its own once loosed: nothing steers it', () => {
    const arrows = new Arrows(new Scene(), world, beast), from = new Vector3(0, 300, 0);
    const v = arrows.loose(from, new Vector3(0, 300, 60), TUNE.heavySpeed).clone();
    const a = (arrows as unknown as { list: { pos: Vector3; vel: Vector3 }[] }).list[0];
    fly(arrows, 0.5);
    expect(a.pos.z).toBeCloseTo(v.z * 0.5, 1);
    expect(a.pos.y).toBeCloseTo(300 + v.y * 0.5 - 0.5 * TUNE.drop * 0.25, 1);
    expect(a.vel.x).toBe(0);
  });

  it('breaks a knee in two full draws, and needs about three times as many snap shots', () => {
    for (const [hold, least, most] of [[1.5, 2, 2], [TUNE.full + 0.02, 2, 2], [0.1, 5, 7]] as const) {
      const b = new Beast(world), leg = b.legs[0]; let n = 0;
      while (!b.strike(leg, shotFor(hold).force) && n < 30) n++;
      expect(n + 1, `held ${hold} s`).toBeGreaterThanOrEqual(least);
      expect(n + 1, `held ${hold} s`).toBeLessThanOrEqual(most);
    }
  });

  it('springs off stone and sticks in wood', () => {
    const arrows = new Arrows(new Scene(), world, beast);
    const rock = world.grid.all.find((s) => s.kind === 'rock' && s.ra > 1.2)!, trunk = world.trees[0].trunk;
    const top = rock.a.clone(); top.y += rock.ra;
    arrows.loose(new Vector3(top.x + 6, top.y + 6, top.z), top, 70);
    expect(fly(arrows, 1.5).map((s) => s.kind)).toContain('stone');
    const mid = new Vector3().lerpVectors(trunk.a, trunk.b, 0.3);
    arrows.loose(new Vector3(mid.x + 9, mid.y, mid.z), mid, 70);
    expect(fly(arrows, 1).map((s) => s.kind)).toContain('wood');
  });
});

describe('the practice ground', () => {
  const world = new World(), beast = new Beast(world), range = new Range(world);

  it('has still targets from 12 m out to a long shot, some that swing, and one that runs', () => {
    const butts = range.targets.filter((t) => t.kind === 'butt').map((t) => Math.round(t.dist));
    expect(butts.slice(0, 5)).toEqual([12, 20, 30, 45, 60]);
    // the longest shot stands wherever the trees open, never nearer than 70 m
    expect(butts[5]).toBeGreaterThanOrEqual(70);
    expect(range.targets.filter((t) => t.kind === 'swing').length).toBeGreaterThanOrEqual(3);
    expect(range.targets.filter((t) => t.kind === 'runner').length).toBe(1);
    expect(range.targets.length).toBe(11);
    expect(Math.hypot(range.stand.x - 4, range.stand.z - 30)).toBeLessThan(12);
  });

  it('lets an arrow aimed at the middle of each still target arrive there from the shooting place', () => {
    // the forest alone: the Elderhorn walks across the long lanes, and this is about the trees
    const bare = new World(), arrows = new Arrows(new Scene(), bare, new Beast(bare)); arrows.range = range; bare.movers.length = 0;
    const eye = range.stand.clone(); eye.y += 1.5;
    for (const t of range.targets.filter((o) => o.kind === 'butt')) {
      // beyond the zero distance the archer aims above it by the drop
      const aim = t.c.clone(), time = eye.distanceTo(aim) / TUNE.heavySpeed, zero = TUNE.zero / TUNE.heavySpeed;
      if (t.dist > TUNE.zero) aim.y += 0.5 * TUNE.drop * time * (time - zero);
      arrows.loose(eye, aim, TUNE.heavySpeed);
      const got: Struck[] = [];
      for (let k = 0; k < 240; k++) arrows.update(1 / 120, (s) => got.push({ ...s }));
      expect(got.map((s) => s.kind), `target at ${t.dist} m`).toEqual(['target']);
      expect(got[0].index).toBe(t.index);
      expect(got[0].ring, `target at ${t.dist} m`).toBeLessThan(0.3);
    }
    expect(range.struck).toBe(6);
  });

  it('rocks a target harder for a heavier shot, and it settles again', () => {
    const swing = (force: number) => {
      const r = new Range(world), t = r.targets[0]; let most = 0;
      expect(r.strike(t.c.clone(), t.n.clone().multiplyScalar(-90), force)?.target).toBe(t);
      for (let k = 0; k < 600; k++) { r.update(1 / 120); most = Math.max(most, Math.abs(t.tilt)); }
      expect(Math.abs(t.tilt)).toBeLessThan(0.01);
      return most;
    };
    const light = swing(shotFor(0.1).force), heavy = swing(shotFor(2).force);
    expect(heavy).toBeGreaterThan(light * 2.5);
    expect(heavy).toBeLessThan(0.5);
  });

  it('keeps the numbers the panel starts from', () => {
    expect(TUNE).toEqual(DEFAULTS);
    expect(height(range.stand.x, range.stand.z)).toBeCloseTo(range.stand.y, 5);
  });
});
