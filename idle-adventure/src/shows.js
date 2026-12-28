// The shows at the big upgrades. What is new is never simply there: stone grows, walls rise, ships sail in, lightning strikes. The view stays where it is.
import * as THREE from 'three';
import { V, clamp, lerp, smooth, TAU } from './shapes.js';
import { SCALE, J, headPoint, LYING } from './sculpt.js';
import { GROW } from './work.js';
import { U } from './look.js';
const { sin, cos, PI, min, max } = Math, W = ([x, y, z]) => V(x * SCALE, y * SCALE, z * SCALE), out3 = k => 1 - (1 - k) ** 3, inOut = k => k * k * (3 - 2 * k), HEAD = W([.02, 9.05, .35]), FIST = W(J.fistB), UPRIGHT = new THREE.Quaternion();
// back: goes a little too far and returns
const back = (k, s = 1.4) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;

// a voice of its own for the big steps that have no show of their own
const VOICE = { 2: 'chisel', 3: 'harp', 5: 'bell', 6: 'drums', 7: 'harp', 8: 'chisel', 10: 'drums', 11: 'horn', 12: 'choir', 15: 'harp', 16: 'bell', 19: 'chisel', 20: 'choir', 23: 'drums' };
export class Shows {
  constructor(world) { this.w = world; this.list = []; this.left = 0; this.rate = 0; }
  // f gets 0…1 between t0 and t0 + d; end is called once
  add(t0, d, f, end) { this.list.push({ t: -t0, d, f, end, o: t0 + d }); this.left = Math.max(this.left, t0 + d); }
  at(t0, f) { this.add(t0, 0, null, f); }
  sound(t0, name, v) { this.at(t0, () => { if (!this.skip) this.w.onSound?.(name, v); }); }
  // the next big upgrade is already here: everything goes to its end at once
  finish() { this.skip = true; for (const r of this.list.sort((a, b) => a.o - b.o)) { r.f?.(1, 0); r.end?.(); } this.skip = false; this.list = []; this.left = 0; }
  update(dt) {
    if (!this.list.length) return; this.left = Math.max(0, this.left - dt); const now = this.list, keep = []; this.list = [];
    for (const r of now) { r.t += dt; if (r.t < 0) { keep.push(r); continue; } const k = r.d ? clamp(r.t / r.d) : 1; r.f?.(k, dt); if (k >= 1) r.end?.(); else keep.push(r); } this.list.push(...keep); }

