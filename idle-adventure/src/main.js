import * as THREE from 'three';
import { World } from './world.js';
import { U, moodAt } from './look.js';
import { V, clamp, lerp } from './shapes.js';
import { setView, frameFor, along, LIMIT, VIEW, STOPS, pitchAt, nearer } from './view.js';
import { TIERS, LAST, next } from './tiers.js';
import { secretsAt } from './endings.js';
import * as E from './economy.js';
import { sound } from './sound.js';
import { unpackMotion } from './rig.js';
import table from './models.json';
const $ = id => document.getElementById(id), KEY = 'idle-adventure', TEST = !!window.__test, calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let S, W, r, cam, frame, goal, runT = 0, last = 0, ready = false, dirty = true, panel = 150;
const view = { zoom: 1, x: 0, y: 0, tilt: VIEW.start }, to = { ...view };

// ---- loading
const shot = {}, trip = { from: 0, to: 0, t: 1 }, ease = k => k * k * k * (k * (k * 6 - 15) + 10), look = () => { setView(cam, along(frame, trip.from, trip.to, ease(Math.min(1, trip.t)), shot), view, innerWidth, innerHeight, panel); W.light.at(shot.x - frame.x, shot.z - frame.z); };
const until = ms => new Promise(f => setTimeout(f, ms)), bar = k => { $('bar').firstChild.style.transform = `scaleX(${k})`; };
const wide = async id => { const z = Uint8Array.from(atob($(id).textContent), c => c.charCodeAt(0)); $(id).remove(); return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
async function unpack() { const [b, m] = await Promise.all([wide('models'), wide('motion')]); unpackMotion(m);
  for (const m of Object.values(table)) { const p = new Uint16Array(b, m.p, m.v * 3), i = m.big ? new Uint32Array(b, m.i, m.n) : new Uint16Array(b, m.i, m.n); for (let k = 3; k < p.length; k++) p[k] += p[k - 3]; for (let k = 1; k < i.length; k++) i[k] += i[k - 1]; } return b; }
async function boot(hot) {
  S = E.mend(hot?.S) || read(); blank = !S; S ??= E.fresh(); sound.on = S.sound; await document.fonts?.ready; await until(30);
  r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, stencil: true, powerPreference: 'high-performance' }); r.domElement.addEventListener('webglcontextlost', lost); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; cam = new THREE.PerspectiveCamera(30, 1, 1, 1200);
  const bin = await unpack(); bar(.35); await until(30); W = new World(r, table, bin); W.onStrike = () => sound.play('thunder', .8); W.onSound = (k, v) => sound.play(k, v); W.hero.onStep = v => W.stop || sound.play('step', .22 + .26 * v); if (calm) W.bright = .25; bar(.6); await until(30);
  W.apply(S.tier, S.n); goal = frameFor(S.tier); frame = { ...goal }; view.tilt = to.tilt = S.tilt; ui(); size(); W.update(1 / 60, 0, cam.position); bar(.75); await until(30); for (let t = 1; t <= LAST; t++) { const a = performance.now(); W.way1(t); if (performance.now() - a > 12) { bar(.75 + .2 * t / LAST); await until(0); } } gift = E.haul(S); for (const e of secretsAt(S.tier)) { W.begin(e); await until(0); } W.begin(); r.shadowMap.needsUpdate = true; W.warm(cam); r.shadowMap.needsUpdate = true; draw(); bar(1); ui(); ready = true; if (document.hidden) hid = Date.now(); /* left while it was still loading */ size(); await until(200); $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 700); if (blank && !hot) setTimeout(() => { say('Raise him again', 'Zeus has fallen'); W.dream(); }, TEST ? 0 : 500);
  if (S.at) home((Date.now() - S.at) / 1000); cloud(); if (!TEST) requestAnimationFrame(loop); }

// ---- drawing
const SHARP = KEY + '-sharp'; let dpr = Math.min(1.5, devicePixelRatio || 1); try { const k = +localStorage.getItem(SHARP); if (k >= 1 && k <= 2) dpr = Math.min(k, devicePixelRatio || 1); } catch { /* private window */ } // starts as sharp as it was last time
// the phone took the picture away: start again, a little less sharp. If that keeps happening, say so instead of trying forever
function lost(e) {
  e.preventDefault(); if (ready) save(true); let l = []; try { l = JSON.parse(sessionStorage.getItem(KEY + '-lost') || '[]').filter(t => Date.now() - t < 6e4); l.push(Date.now()); sessionStorage.setItem(KEY + '-lost', JSON.stringify(l)); localStorage.setItem(SHARP, 1); } catch { l = [1, 2, 3]; /* nothing can be counted here: ask instead of trying forever */ }
  if (l.length < 3) return location.reload(); ready = false; const p = document.createElement('p'); p.id = 'gone'; p.textContent = 'Your phone ran out of room for the picture. Your game is saved. Please close a few other apps, then try again.'; const b = document.createElement('button'); b.className = 'go'; b.textContent = 'Try again'; b.onclick = () => location.reload(); p.append(b); document.body.append(p); }
