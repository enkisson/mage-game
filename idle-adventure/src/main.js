import * as THREE from 'three';
import { World } from './world.js';
import { U } from './look.js';
import { V, clamp, lerp } from './shapes.js';
import { setView, frameFor, along, LIMIT, VIEW, STOPS } from './view.js';
import { TIERS, LAST, next } from './tiers.js';
import * as E from './economy.js';
import { sound } from './sound.js';
import table from './models.json';
const $ = id => document.getElementById(id), KEY = 'idle-adventure', TEST = !!window.__test, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let S, W, r, cam, frame, goal, runT = 0, last = 0, ready = false, dirty = true, panel = 150;
const view = { zoom: 1, x: 0, y: 0 }, to = { ...view };

// ---- loading
const shot = {}, trip = { from: 0, to: 0, t: 1 }, ease = k => k * k * k * (k * (k * 6 - 15) + 10), look = () => { setView(cam, along(frame, trip.from, trip.to, ease(Math.min(1, trip.t)), shot), view, innerWidth, innerHeight, panel); W.light.at(shot.x - frame.x, shot.z - frame.z); };
const until = ms => new Promise(f => setTimeout(f, ms)), bar = k => { $('bar').firstChild.style.transform = `scaleX(${k})`; };
async function unpack() { const t = $('models').textContent, z = Uint8Array.from(atob(t), c => c.charCodeAt(0)), b = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); $('models').remove();
  for (const m of Object.values(table)) { const p = new Uint16Array(b, m.p, m.v * 3), i = m.big ? new Uint32Array(b, m.i, m.n) : new Uint16Array(b, m.i, m.n); for (let k = 3; k < p.length; k++) p[k] += p[k - 3]; for (let k = 1; k < i.length; k++) i[k] += i[k - 1]; } return b; }
async function boot(hot) {
  S = E.mend(hot?.S) || read() || E.fresh(); sound.on = S.sound; await document.fonts?.ready; await until(30);
  r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; cam = new THREE.PerspectiveCamera(30, 1, 1, 1200);
  const bin = await unpack(); bar(.35); await until(30); W = new World(r, table, bin); W.onStrike = () => sound.play('thunder', .5); bar(.6); await until(30);
  W.apply(S.tier, S.n); goal = frameFor(S.tier); frame = { ...goal }; size(); W.update(1 / 60, 0, cam.position); bar(.75); await until(30); for (let t = 1; t <= LAST; t++) { const a = performance.now(); W.way1(t); if (performance.now() - a > 12) { bar(.75 + .2 * t / LAST); await until(0); } } r.shadowMap.needsUpdate = true; W.warm(cam); r.shadowMap.needsUpdate = true; draw(); bar(1); ui(); ready = true; await until(200); $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 700);
  if (S.at) home((Date.now() - S.at) / 1000); cloud(); r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); save(true); location.reload(); }); if (!TEST) requestAnimationFrame(loop); }

// ---- drawing
let dpr = Math.min(1.5, devicePixelRatio || 1);
function size() { panel = innerWidth > innerHeight ? 0 : $('low').offsetHeight; r.setPixelRatio(dpr); r.setSize(innerWidth, innerHeight, false); look(); }
addEventListener('resize', () => ready && size());
const draw = () => r.render(W.scene, cam);
let slow = 0, seen = 0, sum = 0, odd = 0;
function step(dt) {
  const t0 = runT; runT += dt; const T = W.plan.time; for (const e of W.plan.events) if (t0 < e.t && runT >= e.t) event(e); if (runT >= T) { runT -= T; W.hero.fresh = true; if (!W.stop) S.runs++; }
  for (const k in frame) frame[k] = lerp(frame[k], goal[k], Math.min(1, dt * 2.2)); for (const k in view) view[k] = lerp(view[k], to[k], Math.min(1, dt * (trip.t < 1 ? 5 : 14))); look(); { if (trip.t < 1) trip.t = Math.min(1, trip.t + dt / 1.25); const at = trip.t < .5 ? trip.from : trip.to; if (W.go(at)) { runT = 0; dirty = true; } if (at) S.coins += E.rate(S.tier, S.n) / 60 * mult() * dt; } W.update(dt, runT, cam.position); r.shadowMap.needsUpdate = odd++ % 2 === 0; sound.update(dt, { chain: runT / T, max: 1, ride: 0, night: W.storm * .7, storm: W.storm, site: 0 }); hold(dt); if ((shown -= dt) < 0 || dirty) ui(); }
