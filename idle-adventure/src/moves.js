// How the hero moves. A run is a list of moves; each one places hands and feet on real points and puts the body where they can carry it.
// Ground and holds come from `place`: ground(x, z, y) gives the height underfoot, snap(p) and normal(p) the nearest hold on the stone.
import * as THREE from 'three';
import { V, clamp, lerp, smooth, TAU } from './shapes.js';
import { SIZE } from './hero.js';
export const GRAVITY = 14, SPEED = 4.7;
const UP = V(0, 1, 0), ease = k => smooth(0, 1, k), yawOf = d => Math.atan2(d.x, d.z), turn = (y, x = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const newPose = () => ({ p: V(), q: new THREE.Quaternion(), bend: 0, twist: 0, side: 0, nod: 0, look: 0, hands: [V(), V()], feet: [V(), V()], foot: [0, 0], free: false, knees: .12 });
const wall = (n, up) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(n).negate(), up, n.clone().negate()));
const local = (o, x, y, z, out) => out.set(x, y, z).applyQuaternion(o.q).add(o.p);
const FOOT = SIZE.ankle;

export class Plan {
  constructor(place, start, dir) { this.place = place; this.moves = []; this.events = []; this.time = 0; this.at = V(...start); this.at.y = place.ground(start[0], start[2], start[1] + 1); this.dir = V(...dir).setY(0).normalize(); this.moving = false; }
  add(name, part, d, fn) { this.moves.push({ name, part, t: this.time, d, fn }); this.time += d; return this; }
  mark(kind, dt = 0, more = {}) { this.events.push({ t: this.time + dt, kind, ...more }); return this; }
  foot(x, z, y) { const g = this.place.ground(x, z, y + .9); return V(x, g + FOOT, z); }

