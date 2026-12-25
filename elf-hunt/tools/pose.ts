// How a broken leg leaves it: how far each front leg is folded, and how far the skin is stretched. npx vite-node tools/pose.ts
import { Vector3 } from 'three';
import { World, height } from '../src/world';
import { Beast } from '../src/beast';
import { elkGeometry } from '../src/elk-skin';
import { BONES, BONE_INDEX, BoneName, J, mirror } from '../src/elk-rig';
const g = elkGeometry(), P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, I = g.index!, t = new Vector3(), s = new Vector3();
const skin = (b: Beast, v: number, o: Vector3) => { s.set(P.getX(v), P.getY(v), P.getZ(v)); o.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = SW.getComponent(v, j); if (w) o.addScaledVector(t.copy(s).applyMatrix4(b.bones[SI.getComponent(v, j)]), w); } return o; };
for (const leg of (process.argv[2] ?? '2,3,0,1').split(',').map(Number)) {
  const b = new Beast(new World()); for (let k = 0; k < (leg > 1 ? 660 : 300); k++) b.update(1 / 60, false);
  b.strike(b.legs[leg]); b.strike(b.legs[leg]);
  for (let k = 0; k < 198; k++) b.update(1 / 60, false);
  const at = (n: BoneName, p: Vector3) => p.clone().applyMatrix4(b.bones[BONE_INDEX[n]]), up = (p: Vector3) => p.y - height(p.x, p.z);
  console.log(`leg ${leg}`);
  for (const sd of [1, -1]) {
    const L = sd > 0 ? 'L' : 'R', q = (n: string, p: Vector3) => at((n + L) as BoneName, mirror(p, sd)), S = q('hum', J.shoulder), E = q('rad', J.elbow), C = q('can', J.carpus), F = q('can', J.fetF), H = q('fem', J.hip), T = q('tib', J.stifle), K = q('met', J.hock), G = q('met', J.fetH);
    const ang = (a: Vector3, m: Vector3, c: Vector3) => Math.round((a.clone().sub(m).angleTo(c.clone().sub(m)) * 180) / Math.PI);
    console.log(`  ${L} shoulder ${up(S).toFixed(2)} elbow ${up(E).toFixed(2)} (${ang(S, E, C)} deg, at rest ${ang(J.shoulder, J.elbow, J.carpus)}) knee ${up(C).toFixed(2)} (${ang(E, C, F)}) reach ${S.distanceTo(F).toFixed(2)} of ${(J.shoulder.distanceTo(J.elbow) + J.elbow.distanceTo(J.carpus) + J.carpus.distanceTo(J.fetF)).toFixed(2)} | hip ${up(H).toFixed(2)} stifle ${up(T).toFixed(2)} hock ${up(K).toFixed(2)} fetlock ${up(G).toFixed(2)}`);
  }
  const a = new Vector3(), c = new Vector3(), n: Record<string, number[]> = {};
  for (let i = 0; i < I.count; i++) { const v = I.getX(i), w = I.getX(i % 3 === 2 ? i - 2 : i + 1), L0 = Math.hypot(P.getX(v) - P.getX(w), P.getY(v) - P.getY(w), P.getZ(v) - P.getZ(w)); if (L0 < 0.02) continue; const k = skin(b, v, a).distanceTo(skin(b, w, c)) / L0, m = (n[BONES[SI.getX(v)]] ??= [0, 0, 0]); m[2] = Math.max(m[2], k); if (k > 2) m[0]++; if (k > 3) m[1]++; }
  console.log('  stretched >2x/>3x/most:', Object.entries(n).filter((e) => e[1][0] > 30).map(([k, m]) => `${k} ${m[0]}/${m[1]}/${m[2].toFixed(1)}`).join('  '));
}