let shown = 0;
function loop(now) { requestAnimationFrame(loop); if (document.hidden) return; const ms = Math.min(100, now - (last || now)); last = now; step(Math.min(.05, ms / 1000)); draw();
  if (ms > 0 && ms < 100) { sum += ms; if (++seen === 90) { const a = sum / 90; if (!$('fps').hidden) $('fps').textContent = Math.round(1000 / a) + ' fps'; if (a > 21 && ++slow > 1 && dpr > 1) { dpr = Math.max(1, dpr - .25); slow = 0; size(); } else if (a <= 21) slow = 0; seen = sum = 0; } } }

// ---- coins
const mult = () => S.fast ? 100 : 1, perRun = () => E.rate(S.tier, S.n) / 60 * W.statue.time * mult();
function event(e) { if (W.stop) return; if (e.kind === 'sync') { W.synced(); sound.play('chime'); gain(perRun() * .6, W.hero.chestAt); } else if (e.kind === 'leap') sound.play('whoosh'); else if (e.kind === 'hay') { W.hay(e.small); if (!e.small) { sound.play('splash', .35); gain(perRun() * .4, V(-8.6, -4, 16)); } } }
function gain(n, at) { n = Math.max(1, Math.round(n)); S.coins += n; dirty = true; save(); const p = at.clone().add(V(0, 1.6, 0)).project(cam), e = document.createElement('b'); e.className = 'gain'; e.textContent = '+' + E.fmt(n); document.body.append(e); const w = e.offsetWidth, x = clamp((p.x + 1) / 2 * innerWidth - w / 2, 8, innerWidth - w - 8), y = clamp((1 - p.y) / 2 * innerHeight, 80, innerHeight - panel - 30); e.animate([{ transform: `translate(${x}px,${y}px) scale(.6)`, opacity: 0 }, { transform: `translate(${x}px,${y - 14}px)`, opacity: 1, offset: .15 }, { transform: `translate(${x}px,${y - 26}px)`, opacity: 1, offset: .7 }, { transform: `translate(${x}px,${y - 44}px)`, opacity: 0 }], { duration: 1500, easing: 'ease-out' }).onfinish = () => e.remove(); sound.play('coin', 3); }

// ---- the one button
function buy() { if (W.stop) return null; const kind = E.buy(S); if (!kind) return null; const k = runT / W.plan.time, was = W.plan, o = was.move(runT); const at = W.apply(S.tier, S.n, true); // the run goes on from the same move if the way has changed
  if (Math.abs(was.time - W.plan.time) > .01) { const m = W.plan.moves.find(q => q.name === o.name && q.part === o.part); runT = m ? m.t + Math.min(m.d * .98, (runT - o.t) / o.d * m.d) : W.plan.time * k; W.hero.fresh = true; }
  if (kind === 'tier') { goal = frameFor(S.tier); say(TIERS[S.tier - 1].big, 'Tier ' + S.tier); sound.play('big'); if (TIERS[S.tier - 1].storm > .4) setTimeout(() => sound.play('thunder', .7), 500); } else sound.play('build'); dirty = true; save(kind === 'tier'); return kind; }
