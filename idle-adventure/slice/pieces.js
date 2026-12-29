// Everything built by hand (walls, stairs, scaffolds, bridges, beams) with real stone and wood on it.
import * as THREE from 'three';
const KIND = { 0: 'rock', 1: 'brick', 2: 'wood', 3: 'ground', 4: 'roof', 5: 'marble', 6: 'red', 7: 'cream', 8: 'statue', 9: 'step' };
export const pieces = (kit, TEX, land) => {
  const n = kit.pos.length / 9, by = {}; for (let t = 0; t < n; t++) (by[KIND[kit.mat[t * 3] % 20]] ||= []).push(t);
  const mats = {
    wood: new THREE.MeshStandardMaterial({ map: TEX.wood_planks.col, normalMap: TEX.wood_planks.nor || null, roughnessMap: TEX.wood_planks.orm || null, roughness: 1, color: new THREE.Color(.58, .52, .45) }),
    brick: new THREE.MeshStandardMaterial({ map: TEX.brick.col, normalMap: TEX.brick.nor || null, roughnessMap: TEX.brick.orm || null, roughness: .95, color: new THREE.Color(1, .95, .86) }),
    step: new THREE.MeshStandardMaterial({ map: TEX.steps.col, normalMap: TEX.steps.nor || null, roughnessMap: TEX.steps.orm || null, roughness: .95, color: new THREE.Color(.74, .73, .7) }),
    marble: new THREE.MeshStandardMaterial({ color: new THREE.Color(.86, .84, .78), roughness: .55 }), statue: new THREE.MeshStandardMaterial({ color: new THREE.Color(.8, .79, .75), roughness: .5 }),
    roof: new THREE.MeshStandardMaterial({ color: new THREE.Color(.5, .22, .12), roughness: .85 }), red: new THREE.MeshStandardMaterial({ map: TEX.rope.col, normalMap: TEX.rope.nor || null, color: new THREE.Color(.62, .12, .08), roughness: .95, side: THREE.DoubleSide }),
    cream: new THREE.MeshStandardMaterial({ map: TEX.rope.col, normalMap: TEX.rope.nor || null, color: new THREE.Color(.8, .74, .6), roughness: .95, side: THREE.DoubleSide }), rock: new THREE.MeshStandardMaterial({ map: TEX.cliff_a.col, roughness: 1 }), ground: new THREE.MeshStandardMaterial({ map: TEX.ground.col, roughness: 1 }) };
  const SCALE = { wood: [.5, .5], brick: [.28, .28], step: [.5, .5], red: [1.5, 1.5], cream: [1.5, 1.5], rock: [.2, .2], ground: [.25, .25] };
  const group = new THREE.Group(), P = kit.pos, G = kit.grain, TN = 311, TK = new Uint8Array(TN * TN); for (let t = 0; t < P.length; t += 9) { const xs = [P[t], P[t + 3], P[t + 6]], zs = [P[t + 2], P[t + 5], P[t + 8]], x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); if (x1 - x0 > 9 || z1 - z0 > 9) continue; for (let j = Math.floor((z0 + 206) / .6) - 1; j <= Math.floor((z1 + 206) / .6) + 1; j++) for (let i = Math.floor((x0 + 90) / .6) - 1; i <= Math.floor((x1 + 90) / .6) + 1; i++) if (i >= 0 && j >= 0 && i < TN && j < TN) TK[j * TN + i] = 1; }
  const taken = (x, z) => TK[Math.min(TN - 1, Math.max(0, Math.floor((z + 206) / .6))) * TN + Math.min(TN - 1, Math.max(0, Math.floor((x + 90) / .6)))] === 1;
  for (const [kind, list] of Object.entries(by)) { const m = list.length, pos = new Float32Array(m * 9), nor = new Float32Array(m * 9), uv = new Float32Array(m * 6), col = new Float32Array(m * 9), [su, sv] = SCALE[kind] || [.3, .3];
    list.forEach((t, i) => { const o = t * 9, a = [P[o], P[o + 1], P[o + 2]], b = [P[o + 3], P[o + 4], P[o + 5]], c = [P[o + 6], P[o + 7], P[o + 8]], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let f = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const fl = Math.hypot(...f) || 1; f = f.map(x => x / fl);
      pos.set(P.slice(o, o + 9), i * 9); nor.set(kit.nor.slice(o, o + 9), i * 9);
      let U, V; if (kind === 'wood') { const g = [G[o], G[o + 1], G[o + 2]], d = g[0] * f[0] + g[1] * f[1] + g[2] * f[2]; if (Math.abs(d) > .9) { U = Math.abs(f[1]) > .7 ? [1, 0, 0] : [0, 1, 0]; V = [f[1] * U[2] - f[2] * U[1], f[2] * U[0] - f[0] * U[2], f[0] * U[1] - f[1] * U[0]]; } else { U = g; V = [f[1] * g[2] - f[2] * g[1], f[2] * g[0] - f[0] * g[2], f[0] * g[1] - f[1] * g[0]]; } }
      else { const ax = Math.abs(f[0]), ay = Math.abs(f[1]), az = Math.abs(f[2]); if (ay >= ax && ay >= az) { U = [1, 0, 0]; V = [0, 0, 1]; } else { const h = Math.hypot(f[0], f[2]) || 1; U = [-f[2] / h, 0, f[0] / h]; V = [0, 1, 0]; } }
      const off = kind === 'wood' ? (Math.sin(t * 12.9898) * 43758.5453 % 1) : 0;
      [a, b, c].forEach((p, v) => { uv[i * 6 + v * 2] = (p[0] * U[0] + p[1] * U[1] + p[2] * U[2]) * su + off; uv[i * 6 + v * 2 + 1] = (p[0] * V[0] + p[1] * V[1] + p[2] * V[2]) * sv + off * 3; const s = land.open(p[0], p[1] + .1, p[2]), k = .45 + .55 * Math.min(1, s * 1.25), w = kind === 'wood' ? .82 + .3 * Math.abs(Math.sin(Math.floor(t / 12) * 7.31)) : 1; col.set([k * w, k * w, k * w], i * 9 + v * 3); }); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = mats[kind]; mat.vertexColors = true; const mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.name = kind; group.add(mesh); }
  return { group, mats, taken };
};
