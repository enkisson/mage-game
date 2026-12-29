import { Post } from './post';
import * as THREE from 'three';
import { Beast } from './beast';
import { BeastBody } from './beast-body';
import { Arrows, Struck, launch } from './arrows';
import { Bow, Shot, TUNE, shotFor } from './bow';
import { BowPose, Elf, NO_BOW } from './elf';
import { Range } from './range';
import { Input } from './input';
import { clamp, ease, lerp, smooth } from './math';
import { Mover } from './mover';
import { Scenery } from './scenery';
import { Hit } from './solids';
import { Sound } from './sound';
import { HIGH_ROCK, START, WATER, World, height, trail } from './world';

export const GOALS = [
  { id: 'range', text: 'Put an arrow in every practice target', n: 11 },
  { id: 'perfect', text: 'Loose a perfect shot: let go just as the bow sings', n: 1 },
  { id: 'bough', text: 'Climb a tree and stand on a bough', n: 1 },
  { id: 'leaps', text: 'Leap from tree to tree', n: 5 },
  { id: 'lantern', text: 'Light the glass lanterns with arrows', n: 12 },
  { id: 'air', text: 'Hit something while you are in the air', n: 1 },
  { id: 'back', text: 'Stand on the Elderhorn’s back', n: 1 },
  { id: 'knee', text: 'Bring the Elderhorn down: two arrows in a glowing knee', n: 1 },
  { id: 'rock', text: 'Reach the broken arch on the high rock', n: 1 },
];
const hit: Hit = { t: 0, dist: 0, n: new THREE.Vector3(), c: new THREE.Vector3() };
const a = new THREE.Vector3(), b = new THREE.Vector3(), piv = new THREE.Vector3();

export interface Hud { goal(id: string, n: number, done: boolean): void; hint(t: string): void; bars(stamina: number, focus: number, slow: boolean): void; reticle(meter: number, on: boolean, perfect: boolean): void; beat(weak: boolean): void }

export class Game {
  readonly world = new World();
  readonly beast = new Beast(this.world);
  readonly mover = new Mover(this.world, START.x, START.z);
  readonly scenery = new Scenery(this.world);
  readonly elf = new Elf(this.scenery.scene);
  readonly range = new Range(this.world);
  readonly bow = new Bow();
  readonly body: BeastBody;
  readonly arrows: Arrows;
  readonly sound = new Sound();
  readonly camera = new THREE.PerspectiveCamera(68, 1, 0.08, 900);
  readonly renderer: THREE.WebGLRenderer;
  playing = false;
  time = 0;
  focus = 1;
  /** Seconds of hit freeze left: the world all but stops while the view stays free. */
  freeze = 0;
  private kick = 0;
  private lift = 0;
  private fovNow = 68;
  private zoomKeep = 0;
  private zoomHold = 0;
  private relT = 9;
  private aimAt = new THREE.Vector3();
  private aimDir = new THREE.Vector3();
  private pose: BowPose = { ...NO_BOW };
  private slow = 1;
  private dist = 5.2;
  private zoom = 0;
  private shake = 0;
  private look = new THREE.Vector3();
  private stepAt = 0;
  private count: Record<string, number> = {};
  private marker: THREE.Mesh;
  private puffs: { m: THREE.Points; t: number; v: Float32Array }[] = [];
  private ratio = Math.min(devicePixelRatio, 1.75);
  private slowFrames = 0;
  private post: Post;
  private said = new Set<string>();