let down = false, wait = 0; const btn = $('buy'); const press = () => { sound.start(); down = true; btn.classList.add('down'); const k = buy(); if (!k) { sound.play('no'); wait = .3; } else wait = k === 'tier' ? .9 : .38; }, lift = () => { down = false; btn.classList.remove('down'); };
btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); press(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(n, lift); btn.addEventListener('keydown', e => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); press(); } }); btn.addEventListener('keyup', lift); btn.addEventListener('contextmenu', e => e.preventDefault());
function hold(dt) { if (!down) return; if ((wait -= dt) < 0) { const k = buy(); wait = k === 'tier' ? .9 : k ? .2 : .15; } }
function say(t, s) { const e = $('say'); e.replaceChildren(); if (s) { const m = document.createElement('small'); m.textContent = s; e.append(m); } e.append(t); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function ui() { shown = .25; dirty = false; $('coins').textContent = E.fmt(S.coins); const here = W.stop || 0; [...$('stops').children].forEach((e, i) => e.classList.toggle('on', i === here)); $('fwd').hidden = here === STOPS.length - 1; $('bwd').hidden = !here; $('pips').hidden = !!here; if (here) { $('name').textContent = STOPS[here].name; $('what').textContent = 'The next adventure'; $('when').textContent = 'It will be built here'; $('cost').textContent = ''; $('fill').style.transform = 'scaleX(0)'; btn.className = 'poor'; btn.disabled = true; return; } const q = next(S.tier, S.n); $('name').textContent = 'Tier ' + S.tier + ': ' + TIERS[S.tier - 1].big; const P = $('pips'); if (P.childElementCount !== E.STEPS) P.innerHTML = '<i></i>'.repeat(E.STEPS); [...P.children].forEach((e, i) => e.classList.toggle('on', i < S.n || !q)); P.setAttribute('aria-label', S.n + ' of ' + E.STEPS + ' built');
  if (!q) { $('what').textContent = 'Everything is built'; $('when').textContent = 'More adventures are on their way'; $('cost').textContent = ''; btn.className = 'poor'; btn.disabled = true; return; } btn.disabled = false; const c = E.price(S.tier, S.n), can = S.coins >= c, left = (c - S.coins) / (E.rate(S.tier, S.n) / 60 * mult()); $('what').textContent = q.name; $('when').textContent = can ? (q.big ? 'Tier ' + (S.tier + 1) : 'Hold to keep building') : 'Ready in ' + E.wait(left); $('cost').innerHTML = '<i class="coin"></i>'; $('cost').append(E.fmt(c)); btn.classList.toggle('big', q.big); btn.classList.toggle('poor', !can); $('fill').style.transform = `scaleX(${can ? 0 : clamp(S.coins / c)})`; }

// ---- looking around: drag to move over the land, pinch to zoom. The view never turns
const fingers = new Map(); let gap = 0; const cv = $('c'), scale = z => 2 * Math.tan(VIEW.fov * Math.PI / 360) * (goal.w / 2 / Math.tan(VIEW.fov * Math.PI / 360) / Math.min(cam.aspect, 1)) / z / innerHeight, deep = 1 / Math.sin(VIEW.pitch);
function zoom(k, px, py) { const z = clamp(to.zoom * k, ...LIMIT.zoom), s = scale(to.zoom) - scale(z); to.x += (px - innerWidth / 2) * s; to.y += (py - (innerHeight - panel) / 2) * s * deep; to.zoom = z; fence(); }
function fence() { const [l, r, b, f] = STOPS[stop].room, q = clamp(1.25 - .25 / to.zoom, .8, 1.15); to.x = clamp(to.x, l * q, r * q); to.y = clamp(to.y, b * q, f * q + (to.zoom > 1 ? 8 : 0)); }
for (const el of [cv, $('fwd'), $('bwd')]) el.addEventListener('pointerdown', e => { sound.start(); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (el === cv) cv.setPointerCapture?.(e.pointerId); gap = 0; if (fingers.size > 1) many = true; else { many = false; path = [[e.timeStamp, e.clientX, e.clientY]]; } });
addEventListener('pointermove', e => { const a = fingers.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { const s = scale(to.zoom); to.x -= dx * s; to.y -= dy * s * deep; path.push([e.timeStamp, e.clientX, e.clientY]); fence(); } else if (fingers.size === 2) { const [p, q] = [...fingers.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom(g / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); gap = g; } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(n, e => { if (!fingers.delete(e.pointerId)) return; gap = 0; if (!fingers.size) settle(e.timeStamp); });
// moving the finger looks around; a quick swipe to the side, lifted while still moving, goes on to the next place (or back)
let path = [], many = false, stop = 0; const visitStop = i => { i = clamp(i, 0, STOPS.length - 1); if (i !== stop) { trip.from = stop; trip.to = i; trip.t = 0; } stop = i; Object.assign(to, { zoom: 1, x: 0, y: 0 }); };
function settle(t) { if (many || path.length < 2 || trip.t < .6) return; const a = path[0], z = path.at(-1), late = path.find(p => p[0] > z[0] - 90) || a, dx = z[1] - a[1], dy = z[2] - a[2], v = (z[1] - late[1]) / Math.max(8, z[0] - late[0]); if (z[0] - a[0] < 420 && t - z[0] < 60 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6 && Math.abs(v) > .32 && v * dx > 0) { const i = stop - Math.sign(dx); if (i >= 0 && i < STOPS.length) visitStop(i); } } $('fwd').onclick = () => visitStop(stop + 1); $('bwd').onclick = () => visitStop(stop - 1);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());

// ---- coming back
let pile = 0; function home(sec) { if (sec < 20 || $('back').open) return; const n = E.away(S, sec); if (n < 1) return; if (sec < 90) { S.coins += n; dirty = true; return; } pile = n; $('pilen').textContent = E.fmt(n); $('backt').textContent = `Your hero kept climbing for ${E.wait(Math.min(sec, E.AWAY)).replace(/ h$/, ' hours').replace(/ min$/, ' minutes')}${sec > E.AWAY ? ', the longest they go alone' : ''}.`; $('back').showModal(); }
const take = () => { if (pile) { S.coins += pile; pile = 0; dirty = true; sound.start(); sound.play('chime'); save(true); } }; $('take').onclick = () => $('back').close(); $('back').addEventListener('close', take);

// ---- settings
const sync = () => { $('osound').setAttribute('aria-checked', S.sound); $('ofast').setAttribute('aria-checked', S.fast); $('ofps').setAttribute('aria-checked', !$('fps').hidden); }; $('gear').onclick = () => { sound.start(); sync(); $('wipet').textContent = 'Start over'; $('set').showModal(); }; $('done').onclick = () => $('set').close(); $('osound').onclick = () => { S.sound = sound.on = !S.sound; sync(); save(true); }; $('ofast').onclick = () => { S.fast = !S.fast; sync(); dirty = true; save(true); }; $('ofps').onclick = () => { $('fps').hidden = !$('fps').hidden; $('fps').textContent = '…'; sync(); };
$('wipe').onclick = () => { if ($('wipet').textContent === 'Start over') { $('wipet').textContent = 'Tap again to erase everything'; return; } const { sound: a, fast } = S; S = { ...E.fresh(), sound: a, fast, born: Date.now() }; use(); save(true); $('set').close(); };
function use() { visitStop(0); W.apply(S.tier, S.n); goal = frameFor(S.tier); runT = 0; W.hero.fresh = true; dirty = true; Object.assign(to, { zoom: 1, x: 0, y: 0 }); }

// ---- saving: on this phone, and with the page when it offers a place for it. A newer start-over wins, then the further game
let ref = null, wrote = 0; const pack = () => ({ ...S, coins: Math.floor(S.coins + pile), at: Date.now() }), ahead = (a, b) => (a.born || 0) - (b.born || 0) || E.further(a, b);
function read() { try { return E.mend(JSON.parse(localStorage.getItem(KEY))); } catch { return null; } }
function save(now) { if (!S) return; try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch { /* private window */ } if (ref && (now || Date.now() - wrote > 45e3)) { wrote = Date.now(); ref.set(pack()).catch(() => {}); } }
async function cloud() { try { const c = window.claude; if (!c?.use) return; const [d, u] = await Promise.all([c.use('db'), c.use('user')]); if (!d || !u) return; const id = await u.id(); if (!id) return; const f = d.doc('data/users/' + id + '/game'), s = await f.get(); if (s.metadata?.fromCache) return; const o = s.exists && E.mend(JSON.parse(JSON.stringify(s.data()))); if (o && ahead(o, S) > 0) { S = o; sound.on = S.sound; use(); home((Date.now() - o.at) / 1000); } ref = f; save(true); } catch { /* plays on without it */ } }
let hid = 0; document.addEventListener('visibilitychange', () => { if (!ready) return; if (document.hidden) { hid = Date.now(); lift(); fingers.clear(); sound.hush(); save(true); } else { last = 0; sound.start(); if (hid) home((Date.now() - hid) / 1000); hid = 0; } }); addEventListener('pagehide', () => ready && save(true));
window.claude?.hot?.snapshot?.(() => ({ S: pack() }));
if (TEST) window.__g = { THREE, E, VIEW, visitStop, reframe() { goal = frameFor(S.tier); }, step, draw, buy, press, lift, home, view: to, fence, get S() { return S; }, set S(v) { S = v; use(); }, get W() { return W; }, get cam() { return cam; }, r: () => r, get runT() { return runT; }, set runT(v) { runT = v; }, get ready() { return ready; }, snap() { Object.assign(frame, goal); Object.assign(view, to); trip.t = 1; trip.from = trip.to; size(); if (W.go(stop)) runT = 0; ui(); } };
const go = d => boot(d).catch(e => { console.error(e); $('lt').textContent = 'Something went wrong while loading. Please reload the page.'; }); window.claude?.hot?.ready ? window.claude.hot.ready(go) : go(window.claude?.hot?.data);
