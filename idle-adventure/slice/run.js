// The hero's real run inside the real slice: the same route, moves and gear as on the mountain page, on this page's ground, in its light and shadow.
import * as THREE from 'three';
import { makeHero } from '../mountain/hero.js'; import { makeRun } from '../mountain/route.js'; import { place } from '../mountain/space.js'; import { NEAR } from './routepath.js'; import { slicePath, footing } from './places.js';
// the figure's colours were chosen as seen on the screen; this page's light wants them linear
export const startRun = ({ scene, world, land }) => {
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), real = m => { m.material = skin; const c = m.geometry.attributes.color; const q = m.geometry.attributes.position.array; for (let i = 0; i < c.array.length; i += 3) { const n = Math.sin(Math.floor(q[i] * 23) * 12.9898 + Math.floor(q[i + 1] * 23) * 78.233 + Math.floor(q[i + 2] * 23) * 37.719) * 43758.5453, k = .78 + .34 * (n - Math.floor(n)); for (let j = 0; j < 3; j++) c.array[i + j] = c.array[i + j] ** 2.2 * k; } m.castShadow = m.receiveShadow = true; return m; }, man = makeHero({}, 'vec3 lit(vec3 p,vec3 N,float r){ return vec3(1.); }'); man.group.traverse(m => m.isMesh && real(m));
  const surface = footing(world.kit, land.heightAt), nearAt = (x, y) => { const n = NEAR[x + ',' + y]; if (!n) throw new Error(`route point ${x},${y} is new: run slice/routepath.mjs again`); return n; };
  const run = makeRun({ scene, T: world.T, route: slicePath(world.T), real: true, place: (x, y, n) => new THREE.Vector3(...place(x, y, n)), nearAt, surface, heightAt: land.heightAt, man, gearMesh: f => real(man.make(f)), grain: .25 });
  // after a jump of the clock (or when it is held) the moments before are played first, so that his pose, turn and the ropes are right
  let last = 0; const step = (t, dt) => { const jump = dt <= 0 || Math.abs(t - last - dt) > .5; if (jump) for (let u = Math.max(0, t - 1.6); u < t; u += 1 / 30) run.step(u, 1 / 30); last = t; return run.step(t, jump ? 1 / 30 : dt); };
  return { ...run, step, surface };
};
