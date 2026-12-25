import { Vector3 } from 'three';
import { createRequire } from 'node:module';
import { World, height } from '../src/world';
import { Beast } from '../src/beast';
import { Hit } from '../src/solids';
const { S, STRIPS } = createRequire(import.meta.url)('./elk-look.cjs');
const w = new World(), b = new Beast(w), hit: Hit = { t: 0, dist: 0, n: new Vector3(), c: new Vector3() };
type Cam = { eye: number[]; at: number[] };
const pts = [[1, 17.5, 5], [-3, 15.5, 5], [0, 12, 7.5], [0.5, 9, 3], [0, 8.5, -3], [1.3, 1, 3], [-1.3, 1, 3], [1.2, 1, -4], [0, 5, 0]];
const world = (p: number[], o: Vector3) => o.set(b.pos.x + p[0] * Math.cos(b.yaw) + p[2] * Math.sin(b.yaw), b.pos.y + p[1], b.pos.z - p[0] * Math.sin(b.yaw) + p[2] * Math.cos(b.yaw));
const e = new Vector3(), q = new Vector3(), p = new Vector3();
function blocked(c: Cam) {
  world(c.eye, e); e.y = Math.max(e.y, height(e.x, e.z) + 0.7);
  let n = 0;
  for (const s of w.grid.near(e.x, e.z)) if (s.closest(e, hit).dist < (s.kind === 'branch' ? 2.4 : 0.8)) n += 4;
  for (const o of pts) {
    world(o, q); const L = q.distanceTo(e); let bad = 0;
    for (let d = 0.5; d < L - 1.5 && !bad; d += 0.5) {
      p.lerpVectors(e, q, d / L); if (p.y < height(p.x, p.z) - 0.1) bad = 1;
      for (const s of w.grid.near(p.x, p.z)) { s.closest(p, hit); const leafy = s.kind === 'branch' && hit.t > 0.45; if (hit.dist < (leafy ? 1.7 : 0.1)) { bad = 1; break; } }
    }
    n += bad;
  }
  return n;
}
const all: Record<string, Cam> = { ...S, ...STRIPS }, best: Record<string, [number, number][]> = {}, rows: Record<string, number[]> = {};
for (let k = 0; k <= 60 * 48; k++) { if (k % 30 === 0) for (const n in all) (rows[n] ??= []).push(blocked(all[n])); b.update(1 / 60, false); }
for (const n in all) { const len = /walk/.test(n) ? 6 : 1; best[n] = rows[n].map((_, i): [number, number] => [i / 2, Math.max(...rows[n].slice(i, i + len))]).filter(([t]) => t >= 2 && t < 44).sort((x, y) => x[1] - y[1] || x[0] - y[0]).slice(0, 5); console.log(n.padEnd(10), best[n].map(([t, s]) => `${t}s:${s}`).join('  ')); }
