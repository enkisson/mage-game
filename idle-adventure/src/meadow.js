// The ground of the headland, soft and drawn in detail, and the grass on it that bends when the wind runs over the hill.
import * as THREE from 'three';
import { Shape, V, clamp, lerp, random } from './shapes.js';
import { groundShape, land, SEA, trailAt, roadAt, field } from './land.js';
import { onLedge, onStairs, noise } from './sculpt.js';
import { HOUSES } from './decks.js';
const { sin, cos } = Math;

// joins the corners that lie at the same place: soft light and colours that run into each other. soil: how much grass, path, rock
export function groundParts() {
  const g = groundShape(), n = g.stepsAt / 3, seen = new Map(), at = new Uint32Array(n), pos = [], col = [], nor = [], soil = [], count = [], a = V(), b = V(), c = V();
  for (let i = 0; i < n; i++) { const k = Math.round(g.pos[i * 3] * 50) + ',' + Math.round(g.pos[i * 3 + 2] * 50); let j = seen.get(k); if (j === undefined) { seen.set(k, j = count.length); count.push(0); pos.push(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); col.push(0, 0, 0); nor.push(0, 0, 0); soil.push(0, 0, 0); } at[i] = j; }
  for (let t = 0; t < n / 3; t++) { const [i, j, k] = [at[t * 3], at[t * 3 + 1], at[t * 3 + 2]]; a.fromArray(pos, i * 3); b.fromArray(pos, j * 3).sub(a); c.fromArray(pos, k * 3).sub(a); b.cross(c); for (const [q, s] of [[i, 0], [j, 1], [k, 2]]) { count[q]++; soil[q * 3 + g.soil[t]]++; for (let x = 0; x < 3; x++) { col[q * 3 + x] += g.col[(t * 3 + s) * 3 + x]; nor[q * 3 + x] += b.getComponent(x); } } }
  count.forEach((m, q) => { a.fromArray(nor, q * 3).normalize().toArray(nor, q * 3); for (let x = 0; x < 3; x++) { col[q * 3 + x] /= m; soil[q * 3 + x] /= m; } });
  const o = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['color', col], ['soil', soil]]) o.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); o.setIndex(new THREE.BufferAttribute(at, 1)); o.computeBoundingSphere();
  const s = new Shape(3); for (const k of ['pos', 'col', 'fin']) s[k] = g[k].slice(g.stepsAt); return [o, s.geometry()];
}

// where grass can stand: not on ways, rock, sand or fields, and not under houses, the camp and the cart
const free = (x, z) => { const y = land(x, z); if (y < SEA + 1.7 || trailAt(x, z) < 1.95 + noise(x * .8, 3, z * .8) || roadAt(x, z) < 1.7 || onStairs(x, z)[0] < 2) return false; if (x > 15.4 && z > -25 && z < 8 && field(x, z) > 0) return false; if (Math.abs(land(x + .5, z) - y) + Math.abs(land(x, z + .5) - y) > .42) return false;
  for (const [q, w, r] of [[-9.4, 21.6, 1.7], [-14, 19.6, 2.3], [-9.4, 18.4, .9], [9.2, 18.6, 2.5]]) if (Math.hypot(x - q, z - w) < r) return false; return !HOUSES.some(h => Math.hypot(x - (h.x ?? h[0]), z - (h.z ?? h[1])) < 2.4); };
export function tufts(count, floor) {
  const pos = [], tip = [], r = random(17), g = new THREE.InstancedBufferGeometry(); // five blades, each a slim bent triangle
  for (let i = 0; i < 5; i++) { const a = i * 2.51 + .4, d = .05 + .05 * i, x = sin(a) * d, z = cos(a) * d, h = .62 + .38 * r(), l = .16 + .12 * r(), w = .045, u = cos(a * 1.7) * w, v = sin(a * 1.7) * w; pos.push(x - u, -.05, z - v, x + u, -.05, z + v, x + sin(a) * l, h, z + cos(a) * l); tip.push(0, 0, 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1));
  const P = [], q = random(23); for (let n = 0; P.length < count && n < count * 12; n++) { const x = -19 + 50 * q(), z = -21 + 50 * q(); if (noise(x * .33, 8, z * .33) < -.28 + .5 * q() - .25) continue; if (!free(x, z) || floor(x, z) > land(x, z) + .02) continue; P.push(x, land(x, z), z, .34 + .34 * q() ** 2); if (P.length >= count * 4) break; }
  for (let n = 0; n < 5200; n++) { const x = -14 + 27 * q(), z = 6 + 14 * q(), f = onLedge(x, z); if (f < 1.45 || onStairs(x, z)[0] < 1.6 || f + 1.6 * noise(x * .5, 8, z * .5) > 2.5) continue; const y = floor(x, z); if (y < land(x, z) + 1 || Math.abs(floor(x + .4, z) - y) + Math.abs(floor(x, z + .4) - y) > .3) continue; P.push(x, y - .03, z, .22 + .26 * q() ** 2); } // a little of it on the ledges, beside the path
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.instanceCount = P.length / 4; g.boundingSphere = new THREE.Sphere(V(4, -4, 1), 42); return g;
}
// poppies in a few clusters
export function poppies(floor) { const s = new Shape(6), r = random(9); for (const [cx, cz, n] of [[-12.4, 21.8, 8], [6.6, 20.4, 5], [13, 19.6, 6], [-16.6, 12, 7], [1.6, 25.4, 5], [-6.6, 25.6, 5], [19, 11, 6]]) for (let i = 0; i < n; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 1.5, x = cx + sin(a) * d, z = cz + cos(a) * d; if (!free(x, z) || floor(x, z) > land(x, z) + .02) continue; const y = land(x, z), h = .42 + .3 * r(), t = V(x + .06, y + h, z); s.bar([x, y - .05, z], [t.x, t.y, t.z], .025, '#5f7a34', 'sway'); s.at([t.x, t.y - .04, t.z], [.25 * r(), r() * 6, .3 * r()], () => { s.turned([[0, .03], [.1, .16], [.15, .13]], 6, (k, j) => j % 2 ? '#d8321f' : '#ee4a2c', 'sway'); }); } return s.geometry(); }
