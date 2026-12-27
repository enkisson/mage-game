// What makes a hit feel like one: coins that burst out and stay lying about, ribbons behind fast points, sparks, flashes and rings in the dust.
import * as THREE from 'three';
import { Shape, V, clamp, lerp, smooth, random, TAU } from './shapes.js';
import { B } from './rig.js';
const { sin, cos, PI } = Math, m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), one = V(), p = V(), FLAT = new THREE.Quaternion();

// small hard things that fly, bounce and come to rest: coins and chips of stone
class Bits {
  constructor(scene, material, geometry, n, { high, life, bounce = .42, grow = 1 }) { Object.assign(this, { n, high, life, bounce, grow, list: [], next: 0, rand: random(n) }); const s = this.mesh = new THREE.InstancedMesh(geometry, material, n); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = true; s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(s); m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) { s.setMatrixAt(i, m); this.list.push(null); } }
  // floor: height where it will come down; piles: how high things already lie there
  add(at, v, floor, size = 1) { const i = this.next; this.next = (i + 1) % this.n; const r = this.rand; this.list[i] = { p: at.clone(), v, floor, size, t: 0, a: r() * TAU, w: (r() - .5) * 26, b: r() * TAU, tilt: (r() - .5) * .5, wait: r() * 2.2, still: false }; }
  update(dt) {
    let any = false, live = 0; this.list.forEach((c, i) => { if (!c) return; live++; c.t += dt; const end = this.life + c.wait - c.t; if (end < 0) { this.list[i] = null; m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, m); any = true; return; }
      if (c.still && end > .3) return; if (!c.still) { c.v.y -= 19 * dt; c.p.addScaledVector(c.v, dt); c.a += c.w * dt; if (c.p.y < c.floor + this.high && c.v.y < 0) { c.p.y = c.floor + this.high; if (c.v.y > -2.2) { c.still = true; c.lie = 0; } else { c.v.y *= -this.bounce; c.v.x *= .5; c.v.z *= .5; c.w *= .6; } } }
      e.set(c.still ? c.tilt * .5 : c.a, c.b, c.still ? c.tilt : c.a * .4); q.setFromEuler(e); const s = c.size * smooth(0, .07, c.t) * smooth(0, .3, end); m.compose(p.copy(c.p).setY(c.p.y + (end < .3 ? (.3 - end) * 2.5 : 0)), q, one.setScalar(Math.max(.001, s))); this.mesh.setMatrixAt(i, m); any = true; }); this.mesh.visible = live > 0; if (any) this.mesh.instanceMatrix.needsUpdate = true; }
  clear() { m.makeScale(0, 0, 0); this.list.forEach((c, i) => { if (c) { this.list[i] = null; this.mesh.setMatrixAt(i, m); } }); this.mesh.instanceMatrix.needsUpdate = true; }
}

