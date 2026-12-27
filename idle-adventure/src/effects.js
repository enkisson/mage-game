// What makes a hit feel like one: coins that burst out and stay lying about, ribbons behind fast points, sparks, flashes and rings in the dust.
import * as THREE from 'three';
import { Shape, V, clamp, lerp, smooth, random, TAU } from './shapes.js';
import { B } from './rig.js';
const { sin, cos, PI } = Math, m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), one = V(), p = V(), FLAT = new THREE.Quaternion();

// small hard things that fly, bounce and come to rest: coins and chips of stone
class Bits {
  constructor(scene, material, geometry, n, { high, life, bounce = .42, grow = 1 }) { Object.assign(this, { n, high, life, bounce, grow, list: [], next: 0, rand: random(n) }); const s = this.mesh = new THREE.InstancedMesh(geometry, material, n); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = true; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(s); m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) { s.setMatrixAt(i, m); this.list.push(null); } }
  // floor: height where it will come down; piles: how high things already lie there
  // lies down flat on a slope
  rest(c) { if (!this.land) return; const y = c.p.y + .4, f = (x, z) => { const g = this.land(c.p.x + x, c.p.z + z, y) - (c.floor - c.lift); return Math.abs(g) < .3 ? g / .16 : 0; }; c.slope = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(f(0, .16)), 0, Math.atan(f(.16, 0)))); }
  add(at, v, floor, size = 1, lift = 0) { const i = this.next; this.next = (i + 1) % this.n; const r = this.rand; this.list[i] = { p: at.clone(), v, floor, lift, size, t: 0, a: r() * TAU, w: (r() - .5) * 26, b: r() * TAU, tilt: (r() - .5) * .5, wait: r() * 2.2, still: false }; }
  update(dt) {
    let any = false, live = 0; this.list.forEach((c, i) => { if (!c) return; live++; c.t += dt; const end = this.life + c.wait - c.t; if (end < 0) { this.list[i] = null; m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, m); any = true; return; }
      if (c.still && end > .3) return; if (!c.still) { c.v.y -= 19 * dt; c.p.addScaledVector(c.v, dt); c.a += c.w * dt; if (c.p.y < c.floor + this.high && c.v.y < 0) { const g = this.land ? this.land(c.p.x, c.p.z, c.p.y + .5) + c.lift : c.floor; if (g < c.p.y - this.high - .12 && g > c.p.y - 12) { c.floor = g; } else { if (g > -50) c.floor = Math.max(g, c.floor - .5); c.p.y = c.floor + this.high; if (c.v.y > -2.2) { c.still = true; this.rest(c); } else { c.v.y *= -this.bounce; c.v.x *= .5; c.v.z *= .5; c.w *= .6; } } } }
      e.set(c.still ? c.tilt * .5 : c.a, c.b, c.still ? c.tilt : c.a * .4); q.setFromEuler(e); if (c.still && c.slope) q.premultiply(c.slope); const s = c.size * smooth(0, .07, c.t) * smooth(0, .3, end); m.compose(p.copy(c.p).setY(c.p.y + (end < .3 ? (.3 - end) * 2.5 : 0)), q, one.setScalar(Math.max(.001, s))); this.mesh.setMatrixAt(i, m); any = true; }); this.mesh.visible = live > 0; if (any) this.mesh.instanceMatrix.needsUpdate = true; }
  clear() { m.makeScale(0, 0, 0); this.list.forEach((c, i) => { if (c) { this.list[i] = null; this.mesh.setMatrixAt(i, m); } }); this.mesh.instanceMatrix.needsUpdate = true; }
}

