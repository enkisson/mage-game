// Small life around the mountain: people on the road and in the village, and smoke over the roofs. They keep to the side of the road that the hero does not use.
import * as THREE from 'three';
import { Shape, V, clamp, smooth, random } from './shapes.js';
import { TRAIL, ROAD } from './land.js';
import { BIG } from './rig.js';
const { sin, cos, PI, hypot, atan2 } = Math, SKIN = '#c98a5e';
// a chunky little person: big head, bright clothes. Legs and arms are swung by the material (look.js)
function person(s, { dress, trim, hair, load }) {
  for (const x of [-1, 1]) { s.turned([[.02, .085], [.5, .1]].map(([y, r]) => [y, r, r, x * .12, 0]), 6, SKIN, 'skin'); s.box(.17, .11, .3, '#5a3420', 'cloth', [x * .12, 0, .05]); if (load !== 'jar') s.turned([[.78, .075], [1.38, .095]].map(([y, r]) => [y, r, r, x * .33, .02]), 6, SKIN, 'skin'); else { s.bar([x * .28, 1.36, 0], [x * .4, 1.66, .04], .13, SKIN, 'skin'); s.bar([x * .4, 1.66, .04], [x * .2, 2.1, 0], .11, SKIN, 'skin'); } }
  s.turned([[.42, .32], [.95, .23], [1.4, .27], [1.5, .1]], 9, i => i ? dress : trim, 'cloth'); s.turned([[.92, .25], [1.0, .25]], 9, trim, 'cloth'); s.ball(.23, SKIN, 'skin', [0, 1.72, .01]); s.ball(.245, hair, 'cloth', [0, 1.78, -.045], { squash: [1.02, .92, 1] });
  if (load === 'jar') s.turned([[2.0, .1], [2.12, .24], [2.34, .26], [2.52, .12], [2.62, .17]], 9, i => i === 1 ? '#3f2a20' : '#d9763a', 'stone'); if (load === 'basket') { s.turned([[.86, .16], [1.12, .24]], 8, '#b98545', 'wood', {}); s.at([.34, 0, .3], () => { s.turned([[.72, .15], [.98, .23]], 8, '#b98545', 'wood'); for (let i = 0; i < 5; i++) s.ball(.09, i % 2 ? '#e8b23a' : '#c9352b', 'cloth', [cos(i * 1.3) * .11, 1.0, sin(i * 1.3) * .11], { detail: 0 }); }); }
  if (load === 'hat') s.turned([[1.86, .42], [1.9, .4], [1.93, .2], [2.08, .12]], 10, '#e9cf87', 'cloth'); }
const KINDS = [{ dress: '#2f8fd0', trim: '#fff1d0', hair: '#5a3418', load: 'jar' }, { dress: '#f2b632', trim: '#c9412f', hair: '#2c1a10', load: 'hat' }, { dress: '#d4473a', trim: '#fff1d0', hair: '#3a2417', load: 'basket' }];
// a way moved to one side, with its length
const lane = (P, side) => { const L = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz); return [p[0] - dz / l * side, p[1] + dx / l * side]; }), len = [0]; for (let i = 1; i < L.length; i++) len.push(len[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { L, len, all: len.at(-1) }; };
const FRONT = lane(TRAIL.filter(p => p[0] > -31 && p[0] < 55), 1.6), SIDE = lane(ROAD, .7);
// from: the tier they come with. way, kind, where on the way they start, speed (minus: the other direction)
const WHO = [[3, FRONT, 0, .2, 1.5], [3, FRONT, 1, .66, -1.35], [6, SIDE, 2, .1, 1.3], [6, FRONT, 2, .5, 1.4], [6, SIDE, 1, .6, -1.25], [13, FRONT, 0, .88, -1.45], [13, SIDE, 0, .42, 1.2], [13, FRONT, 1, .04, 1.55], [17, SIDE, 2, .84, -1.3], [17, FRONT, 2, .35, -1.4]];

export class Folk {
  constructor(world, floor, board) {
    this.w = world; this.floor = floor; this.mesh = KINDS.map((k, i) => { const s = new Shape(20 + i); person(s, k); const m = new THREE.InstancedMesh(s.geometry(), world.M.folk, 5); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; world.scene.add(m); return m; }); const r = random(9); this.who = WHO.map(([from, way, kind, at, v]) => ({ from, way, kind, at: at * way.all, v, off: (r() - .5) * .5, yaw: null, y: null }));
    for (const w of [FRONT, SIDE]) this.height(w, 0); this.smoke = board(40, 'float a=fract(uTime*.1+fract(spot.w*97.));c.xyz+=(viewMatrix*vec4(a*a*2.6+sin(uTime*.5+a*5.+spot.x)*.25*a,a*7.5,a*.4,0.)).xyz;o=position.xy*floor(spot.w)*(.3+.8*a);id=a;', 'float d=length(q)+(n3(vec3(q*1.7+id*3.,id*4.))-.5)*.9;gl_FragColor=vec4(mix(vec3(1.05,1.03,1.),vec3(.24,.23,.27),uStorm),smoothstep(1.,.25,d)*.95*(1.-id*id)*smoothstep(0.,.08,id));', {}, THREE.NormalBlending); world.scene.add(this.smoke); }
  // smoke rises where a chimney stands. The part behind the comma of the size says how far each cloud is
  chimneys(list) { const a = this.smoke.geometry.attributes.spot; let n = 0; for (const m of list.slice(0, 8)) for (let i = 0; i < 5; i++) a.setXYZW(n++, m.p.x, m.p.y, m.p.z, 4 + (i / 5 + m.p.x * .13 % .2 + .4) % 1 / 97 * 96); a.needsUpdate = true; this.smoke.geometry.instanceCount = n; }
  // how high the ground lies along a way, looked up once
  height(way, d) { const H = way.h ??= (() => { const n = Math.ceil(way.all * 2), out = []; for (let j = 0; j <= n; j++) { const e = j / n * way.all; let i = 1; while (i < way.len.length - 1 && way.len[i] < e) i++; const k = (e - way.len[i - 1]) / (way.len[i] - way.len[i - 1]), a = way.L[i - 1], b = way.L[i]; out.push(this.floor(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)); } return out; })(), u = clamp(d / way.all) * (H.length - 1), i = Math.min(H.length - 2, Math.floor(u)); return H[i] + (H[i + 1] - H[i]) * (u - i); }
  update(dt, t) {
    const n = [0, 0, 0], h = this.w.hero.feetAt; for (const p of this.who) { if (this.w.tier < p.from) continue; const { L, len, all } = p.way, d = ((p.at + t * p.v) % all + all) % all; let i = 1; while (i < len.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1]), a = L[i - 1], b = L[i], s = Math.sign(p.v); let x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; const yaw = atan2((b[0] - a[0]) * s, (b[1] - a[1]) * s), y = this.height(p.way, d) + .05;
      if (p.yaw === null || dt > .3) p.yaw = yaw; let e = yaw - p.yaw; e -= Math.round(e / 2 / PI) * 2 * PI; p.yaw += e * Math.min(1, dt * 4); const end = smooth(0, 2, Math.min(d, all - d)); m4.compose(at.set(x + cos(yaw) * p.off, y, z - sin(yaw) * p.off), q.setFromAxisAngle(Y, p.yaw), one.setScalar(Math.max(.001, end * BIG))); this.mesh[p.kind].setMatrixAt(n[p.kind]++, m4); }
    this.mesh.forEach((m, i) => { m.count = n[i]; if (n[i]) m.instanceMatrix.needsUpdate = true; }); }
}
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0), one = V(), at = V();
