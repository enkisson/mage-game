// The real slice: the ravine with its two rope bridges as a true model with its own materials, light and shadow.
// The player's picture is only the blueprint: the ground's heights and the places of all buildings were read off it.
import * as THREE from 'three';
import { startRun } from './run.js'; import { extras, torches } from './extras.js'; import { prepare, plant } from './green.js'; import { place } from '../mountain/space.js'; import { GROUND } from './routepath.js'; import { guards } from './guards.js';
import './realkit.js'; import { fort } from '../mountain/fort.js'; import { DEEP } from './shape.js'; import { AREA } from './area.js'; import { terrain } from './terrain.js'; import { pieces } from './pieces.js'; import { boulders } from './boulders.js';
const $ = id => document.getElementById(id), V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const PW = 2000, PH = 1125, F = 1545, HORIZON = 400, pitch = Math.atan((PH / 2 - HORIZON) / F);
const r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .76; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(2 * Math.atan(PH / 2 / F) * 180 / Math.PI, PW / PH, 2, 1500);

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const image = async (s, srgb) => { const b = await createImageBitmap(new Blob([bytes(s)], { type: 'image/jpeg' }), { colorSpaceConversion: 'none', imageOrientation: 'flipY' }), t = new THREE.Texture(b); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
const unpack = async s => { const u = new Uint8Array(await new Response(new Blob([bytes(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = u.length / 2, out = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) { v = v + u[i] + (u[n + i] << 8) & 65535; out[i] = v / 256 + AREA.low; } return out; };
const TEX = {}; await Promise.all(Object.entries(PACK.tex).flatMap(([n, o]) => Object.entries(o).map(async ([k, s]) => { (TEX[n] ||= {})[k] = await image(s, k === 'col'); })));
const H = await unpack(PACK.ground), ROCK = await new Response(new Blob([bytes(PACK.rock)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

// ---------- light: one warm sun, the sky all around, haze in the distance
const SUN = new V3(-.456, .735, .502).normalize(), HAZE = new THREE.Color(.62, .68, .74);
const sky = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5d86b8'); g.addColorStop(.36, '#9fbdd8'); g.addColorStop(.5, '#dfe3df'); g.addColorStop(.56, '#8c8672'); g.addColorStop(1, '#4d4a3e'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); const u = (Math.atan2(SUN.z, SUN.x) / (2 * Math.PI) + .5) * 512, v = (1 - (Math.asin(SUN.y) / Math.PI + .5)) * 256, s = x.createRadialGradient(u, v, 0, u, v, 90); s.addColorStop(0, 'rgba(255,238,200,.9)'); s.addColorStop(1, 'rgba(255,238,200,0)'); x.fillStyle = s; x.fillRect(0, 0, 512, 256); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
{ const p = new THREE.PMREMGenerator(r); scene.environment = p.fromEquirectangular(sky).texture; scene.environmentIntensity = .24; scene.background = sky; scene.backgroundBlurriness = .2; p.dispose(); }
scene.fog = new THREE.FogExp2(HAZE, .0034);
const sun = new THREE.DirectionalLight(new THREE.Color(1, .8, .54), 7.4), C0 = new V3(-9, -8, -113); sun.position.copy(C0).addScaledVector(SUN, 150); sun.target.position.copy(C0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 46, bottom: -46, near: 20, far: 300 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 2.2; scene.add(sun, sun.target);

// ---------- the world
const land = terrain(H, TEX, ROCK), world = fort(1); { const n = 14, P = i => { const u = i / n; return [DEEP.a[0] + (DEEP.b[0] - DEEP.a[0]) * u, DEEP.a[1] + .9 + (DEEP.b[1] - DEEP.a[1]) * u - 4 * 1.5 * u * (1 - u), DEEP.a[2] + (DEEP.b[2] - DEEP.a[2]) * u]; }; for (let i = 0; i < n; i++) world.kit.beam(P(i), P(i + 1), .09, 2); for (const e of [DEEP.a, DEEP.b]) world.kit.beam([e[0], e[1] - .6, e[2]], [e[0], e[1] + 1.1, e[2]], .26); }
// a marble landing at the head of the stairs to Zeus: the hero stands here, and without it he stood on air in front of the terrace
{ const h = world.T.hill, o = [h.M[0] - h.f[0] * 8.2 - h.g[0] * 1.7, land.heightAt(46.9, -135.2) - .5, h.M[2] - h.f[2] * 8.2 - h.g[2] * 1.7]; world.kit.block(o, [h.f[0] * 3.8, 0, h.f[2] * 3.8], [0, h.top + .02 - o[1], 0], [h.g[0] * 1.9, 0, h.g[2] * 1.9], 5); }
// the timber platform on the right cliff: found by looking along the picture's own line of sight, then built out over the gorge on struts
{ const d = place(1900, 815, 1), k = 1 / Math.hypot(...d); let p = null; for (let t = 40; t < 215; t += .2) if (d[1] * k * t < land.heightAt(d[0] * k * t, d[2] * k * t)) { p = [d[0] * k * t, 0, d[2] * k * t]; break; }
  if (p) { p[1] = land.heightAt(p[0], p[2]) + .15; const K = world.kit, L = 9, W = 3.2; K.block([p[0] + 2, p[1], p[2] - W / 2], [-L, 0, 0], [0, .22, 0], [0, 0, W], 2); for (const z of [-W / 2 + .2, W / 2 - .2]) { K.beam([p[0] + 2, p[1], p[2] + z], [p[0] + 2 - L, p[1], p[2] + z], .26); for (const u of [.45, .9]) K.beam([p[0] + 2 - L * u, p[1], p[2] + z], [p[0] + 1 - L * u * .35, p[1] - 4.2 * u - 1, p[2] + z], .24); }
    for (const u of [.25, .6, .97]) K.beam([p[0] + 2 - L * u, p[1] - .1, p[2] - W / 2], [p[0] + 2 - L * u, p[1] - .1, p[2] + W / 2], .22); } }
const built = pieces(world.kit, TEX, land);
const stones = boulders({ THREE, scene, land, world, built });
scene.add(land.mesh, land.rock, built.group);
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- plants: trees, bushes and grass grown in green.js, each kind drawn many times in one go
await prepare(PACK.leaf, r, SUN); plant({ scene, land: { ...land, heightAt: stones.heightAt }, built, kit: world.kit });

// ---------- guards: soldiers standing watch
const watch = guards({ THREE, scene, world, land, DEEP });

// ---------- mist in the chasm and the warm light of torches: the mist itself, the flames and their glow are drawn by extras.js, here are the bowls and the few real lights
const U = world.T.hang, L = world.T.span, mists = [], flames = [];
{ const hit = (px, py) => { const d = place(px, py, 1), k = 1 / Math.hypot(...d); for (let t = 60; t < 215; t += .15) if (d[1] * k * t < land.heightAt(d[0] * k * t, d[2] * k * t)) return [d[0] * k * t, d[2] * k * t, t]; return null; }, clear = (x, z) => { for (let i = 0; i < 40; i++) { const a = i * 2.4, q = .22 * i, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (!built.taken(X, Z) && GROUND.every(g => Math.hypot(g[0] - X, g[2] - Z) > .75)) return [X, Z]; } return [x, z]; };
  // [column, row of the foot in the picture, real light?]; then those beside the bridges
  const spots = [[768, 513, 1], [796, 808, 1], [886, 806, 1], [1087, 452, 1], [572, 720, 0], [521, 1030, 1], [582, 1036, 0], [706, 822, 0], [960, 830, 0]].map(([x, y, l]) => { const h = hit(x, y); return h && [...clear(h[0], h[1]), 1.05, l]; }).filter(Boolean); for (const [x, z, l] of [[DEEP.b[0] + 2.3, DEEP.b[2] - .8, 0], [L.b[0] + 3.4, L.b[2] - 1.2, 1]]) spots.push([...clear(x, z), 1, l]);
  const T = torches(land, TEX, spots); scene.add(T.group); world.T.torches = T.out; T.out.forEach(([x, y, z], i) => { if (!spots[i][3]) return; const li = new THREE.PointLight(new THREE.Color(1, .50, .18), 60, 20, 2); li.position.set(x, y + .5, z + .9); scene.add(li); flames.push({ fl: { scale: { set() {} } }, li, p: hash(x, z) * 9 }); }); }

const more = extras({ scene, world, land, TEX, SUN, HAZE, renderer: r });

// ---------- the hero on his real run: route, moves and gear are shared with the mountain page
const run = startRun({ scene, world, land });

// ---------- the view: the picture's own view of a spot, lifted and zoomed by the fingers
const view = { x: -8, y: -9, z: -113, zoom: 3, lift: 0 }, eye = new V3(), aim = new V3();
const look = () => { const w = innerWidth, h = innerHeight; aim.set(view.x, view.y, view.z); const d = aim.length(), a = Math.atan2(-aim.y, Math.hypot(aim.x, aim.z)) + view.lift, b = Math.atan2(aim.x, -aim.z); eye.set(aim.x - Math.sin(b) * Math.cos(a) * d, aim.y + Math.sin(a) * d, aim.z + Math.cos(b) * Math.cos(a) * d); cam.position.copy(eye); cam.lookAt(aim); C0.set(Math.round(view.x / 4) * 4, -8, Math.round(view.z / 4) * 4); sun.position.copy(C0).addScaledVector(SUN, 150); sun.target.position.copy(C0); sun.target.updateMatrixWorld(); cam.aspect = w / h; const base = 2 * Math.atan(PH / 2 / F), wide = Math.max(1, (PW / PH) / cam.aspect * .42); cam.fov = 2 * Math.atan(Math.tan(base / 2) * wide / view.zoom) * 180 / Math.PI; cam.updateProjectionMatrix(); };
const size = () => { r.setSize(innerWidth, innerHeight, false); look(); }; addEventListener('resize', size); size();
{ const P = new Map(); let d0 = 0, y0 = 0; const c = $('c'), span = () => { const [a, b] = [...P.values()]; return [Math.hypot(a.x - b.x, a.y - b.y), (a.y + b.y) / 2]; };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) [d0, y0] = span(); });
  c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (P.size === 1) { const k = 2 * Math.tan(cam.fov * Math.PI / 360) * aim.length() / innerHeight, right = new V3().setFromMatrixColumn(cam.matrixWorld, 0), up = new V3().setFromMatrixColumn(cam.matrixWorld, 1); view.x = clamp(view.x - right.x * dx * k + up.x * dy * k, -48, 56); view.y = clamp(view.y + up.y * dy * k, -38, 14); view.z = clamp(view.z - right.z * dx * k + up.z * dy * k, -140, -82); } else if (P.size === 2) { const [d, y] = span(); view.zoom = clamp(view.zoom * d / d0, 1.4, 9); view.lift = clamp(view.lift + (y - y0) * .004, 0, .6); d0 = d; y0 = y; } look(); });
  const end = e => P.delete(e.pointerId); c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('wheel', e => { view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * .001), 1.4, 9); look(); }); }

// the picture's own frame, for comparing side by side: px = [x0, y0, x1, y1] in the picture
const frame = px => { const [x0, y0, x1, y1] = px; cam.position.set(0, 0, 0); cam.rotation.set(-pitch, 0, 0, 'YXZ'); cam.aspect = PW / PH; cam.fov = 2 * Math.atan(PH / 2 / F) * 180 / Math.PI; cam.setViewOffset(PW, PH, x0, y0, x1 - x0, y1 - y0); cam.updateProjectionMatrix(); };
// shadows are redrawn every second picture only: that halves their cost, and nothing moves fast enough to show it
sun.shadow.autoUpdate = false; let clock = 0, held = null, shot = 0; const draw = () => { if (held !== null || !(shot++ & 1)) sun.shadow.needsUpdate = true; r.render(scene, cam); };
const step = dt => { clock += dt; run.step(clock, dt); more.tick(clock, dt); watch.tick(clock, dt); for (const m of mists) { const d = m.userData; m.position.set(d.x + Math.sin(clock * .07 + d.p) * 2.5, d.y + Math.sin(clock * .11 + d.p * 2) * .8, d.z); } for (const f of flames) { const k = .82 + .12 * Math.sin(clock * 11 + f.p) + .08 * Math.sin(clock * 23.7 + f.p * 3); f.li.intensity = 50 * k; f.fl.scale.set(.45 * k, .62 * k, 1); } };
let last = performance.now(); r.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (held === null) step(dt); draw(); });
$('wait').remove();
window.__s = { run, get clockNow() { return clock; }, r, scene, cam, view, look, frame, sun, land, built, world, THREE, hold: t => { held = t; clock = t; step(0); draw(); }, info: () => [r.info.render.triangles, r.info.render.calls] };