const keep = () => { try { localStorage.setItem(SHARP, dpr); } catch { /* private window */ } };
function size() { panel = innerWidth > innerHeight ? 0 : $('low').offsetHeight; W.points = innerHeight / 2 / Math.tan(VIEW.fov * Math.PI / 360); r.setPixelRatio(dpr); r.setSize(innerWidth, innerHeight, false); look(); }
addEventListener('resize', () => ready && size());
const draw = () => r.render(W.scene, cam);
let odd = 0, got = 0; // got: enemies beaten in this run, each coin sound a step higher
function step(dt) {
  const t0 = runT; runT += dt * (W.stop ? 1 : W.plan.rate(runT)); for (const e of W.plan.events) if (t0 < e.t && runT >= e.t) event(e); runT = W.meet(runT); const T = W.plan.time; if (runT >= T) { runT -= T; W.hero.fresh = true; if (!W.stop) { S.runs++; got = 0; W.begin(surprise()); gift = E.haul(S); } }
  for (const k in frame) frame[k] = lerp(frame[k], goal[k], Math.min(1, dt * 2.2)); for (const k in view) view[k] = lerp(view[k], to[k], Math.min(1, dt * (trip.t < 1 ? 5 : glide > 0 ? 6 : 14))); glide -= dt; look(); { if (trip.t < 1) trip.t = Math.min(1, trip.t + dt / 1.25); const at = trip.t < .5 ? trip.from : trip.to; if (W.go(at)) { runT = 0; dirty = true; } S.coins += E.rate(S.tier, S.n) / 60 * mult() * dt * (at ? 1 : STEADY); } W.raysAt = 1 - .62 * view.tilt; W.stocked = S.tier < LAST ? S.coins / E.price(S.tier, S.n) : 0; W.update(dt, runT, cam.position); r.shadowMap.needsUpdate = odd++ % 2 === 0; { const P = W.plan; P.blows ??= P.events.filter(e => 'hit clash slam swing'.split(' ').includes(e.kind)).map(e => e.t); sound.update(dt, { run: runT / T, fight: !W.stop && P.blows.some(t => t > runT - 1.2 && t < runT + 1.8) ? 1 : 0, mood: W.storm > .5 ? 4 : ['dawn', 'day', 'gold', 'dusk'].indexOf(moodAt(S.tier)), storm: W.storm }); } hold(dt); count(dt); if ((shown -= dt) < 0 || dirty) ui(); }
let shown = 0;
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden) { last = 0; return; }
  const gone = now - (last || now); last = now; if (gone > 20e3) home(gone / 1000); // the page was frozen without being told
  const ms = Math.min(100, gone), busy = $('set').open || $('back').open || $('sure').open; if (busy && ++idle % 3) return void (owed += ms); // rest behind a window
  if (!busy) sharpness(ms); step(Math.min(.05, (ms + owed) / 1000)); owed = 0; draw(); } // a new size empties the picture, so it comes before drawing
let idle = 0, owed = 0;
// sharp as long as the phone keeps up. Phones that save power show 30 pictures a second by choice: that is not a reason to blur
let seen = 0, sum = 0, least = 1e3, slow = 0, fast = 0, top = Math.min(2, devicePixelRatio || 1);
function sharpness(ms) {
  if (ms <= 0 || ms >= 100) return; sum += ms; least = Math.min(least, ms); if (++seen < 90) return;
  const a = sum / 90, capped = a > 31 && a < 35.5 && least > 25; seen = sum = 0; least = 1e3; if (!$('fps').hidden) $('fps').textContent = Math.round(1000 / a) + ' fps';
  if (a > 21 && !capped) { fast = 0; if (++slow > 1 && dpr > 1.25) { dpr -= .25; top = dpr; slow = 0; size(); keep(); } } // too much: one step down, and not up again
  else { slow = 0; if (a < 18 && ++fast > 6 && dpr < top) { dpr = Math.min(top, dpr + .25); fast = 0; size(); keep(); } } }