// a ribbon of light behind something fast: `a` its point, `b` a little further in
const N = 18;
class Ribbon {
  constructor(scene, color) { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'attribute vec2 k;varying vec2 q;void main(){q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform vec3 c;void main(){float a=q.x*q.x;gl_FragColor=vec4(mix(c,vec3(2.),smoothstep(.72,1.,q.y)*.8)*a*smoothstep(0.,.9,q.y+.12)*1.25,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh); this.pts = []; }
  // body: where the person is, so that running alone draws nothing
  update(dt, a, b, body, fresh, strength = 1) {
    const L = this.pts; for (const s of L) s.t += dt; if (fresh) L.length = 0; if (a && dt > 0) { const l = L[0], v = l ? a.clone().sub(l.a).sub(body.clone().sub(l.body)).length() / dt : 0; L.unshift({ a: a.clone(), b: b.clone(), body: body.clone(), t: 0, k: strength * smooth(9, 21, v) }); } while (L.length > N || (L.length && L.at(-1).t > .2)) L.pop();
    const P = this.mesh.geometry.attributes.position, K = this.mesh.geometry.attributes.k; let on = false; for (let i = 0; i < N; i++) { const s = L[Math.min(i, L.length - 1)]; if (!s) break; const k = i < L.length ? s.k * clamp(1 - s.t / .2) : 0; on ||= k > .02; P.setXYZ(i * 2, s.b.x, s.b.y, s.b.z); P.setXYZ(i * 2 + 1, s.a.x, s.a.y, s.a.z); K.setXY(i * 2, k, 0); K.setXY(i * 2 + 1, k, 1); } this.mesh.visible = on && L.length > 1; if (on) { P.needsUpdate = true; K.needsUpdate = true; } }
}

export class Effects {
  // board: maker of squares that face the viewer (world.js). ground(x, z, y): height below a point
  constructor(scene, M, board) {
    const s = new Shape(6); s.turned([[-.035, .19], [.035, .19]], 9, '#ffc93a', 'gold'); s.turned([[.036, .12], [.05, .1]], 6, '#ffe9a0', 'gold'); this.coins = new Bits(scene, M.prop, s.geometry(), 460, { high: .05, life: 9 }); const r = new Shape(7); r.ball(.2, '#b3a184', 'stone', [0, 0, 0], { rough: .35, detail: 0 }); this.chips = new Bits(scene, M.prop, r.geometry(), 60, { high: .1, life: 2.2, bounce: .3 });
    this.tip = new Ribbon(scene, '#ffd98a'); this.head = new Ribbon(scene, '#ff9a4a'); this.rand = random(41);
    this.flash = board(8, '', `float r=length(q),a=atan(q.y,q.x);float s=pow(abs(cos(a*2.+id*6.)),30.)*smoothstep(.6,.05,r)*.35;float g=smoothstep(.34,.0,r);gl_FragColor=vec4(mix(vec3(2.4,1.7,.8),vec3(1.3,1.8,2.9),uStorm)*(s*1.1+g*g*1.6),1.);`);
    this.spark = board(70, '', `float d=1.-length(q);gl_FragColor=vec4(mix(vec3(2.6,1.5,.5),vec3(1.2,1.8,3.),uStorm)*smoothstep(0.,.8,d),1.);`); scene.add(this.flash, this.spark); this.flashes = []; this.bits = [];
    this.ball = { t: 9, d: 0, r: 1, m: new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec3 n,v,p;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v,p;uniform float k,t;void main(){float f=1.-abs(dot(n,v)),r=pow(f,2.6),w=.5+.5*sin(p.y*16.-t*2.2+sin(p.x*7.+t)*1.3);gl_FragColor=vec4(mix(vec3(.62,.66,.72),vec3(1.5,1.55,1.65),r),(.13+.6*r+.07*w*f)*k);}' })) }; this.ball.m.renderOrder = 5; this.ball.m.frustumCulled = false; scene.add(this.ball.m);
    this.waves = Array.from({ length: 3 }, () => { const w = new THREE.Mesh(new THREE.RingGeometry(.62, 1, 48).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying float r;void main(){r=length(position.xz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float r;uniform float k;void main(){float a=smoothstep(.62,.9,r)*smoothstep(1.,.93,r);gl_FragColor=vec4(vec3(1.,.9,.7),a*k);\n#include <colorspace_fragment>\n}' })); w.visible = false; w.frustumCulled = false; w.renderOrder = 5; scene.add(w); return { m: w, t: 9, s: 1 }; }); this.puffs = []; }
  // a thin grey bubble in which time runs slower
  bubble(at, r, d) { const b = this.ball; b.t = 0; b.d = d; b.r = r; b.m.position.copy(at); }
  // coins out of a body. rig: how it stood; push: direction and speed they are thrown in
  burst(rig, size, ground, push, n) { this.coins.land = ground; const c = V(), r = this.rand, hips = rig.at(0, V()), heaps = new Map(), far = 1 + .6 * smooth(-6, -26, hips.z); /* the camp lies far back: bigger coins, or nobody sees them */ for (let i = 0; i < n; i++) { rig.at(1 + (i * 7) % 21, c); c.x += (r() - .5) * .3; c.y += (r() - .3) * .3; c.z += (r() - .5) * .3; const a = r() * TAU, k = 1.1 + r() * 1.9, v = V(sin(a) * k, (3.4 + r() * 4.4) * (.7 + .3 * far), cos(a) * k); if (push) { v.x = v.x * .55 + push.x * (.45 + r() * .7); v.z = v.z * .55 + push.z * (.45 + r() * .7); v.y *= .8; }
      const y0 = hips.y - .9 * size, h = c.y - y0, t = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 38 * h))) / 19, x = c.x + v.x * t, z = c.z + v.z * t; let g = ground(x, z, c.y + .4); if (g < c.y - 9 || g < -50) g = y0; const key = Math.round(x / .4) + ':' + Math.round(z / .4), lie = heaps.get(key) || 0; heaps.set(key, lie + 1); this.coins.add(c, v, g + lie * .055, (.85 + r() * .4) * far, lie * .055); }
    this.hit(rig.at(B.spine2, V()), .95 * Math.sqrt(size), 8); }
  hit(at, size = 1, sparks = 10) { this.flashes.unshift({ p: at.clone(), t: 0, s: size }); this.flashes.length = Math.min(8, this.flashes.length); for (let i = 0; i < sparks; i++) { const a = this.rand() * TAU, k = 3 + this.rand() * 6; this.bits.unshift({ p: at.clone(), v: V(sin(a) * k, 1 + this.rand() * 5, cos(a) * k), t: 0, l: .22 + this.rand() * .3 }); } this.bits.length = Math.min(70, this.bits.length); }
  // a hold breaks off the stone: a few pieces fall past the climber to the ground far below
  crumble(at, n, floor) { for (let i = 0; i < 9; i++) { const v = n.clone().multiplyScalar(1.6 + this.rand() * 1.8); v.x += (this.rand() - .5) * 2; v.y += this.rand() * 1.6; this.chips.add(at.clone(), v, floor, .5 + this.rand() * .7); } }
  slam(at, size, ground) { const w = this.waves.reduce((a, b) => a.t > b.t ? a : b); w.t = 0; w.s = size; w.m.position.copy(at).setY(at.y + .12); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + this.rand(), k = 2 + this.rand() * 4 * size, v = V(sin(a) * k, 4 + this.rand() * 5, cos(a) * k), x = at.x + v.x * .7, z = at.z + v.z * .7, g = ground(x, z, at.y + .8); this.chips.add(at.clone(), v, Math.abs(g - at.y) < 3 ? g : at.y, .6 + this.rand() * 1.1 * size); } }
  ring(at, size) { const w = this.waves.reduce((a, b) => a.t > b.t ? a : b); w.t = 0; w.s = size * .5; w.m.position.copy(at).setY(at.y + .15); }
  update(dt, run) { this.coins.update(dt); this.chips.update(dt); const f = this.flash.geometry, F = f.attributes.spot; this.flashes = this.flashes.filter(x => (x.t += dt) < .2); this.flashes.forEach((x, i) => F.setXYZW(i, x.p.x, x.p.y, x.p.z, x.s * (1.4 + 2.2 * smooth(0, .07, x.t)) * (1 - smooth(.07, .2, x.t)))); F.needsUpdate = true; f.instanceCount = this.flashes.length;
    const g = this.spark.geometry, S = g.attributes.spot; this.bits = this.bits.filter(x => (x.t += dt) < x.l); this.bits.forEach((x, i) => { x.v.y -= 16 * dt; x.p.addScaledVector(x.v, dt); S.setXYZW(i, x.p.x, x.p.y, x.p.z, .3 * (1 - x.t / x.l)); }); S.needsUpdate = true; g.instanceCount = this.bits.length;
    const b = this.ball; b.t += dt; const out = clamp((b.t - b.d) / .22); b.m.visible = b.t < b.d + .22; if (b.m.visible) { const g = 1 - (1 - clamp(b.t / .28)) ** 3; b.m.scale.setScalar(b.r * g * (1 + .25 * out)); b.m.material.uniforms.k.value = 1 - out; b.m.material.uniforms.t.value = b.t; }
    for (const w of this.waves) { w.t += dt; const k = w.t / .55; w.m.visible = k < 1; if (k < 1) { w.m.scale.setScalar(.3 + 4.6 * w.s * (1 - (1 - k) ** 2.4)); w.m.material.uniforms.k.value = (1 - k) ** 1.4 * .85; } } }
}

// Blocks on the beach for the next step: they pile up as the money comes in, eight make the price
const PILE = [[-1.95, 0], [-.65, 0], [.65, 0], [1.95, 0], [-1.3, 1], [0, 1], [1.3, 1], [0, 2]];
export class Stock {
  constructor(scene, M, at, turn) {
    const b = new Shape(3); b.box(1.22, .74, .86, '#f1e9da', 'marble', [0, 0, 0], 0, .07); const s = this.mesh = new THREE.InstancedMesh(b.geometry(), M.prop, PILE.length); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = true; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.at = at; this.turn = turn; this.k = PILE.map(() => 0); this.was = -1;
    const w = new Shape(4); for (const z of [-.42, .42]) w.bar([-3.1, .06, z], [3.1, .06, z], .2, '#6b452c', 'wood'); for (let i = -4; i <= 4; i++) w.box(.42, .12, 1.5, i % 2 ? '#8a5f3d' : '#946843', 'wood', [i * .62, .2, 0]); for (const x of [-2.9, 2.9]) for (const z of [-.5, .5]) w.bar([x * .72, -1.1, z], [x * .72, .1, z], .16, '#5c3a24', 'wood'); const f = this.deck = new THREE.Mesh(w.geometry(), M.prop); f.castShadow = f.receiveShadow = true; f.position.copy(at); f.rotation.y = turn; scene.add(s, f); this.update(0, 0);
  }
  // full: share of the price that is there already
  update(dt, full) {
    const n = Math.floor(clamp(full) * PILE.length + 1e-6), c = Math.cos(this.turn), u = Math.sin(this.turn); let any = this.was < 0; this.was = n;
    PILE.forEach(([x, row], i) => { const to = i < n ? 1 : 0, k = this.k[i]; if (k === to && !any) return; any = true; this.k[i] = to ? Math.min(1, k + dt * 2.6) : Math.max(0, k - dt * 5); const h = this.k[i], drop = to ? (1 - h) ** 2 * 1.4 + Math.abs(Math.sin(h * 7)) * (1 - h) * .3 : (1 - h) * .9, s = Math.max(.001, smooth(0, .35, h)); q.setFromEuler(e.set(0, this.turn + (i * 37 % 7 - 3) * .025, 0)); m.compose(p.set(this.at.x + x * c, this.at.y + .64 + row * .76 + drop, this.at.z - x * u), q, one.setScalar(s)); this.mesh.setMatrixAt(i, m); }); if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
