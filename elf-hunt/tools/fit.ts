// How far the painted hide stands outside (or inside) the solids that arrows and hands meet. npx vite-node tools/fit.ts
import { Vector3 } from 'three';
import { World } from '../src/world';
import { Beast } from '../src/beast';
import { elkGeometry } from '../src/elk-skin';
import { BONES } from '../src/elk-rig';
const b = new Beast(new World()), parts = (b as any).parts as { a: Vector3; b: Vector3; s: { ra: number; rb: number; tree?: number } }[], g = elkGeometry(), P = g.attributes.position, F = g.attributes.flow, S = g.attributes.skinIndex, p = new Vector3(), e = new Vector3(), q = new Vector3();
const by = new Map<string, { d: number; p: string }[]>(); let all: number[] = [];
for (let i = 0; i < P.count; i += 5) {
  if (F.getW(i) < 0) continue; p.fromBufferAttribute(P, i); let best = 9;
  for (const o of parts) { if (o.s.tree !== undefined && o.s.tree <= -200) continue; e.subVectors(o.b, o.a); const t = Math.max(0, Math.min(1, q.subVectors(p, o.a).dot(e) / Math.max(1e-6, e.lengthSq()))); best = Math.min(best, q.copy(o.a).addScaledVector(e, t).distanceTo(p) - (o.s.ra + (o.s.rb - o.s.ra) * t)); }
  const n = String((BONES as any)[S.getX(i)]?.name ?? (BONES as any)[S.getX(i)]); (by.get(n) ?? by.set(n, []).get(n)!).push({ d: best, p: p.toArray().map((v) => v.toFixed(1)).join(',') }); all.push(best);
}
all.sort((a, b) => a - b); console.log('hide outside the solids, metres: median', all[all.length >> 1].toFixed(2), '95 %', all[Math.floor(all.length * 0.95)].toFixed(2), '99 %', all[Math.floor(all.length * 0.99)].toFixed(2), 'worst', all[all.length - 1].toFixed(2), '; deepest inside', all[0].toFixed(2));
for (const [n, l] of [...by].map(([n, l]) => [n, l.sort((a, b) => b.d - a.d)] as const).sort((a, b) => b[1][0].d - a[1][0].d).slice(0, 22)) console.log(n.padEnd(8), 'median', l[l.length >> 1].d.toFixed(2), 'worst', l[0].d.toFixed(2), 'at', l[0].p, '|', l[Math.floor(l.length * 0.05)].d.toFixed(2), 'at', l[Math.floor(l.length * 0.05)].p);