// ---- coins
const mult = () => S.fast ? E.FAST : 1, perRun = () => E.rate(S.tier, S.n) / 60 * W.statue.time * mult();
// a part comes in all the time. The rest of what a run pays is shared out: the view from the top, the hay, and every beaten enemy. After time away the first runs bring extra
const STEADY = .35; let gift = 0;
const part = e => e.kind === 'sync' ? 5 : e.kind === 'hay' ? e.small ? 0 : 2 : e.kind === 'coins' ? e.n > 40 ? 5 : 1 : 0, piece = e => part(e) / (W.plan.whole ??= W.plan.events.reduce((n, q) => n + part(q), 0)), pay = e => { const x = Math.min(S.extra, gift * piece(e)); S.extra -= x; return perRun() * (1 - STEADY) * piece(e) + x; };
// one run in twenty ends in a secret way, each as likely as the others (in the test mode every third run, in turn, to see them all)
const surprise = () => { const l = secretsAt(S.tier); if (TEST || !l.length) return null; return S.fast ? S.runs % 3 === 2 ? l[Math.floor(S.runs / 3) % l.length] : null : Math.random() < .05 ? l[Math.floor(Math.random() * l.length)] : null; };
function event(e) { if (W.stop) return; if (e.kind === 'sync') { W.synced(); sound.play('chime'); gain(pay(e), W.hero.chestAt.clone().add(V(0, 3.4, 0))); } else if (e.kind === 'leap') sound.play('whoosh'); else if (e.kind === 'caught') { sound.play('eagle'); sound.play('whoosh', .8); gain(perRun(), W.hero.chestAt.clone().add(V(0, 3, 0))); } else if (e.kind === 'landed') sound.play('thud'), gain(perRun(), W.hero.chestAt.clone().add(V(0, 2, 0))); else if (e.kind === 'hay') { W.hay(e.small); if (!e.small) { sound.play('splash', .35); gain(pay(e), V(-8.6, -4, 16)); } }
  else if (e.kind === 'hit') { W.fx.hit(W.struck(e), e.heavy ? 1.25 : .85); const how = e.how || W.plan.move(e.t)?.name; if (e.spark) sound.play('clang', .6); else if (how === 'cut' || how === 'whirl' || how === 'hamstring') { sound.play('slash', .6); sound.play('thud', .45); } else if (how === 'kick' || how === 'slide' || how === 'backflip') sound.play('thud', 1); else sound.play(how === 'throw' ? 'knock' : 'stab', .8); if (e.heavy) sound.play('thud', .7); } else if (e.kind === 'fling') sound.play('whizz', .8); else if (e.kind === 'grip') sound.play('grip', e.v); else if (e.kind === 'clash') { W.fx.hit(W.struck(e), .75, 14); sound.play('clang', .6); } else if (e.kind === 'coins') { gain(pay(e), W.coins(e), ++got); sound.play('pile', .8); } else if (e.kind === 'slam') { W.slam(e); sound.play('boom', .7); } else if (e.kind === 'slip') { W.fx.crumble(e.at, e.n, .2); W.puff(e.at, 1.1); sound.play('thud', .5); } else if (e.kind === 'swing') sound.play('whoosh', .8); else if (e.kind === 'wake') { const p = W.struck(e); sound.play('giant', .8); for (let i = 0; i < 4; i++) W.puff(p.clone().add(V(Math.sin(i * 1.6) * .8, -2.4, Math.cos(i * 1.6) * .8)), 1.6); } else if (e.kind === 'bubble') { W.fx.bubble(e.at, e.r, e.d); sound.play('whoosh', .6); sound.play('chime', .35); } else if (e.kind === 'step') W.puff(W.hero.feetAt.clone().add(V(0, -.4, 0)), .9); }
// seconds until this much more is there: plays the coming payments ahead
function eta(need) {
  const flow = E.rate(S.tier, S.n) / 60 * mult(); if (W.stop) return need / flow; const run = perRun() * (1 - STEADY); let P = W.plan, from = runT, x = S.extra, g = gift, t = 0;
  for (let i = 0; i < 8; i++) { let at = from; for (const e of P.events) { const k = part(e); if (!k || e.t <= from) continue; const dt = e.t - at; if (flow * STEADY * dt >= need) return t + need / flow / STEADY; at = e.t; t += dt; const more = Math.min(x, g * piece(e)); need -= flow * STEADY * dt + run * piece(e) + more; x -= more; if (need <= 0) return t; } t += P.time - at; need -= flow * STEADY * (P.time - at); if (need <= 0) return t; P = W.statue; from = 0; g = E.haul({ ...S, extra: x }); }
  return t + need / flow; }
function gain(n, at, high = 3) { n = Math.max(1, Math.round(n)); S.coins += n; dirty = true; save(); const p = at.clone().add(V(0, 1.6, 0)).project(cam), e = document.createElement('b'); e.className = 'gain'; e.textContent = '+' + E.short(n); document.body.append(e); const w = e.offsetWidth, x = clamp((p.x + 1) / 2 * innerWidth - w / 2, 8, innerWidth - w - 8), y = clamp((1 - p.y) / 2 * innerHeight, 80, innerHeight - panel - 30); e.animate([{ transform: `translate(${x}px,${y}px) scale(.6)`, opacity: 0 }, { transform: `translate(${x}px,${y - 14}px)`, opacity: 1, offset: .15 }, { transform: `translate(${x}px,${y - 26}px)`, opacity: 1, offset: .7 }, { transform: `translate(${x}px,${y - 44}px)`, opacity: 0 }], { duration: 1500, easing: 'ease-out' }).onfinish = () => e.remove(); sound.play('coin', high); }