  constructor(readonly canvas: HTMLCanvasElement, readonly input: Input, readonly hud: Hud) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(this.ratio);
    this.body = new BeastBody(this.scenery.scene, this.beast, this.scenery.leaf);
    this.arrows = new Arrows(this.scenery.scene, this.world, this.beast);
    this.arrows.range = this.range; this.scenery.scene.add(this.range.root);
    // begin on the practice ground, facing the targets
    this.mover.pos.copy(this.range.stand);
    this.marker = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.8, 1.1), transparent: true, depthTest: false, fog: false }));
    this.marker.renderOrder = 20;
    this.scenery.scene.add(this.marker);
    for (let i = 0; i < 8; i++) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(26 * 3), 3));
      const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, transparent: true, depthWrite: false }));
      m.visible = false; m.frustumCulled = false; this.scenery.scene.add(m);
      this.puffs.push({ m, t: 9, v: new Float32Array(26 * 3) });
    }
    this.post = new Post(this.renderer, this.scenery.scene, this.camera);
    input.yaw = this.mover.facing = this.range.targets.length ? this.range.yaw : Math.PI * 0.94;
    this.resize();
  }

  picture() { this.post.draw(); }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.post.size(w, h, this.ratio);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  private puff(at: THREE.Vector3, colour: string, speed: number, size = 0.16) {
    const p = this.puffs.reduce((x, y) => (x.t > y.t ? x : y));
    p.t = 0; p.m.visible = true;
    const g = p.m.geometry.attributes.position as THREE.BufferAttribute, m = p.m.material as THREE.PointsMaterial;
    m.color.set(colour); m.size = size;
    for (let i = 0; i < 26; i++) {
      g.setXYZ(i, at.x, at.y, at.z);
      p.v[i * 3] = (Math.random() - 0.5) * speed; p.v[i * 3 + 1] = Math.random() * speed * 0.7; p.v[i * 3 + 2] = (Math.random() - 0.5) * speed;
    }
    g.needsUpdate = true;
  }

  private score(id: string, to?: number) {
    const g = GOALS.find((q) => q.id === id)!, was = this.count[id] ?? 0;
    if (was >= g.n) return;
    this.count[id] = Math.min(g.n, to ?? was + 1);
    const done = this.count[id] >= g.n;
    this.hud.goal(id, this.count[id], done);
    if (done) this.sound.goal();
  }
  private tell(id: string, t: string) { if (!this.said.has(id)) { this.said.add(id); this.hud.hint(t); } }

  frame(real: number) {
    const dt = Math.min(real, 0.05), i = this.input, m = this.mover;
    if (this.playing) {
      i.update(dt);
      // the string hand runs on real time, so slowed moments never make the bow feel slow
      const shot = this.bow.update(dt, { held: i.aim, pressed: i.press, loosed: i.loose, cancel: i.cancel }, m.mode !== 'climb' && m.mode !== 'mantle');
      if (i.aim && m.mode === 'climb') this.tell('hang', 'You need both hands to hold on. Leap away and draw in the air.');
      i.press = i.loose = i.cancel = false;
      // time stretches while you draw in mid-air
      const wantsBow = this.bow.raised;
      const floating = wantsBow && m.mode === 'air' && this.focus > 0;
      this.focus = clamp(this.focus + (floating ? -dt / 2.6 : m.mode === 'air' ? 0 : dt / 2.2), 0, 1);
      this.slow = lerp(this.slow, floating ? 0.24 : 1, ease(12, dt));
      // a telling hit holds the world still for an instant
      const h = dt * this.slow * (this.freeze > 0 ? 0.03 : 1);
      this.freeze = Math.max(0, this.freeze - dt);
      this.tick(h, dt, wantsBow, shot);
    } else {
      this.beast.update(dt, false); this.body.update(dt);
      this.elf.update(dt, m, NO_BOW, this.time);
      this.time += dt;
      this.idleCamera();
    }
    this.scenery.update(dt * this.slow, m.pos);
    for (const p of this.puffs) if (p.m.visible) {
      p.t += dt * this.slow;
      const g = p.m.geometry.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < 26; k++) { p.v[k * 3 + 1] -= 5 * dt; g.setXYZ(k, g.getX(k) + p.v[k * 3] * dt, g.getY(k) + p.v[k * 3 + 1] * dt, g.getZ(k) + p.v[k * 3 + 2] * dt); }
      g.needsUpdate = true; (p.m.material as THREE.PointsMaterial).opacity = 1 - p.t / 0.9;
      if (p.t > 0.9) p.m.visible = false;
    }
    this.picture();
    // trade sharpness for smoothness on slower machines
    this.slowFrames = real > 0.024 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
    if (this.slowFrames > 50 && this.post.soft && this.ratio < 1.2) { this.post.plain(); this.slowFrames = 0; }
    if (this.slowFrames > 50 && this.ratio > 0.7) { this.ratio *= 0.82; this.renderer.setPixelRatio(this.ratio); this.resize(); this.slowFrames = 0; }
  }

  private tick(h: number, dt: number, wantsBow: boolean, shot: Shot | null) {
    const i = this.input, m = this.mover;
    this.time += h;
    const riding = m.on?.kind === 'beast' || m.on?.kind === 'antler';
    this.beast.update(h, riding, m.pos);
    m.update(h, { x: i.x, y: i.y, yaw: i.yaw, pitch: i.pitch, sprint: i.sprint, jump: i.jump, jumpHeld: i.has('Space'), drop: i.drop, aiming: wantsBow || this.bow.since < 0.25, heavy: this.bow.heavy, glide: TUNE.glide });
    i.jump = i.drop = false;
    this.moved(riding);

    // the bow
    this.tell('bow', 'Click for a quick arrow. Hold for a heavy one, and let go as the bow sings. T tunes the feel.');
    for (const e of this.bow.events) { if (e === 'draw') this.sound.draw(); if (e === 'cancel') this.sound.ease(); }
    if (shot) this.shoot(shot);
    this.sound.tension(dt, this.bow.draw, this.bow.perfectNow);
    this.relT += h;
    this.range.update(h);
    this.arrows.update(h, (s) => this.struck(s));
    this.body.update(h);
    // the bow points down the line the arrow will really take
    const p = this.pose, held = wantsBow || this.bow.since < 0.6;
    if (held) { this.sight(); launch(this.elf.bowTip, this.aimAt, wantsBow ? shotFor(this.bow.hold, this.bow.span).speed : this.bow.last?.speed ?? TUNE.heavySpeed, this.aimDir).normalize(); }
    p.raised = wantsBow; p.draw = this.bow.draw; p.since = this.relT; p.was = this.bow.was; p.heft = this.bow.last?.heft ?? 0; p.aim = held ? this.aimDir : null; p.pitch = clamp(i.pitch + 0.03, -1.2, 1.2);
    this.elf.update(h, m, p, this.time);
    this.follow(dt, wantsBow);

    const t = m.target;
    this.marker.visible = !!t && !wantsBow;
    if (t) {
      this.marker.position.copy(t.point); this.marker.position.y += t.grab ? 1 : 0.08;
      this.marker.scale.setScalar(1 + Math.sin(this.time * 6) * 0.08);
      (this.marker.material as THREE.MeshBasicMaterial).opacity = 0.85;
      if (t.grab) this.marker.lookAt(this.camera.position); else this.marker.rotation.set(0, 0, 0);
      if (t.grab) this.marker.rotateX(Math.PI / 2);
    }
    this.hud.bars(m.stamina, this.focus, this.slow < 0.6);
    this.hud.reticle(this.bow.meter, wantsBow, this.bow.perfectNow);
    this.sound.update(dt, m.speed + Math.abs(m.vel.y) * 0.5, clamp((m.pos.y - height(m.pos.x, m.pos.z)) / 25, 0, 1));
    if (Math.hypot(m.pos.x - HIGH_ROCK.x, m.pos.z - HIGH_ROCK.z) < 9 && m.pos.y > HIGH_ROCK.h - 3) this.score('rock');
  }

  /** Sounds, marks and lessons that follow from what the body just did. */
  private moved(riding: boolean) {
    const m = this.mover;
    for (const e of m.events) {
      if (e === 'jump' || e === 'vault' || e === 'hop') this.sound.leap();
      if (e === 'leap') {
        this.sound.leap();
        const g = m.guided;
        if (g) this.elf.onLeap(Math.hypot(g.point.x - m.pos.x, g.point.z - m.pos.z), g.time);
        if (g?.solid.kind === 'branch' || g?.grab) this.score('leaps');
      }
      if (e === 'land') { this.sound.land(0.6); this.puff(m.pos, m.on ? '#b79a62' : '#a5a45c', 2, 0.1); }
      if (e === 'hard') { this.sound.land(1.5); this.shake = 0.5; this.puff(m.pos, '#a09058', 4); }
      if (e === 'mantle') this.sound.climb();
      if (e === 'climb') { this.sound.climb(); this.tell('climb', 'W climbs. Shift climbs faster. Turn away from the trunk and press Space to leap.'); }
      if (e === 'slip') this.tell('slip', 'Out of strength. Get onto a bough to recover.');
      if (e === 'sheer') this.tell('sheer', 'Bare rock is too sheer to climb without better gear. Find another way up.');
    }
    if (m.on?.kind === 'branch' && m.mode === 'ground') { this.score('bough'); this.tell('bough', 'Face where you want to go. The ring marks your landing: Space to leap, or hold Shift and run off the end.'); }
    if (riding && m.mode === 'ground') { if (!this.said.has('ride')) this.sound.groan(1, false); this.score('back'); this.tell('ride', 'It feels you up there. Every part of it can be climbed, even the antlers.'); }
    const stride = m.mode === 'ground' && m.speed > 1 ? lerp(0.95, 2.05, clamp(m.speed / 11, 0, 1)) : m.mode === 'climb' && m.vel.lengthSq() > 1 ? 0.7 : 0;
    if (stride) {
      this.stepAt += (m.mode === 'climb' ? m.vel.length() : m.speed) * (1 / 60) * this.slow / stride;
      if (this.stepAt > 1) {
        this.stepAt = 0;
        if (m.mode === 'climb') this.sound.climb(); else this.sound.step(!!m.on, clamp(m.speed / 9, 0.4, 1.1));
        if (m.pos.y < WATER + 0.1) this.puff(a.copy(m.pos).setY(WATER), '#dfe8cf', 3, 0.12);
      }
    }
    const bd = clamp(1 - this.beast.pos.distanceTo(m.pos) / 90, 0, 1);
    for (const v of this.beast.voices) { if (v === 'bugle') this.sound.bugle(bd); else this.sound.groan(bd * (v === 'huff' ? 0.5 : 0.8), v === 'huff'); }
    for (const f of this.beast.blows) {
      const crash = f.kind === 'crash', near = clamp(1 - f.at.distanceTo(m.pos) / (crash ? 110 : 60), 0, 1) ** 1.6;
      if (near > 0.02) { this.sound.thud(near * (0.6 + f.force * 0.7)); this.shake = Math.max(this.shake, near * (crash ? 1 : riding ? 0.12 : f.force * 0.7)); if (crash) this.sound.thud(near); }
      if (crash) for (let i = 0; i < 4; i++) this.puff(a.copy(f.at).add(b.set(Math.sin(i * 1.57) * 1.3, 0.1, Math.cos(i * 1.57) * 1.3)), i % 2 ? '#9c8553' : '#7d7a45', 8, 0.42);
      else if (near > 0.15) this.puff(f.at, f.kind === 'root' ? '#7d7a45' : '#9c8553', 4 + f.force * 3, 0.28);
    }
  }

  /** What the crosshair is on. */
  private sight() {
    this.camera.getWorldDirection(b);
    // start past the elf, so nothing behind the bow catches the shot
    const skip = this.camera.position.distanceTo(this.mover.pos) * 0.75;
    return this.arrows.probe(a.copy(this.camera.position).addScaledVector(b, skip), b, 130, this.aimAt);
  }

  private shoot(s: Shot) {
    this.sight();
    this.arrows.loose(this.elf.bowTip, this.aimAt, s.speed, s.force, s.kind === 'perfect', this.mover.mode === 'air');
    this.sound.loose(s.heft, s.kind === 'perfect');
    this.relT = 0;
    this.kick = (0.35 + 0.65 * s.heft) * TUNE.kick;
    // stay close for a breath to watch a heavy arrow home
    this.zoomKeep = lerp(TUNE.wide, 1, s.heft); this.zoomHold = 0.12 + 0.32 * s.heft;
    if (s.kind === 'perfect') this.score('perfect');
  }

  private struck(s: Struck) {
    const d = s.at.distanceTo(this.mover.pos), near = clamp(1 - d / 80, 0.1, 1), f = Math.min(1.3, s.force), big = clamp((s.force - TUNE.snapForce) / (0.92 - TUNE.snapForce), 0, 1);
    const soft = s.kind === 'ground' || s.kind === 'wood' || s.kind === 'stone', weak = s.kind === 'knee' || s.kind === 'knot' || (s.kind === 'target' && s.ring < 0.26);
    if (!soft) {
      this.hud.beat(weak);
      if (s.air) this.score('air');
      this.freeze = Math.max(this.freeze, (s.perfect ? TUNE.freezePerfect : lerp(TUNE.freezeSnap, TUNE.freeze, big)) * (s.kind === 'lantern' ? 0.5 : 1));
    }
    if (s.kind === 'lantern') {
      this.scenery.light(s.index); this.sound.chime(); this.puff(s.at, '#ffd877', 5);
      this.score('lantern');
    } else if (s.kind === 'target') {
      this.sound.hit('straw', s.force, d, weak); this.puff(s.at, weak ? '#ffe2a0' : '#e3c684', 2 + 3.5 * f, 0.08 + 0.05 * f);
      this.score('range', this.range.struck);
    } else if (s.kind === 'knee') { this.sound.hit('weak', s.force, d); this.sound.groan(near, true); this.shake = Math.max(this.shake, near * 0.3); this.puff(s.at, '#ffb347', 9, 0.25); this.puff(s.at, '#ff7a1c', 5, 0.14); this.body.flare(); this.body.shed(30); this.score('knee'); this.tell('knee', 'It is down for a few breaths. Climb, before it stands.'); }
    else if (s.kind === 'knot') { this.sound.hit('weak', s.force, d); this.sound.groan(near * (0.3 + 0.5 * big), true); this.shake = Math.max(this.shake, near * 0.14 * big); this.puff(s.at, '#ff8a4a', 3 + 4 * f, 0.1 + 0.08 * f); this.body.flare(); this.body.shed(Math.round(4 + 12 * f)); this.tell('weak', big > 0.5 ? 'The knee cracks. One more like that.' : 'A quick arrow barely marks it. Hold the draw for a heavy shot.'); }
    else if (s.kind === 'hide') {
      this.sound.hit('hide', s.force, d); this.shake = Math.max(this.shake, near * 0.1 * big);
      this.beast.jolt(a.subVectors(s.at, this.beast.pos).setY(0).normalize().applyAxisAngle(b.set(0, 1, 0), -this.beast.yaw), 0.6 * (0.25 + 0.75 * f));
      this.body.shed(Math.round(2 + 5 * f)); this.puff(s.at, '#8a6a3c', 1.6 + 2.4 * f, 0.07 + 0.05 * f);
    } else if (s.kind === 'stone') { this.sound.hit('stone', s.force, d); this.puff(s.at, '#e9e6d8', 3 + 2 * f, 0.06); }
    else { this.sound.hit(s.kind === 'wood' ? 'wood' : 'ground', s.force, d); this.puff(s.at, s.kind === 'wood' ? '#c9a878' : '#8c8a4a', 1.6 + 2.2 * f, 0.07 + 0.04 * f); }
  }

  /** Clear distance from the pivot along the view, stopped by trunks, giants and ground. */
  private clear(from: THREE.Vector3, d: THREE.Vector3, far: number) {
    for (let s = 0.4; s < far; s += 0.22) {
      a.copy(from).addScaledVector(d, s);
      if (a.y < height(a.x, a.z) + 0.3) return s - 0.2;
      for (const o of this.world.grid.near(a.x, a.z)) if (o.kind !== 'branch' && o !== this.mover.on && o.closest(a, hit).dist < 0.25) return s - 0.2;
      if (this.mover.on?.kind !== 'beast') for (const o of this.world.movers) if (o.kind === 'beast' && o.closest(a, hit).dist < 0.25) return s - 0.2;
    }
    return far;
  }

  private follow(dt: number, aiming: boolean) {
    const m = this.mover, i = this.input, riding = m.on?.moving;
    // two levels: wide for a snap shot, then slowly closer as a heavy draw deepens
    const to = this.bow.up ? lerp(TUNE.wide, 1, this.bow.heavy) : aiming ? TUNE.wide : this.bow.since < this.zoomHold ? this.zoomKeep : 0;
    this.zoom = lerp(this.zoom, to, ease(to > this.zoom ? 13 : 6, dt));
    i.lookK = lerp(1, TUNE.aimLook, this.zoom);
    this.kick *= Math.exp(-dt * 13);
    const sy = Math.sin(i.yaw), cy = Math.cos(i.yaw), cp = Math.cos(i.pitch);
    const f = b.set(sy * cp, Math.sin(i.pitch), cy * cp).clone();
    piv.set(m.pos.x, m.pos.y + lerp(1.62, 1.6, this.zoom), m.pos.z);
    if (this.look.distanceTo(piv) > 12) this.look.copy(piv);
    this.look.x = lerp(this.look.x, piv.x, ease(26, dt)); this.look.z = lerp(this.look.z, piv.z, ease(26, dt));
    this.look.y = lerp(this.look.y, piv.y, ease(m.mode === 'ground' ? 14 : 20, dt));
    // the shoulder the view sits over never shifts: a sideways slide while drawing would drag the crosshair off its mark
    const side = 0.58;
    const p = piv.copy(this.look).add(a.set(-cy * side, 0, sy * side));
    const want = lerp(riding ? 7.2 : m.mode === 'climb' ? 5.8 : 5 + smooth(7, 12, m.speed) * 0.8, 2.7, this.zoom) + this.kick * 0.07;
    let free = this.clear(p, b.copy(f).negate(), want);
    // looking steeply up, come in closer rather than go under the ground
    for (let d = 1; d <= free; d += 0.25) { a.copy(p).addScaledVector(f, -d); if (a.y < height(a.x, a.z) + 0.2) { free = Math.max(1.7, d - 0.25); break; } }
    this.dist = free < this.dist ? lerp(this.dist, free, ease(30, dt)) : lerp(this.dist, free, ease(5, dt));
    this.camera.position.copy(p).addScaledVector(f, -this.dist);
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const k = this.shake * this.shake * 0.7;
    this.camera.position.x += Math.sin(this.time * 71) * k; this.camera.position.y += Math.sin(this.time * 93) * k;
    // on a slope the view rides up over the grass instead of sinking into it
    const low = height(this.camera.position.x, this.camera.position.z) - this.camera.position.y;
    this.lift = lerp(this.lift, Math.max(0, low + 0.95), ease(low + 0.95 > this.lift ? 16 : 5, dt));
    this.camera.position.y = Math.max(this.camera.position.y + this.lift, this.camera.position.y + low + 0.5);
    this.camera.lookAt(a.copy(this.camera.position).add(f));
    const fov = lerp(66 + smooth(7, 15, m.vel.length()) * 9, TUNE.fov, this.zoom);
    this.fovNow = lerp(this.fovNow, fov, ease(8, dt));
    const shown = this.fovNow + this.kick * 1.5;
    if (Math.abs(shown - this.camera.fov) > 0.02) { this.camera.fov = shown; this.camera.updateProjectionMatrix(); }
    this.elf.root.visible = this.dist > 0.7;
  }

  /** The title view: the giant walking through the wood. */
  private idleCamera() {
    const u = (this.beast.u + 0.062) % 1;
    trail(u, a);
    const s = Math.sin(this.time * 0.1) * 2;
    this.camera.position.set(a.x + 2 + s, a.y + 2.6, a.z + 2);
    this.camera.lookAt(b.copy(this.beast.pos).add(piv.set(0, 6.2, 0)));
    this.elf.root.visible = true;
  }
}