  // ---- building blocks
  // how high the new things have grown. fresh: new pieces, gone: old ones that come down first
  build(fresh, gone, { t0 = .1, d = 1.7, fall = 1.1 } = {}) {
    const w = this.w, high = l => l.reduce((m, p) => Math.max(m, p.pop.geometry.boundingBox.max.y + .28 * wide(p)), 1), wide = p => { const b = p.pop.geometry.boundingBox; return Math.max(-b.min.x, b.max.x); }, dust = (l, k) => { if (w.t < (this.rate || 0)) return; this.rate = w.t + .07; const p = l[Math.floor(w.rand() * l.length)], b = p.pop?.geometry.boundingBox; if (!b) return; const flat = b.max.x - b.min.x > 12; w.puff(p.at.clone().add(flat ? edge(p, w.rand()) : V(lerp(b.min.x, b.max.x, w.rand()), .2, lerp(b.min.z, b.max.z, w.rand()))), 1.3 + k); };
    const edge = (p, r) => { const a = p.pop.geometry.attributes.position, i = Math.floor(r * a.count); return V(a.getX(i), .2, a.getZ(i)); };
    if (gone.length) { const h = high(gone); w.M.fall.cut.set(0, 1, 0, h); this.add(t0, fall, k => { w.M.fall.cut.w = lerp(h, -1, k * k * .4 + k * .6); if (k < 1) dust(gone, 1); }, () => gone.forEach(p => w.drop(p))); }
    // wide things grow out of the ground, everything else drops in, one after the other, squashes when it lands and springs back
    const flat = p => { const b = p.pop.geometry.boundingBox; return max(b.max.x - b.min.x, b.max.z - b.min.z) > 9; }, wideOnes = fresh.filter(flat), few = fresh.filter(p => !flat(p)).sort((a, b) => a.at.x - b.at.x), a = t0 + (gone.length ? fall * .35 : 0);
    if (wideOnes.length) { const h = high(wideOnes); w.M.grow.cut.set(0, 1, 0, -1.4); this.add(a, d, k => { w.M.grow.cut.w = lerp(-1.4, h + 2, 1 - (1 - k) ** 1.7); if (k < .85) dust(wideOnes, .8); }, () => { wideOnes.forEach(p => w.settle(p)); }); }
    few.forEach((p, i) => { const b = p.pop.geometry.boundingBox, r = max(b.max.x, b.max.z, -b.min.x, -b.min.z), y = p.at.y, H = 5 + b.max.y * .5; p.pop.visible = false; p.pop.material = w.M.prop; p.pop.customDepthMaterial = w.M.prop.shade; let down = false;
      this.add(a + (gone.length ? fall * .4 : 0) + i * .15, 1.05, k => { const t = k * 1.05, m = p.pop; if (!m) return; m.visible = true; if (t < .36) { const u = t / .36; m.position.y = y + H * (1 - u * u); m.scale.set(.86, 1.12, .86).multiplyScalar(smooth(0, .3, u)); return; } m.position.y = y; const q = t - .36, e = Math.exp(-q * 6.5) * cos(q * 19); m.scale.set(1 + .17 * e, 1 - .3 * e, 1 + .17 * e);
        if (!down) { down = true; if (this.skip) return; w.onSound?.('thud', .9); for (let j = 0; j < 5; j++) w.puff(V(p.at.x + sin(j * 1.26) * r, y + .2, p.at.z + cos(j * 1.26) * r), 1.2 + min(1.4, r * .4)); w.fx.hit(V(p.at.x, y + min(b.max.y * .6, 5), p.at.z + r), 1.3 + min(3, r), 14); w.fx.ring(V(p.at.x, y, p.at.z), 1 + r * .6); } }, () => { if (p.pop) { p.pop.position.y = y; p.pop.visible = true; } w.settle(p); }); });
  }
  // the statue grows out of its old form. way: which way the new stone spreads, from and to: along it
  stone(old, now, { way = [0, 1, 0], from = 0, to = 20, t0 = .25, d = 2.1 } = {}) {
    const w = this.w, a = w.gods[old.id], b = w.gods[now.id], cut = w.M.stonegrow.cut; b.material = w.M.stonegrow; b.customDepthMaterial = w.M.stonegrow.shade; w.M.stonegrow.hot.value = 1; a.visible = b.visible = true; cut.set(...way, from);
    this.add(t0, d, k => { const at = lerp(from, to, inOut(k) * .6 + k * .4); cut.w = at; if (k < 1 && w.t > (this.rate || 0)) { this.rate = w.t + .06; const q = w.rand() * TAU, r = at > 12 ? 4 : 5.5, p = way[0] ? V(-at - .4, 13 - .35 * Math.max(0, at) + (w.rand() - .5) * 3, .5 * Math.max(0, at) + 1 + w.rand()) : V(1 + sin(q) * r * 1.2, Math.max(.5, at), cos(q) * r + .5); if (p.z > -2) { w.puff(p, 2.2); w.fx.chips.add(p, V((w.rand() - .5) * 5, 2 + w.rand() * 3, 2 + w.rand() * 3), 0, 1 + w.rand()); } } },
      () => { w.work.stand(); if (this.skip) return; const up = now.parts.includes('H'), size = k => { b.scale.set(SCALE * (1 + .035 * k), SCALE * (1 - .05 * k), SCALE * (1 + .035 * k)); if (up) w.face.scale.copy(b.scale); }; w.fx.hit(V(way[1] ? 0 : -6, way[1] ? min(to, 17) * .7 : 11, 6), 6, 30); this.add(0, .8, k => size(Math.exp(-k * 5) * sin(k * 15) * (.3 + .7 * w.alive.still)), () => size(0)); });
    this.sound(t0, 'rumble', 1); this.sound(t0 + d - .15, 'boom', .8); this.at(t0 + d - .1, () => { if (!this.skip) for (let i = 0; i < 6; i++) w.puff(V(-5 + i * 2, way[1] ? Math.min(to, 15) - 1 : 9, 4), 2.6); }); }
  // a wave of light that runs over the whole land
  pulse(t0, at, { far = 170, d = 3, k = 1 } = {}) { const u = U.pulse.value; this.add(t0, d, q => { u.set(at.x, at.z, k * (1 - q) ** .8 * (this.skip ? 0 : 1), far * (1 - (1 - q) ** 1.6)); }, () => { u.z = 0; }); }
  zap(t0, to, o) { this.at(t0, () => { if (!this.skip) this.w.zap(to, o); }); }
  men(t0) { this.sound(t0, 'crowd', .8); }