// ---- the one button
function buy() { if (W.stop) return null; const name = next(S.tier, S.n)?.name, kind = E.buy(S); if (!kind) return null; const at = W.apply(S.tier, S.n, true); runT = W.onward(runT);
  if (kind === 'tier') { goal = frameFor(S.tier); const t = S.tier, name = TIERS[t - 1].big; title = t === LAST ? 3.4 : 0; if (!title) say(name, 'Tier ' + t); sound.play('big'); if (!kept && !ref && !warned) { warned = true; setTimeout(() => say('This browser cannot keep your game', 'Open it in a normal window to save it'), 4200); } } else { sound.play('build'); if (at[0]) tag(name, at[0]); } dirty = true; save(kind === 'tier'); return kind; }
// says what has just been built, right where it stands
function tag(name, { at, top, r }) { W.fx.ring(at, clamp(r, 1, 5)); const p = at.clone().setY(Math.min(top, at.y + 12) + .8).project(cam); if (p.z > 1) return; document.querySelector('.tag')?.remove(); const e = document.createElement('b'); e.className = 'tag'; e.textContent = p.x > 1 ? name + ' ›' : p.x < -1 ? '‹ ' + name : name; /* outside the picture: it waits at the edge and points there */ document.body.append(e); const w = e.offsetWidth, x = clamp((p.x + 1) / 2 * innerWidth - w / 2, 8, innerWidth - w - ($('fwd').hidden ? 8 : 44)), y = clamp((1 - p.y) / 2 * innerHeight - 34, 84, innerHeight - panel - 44); e.animate([{ transform: `translate(${x}px,${y + 12}px)`, opacity: 0 }, { transform: `translate(${x}px,${y}px)`, opacity: 1, offset: .12 }, { transform: `translate(${x}px,${y}px)`, opacity: 1, offset: .75 }, { transform: `translate(${x}px,${y - 6}px)`, opacity: 0 }], { duration: 1700, easing: 'ease-out' }).onfinish = () => e.remove(); }
let warned = false, down = false, wait = 0; const PACE = () => { let n = 0, c = S.coins, t = S.tier, k = S.n; for (; n < 6 && t < LAST && c >= E.price(t, k); n++) { c -= E.price(t, k); if (++k === E.STEPS) { k = 0; t++; } } return n > 5 ? 1.6 : 2; }, pause = () => Math.max(1.9, W.shows.left + .6); // a held button leaves time to see every piece, and waits until a show is over
 const btn = $('buy'); const press = () => { sound.start(); down = true; btn.classList.add('down'); const k = buy(); if (!k) { sound.play('no'); wait = .3; } else wait = k === 'tier' ? pause() : PACE(); }, lift = () => { down = false; btn.classList.remove('down'); };
btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); press(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(n, lift); addEventListener('pointerup', () => sound.start()); btn.addEventListener('keydown', e => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); press(); } }); btn.addEventListener('keyup', lift); btn.addEventListener('contextmenu', e => e.preventDefault());
let title = 0; // the last title waits for the moment the god wakes up
function hold(dt) { if (title > 0 && (title -= dt) <= 0) { say(TIERS[S.tier - 1].big, 'Tier ' + S.tier); dirty = true; } if (!down) return; if ((wait -= dt) < 0) { const k = buy(); wait = k === 'tier' ? pause() : k ? PACE() : .15; } }
// long names get smaller letters, so the panel always keeps its height
function label(t) { const e = $('name'); if (e.textContent === t) return; e.textContent = t; e.style.fontSize = ''; e.classList.remove('two'); for (let k = 20; k > 15 && e.scrollWidth > e.clientWidth; k--) e.style.fontSize = k + 'px'; if (e.scrollWidth > e.clientWidth) { e.style.fontSize = ''; e.classList.add('two'); } }
function say(t, s) { const e = $('say'); e.replaceChildren(); if (s) { const m = document.createElement('small'); m.textContent = s; e.append(m); } e.append(t); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
const more = () => { const [t, n] = S.n < E.STEPS - 1 ? [S.tier, S.n + 1] : [S.tier + 1, 0]; return (E.rate(t, n) - E.rate(S.tier, S.n)) * (S.fast ? E.FAST : 1); }; // what the next purchase adds to a minute
// numbers that run up: the purse when a pile comes in, the earnings after a purchase
let roll = null, flowing = null, flow0 = 0;
function count(dt) { if (roll && (roll.t += dt / 1.1) >= 1) roll = null; if (flowing && (flowing.t += dt) >= 1) flowing = null; if (roll || flowing) dirty = true; }
function ui() { shown = .25; dirty = false; const pay1 = E.rate(S.tier, S.n) * mult(); if (flow0 !== pay1) { flowing = flow0 && pay1 > flow0 && !calm ? { from: flow0, t: 0 } : null; flow0 = pay1; } $('coins').textContent = E.fmt(roll ? lerp(roll.from, S.coins, ease(roll.t)) : S.coins); $('flow').textContent = E.short(flowing ? lerp(flowing.from, pay1, ease(flowing.t)) : pay1) + ' drachmas a minute'; $('test').hidden = !S.fast; const here = W.stop || 0; [...$('stops').children].forEach((e, i) => e.classList.toggle('on', i === here)); if (here) S.seen = true; $('fwd').hidden = here === STOPS.length - 1 || !!S.seen || !here && S.tier < 5; $('bwd').hidden = !here; $('pips').hidden = !!here; if (here) { label(STOPS[here].name); $('what').textContent = 'The next adventure'; $('when').textContent = 'Still being built. Look in again!'; $('cost').textContent = ''; $('fill').style.transform = 'scaleX(0)'; btn.className = 'poor'; btn.disabled = true; return; } const q = next(S.tier, S.n), P = $('pips'); if (P.childElementCount !== E.STEPS) P.innerHTML = '<i></i>'.repeat(E.STEPS); label('Tier ' + S.tier + ': ' + TIERS[S.tier - 1].big); [...P.children].forEach((e, i) => e.classList.toggle('on', i < S.n || !q)); P.setAttribute('role', 'img'); P.setAttribute('aria-label', S.n + ' of ' + E.STEPS + ' built');
  if (!q) { const soon = title > 0; $('what').textContent = soon ? TIERS[LAST - 1].big : 'Everything is built'; $('when').textContent = soon ? 'The last tier' : 'More adventures are on their way'; $('cost').textContent = ''; btn.className = 'poor'; btn.disabled = true; return; } btn.disabled = false; const c = E.price(S.tier, S.n), can = S.coins >= c, left = eta(c - S.coins); $('what').textContent = q.name; $('when').textContent = can ? (S.tier < 2 && !q.big ? (S.n ? 'Hold to keep building' : 'Tap to build') : (q.big ? 'Tier ' + (S.tier + 1) + ', ' : '') + '+' + E.short(more()) + ' a minute') : 'Ready in ' + E.wait(left); $('cost').innerHTML = '<i class="coin"></i>'; $('cost').append(E.short(c)); btn.classList.toggle('big', q.big); btn.classList.toggle('poor', !can); $('fill').style.transform = `scaleX(${can ? 0 : clamp(S.coins / c)})`; }

// ---- looking around: one finger moves over the land, two fingers pinch to zoom or slide up and down to tilt. The view never turns
const fingers = new Map(), cv = $('c'); let path = [], many = false, stop = 0, pair = null, glide = 0;
// how much land one point of the screen covers, and how much more of it when moving away over the slanted ground
const scale = z => 2 * Math.tan(VIEW.fov * Math.PI / 360) * (goal.w * nearer(to.tilt) / 2 / Math.tan(VIEW.fov * Math.PI / 360) / Math.min(cam.aspect, 1)) / z / innerHeight, deep = () => 1 / Math.max(.34, Math.sin(pitchAt(to.tilt)));
function zoom(k, px, py) { const z = clamp(to.zoom * k, ...LIMIT.zoom), s = scale(to.zoom) - scale(z); to.x += (px - innerWidth / 2) * s; to.y += (py - (innerHeight - panel) / 2) * s * deep(); to.zoom = z; fence(); }
function tilt(d) { to.tilt = clamp(to.tilt + d); S.tilt = Math.round(to.tilt * 100) / 100; }
function fence() { const [l, r, b, f] = STOPS[stop].room, q = clamp(1.25 - .25 / to.zoom, .8, 1.15); to.x = clamp(to.x, l * q, r * q); to.y = clamp(to.y, b * q, f * q + (to.zoom > 1 ? 8 : 0)); }
function shift(dx, dy) { const s = scale(to.zoom); to.x -= dx * s; to.y -= dy * s * deep(); fence(); }
for (const el of [cv, $('fwd'), $('bwd')]) el.addEventListener('pointerdown', e => {
  sound.start(); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (el === cv) cv.setPointerCapture?.(e.pointerId); pair = null; glide = 0;
  if (fingers.size > 1) many = true; else { many = false; path = [[e.timeStamp, e.clientX, e.clientY]]; } });
addEventListener('pointermove', e => {
  const a = fingers.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (fingers.size === 1) { shift(dx, dy); path.push([e.timeStamp, e.clientX, e.clientY]); }
  else if (fingers.size === 2) {
    const [p, q] = [...fingers.values()], gap = Math.hypot(p[0] - q[0], p[1] - q[1]), x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; pair ??= { gap, x, y, gap0: gap, y0: y, does: '' };
    // the first few points of movement decide what the two fingers do until they are lifted
    if (!pair.does) { const wide = Math.abs(gap - pair.gap0), up = Math.abs(y - pair.y0); if (wide > 14 && wide > up) pair.does = 'zoom'; else if (up > 10 && up > wide * .8) pair.does = 'tilt'; }
    if (pair.does === 'zoom') { zoom(gap / pair.gap, x, y); shift(x - pair.x, y - pair.y); } else if (pair.does === 'tilt') tilt((pair.y - y) / (innerHeight * .42));
    if (pair.does) Object.assign(pair, { gap, x, y }); } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(n, e => { if (!fingers.delete(e.pointerId)) return; if (pair?.does === 'tilt') save(); pair = null; if (!fingers.size) settle(e.timeStamp, n === 'pointerup'); });
const visitStop = i => { i = clamp(i, 0, STOPS.length - 1); if (i !== stop) { trip.from = stop; trip.to = i; trip.t = 0; } stop = i; Object.assign(to, { zoom: 1, x: 0, y: 0 }); };
// a finger lifted while moving: a quick swipe to the side goes to the next place (never while zoomed in), anything else glides on a little
function settle(t, lifted) {
  if (many || path.length < 2 || trip.t < .6 || !lifted) return; const a = path[0], z = path.at(-1), late = path.find(p => p[0] > z[0] - 80) || a, long = Math.max(8, z[0] - late[0]);
  if (t - z[0] > 60) return; const dx = z[1] - a[1], dy = z[2] - a[2], vx = (z[1] - late[1]) / long, vy = (z[2] - late[2]) / long;
  if (to.zoom < 1.15 && z[0] - a[0] < 320 && Math.abs(dx) > 84 && Math.abs(dx) > Math.abs(dy) * 1.8 && Math.abs(vx) > .4 && vx * dx > 0) { const i = stop - Math.sign(dx); if (i >= 0 && i < STOPS.length) return visitStop(i); }
  if (Math.hypot(vx, vy) > .15) { glide = .7; shift(clamp(vx, -2, 2) * 110, clamp(vy, -2, 2) * 110); } }
$('fwd').onclick = () => visitStop(stop + 1); $('bwd').onclick = () => visitStop(stop - 1);
// a computer: the wheel zooms, two fingers on its pad tilt, pinching the pad zooms
cv.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.deltaMode || Math.abs(e.deltaY) >= 90) zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), e.clientX, e.clientY); else tilt(e.deltaY * .0016); }, { passive: false });
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
// a finger that starts at the very edge would make the browser leave the page
cv.addEventListener('touchstart', e => { if (e.touches[0].clientX < 22 || e.touches[0].clientX > innerWidth - 22) e.preventDefault(); }, { passive: false });

