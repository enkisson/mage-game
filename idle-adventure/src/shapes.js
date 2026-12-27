// Low-poly model building. Everything is flat shaded with colours on the corners and drawn by one material (see look.js).
// Finish of a face: [roughness, metal, glow]
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const TAU = Math.PI * 2;
export function random(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// value on a curve given as [[x, value], …], eased between the points
export function curve(points, x) { let i = 0; while (i < points.length - 2 && x > points[i + 1][0]) i++; const [a, u] = points[i], [b, v] = points[i + 1]; return lerp(u, v, smooth(a, b, x)); }

export const FINISH = { stone: [.82, 0, 0], marble: [.55, 0, 0], wood: [.85, 0, 0], leaf: [.9, 0, 0], cloth: [.95, 0, 0], gold: [.32, .85, 0], bronze: [.42, .8, 0], glow: [1, 0, 1], skin: [.7, 0, 0], flag: [1.9, 0, 0], sway: [1.22, 0, 0], coal: [1, 0, .5] };

export class Shape {
  constructor(seed = 1) { this.pos = []; this.col = []; this.fin = []; this.rand = random(seed); this.matrix = new THREE.Matrix4(); this.stack = []; }
  // notes a place for something that moves (fire, smoke, a guard), in the coordinates of the whole world
  mark(kind, p, size = 1) { (this.marks ??= []).push({ kind, p: V(...p).applyMatrix4(this.matrix), size }); return this; }
  // everything drawn inside fn is moved by p, turned by r (x, y, z) and scaled by s
  at(p, r, s, fn) {
    if (typeof r === 'function') { fn = r; r = 0; s = 1; } else if (typeof s === 'function') { fn = s; s = 1; }
    const keep = this.matrix.clone(), e = Array.isArray(r) ? r : [0, r || 0, 0], k = Array.isArray(s) ? s : [s, s, s];
    this.matrix.multiply(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e, 'YXZ')), V(...k)));
    fn(this); this.matrix = keep; return this;
  }
  tri(a, b, c, color, finish = 'stone', shade) {
    const f = Array.isArray(finish) ? finish : FINISH[finish], v = V(), q = new THREE.Color(color), k = (shade ?? 1) * (1 + (this.rand() - .5) * .07);
    for (const p of [a, b, c]) { v.copy(p).applyMatrix4(this.matrix); this.pos.push(v.x, v.y, v.z); this.col.push(q.r * k, q.g * k, q.b * k); this.fin.push(...f); }
    return this;
  }
  quad(a, b, c, d, color, finish, shade) { this.tri(a, b, c, color, finish, shade); return this.tri(a, c, d, color, finish, shade); }
  // rings of points joined into a skin; cap closes the first and last ring
  loft(rings, color, finish, { cap = true, closed = true } = {}) {
    const n = rings[0].length, m = closed ? n : n - 1, C = (i, j) => typeof color === 'function' ? color(i, j) : color;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j]; this.quad(a, b, c, d, C(i, j), finish); }
    if (cap) for (const [ring, flip] of [[rings[0], true], [rings.at(-1), false]]) { const mid = ring.reduce((s, p) => s.add(p), V()).divideScalar(n); for (let j = 0; j < n; j++) { const a = ring[j], b = ring[(j + 1) % n]; flip ? this.tri(mid, b, a, C(flip ? 0 : rings.length - 1, j), finish) : this.tri(mid, a, b, C(rings.length - 1, j), finish); } }
    return this;
  }
  // upright rings from a list of [height, radius] or [height, radius x, radius z, shift x, shift z]
  turned(profile, sides, color, finish, o = {}) {
    return this.loft(profile.map(([y, rx, rz = rx, sx = 0, sz = 0]) => Array.from({ length: sides }, (_, j) => { const a = (j + (o.turn || 0)) / sides * TAU; return V(sx + Math.sin(a) * rx, y, sz + Math.cos(a) * rz); })), color, finish, o);
  }
  cyl(r0, r1, h, sides, color, finish, p = [0, 0, 0], r = 0) { return this.at(p, r, () => this.turned([[0, r0], [h, Math.max(r1, .001)]], sides, color, finish)); }
  // box standing on p, with an optional chamfer around the top
  box(w, h, d, color, finish, p = [0, 0, 0], r = 0, bevel = 0) {
    return this.at(p, r, () => {
      const ring = (y, i) => [V(w / 2 - i, y, d / 2 - i), V(w / 2 - i, y, -d / 2 + i), V(-w / 2 + i, y, -d / 2 + i), V(-w / 2 + i, y, d / 2 - i)];
      this.loft(bevel ? [ring(0, 0), ring(h - bevel, 0), ring(h, bevel)] : [ring(0, 0), ring(h, 0)], color, finish);
    });
  }
  ball(r, color, finish, p = [0, 0, 0], { detail = 1, rough = 0, squash = [1, 1, 1] } = {}) {
    const g = new THREE.IcosahedronGeometry(1, detail), a = g.attributes.position, seen = new Map(), P = [];
    for (let i = 0; i < a.count; i++) { const v = V().fromBufferAttribute(a, i), k = [v.x, v.y, v.z].map(q => Math.round(q * 90)).join(); if (!seen.has(k)) seen.set(k, 1 + (this.rand() - .5) * 2 * rough); v.multiplyScalar(r * seen.get(k)); P.push(V(p[0] + v.x * squash[0], p[1] + v.y * squash[1], p[2] + v.z * squash[2])); }
    for (let i = 0; i < P.length; i += 3) this.tri(P[i], P[i + 1], P[i + 2], color, finish);
    return this;
  }
  // a round bar along points; radius may be a function of 0..1
  tube(points, radius, sides, color, finish, { steps, cap = true } = {}) {
    const path = new THREE.CatmullRomCurve3(points.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal'), n = steps || (points.length - 1) * 4, rings = []; let side = null;
    for (let i = 0; i <= n; i++) { const k = i / n, p = path.getPoint(k), d = path.getTangent(k); side = side ? side.addScaledVector(d, -side.dot(d)).normalize() : (Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(); const up = d.clone().cross(side), r = typeof radius === 'function' ? radius(k) : radius; rings.push(Array.from({ length: sides }, (_, j) => { const a = j / sides * TAU; return p.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r); })); }
    return this.loft(rings, color, finish, { cap });
  }
  bar(a, b, w, color, finish, h = w) { // straight square beam
    a = a.isVector3 ? a : V(...a); b = b.isVector3 ? b : V(...b); const d = b.clone().sub(a).normalize(), side = (Math.abs(d.y) > .95 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(), up = d.clone().cross(side), ring = p => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => p.clone().addScaledVector(side, x * w / 2).addScaledVector(up, y * h / 2));
    return this.loft([ring(a), ring(b)], color, finish);
  }
  // flat outline (x, y) given thickness d along z
  plate(points, d, color, finish) { const f = points.map(([x, y]) => V(x, y, d / 2)), b = points.map(([x, y]) => V(x, y, -d / 2)); return this.loft([b, f], color, finish); }
  geometry() {
    const g = new THREE.BufferGeometry(), P = new Float32Array(this.pos), N = new Float32Array(P.length), a = V(), b = V(), c = V();
    for (let i = 0; i < P.length; i += 9) { a.fromArray(P, i); b.fromArray(P, i + 3); c.fromArray(P, i + 6); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let k = 0; k < 3; k++) b.toArray(N, i + k * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3)); g.setAttribute('finish', new THREE.BufferAttribute(new Float32Array(this.fin), 3)); return g;
  }
}