  // ---- one for each big upgrade
  big(tier, { old, now, fresh, gone, ships }) {
    const w = this.w, grown = old && old !== now, grow = grown && GROW[old.id]; this.build(fresh, gone, { d: 1.5 + .5 * clamp(fresh.length / 4), t0: grown ? .5 : .1 });
    if (grown && tier !== 18) this.stone(old, now, grow ? { way: grow.way, from: grow.b, to: grow.end } : { from: Math.max(-1, old.top * SCALE - 7), to: now.top * SCALE + 1.4 });
    if (w.D.ships > ships) this.fleet(ships, w.D.ships);
    const f = this['t' + tier]; if (f) f.call(this, w); else if (fresh.length) { this.sound(.1, 'build'); this.sound(1.6, 'boom', .5); }
    const voice = VOICE[tier]; if (voice) this.sound(grown ? 2.35 : 1.75, voice, .85); if ([2, 6, 10, 16, 23].includes(tier)) this.men(this.left - .3); }
  // new ships come over the water, each on its own course
  fleet(a, b) { const w = this.w, d = 4.6, was = this.left; w.sailing = { a, k: 0 }; this.add(0, d, k => { w.sailing.k = k * d; }, () => { w.sailing = null; }); if (b - a > 4) { this.sound(.1, 'horn'); this.sound(1.5, 'horn', .7); } else this.left = was; }
  t4() { this.sound(.1, 'horn'); this.sound(.5, 'build'); this.men(1.6); }
  t9() { this.sound(.1, 'crash', .7); for (let i = 0; i < 4; i++) this.sound(.6 + i * .32, 'thud'); this.sound(1.9, 'boom', .7); }
  t13(w) { const m = w.townMesh, cut = w.M.grow.cut; m.material = w.M.grow; cut.set(.1, 1, 0, -8); this.add(.2, 2.4, k => { cut.w = lerp(-7, 16, k); }, () => { m.material = w.M.prop; }); this.sound(.2, 'build'); this.sound(1.2, 'thud'); this.sound(2.3, 'horn'); this.at(2.3, () => { if (!this.skip) w.fx.hit(V(24, 12, -117), 5, 0); }); }
  t14(w) { for (const s of w.sail) if (s.outer) s.a += -.72 - (w.sail.find(q => q.outer).a + w.t * s.v / 56); }
  t17(w) { this.roll(16); this.sound(.2, 'rumble'); this.at(1.6, () => { if (!this.skip) w.far1(V(34, 0, -150)); }); this.sound(2.1, 'thunder', .6); }
  roll(from) { const u = this.w.clouds.material.uniforms; u.uOld.value = from; this.add(0, 3.4, k => { u.uRoll.value = (1 - k) ** 2.2; }, () => { u.uRoll.value = 0; }); }
  // the head that lay in the grass is lifted onto its shoulders
  t18(w) {
    const f = w.face, c0 = HEAD, turn0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.28, .5, .2)), a = V(...LYING), q = new THREE.Quaternion(), c = V(), v = V(), old = w.gods.arm, now = w.gods.head, cut = w.M.stonegrow.cut; old.visible = true; now.visible = false;
    const put = (at, turn) => { f.quaternion.copy(turn); f.position.copy(at).sub(v.copy(c0).applyQuaternion(turn)); }; put(a, turn0);
    this.add(0, .7, (k, dt) => { put(c.copy(a).add(V(sin(w.t * 60) * .07 * k, .12 * k, 0)), turn0); if (dt && w.rand() < .3) w.puff(a.clone().add(V((w.rand() - .5) * 5, -2, 2)), 1.8); }); this.sound(0, 'rumble', 1);
    this.add(.7, 2.3, k => { const up = inOut(clamp(k / .72)), over = inOut(clamp((k - .34) / .62)); c.set(lerp(a.x, c0.x, over), lerp(a.y, c0.y + 3.4, up) + .12, lerp(a.z, c0.z, over)); put(c, q.copy(turn0).slerp(UPRIGHT, inOut(clamp((k - .15) / .7)))); if (k < .5 && w.rand() < .35) w.fx.chips.add(c.clone().add(V((w.rand() - .5) * 3, -2, 1)), V(0, -1, 0), a.y - 1.6, .8); });
    this.add(3, .32, k => { c.copy(c0); c.y += 3.4 * (1 - k * k); put(c, UPRIGHT); }, () => { put(c0, UPRIGHT); f.position.set(0, 0, 0); });
    this.at(3.3, () => { old.visible = false; now.visible = true; if (this.skip) return; for (let i = 0; i < 9; i++) w.puff(HEAD.clone().add(V(sin(i * .7) * 3.6, -3.2, cos(i * .7) * 3 + 1)), 2.4); w.fx.slam(HEAD.clone().add(V(0, -3, 0)), 2.2, () => 0); w.zap(HEAD.clone().add(V(0, 3.6, 0)), { flash: .4 }); });
    this.sound(.8, 'whoosh', .8); this.sound(3.25, 'boom', 1); this.sound(3.3, 'thunder', .7); this.pulse(3.3, HEAD, { d: 2.4 }); this.men(3.9); }
  t19() { this.sound(.1, 'crash', .8); this.sound(.55, 'crash', .6); this.sound(1.1, 'thud'); this.men(1.3); }
  t20(w) { U.raw.value = 1; U.line.value = 11; this.add(1.9, 1.5, k => { U.raw.value = 1; U.line.value = lerp(11, 23.5, inOut(k)); w.work.heat = 1; U.heat.value = 1; }, () => { U.raw.value = 0; U.line.value = 99; }); this.pulse(2.4, FIST, { d: 2.6 }); this.men(2.6); this.sound(2.4, 'chime'); this.at(2.4, () => { if (!this.skip) w.fx.hit(FIST, 5, 24); }); }
  t21(w) { this.roll(34); this.sound(.2, 'rumble'); for (const [t, x, z] of [[.7, 60, -150], [1.5, 0, -170], [2.5, 34, -130]]) this.at(t, () => { if (!this.skip) w.far1(V(x, 0, z)); }); this.sound(1.6, 'thunder', .6); this.add(0, 3.2, () => {}); }
  // the bolt is struck into the open hand
  t22(w) {
    w.bolt.visible = false; w.aura.geometry.instanceCount = 0; const s = w.aura.geometry.attributes.spot; this.at(.35, () => { if (!this.skip) w.far1(V(20, 0, -140)); }); this.sound(.3, 'rumble');
    this.zap(1.05, FIST, { w: 1, flash: 1.1 }); this.zap(1.4, FIST, { w: .55, flash: .5 }); this.at(1.08, () => { w.bolt.visible = true; w.aura.geometry.instanceCount = 1; if (this.skip) return; w.fx.hit(FIST, 4.5, 40); });
    this.add(1.08, .9, k => { w.bolt.scale.setScalar(lerp(1.7, 1, back(k))); s.setW(0, lerp(34, 15, out3(k))); s.needsUpdate = true; }); this.sound(1.05, 'thunder', 1); this.sound(1.1, 'explode', .6); this.pulse(1.1, FIST, { d: 2.6, k: 1.3 }); this.men(2.6); }
  t24(w) { w.charge = 0; w.aura.geometry.instanceCount = 1; this.at(2.3, () => { w.aura.geometry.instanceCount = 2; }); this.add(2.3, .9, k => { w.charge = lerp(1.6, 1, k); }, () => { w.charge = 1; }); for (const [t, x, z] of [[.2, -22, -58], [.95, 62, -96], [1.6, 6, -84]]) this.at(t, () => { if (!this.skip) w.far1(V(x, 0, z)); }); this.zap(2.3, FIST, { w: .8, flash: .9 }); this.sound(.25, 'thunder', .5); this.sound(2.3, 'thunder', 1); this.pulse(2.35, FIST, { d: 2.2 }); }
  t25(w) { const u = w.beams.material.uniforms.k; this.add(0, 2.8, k => { u.value = Math.max(u.value, 0) * .0 + (k < .6 ? 1.9 * out3(k / .6) : lerp(1.9, 1, inOut((k - .6) / .4))) * (w.raysAt ?? 1); }); this.pulse(.4, V(74, 0, -128), { far: 240, d: 2.8 }); this.sound(.2, 'chime'); this.sound(.9, 'chest', .8); }
  // gold comes down from above: the crown
  t26(w) {
    const up = V(...headPoint(0, 1, 0)).sub(V(...headPoint(0, 0, 0))).normalize(); w.cuffs.visible = false; this.add(0, 1.7, k => { const h = 11 * (1 - inOut(k)); w.crown.position.copy(up).multiplyScalar(h); if (w.rand() < .5) w.fx.hit(HEAD.clone().addScaledVector(up, h + 1.6).add(V((w.rand() - .5) * 4, 0, 1.5)), .5, 2); }, () => w.crown.position.set(0, 0, 0));
    this.at(1.7, () => { if (!this.skip) w.fx.hit(HEAD.clone().add(V(0, 2, 2)), 6, 40); }); this.at(2.1, () => { w.cuffs.visible = true; if (!this.skip) for (const [a, b] of [[J.elbowA, J.wristA], [J.elbowB, J.wristB]]) w.fx.hit(W(a).lerp(W(b), .75), 3, 16); }); this.sound(.1, 'chime'); this.sound(1.65, 'chest'); this.pulse(1.75, HEAD, { d: 2.4 }); }
  // the eagle comes in over the bay and settles on the god's outstretched hand
  t27(w) {
    const b = w.bird, P = b.home, A = V(56, 6, -104), B1 = V(4, 16, -92), C = V(-34, 26, -20), v = V(), at = (k, o) => { const a = 1 - k; return o.set(0, 0, 0).addScaledVector(A, a ** 3).addScaledVector(B1, 3 * a * a * k).addScaledVector(C, 3 * a * k * k).addScaledVector(P, k ** 3); };
    this.add(0, 3.1, k => { const u = 1 - (1 - k) ** 1.35; at(u, b.position); at(Math.min(1, u + .01), v).sub(b.position); const land = smooth(.8, 1, k); if (u < .985) b.rotation.y = lerp(Math.atan2(v.x, v.z), b.turn, land); b.rotation.x = -.5 * (1 - land) + .35 * sin(land * PI); b.rotation.z = .35 * (1 - land) * sin(k * 5); const f = sin(k * 34) * .22 * (1 - land * .4) * (1 - smooth(.93, 1, k)); b.scale.set(1 - f * .5, 1 + f, 1); }, () => { b.position.copy(P); b.rotation.set(0, b.turn, 0); b.scale.setScalar(1); });
    this.at(3.05, () => { if (!this.skip) for (let i = 0; i < 6; i++) w.puff(P.clone().add(V(sin(i) * 2, -.4, cos(i) * 2)), 2.2); }); for (const t of [.6, 1.3, 2, 2.6]) this.sound(t, 'whoosh', .7); this.sound(3.05, 'boom', .8); }
  // the lightning finds its way into the stone
  t28(w) { this.zap(.5, FIST, { w: .9, flash: .9 }); this.sound(.5, 'thunder', .9); this.add(.55, 1.5, k => { U.awakeY.value = -99; U.awake.value = lerp(1.5, .5, k); }, () => {}); this.zap(1.1, HEAD.clone().add(V(0, 2.6, 0)), { w: .5, flash: .4 }); this.sound(1.1, 'rumble'); this.pulse(.6, FIST, { d: 2.4 }); this.add(2.05, .8, k => { U.awakeY.value = lerp(-1, w.work.to.veins, inOut(k)); }); }
  // the whole bay answers
  t29(w) { for (const [t, x, z] of [[.2, -22, -62], [.7, 60, -100], [1.25, 18, -84], [1.8, 84, -120], [2.2, -8, -70]]) this.at(t, () => { if (!this.skip) w.far1(V(x, 0, z)); }); for (const [t, v] of [[.2, .5], [.9, .6], [1.8, .7]]) this.sound(t, 'thunder', v); this.zap(2.7, FIST, { w: 1, flash: .9 }); this.sound(2.7, 'thunder', 1); this.pulse(2.75, FIST, { d: 2.2 }); this.roll(20); }
  // the god opens his eyes
  t30(w) {
    const y = U.awakeY, r = w.renderer, e = w.eyes.geometry; y.value = 40; U.awake.value = 1; e.instanceCount = 0; const spot = e.attributes.spot; w.goal.awake = 1;
    this.add(0, .9, k => { r.toneMappingExposure = lerp(1, .32, inOut(k)); }); this.sound(0, 'rumble');
    this.at(1, () => { e.instanceCount = 2; if (this.skip) return; }); this.add(1, .8, k => { for (const i of [0, 1]) spot.setW(i, lerp(7, 1.5, out3(k))); spot.needsUpdate = true; }); this.sound(1, 'giant', 1);
    this.add(1.5, 2, k => { y.value = lerp(24, -3, inOut(k)); }, () => { y.value = -99; }); this.sound(1.6, 'rumble');
    this.zap(3.5, FIST, { w: 1.1, flash: 1.1 }); this.zap(4, FIST, { w: .7, flash: .5 }); for (const [t, x, z] of [[3.65, -24, -60], [4.3, 60, -100], [5, 20, -84]]) this.at(t, () => { if (!this.skip) w.far1(V(x, 0, z)); });
    this.add(3.5, .5, k => { r.toneMappingExposure = lerp(.32, 1.12, out3(k)); }); this.add(4, 1.4, k => { r.toneMappingExposure = lerp(1.12, 1, k); }, () => { r.toneMappingExposure = 1; });
    this.pulse(3.5, FIST, { far: 220, d: 3, k: 1.6 }); this.sound(3.5, 'explode', 1); this.sound(3.55, 'thunder', 1); this.men(4.6); this.sound(5, 'chest'); }
}