// ---- coming back
let pile = 0, apart = 0, before0 = 0; // before0: earlier absences whose pile is still waiting to be collected
function home(sec) {
  const open = $('back').open; if (sec < 20 && !open) return; const all = E.away(S, Math.min(sec, open ? Math.max(0, E.AWAY - apart) : sec)); if (all < 1) return; if (sec < 90 && !open) { S.coins += all; dirty = true; return; } const n = E.pile(S, all); S.extra += all - n; gift = E.haul(S);
  pile = open ? pile + n : n; if (!open) before0 = 0; apart = open ? apart + sec : sec; $('pilen').textContent = E.short(pile); const time = E.wait(before0 + Math.min(apart, E.AWAY)).replace(/^1 h$/, 'an hour').replace(/ h$/, ' hours').replace(/ min$/, ' minutes');
  $('backt').textContent = S.tier >= LAST ? 'Zeus is awake. Your hero still climbs up, just for the view.' : `${time[0].toUpperCase() + time.slice(1)} of climbing${apart > E.AWAY ? ', then a good rest' : ''}! ${S.extra >= 1 ? 'Your hero brings ' + E.short(S.extra) + ' more on the next runs.' : ''}`.trim(); if (!open) { $('back').showModal(); if (!W.stop && !W.plan.secret) { const m = W.plan.moves.find(m => m.part === 'bank' || m.part === 'path'); if (m) { runT = Math.max(0, m.t - 1.5); W.hero.fresh = true; } } } } // the hero comes down the road into sight while the window is open
// the pile flies over to the purse, coin after coin, while the number runs up
function fly(at) { if (calm) return; const to = $('purse').querySelector('.coin').getBoundingClientRect(); for (let i = 0; i < 14; i++) { const e = document.createElement('i'), a = i * 2.4, r = 12 + i * 4, x = at.x + Math.cos(a) * r * 1.6, y = at.y + Math.sin(a) * r * .8, X = to.x + to.width / 2 - 14, Y = to.y + to.height / 2 - 14; e.className = 'coin fly'; document.body.append(e); e.animate([{ transform: `translate(${at.x}px,${at.y}px) scale(.5)`, opacity: 0 }, { transform: `translate(${x}px,${y}px) scale(1.1)`, opacity: 1, offset: .25, easing: 'cubic-bezier(.5,0,.8,.6)' }, { transform: `translate(${lerp(x, X, .55) + 26}px,${lerp(y, Y, .45)}px) scale(1)`, opacity: 1, offset: .7 }, { transform: `translate(${X}px,${Y}px) scale(.6)`, opacity: 1 }], { duration: 620 + i * 26, delay: i * 18, fill: 'backwards' }).onfinish = () => e.remove(); } }
const take = () => { if (pile) { roll = calm ? null : { from: S.coins, t: 0 }; fly({ x: innerWidth / 2 - 14, y: innerHeight / 2 - 20 }); S.coins += pile; pile = 0; dirty = true; sound.start(); sound.play('chime'); save(true); } }; $('take').onclick = () => $('back').close(); $('back').addEventListener('close', take);

