// Plays one run of a three.js character and reports where the body passes through surfaces, runs on air, or leaps over nothing.
// How to use it and how to read the result: ../references/movement-checks.md
export function bodyCheck({THREE, solids, step, height, onFoot, leaps, dt = 1 / 30, limit = 240}) {
  if (!(height > 0)) throw new Error('bodyCheck: give the hero height in world units');
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), dir = new THREE.Vector3(), prev = new THREE.Vector3();
  const through = [], onAir = [], parts = [];
  let time = 0, foot = 0, first = true, seen = 0, cur = null;
  const hit = (from, d, far, meshes) => {
    ray.set(from, d); ray.near = 0; ray.far = far;
    const sides = meshes.map(m => m.material.side);
    meshes.forEach(m => { m.material.side = THREE.DoubleSide; });
    const h = ray.intersectObjects(meshes, false)[0];
    meshes.forEach((m, i) => { m.material.side = sides[i]; });
    return h;
  };
  // reports less than a third of a second apart are one event
  const note = (list, s) => { const q = list.at(-1); if (q && q.part === s.part && time - q.end < .35) q.end = time; else list.push({part: s.part, move: s.move, start: time, end: time}); };
  while (time < limit) {
    const s = step(dt);
    if (!s) break;
    time += dt;
    const meshes = solids(); seen = Math.max(seen, meshes.length);
    for (const m of meshes) m.updateWorldMatrix(true, false);
    if (!first) {
      const l = dir.copy(s.chest).sub(prev).length();
      if (l > 1e-3 && l < height * 3 && hit(prev, dir.multiplyScalar(1 / l), l, meshes)) note(through, s);
    }
    const g = hit(s.chest, down, height * 20, meshes), ground = g ? g.point.y : -Infinity;
    if (onFoot.includes(s.move)) { foot += dt; if (s.feet.y - ground > height * .35) note(onAir, s); }
    if (!cur || cur.part !== s.part || cur.move !== s.move) parts.push(cur = {part: s.part, move: s.move, start: time, y0: s.feet.y, low: Infinity, high: -Infinity});
    cur.y1 = s.feet.y; cur.low = Math.min(cur.low, ground); cur.high = Math.max(cur.high, ground);
    prev.copy(s.chest); first = false;
  }
  if (!time) throw new Error('bodyCheck: the run never started');
  if (!seen) throw new Error('bodyCheck: no solid meshes were given, so nothing was tested');
  const jumps = parts.filter(p => leaps.includes(p.move));
  const pointless = jumps.filter(p => { const a = Math.min(p.y0, p.y1), b = Math.max(p.y0, p.y1); return a - p.low <= height * .5 && b - a <= height * .45 && p.high - b <= height * .25; });
  return {time, ownFeet: foot / time, through, onAir, jumps: jumps.length, pointless, ok: !through.length && !onAir.length && !pointless.length};
}
export const summary = r => {
  const list = (name, L) => L.length ? `\n${name}: ` + L.map(e => `${e.part} (${e.move}) at ${e.start.toFixed(1)} s`).join(', ') : '';
  return `${r.time.toFixed(0)} s, on own feet ${(r.ownFeet * 100).toFixed(0)}%, through ${r.through.length}, on air ${r.onAir.length}, pointless ${r.pointless.length} of ${r.jumps} leaps` + list('Through', r.through) + list('On air', r.onAir) + list('Pointless', r.pointless);
};