  // on foot along points (x, z, optional rough height). go: keep moving at the end
  run(points, part, { speed = SPEED, go = false, name = 'run', step = 1.02, arms = 'swing', bend = .17 } = {}) {
    const P = this.place, pts = [this.at.clone(), ...points.map(p => V(p[0], p[2] ?? 0, p[1]))], c = new THREE.CatmullRomCurve3(pts.map(p => V(p.x, 0, p.z)), false, 'centripetal'); c.arcLengthDivisions = 300; const L = c.getLength(), N = Math.ceil(L / .1), xs = [], ys = []; let y = this.at.y;
    for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N), g = P.ground(p.x, p.z, y + .75); y = g < -50 ? y : g; xs.push(p); ys.push(y); }
    const pick = (A, s) => { const q = clamp(s / L) * N, i = Math.min(N - 1, Math.floor(q)); return lerp(A[i], A[i + 1], q - i); }, flat = ys.map((_, i) => { let a = 0, w = 0; for (let j = -6; j <= 6; j++) { const k = 1 - Math.abs(j) / 7; a += ys[clamp(i + j, 0, N)] * k; w += k; } return a / w; });
    const xz = s => { const q = clamp(s / L) * N, i = Math.min(N - 1, Math.floor(q)); return xs[i].clone().lerp(xs[i + 1], q - i); }, dirAt = s => xz(Math.min(L, s + .35)).sub(xz(Math.max(0, s - .35))).normalize();
    const a = 11, from = this.moving ? speed : 0, to = go ? speed : 0, t1 = (speed - from) / a, t2 = (speed - to) / a, d1 = (from + speed) / 2 * t1, d2 = (to + speed) / 2 * t2, top = Math.max(0, L - d1 - d2), mid = top / speed, k = d1 + d2 > L ? L / (d1 + d2) : 1, D = (t1 + t2) * k + mid;
    const dist = t => { if (k < 1) return L * ease(t / D); if (t < t1) return from * t + a * t * t / 2; if (t < t1 + mid) return d1 + speed * (t - t1); const u = t - t1 - mid; return d1 + top + speed * u - a * u * u / 2; }, C = step * 2, plant = [];
    const print = (n, i) => { const s = clamp(n * C + i * step, 0, L), key = i + ':' + s.toFixed(3); return plant[key] ??= (() => { const p = xz(s), d = dirAt(s), sd = i ? -1 : 1; const f = V(p.x + d.z * .1 * sd, 0, p.z - d.x * .1 * sd); const g = P.ground(f.x, f.z, pick(ys, s) + .5); f.y = (Math.abs(g - pick(ys, s)) < .55 ? g : pick(ys, s)) + FOOT; return f; })(); };
    this.add(name, part, D, (kk, t, o) => {
      const s = dist(t), p = xz(s), d = dirAt(s), yaw = yawOf(d), v = clamp((dist(t + .02) - dist(t - .02)) / .04 / speed), ph = s / C * TAU, rise = (pick(flat, s + .4) - pick(flat, s - .4)) / .8;
      o.p.set(p.x, pick(flat, s) + SIZE.stand - .05 - .035 * v - .1 * Math.min(1, Math.abs(rise)) + .035 * v * Math.cos(ph * 2 + .6), p.z); o.q.copy(turn(yaw)); o.bend = bend * v + clamp(rise, -.5, .6) * .22; o.twist = Math.sin(ph) * .13 * v; o.nod = -o.bend * .6;
      for (let i = 0; i < 2; i++) { const u = (s - i * step) / C + .2, n = Math.floor(u), f = u - n, A = print(n, i); if (f < .4) { o.feet[i].copy(A); o.foot[i] = -.25 * smooth(.12, 0, f) * v + .5 * smooth(.28, .4, f) * v; } else { const B = print(n + 1, i), w = (f - .4) / .6, q = ease(w); o.feet[i].lerpVectors(A, B, q); o.feet[i].y = lerp(A.y, B.y, smooth(0, .7, w)) + Math.sin(w * Math.PI) * (.16 + .2 * v) + Math.max(0, B.y - A.y) * .25 * Math.sin(w * Math.PI); o.foot[i] = lerp(.8, -.25, smooth(.1, .9, w)) * v; }
        const sd = i ? -1 : 1, sw = Math.sin(ph + (i ? Math.PI : 0)) * v; if (arms === 'wide') local(o, sd * .72, .52 + .06 * Math.sin(ph + i), .06, o.hands[i]); else local(o, sd * (.31 - .06 * Math.max(0, sw)), .12 + .17 * Math.abs(sw) * (sw > 0 ? 1.3 : .3) - .14 * (1 - v), .1 * v + sw * .3, o.hands[i]); }
    });
    const e = xz(L); this.at.set(e.x, ys[N], e.z); this.dir.copy(dirAt(L)); this.moving = go; return this;
  }
  // a leap over a gap or up to a ledge you can land on
  jump(to, part, { high = .5, name = 'jump', go = false, wind = !this.moving } = {}) {
    const A = this.at.clone(), B = V(to[0], 0, to[2]); B.y = this.place.ground(B.x, B.z, to[1] + .6); const d = B.clone().sub(A).setY(0), dir = d.lengthSq() > .01 ? d.normalize() : this.dir.clone(), q0 = turn(yawOf(this.dir)), q = turn(yawOf(dir)), side = V(dir.z, 0, -dir.x), h = SIZE.stand;
    const stand = (p, i, f = 0) => p.clone().addScaledVector(side, (i ? -1 : 1) * .11).addScaledVector(dir, f).setY(p.y + FOOT);
    if (wind) this.add('crouch', part, .24, (k, t, o) => { o.p.copy(A).addScaledVector(dir, .12 * k); o.p.y += h - .05 - .3 * ease(k); o.q.copy(q0).slerp(q, ease(k)); o.bend = .65 * ease(k); o.nod = -.4 * k; for (let i = 0; i < 2; i++) { o.feet[i].copy(stand(A, i, i ? -.12 : .12)); local(o, (i ? -1 : 1) * .3, .12, -.42 * ease(k), o.hands[i]); } });
    const y0 = A.y + h - (wind ? .3 : .06), y1 = B.y + h - .16, top = Math.max(y0, y1) + high, t1 = Math.sqrt(2 * (top - y0) / GRAVITY), t2 = Math.sqrt(2 * (top - y1) / GRAVITY), T = t1 + t2, v = Math.sqrt(2 * GRAVITY * (top - y0)), a = A.clone().addScaledVector(dir, wind ? .12 : 0);
    this.add(name, part, T, (k, t, o) => { o.p.lerpVectors(a, B, k); o.p.y = y0 + v * t - GRAVITY * t * t / 2; o.q.copy(q); o.bend = lerp(.35, .3, k) - .2 * Math.sin(k * Math.PI); o.nod = .1; const e = smooth(.55, 1, k), off = smooth(0, .22, k);
      for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1, air = local(o, sd * .12, -.52 - .12 * i, i ? -.3 : .26, V()); o.feet[i].copy(stand(a, i, i ? -.12 : .12)).lerp(air, off).lerp(stand(B, i, i ? -.14 : .16).add(V(0, .02, 0)), e); if (k < 1) o.feet[i].y = Math.max(o.feet[i].y, 0 * k + Math.min(o.feet[i].y + 1, o.p.y - .86)); o.foot[i] = lerp(.6, -.1, k); local(o, sd * .5, .55 + .25 * Math.sin(k * Math.PI), .2 - .25 * k, o.hands[i]); } });
    this.at.copy(B); this.dir.copy(dir); this.mark('step');
    if (!go) this.add('land', part, .3, (k, t, o) => { const c = Math.sin(Math.min(1, k * 1.25) * Math.PI) * .26; o.p.copy(B); o.p.y += h - .05 - c - .11 * (1 - k); o.q.copy(q); o.bend = .2 + c * 1.6; o.nod = -.2; for (let i = 0; i < 2; i++) { o.feet[i].copy(stand(B, i, i ? -.14 : .16)); local(o, (i ? -1 : 1) * .4, .15 + c * .3, .22, o.hands[i]); } });
    this.moving = go; return this;
  }
  // one hand on something waist high, legs swung over it
  vault(over, to, part) {
    const A = this.at.clone(), B = V(to[0], 0, to[2]); B.y = this.place.ground(B.x, B.z, to[1] + .6); const top = V(...over), dir = B.clone().sub(A).setY(0).normalize(), side = V(dir.z, 0, -dir.x), q = turn(yawOf(dir)), h = SIZE.stand - .1, D = A.distanceTo(B) / (SPEED * .92), hold = top.clone().addScaledVector(side, .34);
    this.add('vault', part, D, (k, t, o) => { const up = Math.sin(clamp(k) * Math.PI) ** .85, need = top.y + .42 - (lerp(A.y, B.y, .5) + h); o.p.lerpVectors(A, B, k); o.p.y = lerp(A.y, B.y, k) + h + Math.max(.25, need) * up; o.q.copy(q); o.side = -.35 * up; o.bend = .35 * up; o.nod = -.2 * up; const g = smooth(.14, .34, k) * (1 - smooth(.58, .78, k));
      local(o, .3, .1, .2, o.hands[0]); o.hands[0].lerp(hold, g); local(o, -.55, .5 + .1 * up, .1, o.hands[1]); for (let i = 0; i < 2; i++) { const a = A.clone().addScaledVector(side, (i ? -1 : 1) * .1).setY(A.y + FOOT), b = B.clone().addScaledVector(side, (i ? -1 : 1) * .1).addScaledVector(dir, i ? -.2 : .25).setY(B.y + FOOT), air = local(o, i ? -.4 : -.2, -.3 - .08 * i, .34 - .2 * i, V()); const w = i ? .06 : 0; o.feet[i].copy(a).lerp(air, smooth(.02 + w, .3 + w, k)).lerp(b, smooth(.62 + w, .96, k)); o.foot[i] = .3; } });
    this.at.copy(B); this.dir.copy(dir); this.moving = true; return this;
  }
  // hand over hand up (or along) the stone through rough points; every hold is found on the surface
  climb(points, part, { speed = 1.75, name = 'climb' } = {}) {
    const { snap, normal, free } = this.place, c = new THREE.CatmullRomCurve3(points.map(p => V(...p)), false, 'centripetal'), n0 = Math.ceil(c.getLength() / .12), raw = []; for (let i = 0; i <= n0; i++) raw.push(V(...snap(c.getPointAt(i / n0).toArray())));
    const S = []; let L = 0; raw.forEach((p, i) => { if (i) L += p.distanceTo(raw[i - 1]); const n = V(); for (let j = -6; j <= 6; j++) n.add(V(...normal(...raw[clamp(i + j, 0, n0)].toArray()))); n.normalize(); S.push({ s: L, p, n }); });
    for (const q of S) { const u = UP.clone().addScaledVector(q.n, -q.n.y); if (u.lengthSq() < .05) u.copy(this.dir).addScaledVector(q.n, -q.n.dot(this.dir)); q.u = u.normalize(); q.b = q.p.clone().addScaledVector(q.n, .4).addScaledVector(q.u, -.33); }
    for (let r = 0; r < 7; r++) { const B = S.map(q => q.b.clone()); S.forEach((q, i) => { if (i && i < S.length - 1) q.b.copy(B[i - 1]).add(B[i]).add(B[i + 1]).divideScalar(3); this.clear(q.b, [[V(), .3], [q.u.clone().multiplyScalar(.38), .27], [q.u.clone().multiplyScalar(.75), .27]]); }); }
    this.clear(S.at(-1).b, [[V(), .3], [S.at(-1).u.clone().multiplyScalar(.38), .27]]);
    const find = s => { let i = 0; while (i < S.length - 2 && S[i + 1].s < s) i++; const a = S[i], b = S[i + 1], k = clamp((s - a.s) / (b.s - a.s || 1)); return { b: a.b.clone().lerp(b.b, k), n: a.n.clone().lerp(b.n, k).normalize(), u: a.u.clone().lerp(b.u, k).normalize() }; };
    const half = .44, C = half * 2, reaches = Math.max(2, Math.round(L / half)), H = L / reaches, D = L / speed, hold = {}, get = (n, i, hand) => hold[[n, i, hand]] ??= (() => { const s = clamp((n * 2 + i) * H, 0, L), q = find(s), side = q.u.clone().cross(q.n).multiplyScalar(-(i ? -1 : 1)), v = q.b.clone().addScaledVector(q.u, hand ? .78 : -.56).addScaledVector(side, -(hand ? .24 : .17)).addScaledVector(q.n, -.4), p = V(...snap(v.toArray())), m = V(...normal(...p.toArray())); return p.addScaledVector(m, hand ? .035 : .075); })();
    this.add(name, part, D, (k, t, o) => { const r = k * reaches, i0 = Math.floor(r), f = r - i0, s = Math.min(L, (i0 + lerp(f, ease(f), .7)) * H), q = find(s); o.p.copy(q.b); o.q.copy(wall(q.n, q.u)); o.bend = .06; o.nod = -.35; o.free = true; o.knees = .75; o.side = .09 * Math.sin(r * Math.PI); o.p.addScaledVector(q.u.clone().cross(q.n), .035 * Math.sin(r * Math.PI));
      for (let hand = 0; hand < 2; hand++) for (let i = 0; i < 2; i++) { const j = hand ? i : 1 - i, u = (s / H - j) / 2 + .32, n = Math.floor(u), w = u - n, A = get(n, j, hand), B = get(n + 1, j, hand), out = (hand ? o.hands : o.feet)[i]; const sw = i; // opposite hand and foot travel together
          const a = hand ? A : get2(n, j, i), b = hand ? B : get2(n + 1, j, i); if (w < .64) out.copy(a); else { const e = ease((w - .64) / .36); out.lerpVectors(a, b, e).addScaledVector(q.n, Math.sin(e * Math.PI) * .16); } if (!hand) o.foot[i] = -.35; } });
    const feet = {}, get2 = (n, j, i) => feet[[n, j, i]] ??= (() => { const s = clamp((n * 2 + j) * H, 0, L), q = find(s), side = q.u.clone().cross(q.n).multiplyScalar(i ? 1 : -1), v = q.b.clone().addScaledVector(q.u, -.58).addScaledVector(side, .17).addScaledVector(q.n, -.35), p = V(...snap(v.toArray())), m = V(...normal(...p.toArray())); return p.addScaledVector(m, .085); })();
    const e = find(L); this.last = e; this.at.copy(e.b); this.dir.copy(e.n).negate().setY(0).normalize(); this.moving = false; return this;
  }
  // pushes a body point away until every part listed as [offset, room] has its room
  clear(p, parts) { const { free, normal } = this.place; for (let i = 0; i < 10; i++) { let ok = true; for (const [o, room] of parts) { const q = p.clone().add(o), d = free(q); if (d < room) { ok = false; p.addScaledVector(V(...normal(q.x, q.y, q.z)), Math.min(.25, (room - d) * .8 + .005)); } } if (ok) break; } return p; }
  // from hanging on the stone to standing on the edge above, then on to `to`
  topout(to, part) {
    const { ground, normal, snap } = this.place, e = this.last, goal = V(to[0], 0, to[2]), a = e.b.clone(), way = goal.clone().sub(a).setY(0), far = way.length(), dir = way.normalize(), good = (x, z) => { const y = ground(x, z, a.y + 1.25); return y > a.y - .1 && y < a.y + 1.3 && normal(x, y, z)[1] > .5 ? y : null; }; let B = null;
    for (let d = .2; d <= far + .01 && !B; d += .06) { const x = a.x + dir.x * d, z = a.z + dir.z * d, y = good(x, z); if (y !== null && good(x + dir.x * .2, z + dir.z * .2) !== null) B = V(x, y, z).addScaledVector(dir, .12); } B ??= goal.clone(); B.y = ground(B.x, B.z, B.y ? B.y + .6 : to[1] + .8);
    const side = V(dir.z, 0, -dir.x), q0 = wall(e.n, e.u), q1 = turn(yawOf(dir)), h = SIZE.stand - .05, N = 24, D = Math.max(1, a.distanceTo(B) * .7), end = B.clone().setY(B.y + h), over = a.clone().lerp(end, .3).setY(end.y - .2), Q = k => q0.clone().slerp(q1, smooth(.15, .8, k)), bow = k => .8 * Math.sin(smooth(0, 1, k) * Math.PI);
    const path = Array.from({ length: N + 1 }, (_, i) => { const w = i / N, p = a.clone().lerp(over, w).lerp(over.clone().lerp(end, w), w); return p; }), chest = (i, l) => V(0, l, 0).applyAxisAngle(V(1, 0, 0), bow(i / N)).applyQuaternion(Q(i / N));
    for (let r = 0; r < 6; r++) { const C = path.map(p => p.clone()); for (let i = 1; i < N; i++) { path[i].copy(C[i - 1]).add(C[i]).add(C[i + 1]).divideScalar(3); this.clear(path[i], [[V(), .27], [chest(i, .38), .25], [chest(i, .72), .22]]); } }
    const at = k => { const q = clamp(k) * N, i = Math.min(N - 1, Math.floor(q)); return path[i].clone().lerp(path[i + 1], q - i); }, reachTo = (i, k) => { const p = at(k).add(chest(k * N, .3)).addScaledVector(side, (i ? -1 : 1) * .27).addScaledVector(dir, .2); return V(...snap([p.x, p.y - .5, p.z])).add(V(0, .04, 0)); }, press = [0, 1].map(i => reachTo(i, .42)), hang = [0, 1].map(i => V(...snap(a.clone().addScaledVector(e.u, .68).addScaledVector(side, (i ? -1 : 1) * .22).toArray())).addScaledVector(e.n, .035)), land = [0, 1].map(i => this.foot(B.x + side.x * (i ? -.11 : .11) + dir.x * (i ? -.1 : .1), B.z + side.z * (i ? -.11 : .11) + dir.z * (i ? -.1 : .1), B.y)), toes = [0, 1].map(i => V(...snap(a.clone().addScaledVector(e.u, -.58).addScaledVector(side, (i ? -1 : 1) * .17).toArray())).addScaledVector(e.n, .085));
    this.add('mantle', part, D, (k, t, o) => { o.p.copy(at(k)); o.q.copy(Q(k)); o.bend = bow(k); o.nod = -.35 * Math.sin(k * Math.PI); o.knees = lerp(.75, .12, k); o.free = false;
      for (let i = 0; i < 2; i++) { const m = i ? .06 : 0; o.hands[i].copy(hang[i]).lerp(press[i], smooth(.08 + m, .3 + m, k)); o.hands[i].lerp(local(o, (i ? -1 : 1) * .3, -.02, .06, V()), smooth(.6, .9, k)); const s = i ? .48 : .28, f = smooth(s, s + .3, k), knee = local(o, (i ? -1 : 1) * .14, -.62, -.12, V()); o.feet[i].copy(toes[i]).lerp(knee, smooth(.05, s, k)).lerp(land[i], f); } });
    this.at.copy(B); this.dir.copy(dir); this.moving = false; if (B.distanceTo(goal.setY(B.y)) > .45) this.run([[to[0], to[2], to[1]]], part, { speed: 2.6 }); return this;
  }
  // crouch on the edge, rise, and take in the view
  sync(part, dir, d = 3.4) {
    const A = this.at.clone(), to = V(...dir).setY(0).normalize(), q0 = turn(yawOf(this.dir)), q1 = turn(yawOf(to)), side = V(to.z, 0, -to.x), feet = [0, 1].map(i => this.foot(A.x + side.x * (i ? -.12 : .12) + to.x * (i ? -.16 : .14), A.z + side.z * (i ? -.12 : .12) + to.z * (i ? -.16 : .14), A.y)); this.mark('sync', 1.2);
    this.add('perch', part, d, (k, t, o) => { const low = smooth(0, .14, k) * (1 - smooth(.55, .78, k)); o.q.copy(q0).slerp(q1, smooth(0, .12, k)); o.p.copy(A); o.p.y += SIZE.stand - .04 - .43 * low; o.p.addScaledVector(to, -.1 * low); o.bend = .55 * low; o.nod = -.4 * low - .08; o.look = Math.sin(smooth(.12, .75, k) * TAU) * .8 * (1 - smooth(.7, .85, k)); o.knees = .12 + .5 * low; const br = Math.sin(t * 2.4) * .012;
      for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; o.feet[i].copy(feet[i]); local(o, sd * .33, -.02 + br, .08, o.hands[i]); const knee = V(sd * .3, .02, .42).applyQuaternion(o.q).add(o.p); o.hands[i].lerp(i ? feet[1].clone().addScaledVector(to, .42).add(V(0, .02, 0)) : knee, low); } }); this.dir.copy(to); this.moving = false; return this;
  }
  // the leap of faith: arms wide, over the top, onto the back in the hay
  dive(hay, part) {
    const A = this.at.clone(), B = V(...hay), dir = B.clone().sub(A).setY(0).normalize(), q = turn(yawOf(dir)), side = V(dir.z, 0, -dir.x), h = SIZE.stand, feet = [0, 1].map(i => this.foot(A.x + side.x * (i ? -.1 : .1), A.z + side.z * (i ? -.1 : .1), A.y));
    this.add('ready', part, .7, (k, t, o) => { const c = Math.sin(smooth(.1, 1, k) * Math.PI) * .2; o.p.copy(A).addScaledVector(dir, .16 * ease(k)); o.p.y += h - .04 - c; o.q.copy(turn(yawOf(this_dir), 0, 0)).slerp(q, ease(k * 2)); o.bend = .15 * k - .12 * Math.sin(k * Math.PI); o.nod = .25 * k; for (let i = 0; i < 2; i++) { o.feet[i].copy(feet[i]); o.foot[i] = .35 * smooth(.6, 1, k); local(o, (i ? -1 : 1) * lerp(.33, .78, ease(k)), lerp(-.02, .5, ease(k)), .02, o.hands[i]); } }); const this_dir = this.dir.clone();
    const a = A.clone().addScaledVector(dir, .16).setY(A.y + h - .04), top = a.y + .85, v = Math.sqrt(2 * GRAVITY * .85), T = v / GRAVITY + Math.sqrt(2 * (top - B.y) / GRAVITY), spin = Math.max(.7, 1 - .85 / T); this.mark('leap');
    this.add('dive', part, T, (k, t, o) => { o.p.lerpVectors(a, B, k); o.p.y = a.y + v * t - GRAVITY * t * t / 2; const th = lerp(0, 1.75, smooth(.02, .5 * spin, k)) + smooth(spin - .12, .985, k) * (4.72 - 1.75); o.q.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(th, 0, 0))); const w = 1 - smooth(spin, .97, k); o.bend = -.18 * w + .3 * (1 - w); o.nod = -.35 * w; o.free = true; o.knees = .05;
      for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; local(o, sd * lerp(.45, .8, w), .5 + .12 * w, lerp(.2, -.08, w), o.hands[i]); const f = smooth(0, .09, k); o.feet[i].copy(feet[i]).lerp(local(o, sd * .09, -.86 + .1 * (1 - w), -.06 + .3 * (1 - w), V()), f); o.foot[i] = .9; } });
    this.mark('hay'); this.at.copy(B); this.dir.copy(dir); this.moving = false; return this;
  }
  // under the hay for a moment, up again, and over the side
  rise(hay, to, part) {
    const B = V(...hay), E = V(...to), dir = E.clone().sub(B).setY(0).normalize(), q0 = turn(yawOf(this.dir)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(4.72, 0, 0))), q1 = turn(yawOf(dir)), floor = B.y - .35, side = V(dir.z, 0, -dir.x);
    this.add('buried', part, 1.0, (k, t, o) => { const s = Math.sin(Math.min(1, k * 3) * Math.PI) * .25 * (1 - k); o.p.copy(B); o.p.y -= .38 * smooth(0, .15, k) - s * .3; o.q.copy(q0); o.bend = .3; o.free = true; for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; local(o, sd * .45, .5, .2, o.hands[i]); local(o, sd * .1, -.7, .25, o.feet[i]); } });
    this.mark('hay', .05, { small: true });
    this.add('rise', part, .7, (k, t, o) => { const w = ease(k); o.p.copy(B); o.p.y = lerp(B.y - .38, floor + SIZE.stand - .06, w); o.q.copy(q0).slerp(q1, smooth(.05, .8, k)); o.bend = .5 * Math.sin(k * Math.PI) + .1; for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; local(o, sd * .36, .1 + .3 * Math.sin(k * Math.PI), .15, o.hands[i]); const f = local(o, sd * .1, -.7, .25, V()); o.feet[i].copy(f).lerp(B.clone().addScaledVector(side, sd * .11).setY(floor + FOOT), smooth(.1, .8, k)); } });
    this.at.set(B.x, floor, B.z); this.dir.copy(dir); this.moving = false; return this.jump(to, part, { high: .75, name: 'hop' });
  }
  finish(cut) { // joins the moves: what is left of the last pose fades out inside the next. cut: the run starts and ends off the screen
    const e = newPose(), s = newPose(); for (let i = 0; i < this.moves.length; i++) { const m = this.moves[i], b = this.moves[(i + this.moves.length - 1) % this.moves.length]; reset(e); b.fn(1, b.d, e); reset(s); m.fn(0, 0, s); m.fix = { p: e.p.clone().sub(s.p), q: e.q.clone().multiply(s.q.clone().invert()), hands: e.hands.map((h, j) => h.clone().sub(s.hands[j])), feet: e.feet.map((h, j) => h.clone().sub(s.feet[j])), v: ['bend', 'twist', 'side', 'nod', 'look', 'knees'].map(k => [k, e[k] - s[k]]), foot: e.foot.map((f, j) => f - s.foot[j]) }; } if (cut) this.moves[0].fix = null; return this; }
  move(t) { t = ((t % this.time) + this.time) % this.time; let i = 0; while (i < this.moves.length - 1 && this.moves[i + 1].t <= t) i++; return this.moves[i]; }
  pose(t, o = newPose()) { t = ((t % this.time) + this.time) % this.time; const m = this.move(t), u = t - m.t; reset(o); m.fn(clamp(u / m.d), u, o); const w = 1 - smooth(0, Math.min(.26, m.d * .8), u), x = m.fix; if (w > 0 && x) { o.p.addScaledVector(x.p, w); o.q.premultiply(new THREE.Quaternion().slerp(x.q, w)); x.hands.forEach((h, j) => o.hands[j].addScaledVector(h, w)); x.feet.forEach((h, j) => o.feet[j].addScaledVector(h, w)); for (const [k, v] of x.v) o[k] += v * w; o.foot[0] += x.foot[0] * w; o.foot[1] += x.foot[1] * w; } o.name = m.name; o.part = m.part; return o; }
}
const reset = o => { o.bend = o.twist = o.side = o.nod = o.look = 0; o.foot[0] = o.foot[1] = 0; o.free = false; o.knees = .12; };