// ---- settings
const sync = () => { $('osound').setAttribute('aria-checked', S.sound); $('ofast').setAttribute('aria-checked', S.fast); $('ofps').setAttribute('aria-checked', !$('fps').hidden); $('jump').hidden = !S.fast; $('lost').hidden = kept || !!ref; { const b = before(); $('undo').hidden = !b; if (b) $('undot').textContent = 'Back to tier ' + b.tier; } $('tier').textContent = S.tier; $('any').value = S.tier; }; $('gear').onclick = () => { sound.start(); sync(); $('set').showModal(); }; $('done').onclick = () => $('set').close(); $('osound').onclick = () => { S.sound = sound.on = !S.sound; sound.start(); sync(); save(true); }; $('ofast').onclick = () => { S.coins += pile; pile = 0; S = E.swap(S, Date.now()); const gone = S.at && (Date.now() - S.at) / 1000; use(); sync(); save(true); if (gone > 90) $('set').close(); if (gone) home(gone); };
// in the test mode every tier can be looked at
$('any').max = LAST; $('any').oninput = () => { $('tier').textContent = $('any').value; }; $('any').onchange = () => { if (!S.fast) return; Object.assign(S, { tier: +$('any').value, n: 0, born: born() }); use(); sync(); save(true); }; $('ofps').onclick = () => { $('fps').hidden = !$('fps').hidden; $('fps').textContent = '…'; sync(); };
// starting over: asked in a window of its own, whose button wakes up only after a moment. The old game can be brought back for a day
const BEFORE = KEY + '-before', DAY = 864e5, born = () => Math.max(Date.now(), (S.born || 0) + 1);
const before = () => { try { const b = JSON.parse(localStorage.getItem(BEFORE)), o = b && Date.now() - b.at < DAY && b.at <= Date.now() + 6e4 && E.mend(b.game, true); return o && o.fast === S.fast ? o : null; } catch { return null; } };
$('wipe').onclick = () => { $('suret').textContent = S.fast ? 'Your test game goes back to tier 1. Your real game stays as it is.' : 'Your statue goes back to a single foot at tier 1.'; $('set').close(); $('sure').showModal(); $('yes').disabled = true; clearTimeout(waking); waking = setTimeout(() => { $('yes').disabled = false; }, 1200); }; let waking = 0; $('no').onclick = () => $('sure').close();
$('yes').onclick = () => { const { sound, rest } = S; try { localStorage.setItem(BEFORE, JSON.stringify({ at: Date.now(), game: E.parked({ ...S, coins: S.coins + pile }, Date.now()) })); } catch { /* no room: then without a way back */ } pile = 0; S = { ...E.fresh(S.fast), sound, rest, tilt: to.tilt, born: born() }; blank = false; use(); save(true); $('sure').close(); };
$('undo').onclick = () => { const o = before(); if (!o) return; const { sound, rest } = S; S = { ...o, sound, rest, tilt: to.tilt, born: born() }; try { localStorage.removeItem(BEFORE); } catch { /* it stays a while */ } use(); save(true); $('set').close(); };
// the screen stays on while the hero is being watched: until three minutes after the last touch
let lock = null, locking = false, touched = 0, asks = 0; async function awake() { if (TEST && !window.__lock || document.hidden || !navigator.wakeLock || Date.now() - touched > 18e4) return; clearTimeout(asks); asks = setTimeout(() => { if (Date.now() - touched < 175e3) awake(); else { lock?.release().catch(() => {}); lock = null; } }, 3e4); if (locking || lock && !lock.released) return; locking = true; try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } finally { locking = false; } }
addEventListener('pointerup', () => { touched = Date.now(); if (!lock || lock.released) awake(); });
function use() { visitStop(0); W.apply(S.tier, S.n); W.begin(); gift = E.haul(S); goal = frameFor(S.tier); runT = 0; W.hero.fresh = true; dirty = true; Object.assign(to, { zoom: 1, x: 0, y: 0 }); }

// ---- saving: on this phone, and with the page when it offers a place for it. A newer start-over wins, then the further game
// mine: what this page wrote last. kept: whether this browser holds on to it
let hid = 0, due = 0, ref = null, wrote = 0, writing = false, blank = false, strange = false, mine = null, turns = 0, kept = true; const pack = () => ({ ...S, coins: Math.floor(S.coins + pile), at: due || hid || Date.now() }), ahead = (a, b) => (a.born || 0) - (b.born || 0) || E.further(a, b);
function read() {
  let raw = null; try { raw = mine = localStorage.getItem(KEY); const o = E.mend(JSON.parse(raw)); if (!o && raw) localStorage.setItem(KEY + '-unread', raw); return o; } catch { try { if (raw) localStorage.setItem(KEY + '-unread', raw); } catch { /* no room */ } return null; } } // never throw away what cannot be read
