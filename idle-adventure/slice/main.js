// The real slice: the ravine with its two rope bridges as a true model with its own materials, light and shadow.
// The player's picture is only the blueprint: the ground's heights and the places of all buildings were read off it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { startRun } from './run.js'; import { extras } from './extras.js'; import { guards } from './guards.js';
import './realkit.js'; import { fort } from '../mountain/fort.js'; import { DEEP } from './shape.js'; import { AREA } from './area.js'; import { terrain } from './terrain.js'; import { pieces } from './pieces.js';
const $ = id => document.getElementById(id), V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const PW = 2000, PH = 1125, F = 1545, HORIZON = 400, pitch = Math.atan((PH / 2 - HORIZON) / F);
const r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .82; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(2 * Math.atan(PH / 2 / F) * 180 / Math.PI, PW / PH, 2, 1500);

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const image = async (s, srgb) => { const b = await createImageBitmap(new Blob([bytes(s)], { type: 'image/jpeg' }), { colorSpaceConversion: 'none', imageOrientation: 'flipY' }), t = new THREE.Texture(b); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
const unpack = async s => { const u = new Uint8Array(await new Response(new Blob([bytes(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = u.length / 2, out = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) { v = v + u[i] + (u[n + i] << 8) & 65535; out[i] = v / 256 + AREA.low; } return out; };
const TEX = {}; await Promise.all(Object.entries(PACK.tex).flatMap(([n, o]) => Object.entries(o).map(async ([k, s]) => { (TEX[n] ||= {})[k] = await image(s, k === 'col'); })));
const H = await unpack(PACK.ground), ROCK = await new Response(new Blob([bytes(PACK.rock)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

// ---------- light: one warm sun, the sky all around, haze in the distance
const SUN = new V3(-.456, .735, .502).normalize(), HAZE = new THREE.Color(.62, .68, .74);
const sky = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5d86b8'); g.addColorStop(.36, '#9fbdd8'); g.addColorStop(.5, '#dfe3df'); g.addColorStop(.56, '#8c8672'); g.addColorStop(1, '#4d4a3e'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); const u = (Math.atan2(SUN.z, SUN.x) / (2 * Math.PI) + .5) * 512, v = (1 - (Math.asin(SUN.y) / Math.PI + .5)) * 256, s = x.createRadialGradient(u, v, 0, u, v, 90); s.addColorStop(0, 'rgba(255,238,200,.9)'); s.addColorStop(1, 'rgba(255,238,200,0)'); x.fillStyle = s; x.fillRect(0, 0, 512, 256); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
{ const p = new THREE.PMREMGenerator(r); scene.environment = p.fromEquirectangular(sky).texture; scene.environmentIntensity = .42; scene.background = sky; scene.backgroundBlurriness = .2; p.dispose(); }
scene.fog = new THREE.FogExp2(HAZE, .0034);
const sun = new THREE.DirectionalLight(new THREE.Color(1, .88, .7), 4.6), C0 = new V3(-9, -8, -113); sun.position.copy(C0).addScaledVector(SUN, 150); sun.target.position.copy(C0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 46, bottom: -46, near: 20, far: 300 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 2.2; scene.add(sun, sun.target);

// ---------- the world
const land = terrain(H, TEX, ROCK), world = fort(1); world.kit.bridge(DEEP.a, DEEP.b, DEEP.sag, 1.5);
// a marble landing at the head of the stairs to Zeus: the hero stands here, and without it he stood on air in front of the terrace
{ const h = world.T.hill, o = [h.M[0] - h.f[0] * 8.2 - h.g[0] * 1.7, land.heightAt(46.9, -135.2) - .5, h.M[2] - h.f[2] * 8.2 - h.g[2] * 1.7]; world.kit.block(o, [h.f[0] * 3.8, 0, h.f[2] * 3.8], [0, h.top + .02 - o[1], 0], [h.g[0] * 1.9, 0, h.g[2] * 1.9], 5); }
const built = pieces(world.kit, TEX, land);
scene.add(land.mesh, land.rock, built.group);
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- plants: scanned bushes and trees on the flat tops, each kind drawn many times in one go
{ const load = s => new Promise((ok, no) => new GLTFLoader().parse(bytes(s).buffer, '', g => ok(g.scene), no)), M = {}; await Promise.all(Object.entries(PACK.models).map(async ([n, s]) => { M[n] = await load(s); }));
  const spots = { shrub_rooibos: [], shrub_broadleaf: [], shrub_rosemary: [], tree_olive: [], tree_pine: [] }, flat = (x, z, e) => Math.max(Math.abs(land.heightAt(x + e, z) - land.heightAt(x - e, z)), Math.abs(land.heightAt(x, z + e) - land.heightAt(x, z - e)));
  let shrubs = 0, trees = 0; for (let i = 0; i < 5200; i++) { const x = -40 + hash(i, 1) * 58, z = -129 + hash(i, 2) * 30, y = land.heightAt(x, z), k = hash(i, 3), patch = Math.sin(x * .31 + 1.7) * Math.sin(z * .27) + hash(i, 4) * .9; if (patch < .25 || built.taken(x, z) || land.open(x, y + .4, z) < .5) continue; const tree = k > .93 && !built.taken(x + 1.5, z) && !built.taken(x - 1.5, z) && !built.taken(x, z + 1.5); if (flat(x, z, tree ? 1 : .5) > (tree ? .5 : .3) || (tree ? trees++ >= 7 : shrubs++ >= 150)) continue;
    const kind = tree ? (hash(i, 5) > .45 ? 'tree_olive' : 'tree_pine') : ['shrub_rooibos', 'shrub_broadleaf', 'shrub_rosemary'][Math.floor(hash(i, 6) * 3)]; spots[kind].push([x, y - .05, z, hash(i, 7) * 6.28, (tree ? 1.25 : .9) * (.75 + hash(i, 8) * .6)]); }
  const o = new THREE.Object3D(); for (const [kind, list] of Object.entries(spots)) { if (!M[kind] || !list.length) continue; M[kind].updateMatrixWorld(true); M[kind].traverse(m => { if (!m.isMesh) return; const g = m.geometry.clone().applyMatrix4(m.matrixWorld), mat = m.material; mat.roughness = 1; mat.metalness = 0; mat.envMapIntensity = .7; if (mat.alphaTest > 0 || mat.transparent) { mat.transparent = false; mat.alphaTest = .4; mat.alphaToCoverage = true; mat.color.multiplyScalar(.82); } const im = new THREE.InstancedMesh(g, mat, list.length); list.forEach(([x, y, z, a, s], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }); } }

// ---------- grass: small tufts on the open tops
{ const pos = [], col = [], nor = []; for (let b = 0; b < 7; b++) { const a = b / 7 * 6.28 + hash(b, 31), l = .12 + hash(b, 32) * .1, hgt = .22 + hash(b, 33) * .2, w = .035, cx = Math.cos(a), cz = Math.sin(a), px = -cz * w, pz = cx * w, r = hash(b, 34) * .08; pos.push(cx * r - px, 0, cz * r - pz, cx * r + px, 0, cz * r + pz, cx * (r + l), hgt, cz * (r + l)); col.push(.1, .16, .05, .1, .16, .05, .42, .46, .16); nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const spots = []; for (let i = 0; i < 26000 && spots.length < 3200; i++) { const x = -44 + hash(i, 41) * 64, z = -131 + hash(i, 42) * 34, y = land.heightAt(x, z); if (Math.sin(x * .45 + 2) * Math.sin(z * .38 + 1) + hash(i, 43) * 1.1 < .45 || Math.abs(land.heightAt(x + .4, z) - land.heightAt(x - .4, z)) + Math.abs(land.heightAt(x, z + .4) - land.heightAt(x, z - .4)) > .3 || land.open(x, y + .3, z) < .45) continue; spots.push([x, y, z]); }
  const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), spots.length), o = new THREE.Object3D(); spots.forEach(([x, y, z], i) => { o.position.set(x, y - .02, z); o.rotation.set(0, hash(i, 44) * 6.28, 0); o.scale.setScalar(.8 + hash(i, 45) * 1.3); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }

// ---------- guards: soldiers standing watch
const watch = guards({ THREE, scene, world, land, DEEP });

// ---------- mist in the chasm and the warm light of torches
const U = world.T.hang, L = world.T.span, mists = [], flames = [];
{ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c);
  for (let i = 0; i < 14; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: new THREE.Color(.03, .045, .065), transparent: true, opacity: .3 + hash(i, 11) * .25, depthWrite: false, fog: false })), s = 9 + hash(i, 12) * 9; m.scale.set(s * 1.5, s, 1); m.userData = { x: -10 + (hash(i, 13) - .5) * 9, y: -30 + hash(i, 14) * 11, z: -101 - hash(i, 15) * 17, p: hash(i, 16) * 6.28 }; scene.add(m); mists.push(m); }
  const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const x2 = c2.getContext('2d'), f = x2.createRadialGradient(64, 80, 0, 64, 64, 60); f.addColorStop(0, 'rgba(255,240,190,1)'); f.addColorStop(.25, 'rgba(255,170,60,.9)'); f.addColorStop(1, 'rgba(255,90,10,0)'); x2.fillStyle = f; x2.fillRect(0, 0, 128, 128); const ft = new THREE.CanvasTexture(c2);
  for (const [x0, z0, up] of [[L.a[0] - 3.2, L.a[2] - .6, 1.9], [U.b[0] - 3.4, U.b[2] - 1.2, 1.9], [DEEP.a[0] - 1.7, DEEP.a[2] - .7, 1.9], [DEEP.b[0] + 2.3, DEEP.b[2] - .8, 1.9], [L.b[0] + 3.4, L.b[2] - 1.2, 1.9]]) { const y = land.heightAt(x0, z0), pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, up, 6), built.mats.wood); pole.position.set(x0, y + up / 2, z0); pole.castShadow = true; const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(1.1, .5, .18) })); fl.position.set(x0, y + up + .25, z0); fl.scale.set(.45, .6, 1); const li = new THREE.PointLight(new THREE.Color(1, .52, .2), 50, 22, 2); li.position.set(x0, y + up + .4, z0); scene.add(pole, fl, li); flames.push({ fl, li, p: hash(x0, z0) * 9 }); } }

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
let clock = 0, held = null; const draw = () => { r.render(scene, cam); };
const step = dt => { clock += dt; run.step(clock, dt); more.tick(clock, dt); watch.tick(clock, dt); for (const m of mists) { const d = m.userData; m.position.set(d.x + Math.sin(clock * .07 + d.p) * 2.5, d.y + Math.sin(clock * .11 + d.p * 2) * .8, d.z); } for (const f of flames) { const k = .82 + .12 * Math.sin(clock * 11 + f.p) + .08 * Math.sin(clock * 23.7 + f.p * 3); f.li.intensity = 50 * k; f.fl.scale.set(.45 * k, .62 * k, 1); } };
let last = performance.now(); r.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (held === null) step(dt); draw(); });
$('wait').remove();
window.__s = { run, get clockNow() { return clock; }, r, scene, cam, view, look, frame, sun, land, built, world, THREE, hold: t => { held = t; clock = t; step(0); draw(); }, info: () => [r.info.render.triangles, r.info.render.calls] };
