// Finds extra capsules that carry the solids out to the painted hide. npx vite-node tools/fit-solids.ts [how many]
import { Vector3 } from 'three';
import { World } from '../src/world';
import { Beast } from '../src/beast';
import { elkGeometry } from '../src/elk-skin';
import { BONES } from '../src/elk-rig';
const N = +(process.argv[2] ?? 30);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), g3 = () => rnd() + rnd() + rnd() - 1.5;
const b = new Beast(new World()), parts = ((b as any).parts as any[]).filter((o) => !o.fitted), g = elkGeometry(), P = g.attributes.position, Nn = g.attributes.normal, F = g.attributes.flow, S = g.attributes.skinIndex;
const e = new Vector3(), q = new Vector3();
const out = (p: Vector3, a: Vector3, c: Vector3, ra: number, rb: number) => { e.subVectors(c, a); const t = Math.max(0, Math.min(1, q.subVectors(p, a).dot(e) / Math.max(1e-6, e.lengthSq()))); return q.copy(a).addScaledVector(e, t).distanceTo(p) - (ra + (rb - ra) * t); };
const name = (i: number) => String((BONES as any)[S.getX(i)]?.name ?? (BONES as any)[S.getX(i)]);
const every: { p: Vector3; n: Vector3; d: number; bone: string }[] = [];
for (let i = 0; i < P.count; i += 11) {
  if (F.getW(i) < 0 || /^(ear|jaw|tail)/.test(name(i))) continue;
  const p = new Vector3().fromBufferAttribute(P, i); let d = 9;
  for (const o of parts) if (!(o.s.tree <= -200)) d = Math.min(d, out(p, o.a, o.b, o.s.ra, o.s.rb));
  every.push({ p, n: new Vector3().fromBufferAttribute(Nn, i), d, bone: name(i) });
}
const pts: typeof every = [];
type C = { a: Vector3; c: Vector3; ra: number; rb: number };
const cost = (d: number) => Math.min(1.5, Math.max(0, d - 0.12)) ** 1.5;
// a grid over the whole hide, to ask whether a place is outside it
const all: { p: Vector3; n: Vector3 }[] = [], cells = new Map<string, number[]>(), key = (x: number, y: number, z: number) => Math.floor(x / 0.8) + ',' + Math.floor(y / 0.8) + ',' + Math.floor(z / 0.8);
for (let i = 0; i < P.count; i += 4) { if (F.getW(i) < 0) continue; const p = new Vector3().fromBufferAttribute(P, i); all.push({ p, n: new Vector3().fromBufferAttribute(Nn, i) }); const h = key(p.x, p.y, p.z); (cells.get(h) ?? cells.set(h, []).get(h)!).push(all.length - 1); }
const u = new Vector3();
const outside = (p: Vector3) => { let m = 1e9, at = -1; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const n of cells.get(key(p.x + i * 0.8, p.y + j * 0.8, p.z + k * 0.8)) ?? []) { const d = all[n].p.distanceToSquared(p); if (d < m) { m = d; at = n; } } if (at < 0) return deep(p); return u.subVectors(p, all[at].p).dot(all[at].n) > 0 ? Math.sqrt(m) : 0; };
// far from any hide: fine inside the barrel of the body, wrong anywhere else
const deep = (p: Vector3) => (Math.abs(p.x) < 1.8 && p.y > 7 && p.y < 10.2 && Math.abs(p.z) < 4.5 ? 0 : 1);
const DIRS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.7,.7,0],[-.7,.7,0],[.7,-.7,0],[-.7,-.7,0],[0,.7,.7],[0,.7,-.7],[0,-.7,.7],[0,-.7,-.7],[.7,0,.7],[-.7,0,.7],[.7,0,-.7],[-.7,0,-.7]].map((v) => new Vector3(...v as [number, number, number])), w = new Vector3();
const proud = (k: C) => { let s = 0; for (let t = 0; t <= 4; t++) for (const d of DIRS) { w.copy(k.a).lerp(k.c, t / 4).addScaledVector(d, k.ra + (k.rb - k.ra) * t / 4); s += Math.max(0, outside(w) - 0.12); } return s * Math.max(1, k.a.distanceTo(k.c)) * 1.6; };
const gain = (k: C) => { let s = 0; for (const o of pts) { if (Math.abs(o.p.y - (k.a.y + k.c.y) / 2) > 5) continue; const d = out(o.p, k.a, k.c, k.ra, k.rb); if (d < -0.12) s -= 3 * (-d - 0.12); if (d < o.d) s += cost(o.d) - cost(d); } return s > 1 ? s - proud(k) : s - 1; };
const lines: string[] = [], f = (v: Vector3) => v.toArray().map((x) => +x.toFixed(2)).join(', ');
const near = (v: Vector3) => { const m = new Map<string, number>(); for (const o of [...pts].sort((x, y) => x.p.distanceToSquared(v) - y.p.distanceToSquared(v)).slice(0, 25)) m.set(o.bone, (m.get(o.bone) ?? 0) + 1); return [...m].sort((x, y) => y[1] - x[1])[0][0]; };
const GROUPS: [string, (o: (typeof every)[0]) => boolean, number, number][] = [
  ['body', (o) => /^(loin|rib|pelvis|chest|neck|stump|head)/.test(o.bone) && o.p.y < 14.2 || /^(fem|scap|hum)/.test(o.bone) && o.p.y > 6.6, N, 1.5],
  ...['L', 'R'].flatMap((s) => [['fore' + s, (o: any) => (/^(hum|rad|can|hoofF)/.test(o.bone) && o.bone.endsWith(s) && o.p.y < 7) , 4, 1], ['hind' + s, (o: any) => (/^(fem|tib|met|hoofH)/.test(o.bone) && o.bone.endsWith(s) && o.p.y < 7), 4, 1]] as any),
  ['bone antler', (o) => o.bone === 'head' && o.p.y > 13 && o.p.x < -0.6, 14, 0.6],
  ['wood antler', (o) => o.bone === 'head' && o.p.y > 13 && o.p.x > 0.6, 12, 0.6],
];
for (const [label, has, many, bar] of GROUPS) { pts.length = 0; pts.push(...every.filter(has)); lines.push('  // ' + label);
for (let n = 0; n < many; n++) {
  const bad = pts.filter((o) => o.d > 0.25); if (!bad.length) break;
  let best: C | null = null, bg = 0;
  for (let t = 0; t < 160; t++) {
    const u = bad[Math.floor(rnd() * bad.length)], w = bad[Math.floor(rnd() * bad.length)]; if (u.p.distanceTo(w.p) > 4) continue;
    const big = label.includes('antler') ? 0.4 : 1.1, ra = 0.1 + rnd() * big, rb = 0.1 + rnd() * big, k = { a: u.p.clone().addScaledVector(u.n, -ra), c: w.p.clone().addScaledVector(w.n, -rb), ra, rb }, s = gain(k); if (s > bg) { bg = s; best = k; }
  }
  if (!best) continue;
  for (let t = 0, z = 0.4; t < 260; t++, z *= 0.988) { const o: C = best, k = { a: o.a.clone().add(new Vector3(g3(), g3(), g3()).multiplyScalar(z)), c: o.c.clone().add(new Vector3(g3(), g3(), g3()).multiplyScalar(z)), ra: Math.max(0.08, o.ra + g3() * z * 0.5), rb: Math.max(0.08, o.rb + g3() * z * 0.5) }, s = gain(k); if (s > bg) { bg = s; best = k; } }
  if (bg < bar) continue;
  for (const o of pts) o.d = Math.min(o.d, out(o.p, best.a, best.c, best.ra, best.rb));
  lines.push(`  ['${near(best.a)}', ${f(best.a)}, ${best.ra.toFixed(2)}, '${near(best.c)}', ${f(best.c)}, ${best.rb.toFixed(2)}], // ${bg.toFixed(0)}`);
}
{ const d = pts.map((o) => o.d).sort((x, y) => x - y); lines.push('  // left ' + d[Math.floor(d.length * 0.95)].toFixed(2) + ' ' + d[Math.floor(d.length * 0.99)].toFixed(2) + ' ' + d.at(-1)!.toFixed(2)); } }
const d = every.map((o) => o.d).sort((x, y) => x - y); console.log(lines.join('\n')); console.log('left outside: median', d[d.length >> 1].toFixed(2), '95 %', d[Math.floor(d.length * 0.95)].toFixed(2), '99 %', d[Math.floor(d.length * 0.99)].toFixed(2), 'worst', d.at(-1)!.toFixed(2));