// a ribbon of light behind something fast: `a` its point, `b` a little further in
const N = 18;
class Ribbon {
  constructor(scene, color) { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'attribute vec2 k;varying vec2 q;void main(){q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform vec3 c;void main(){float a=q.x*q.x;gl_FragColor=vec4(mix(c,vec3(2.),smoothstep(.72,1.,q.y)*.8)*a*smoothstep(0.,.9,q.y+.12)*1.25,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh); this.pts = []; }
  // body: where the person is, so that running alone draws nothing
  update(dt, a, b, body, fresh) {
    const L = this.pts; for (const s of L) s.t += dt; if (fresh) L.length = 0; if (a && dt > 0) { const l = L[0], v = l ? a.clone().sub(l.a).sub(body.clone().sub(l.body)).length() / dt : 0; L.unshift({ a: a.clone(), b: b.clone(), body: body.clone(), t: 0, k: smooth(9, 21, v) }); } while (L.length > N || (L.length && L.at(-1).t > .2)) L.pop();
    const P = this.mesh.geometry.attributes.position, K = this.mesh.geometry.attributes.k; let on = false; for (let i = 0; i < N; i++) { const s = L[Math.min(i, L.length - 1)]; if (!s) break; const k = i < L.length ? s.k * clamp(1 - s.t / .2) : 0; on ||= k > .02; P.setXYZ(i * 2, s.b.x, s.b.y, s.b.z); P.setXYZ(i * 2 + 1, s.a.x, s.a.y, s.a.z); K.setXY(i * 2, k, 0); K.setXY(i * 2 + 1, k, 1); } this.mesh.visible = on && L.length > 1; if (on) { P.needsUpdate = true; K.needsUpdate = true; } }
}

export class Effects {
  // board: maker of squares that face the viewer (world.js). ground(x, z, y): height below a point
  constructor(scene, M, board) {
    const s = new Shape(6); s.turned([[-.035, .19], [.035, .19]], 9, '#ffc93a', 'gold'); s.turned([[.036, .12], [.05, .1]], 6, '#ffe9a0', 'gold'); this.coins = new Bits(scene, M.prop, s.geometry(), 460, { high: .05, life: 9 }); const r = new Shape(7); r.ball(.2, '#b3a184', 'stone', [0, 0, 0], { rough: .35, detail: 0 }); this.chips = new Bits(scene, M.prop, r.geometry(), 60, { high: .1, life: 2.2, bounce: .3 });
    this.tip = new Ribbon(scene, '#ffd98a'); this.head = new Ribbon(scene, '#ff9a4a'); this.rand = random(41);
    this.flash = board(8, '', `float r=length(q),a=atan(q.y,q.x);float s=pow(abs(cos(a*2.+id*6.)),18.)*smoothstep(1.,.05,r)+pow(abs(cos(a*3.+1.+id*9.)),26.)*smoothstep(.7,.0,r);float g=smoothstep(.5,.0,r);gl_FragColor=vec4(mix(vec3(2.4,1.7,.8),vec3(1.3,1.8,2.9),uStorm)*(s*1.1+g*g*1.6),1.);`);
    this.spark = board(70, '', `float d=1.-length(q);gl_FragColor=vec4(mix(vec3(2.6,1.5,.5),vec3(1.2,1.8,3.),uStorm)*smoothstep(0.,.8,d),1.);`); scene.add(this.flash, this.spark); this.flashes = []; this.bits = [];
    this.waves = Array.from({ length: 3 }, () => { const w = new THREE.Mesh(new THREE.RingGeometry(.62, 1, 48).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying float r;void main(){r=length(position.xz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float r;uniform float k;void main(){float a=smoothstep(.62,.9,r)*smoothstep(1.,.93,r);gl_FragColor=vec4(vec3(1.,.9,.7),a*k);\n#include <colorspace_fragment>\n}' })); w.visible = false; w.frustumCulled = false; w.renderOrder = 5; scene.add(w); return { m: w, t: 9, s: 1 }; }); this.puffs = []; }
  // coins out of a body. rig: how it stood; push: direction and speed they are thrown in
  burst(rig, size, ground, push, n) { const c = V(), r = this.rand, hips = rig.at(0, V()), heaps = new Map(); for (let i = 0; i < n; i++) { rig.at(1 + (i * 7) % 21, c); c.x += (r() - .5) * .3; c.y += (r() - .3) * .3; c.z += (r() - .5) * .3; const a = r() * TAU, k = 1.1 + r() * 1.9, v = V(sin(a) * k, 3.4 + r() * 4.4, cos(a) * k); if (push) { v.x = v.x * .55 + push.x * (.45 + r() * .7); v.z = v.z * .55 + push.z * (.45 + r() * .7); v.y *= .8; }
      const y0 = hips.y - .9 * size, h = c.y - y0, t = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 38 * h))) / 19, x = c.x + v.x * t, z = c.z + v.z * t; let g = ground(x, z, c.y + .4); if (g < c.y - 9 || g < -50) g = y0; const key = Math.round(x / .4) + ':' + Math.round(z / .4), lie = heaps.get(key) || 0; heaps.set(key, lie + 1); this.coins.add(c, v, g + lie * .055, .85 + r() * .4); }
    this.hit(rig.at(B.spine2, V()), 1.5, 8); }
  hit(at, size = 1, sparks = 10) { this.flashes.unshift({ p: at.clone(), t: 0, s: size }); this.flashes.length = Math.min(8, this.flashes.length); for (let i = 0; i < sparks; i++) { const a = this.rand() * TAU, k = 3 + this.rand() * 6; this.bits.unshift({ p: at.clone(), v: V(sin(a) * k, 1 + this.rand() * 5, cos(a) * k), t: 0, l: .22 + this.rand() * .3 }); } this.bits.length = Math.min(70, this.bits.length); }
  slam(at, size, ground) { const w = this.waves.reduce((a, b) => a.t > b.t ? a : b); w.t = 0; w.s = size; w.m.position.copy(at).setY(at.y + .12); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + this.rand(), k = 2 + this.rand() * 4 * size, v = V(sin(a) * k, 4 + this.rand() * 5, cos(a) * k), x = at.x + v.x * .7, z = at.z + v.z * .7, g = ground(x, z, at.y + .8); this.chips.add(at.clone(), v, Math.abs(g - at.y) < 3 ? g : at.y, .6 + this.rand() * 1.1 * size); } }
  update(dt, run) { this.coins.update(dt); this.chips.update(dt); const f = this.flash.geometry, F = f.attributes.spot; this.flashes = this.flashes.filter(x => (x.t += dt) < .2); this.flashes.forEach((x, i) => F.setXYZW(i, x.p.x, x.p.y, x.p.z, x.s * (1.4 + 2.2 * smooth(0, .07, x.t)) * (1 - smooth(.07, .2, x.t)))); F.needsUpdate = true; f.instanceCount = this.flashes.length;
    const g = this.spark.geometry, S = g.attributes.spot; this.bits = this.bits.filter(x => (x.t += dt) < x.l); this.bits.forEach((x, i) => { x.v.y -= 16 * dt; x.p.addScaledVector(x.v, dt); S.setXYZW(i, x.p.x, x.p.y, x.p.z, .3 * (1 - x.t / x.l)); }); S.needsUpdate = true; g.instanceCount = this.bits.length;
    for (const w of this.waves) { w.t += dt; const k = w.t / .55; w.m.visible = k < 1; if (k < 1) { w.m.scale.setScalar(.3 + 4.6 * w.s * (1 - (1 - k) ** 2.4)); w.m.material.uniforms.k.value = (1 - k) ** 1.4 * .85; } } }
}
