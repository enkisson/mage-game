// The god is more than stone. Long before he opens his eyes he moves a little: his toes from the first day, his chest once it is there,
// the fingers of the outstretched hand, and his head, which follows the hero. While somebody climbs on him he keeps still, so hands and feet always find the stone where it is.
// The shader (LIVE in look.js) moves the stone; this file says how much.
import * as THREE from 'three';
import { V, clamp, smooth } from './shapes.js';
import { SCALE, J, headPoint } from './sculpt.js';
import { U } from './look.js';
const { sin, cos, PI, atan2, hypot, max, min } = Math, W = ([x, y, z]) => V(x * SCALE, y * SCALE, z * SCALE), LIFT = .13 * SCALE;
const NECK = V(.2, 8.35, .1), MIDDLE = V(.02, 9.05, .35), HEAD = W(J.head), AHEAD = V(...headPoint(0, 0, 1)).sub(V(...headPoint(0, 0, 0))), YAW = atan2(AHEAD.x, AHEAD.z), PITCH = atan2(AHEAD.y, hypot(AHEAD.x, AHEAD.z)), X = V(1, 0, 0), Y = V(0, 1, 0);
// a slow squeeze that starts every `every` seconds and lasts `d`
const now_ = (t, every, d, off = 0) => { const u = ((t + off) % every) / d; return u < 1 ? sin(u * PI) ** 2 : 0; };

export class Alive {
  constructor(world) { this.w = world; this.still = 1; this.yaw = { x: 0, v: 0 }; this.pitch = { x: 0, v: 0 }; this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.eyes = [-.25, .25].map(x => W(headPoint(x, .09, .86))); }
  // the part of a run in which the hero touches the statue, and the shorter part in which he is on the head
  touch(p) { return p.touched ??= (() => { const M = p.moves, a = M.find(m => m.part === 'foot' || m.part === 'shin'), z = M.findLast(m => m.part === 'view'), hair = M.find(m => m.part === 'hair'), back = M.find(m => m.part === 'long arm'); return { from: a ? a.t - 1.7 : 1e9, to: z ? max(z.t + z.d, back ? back.t + back.d : 0) + 1.5 : -1, hair: hair ? [hair.t - 3.6, back.t + .2] : null }; })(); }
  // omega: how quickly the heavy stone follows
  follow(s, to, dt, omega = 1.7) { if (dt > .3) { s.x = to; s.v = 0; return; } const n = Math.ceil(dt / .02), h = dt / n; for (let i = 0; i < n; i++) { s.v += (omega * omega * (to - s.x) - 2 * omega * s.v) * h; s.x += s.v * h; } }
  update(dt, runT) {
    const w = this.w, t = w.t, tier = w.tier, parts = w.stage.parts, up = parts.includes('H'), show = w.shows.list.length > 0, k = !w.stop && w.plan ? this.touch(w.plan) : null, on = k && runT > k.from && runT < k.to;
    this.still = dt > .3 ? on ? 0 : 1 : clamp(this.still + (on ? -1 : 1) * dt / 1.3); const free = this.still * this.still * (3 - 2 * this.still), b = U.life.value, f = w.M.face.life.value;
    const deep = parts.includes('C') ? tier < 18 ? .8 : tier < 30 ? 1 : 1.35 : 0, breath = (.5 - .5 * cos(t * 2 * PI / 5.4)) ** 1.25 * deep * free;
    b.set(breath, parts.includes('S') ? (now_(t, 8.5, 3.2, 1) + .8 * now_(t, 8.5, 1.8, 6)) * free : 0, (now_(t, 9, 1.3, 2) + .75 * now_(t, 9, 1.1, .6)) * free, 0);
    // a new piece of him is there: the stone around it swells and settles
    const P = U.pop.value, s = this.swell; if (s) { s.t += dt; P.set(s.k * Math.exp(-s.t * 6.5) * cos(s.t * 17) * (s.t < .04 ? s.t / .04 : 1) * (.25 + .75 * free), s.y / SCALE); if (s.t > .8) { this.swell = null; P.x = 0; } }
    // the head: towards the hero, as far as a neck goes. In the grass it only rocks a little
    let yaw = 0, pitch = 0; const mid = up ? HEAD : w.face.position.clone().add(MIDDLE.clone().multiplyScalar(SCALE).applyQuaternion(w.face.quaternion)), h = w.hero.chestAt; if (!w.stop && !(k?.hair && runT > k.hair[0] && runT < k.hair[1]) && !(show && [18, 26, 30].includes(tier))) { const dx = h.x - mid.x, dz = h.z - mid.z, d = hypot(dx, dz), a = atan2(dx, dz) - YAW, turn = a - Math.round(a / 2 / PI) * 2 * PI; if (up) { const near = smooth(1.5, 4, d); yaw = clamp(turn, -.34, .62) * near; pitch = clamp(atan2(h.y - mid.y, d) - PITCH, -.2, .3) * near; } else yaw = clamp(-dx * .012, -.09, .09); }
    this.follow(this.yaw, yaw, dt, up ? 1.7 : .9); this.follow(this.pitch, pitch, dt); this.q.setFromAxisAngle(Y, YAW + this.yaw.x).multiply(QX.setFromAxisAngle(X, -this.pitch.x)).multiply(QY.setFromAxisAngle(Y, -YAW)); if (!up) this.q.setFromAxisAngle(Y, this.yaw.x + .035 * sin(t * .8)).multiply(QX.setFromAxisAngle(V(0, 0, 1), .03 * sin(t * .8 + 1)));
    // in the head's own space, which is turned while it lies in the grass
    const l = up ? this.q : QL.copy(w.face.quaternion).invert().multiply(this.q).multiply(w.face.quaternion), c = up ? NECK : MIDDLE; this.m.compose(V().copy(c).sub(V().copy(c).applyQuaternion(l)), l, ONE); w.M.face.turn.value.copy(this.m); f.set(up ? breath : 0, 0, 0, 0);
    // what he wears goes with him
    if (w.tiara.visible = w.crown.visible) { const n = V().copy(NECK).multiplyScalar(SCALE); w.tiara.quaternion.copy(this.q); w.tiara.position.copy(n).sub(V().copy(n).applyQuaternion(this.q)); w.tiara.position.y += LIFT * breath; }
    if (w.eyes.geometry.instanceCount) { const n = V().copy(NECK).multiplyScalar(SCALE), a = w.eyes.geometry.attributes.spot; this.eyes.forEach((e, i) => { const p = e.clone().sub(n).applyQuaternion(this.q).add(n); a.setXYZ(i, p.x, p.y + LIFT * breath, p.z); }); a.needsUpdate = true; }
  }
  // how far breath, fingers and toes are from rest
  now() { return U.life.value; }
  pop(y, k = .1) { if (this.swell && this.swell.t < .16) return; this.swell = { t: 0, y, k }; }
}
const QX = new THREE.Quaternion(), QY = new THREE.Quaternion(), QL = new THREE.Quaternion(), ONE = V(1, 1, 1);