function save(now) { if (!S) return; others(!!hid); try { const s = JSON.stringify(pack()); localStorage.setItem(KEY, s); mine = s; kept = true; } catch { kept = false; } if (ref && !writing && (now || Date.now() - wrote > 45e3)) share(); }
// the game may have gone on in another window on this phone: then that copy is taken over, never overwritten
function others(back) { try { const raw = localStorage.getItem(KEY); if (!raw || raw === mine) return; mine = raw; const o = E.mend(JSON.parse(raw)); if (o) meet(o, !back); } catch { /* nothing readable there */ } }
// another copy of both games: of each, the one that is ahead goes on. clearly: only leave the game being played if the other has built more
function meet(o, clearly, rank = ahead) {
  const mine = S.rest, t = E.part(o, S.fast), r = E.part(o, !S.fast), best = r && (!mine || ahead(r, mine) > 0) ? r : mine, rest = best && { ...best, rest: null };
  if (t && rank(t, S) > 0 && (!clearly || E.index(t.tier, t.n) > E.index(S.tier, S.n))) goOn({ ...t, rest }); else S.rest = rest; }
function goOn(o) { turns++; due = 0; if (hid) hid = Date.now(); // a window in the background that takes over the newer game has nothing more to be paid for
  pile = apart = 0; S = { ...o, tilt: to.tilt }; sound.on = S.sound; use(); home((Date.now() - o.at) / 1000); if (!pile && $('back').open) $('back').close(); }
// an answer that never comes must not keep the next question waiting
const soon = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('no answer')), 1e4))]);
// the page's own copy may have been moved on by another device: look first, and keep whatever is further
async function share() {
  writing = true; wrote = Date.now(); try { const s = await soon(ref.get()); if (s.metadata?.fromCache) return; const raw = s.exists && JSON.parse(JSON.stringify(s.data())), o = raw && E.mend(raw); if (raw && !o) { ref = null; strange = true; return; } // made by a newer version of the game
    if (o) meet(o, true); await soon(ref.set(pack())); } catch { /* next time */ } finally { writing = false; } }
let asking = false;
async function cloud(tries = 0) {
  if (ref || asking || strange) return; asking = true; try { const c = window.claude; if (!c?.use) return; const [d, u] = await soon(Promise.all([c.use('db'), c.use('user')])); if (!d || !u) return; const id = await soon(u.id()); if (!id) return; const f = d.doc('data/users/' + id + '/game'), s = await soon(f.get()); if (s.metadata?.fromCache) throw 0;
    const raw = s.exists && JSON.parse(JSON.stringify(s.data())), o = raw && E.mend(raw); if (raw && !o) { strange = true; return; } if (o) meet(o, false, blank ? E.further : ahead); if (blank) { S.born = Math.max(S.born || 0, o && E.part(o, S.fast)?.born || 0); blank = false; } ref = f; share();
  } catch { if (tries < 6) setTimeout(() => cloud(tries + 1), 30e3); /* plays on without it meanwhile, and asks again on every return */ } finally { asking = false; } }
document.addEventListener('visibilitychange', () => { if (!ready) return; if (document.hidden) { hid = Date.now(); if ($('back').open) { before0 += Math.min(apart, E.AWAY); apart = 0; } lift(); fingers.clear(); sound.hush(); save(true); } else { last = 0; sound.start(); due ||= hid; hid = 0; const back = () => { if (!due || document.hidden) return; const gone = (Date.now() - due) / 1000; due = 0; home(gone); }; others(true); if (ref) Promise.race([share(), until(1500)]).then(back); else { back(); cloud(6); } awake(); } }); addEventListener('pagehide', () => ready && save(true));
window.claude?.hot?.snapshot?.(() => ({ S: pack() }));
if (TEST) window.__g = { THREE, E, VIEW, visitStop, reframe() { goal = frameFor(S.tier); }, step, draw, buy, press, lift, home, view: to, fence, get S() { return S; }, set S(v) { S = v; use(); }, get W() { return W; }, get cam() { return cam; }, r: () => r, get runT() { return runT; }, set runT(v) { runT = v; }, get ready() { return ready; }, snap() { Object.assign(frame, goal); Object.assign(view, to); trip.t = 1; trip.from = trip.to; size(); if (W.go(stop)) runT = 0; ui(); } };
const go = d => boot(d).catch(e => { console.error(e); $('lt').textContent = 'Something went wrong while loading. Please reload the page.'; }); window.claude?.hot?.ready ? window.claude.hot.ready(go) : go(window.claude?.hot?.data);
