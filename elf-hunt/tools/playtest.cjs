// Plays the built game with real key and mouse events inside a sandboxed frame. Usage: npm run build && node tools/playtest.cjs
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const file = path.join(__dirname, '..', 'dist', 'elf-hunt.html');
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(q.url.startsWith('/game') ? fs.readFileSync(file) : '<body style="margin:0"><iframe id=f sandbox="allow-scripts allow-same-origin" src="/game#manual" style="border:0;width:100vw;height:100vh"></iframe>'); }).listen(0);
let bad = 0;
const check = (n, ok, d = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, d); if (!ok) bad++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/fonts\.g/, (r) => r.abort());
  await p.goto(`http://localhost:${srv.address().port}/`);
  const f = p.frame({ url: /game/ });
  await f.waitForFunction(() => window.game && !document.getElementById('go').disabled, null, { timeout: 60000 });
  await f.evaluate(() => { const g = window.game; window.real = g.renderer.render.bind(g.renderer); g.renderer.render = () => {}; window.run = (s) => { for (let k = 0; k < s * 60; k++) g.frame(1 / 60); };
    window.at = (q) => { g.camera.updateMatrixWorld(); for (let k = 0; k < 40; k++) { const c = g.camera.position, dx = q.x - c.x, dy = q.y - c.y, dz = q.z - c.z; g.input.yaw = Math.atan2(dx, dz); g.input.pitch = Math.atan2(dy, Math.hypot(dx, dz)); g.follow(1 / 20, true); } }; });
  const run = (s) => f.evaluate((s) => window.run(s), s);
  await f.click('#go');
  check('the button starts play', await f.evaluate(() => window.game.playing && document.getElementById('menu').hidden));
  const y0 = await f.evaluate(() => window.game.input.yaw);
  await p.mouse.move(500, 300); await p.mouse.move(560, 300);
  check('the mouse turns the view without pointer lock', Math.abs(await f.evaluate(() => window.game.input.yaw) - y0) > 0.05);
  await p.mouse.move(500, 300);
  // the bow, on the practice ground
  const G = (x, a) => f.evaluate(x, a);
  const loosed = () => G(() => window.game.arrows.next);
  await p.mouse.down(); await p.mouse.up(); await run(0.1);
  check('a click shorter than one frame still looses an arrow', await loosed() === 1);
  await p.mouse.down(); await run(0.06); await p.mouse.up(); await run(0.07);
  check('a quick tap is a snap shot', await loosed() === 2 && await G(() => window.game.bow.last.kind) === 'snap', await G(() => window.game.bow.last.kind));
  await p.mouse.down(); await run(0.4); await p.mouse.down({ button: 'right' }); await p.mouse.up({ button: 'right' }); await run(0.1); await p.mouse.up(); await run(0.2);
  check('right click lowers the bow without shooting', await loosed() === 2);
  const aimAt = (i) => G((i) => { const g = window.game, t = g.range.targets[i]; window.at(t.c); }, i);
  await run(1);
  // a perfect release at the nearest target: full draw takes 0.75 s, the window is 0.15 s
  await aimAt(0); await p.mouse.down(); await run(0.7); await aimAt(0); await run(0.1);
  check('the crosshair shows the perfect moment', await G(() => document.getElementById('reticle').classList.contains('perfect')));
  await p.mouse.up(); await run(1 / 60);
  check('the crosshair and the goal list can be seen', await G(() => getComputedStyle(document.getElementById('reticle')).opacity === '1' && getComputedStyle(document.getElementById('goals')).opacity === '1'));
  check('letting go then is a perfect shot', await G(() => window.game.bow.last.kind) === 'perfect', await G(() => window.game.bow.last.kind));
  let froze = 0; for (let k = 0; k < 30 && !froze; k++) { await run(1 / 60); froze = await G(() => window.game.freeze); }
  check('a perfect hit holds the world still for an instant', froze > 0.08 && froze < 0.2, froze.toFixed(3) + ' s');
  await run(0.5);
  check('it lands in the gold of the target under the crosshair', await G(() => window.game.range.targets[0].hits) === 1 && await G(() => document.getElementById('reticle').classList.contains('weak')));
  const rocked = await G(() => { const t = window.game.range.targets[0]; let m = 0; for (let k = 0; k < 40; k++) { window.run(1 / 60); m = Math.max(m, Math.abs(t.tilt)); } return m; });
  const lodged = await G(() => { const g = window.game, t = g.range.targets[0], a = g.arrows.list.find((o) => o.g.parent === t.g); if (!a) return 'none'; a.g.updateWorldMatrix(true, false); const e = a.g.matrixWorld.elements, d = -(e[8] * t.n.x + e[9] * t.n.y + e[10] * t.n.z) / Math.hypot(e[8], e[9], e[10]); return d; });
  check('the arrow stands in the face of the target, pointing in', lodged > 0.9, String(lodged));
  check('the target rocks back', rocked > 0.05, rocked.toFixed(2) + ' rad');
  // the rest of the still targets: inside 25 m the crosshair is exact, beyond it you aim above by the drop
  for (let i = 1; i < 6; i++) {
    await G((i) => { const g = window.game, t = g.range.targets[i], T = t.dist / 95, y = t.dist > 25 ? 7 * T * (T - 25 / 95) : 0; window.at({ x: t.c.x, y: t.c.y + y, z: t.c.z }); }, i);
    await p.mouse.down(); await run(1.1); await p.mouse.up(); await run(1.4);
  }
  const hitFar = await G(() => window.game.range.targets.slice(0, 6).filter((t) => t.hits).length);
  check('heavy shots reach every still target, out to the long one', hitFar === 6, `${hitFar} of 6`);
  // the runner: lead it by its own speed
  let ran = 0;
  for (let k = 0; k < 8 && !ran; k++) {
    await p.mouse.down(); await run(0.9);
    await G(() => { const g = window.game, t = g.range.targets.find((o) => o.kind === 'runner'), a = t.c.clone(); window.run(1 / 60); const v = t.c.clone().sub(a).multiplyScalar(60), T = t.c.distanceTo(g.mover.pos) / 95 + 1 / 60; window.at(t.c.clone().addScaledVector(v, T)); });
    await p.mouse.up(); await run(0.8);
    ran = await G(() => window.game.range.targets.find((o) => o.kind === 'runner').hits);
  }
  check('a led shot hits the running target', ran > 0);
  check('the goal list counts the targets struck', await G(() => document.querySelector('#goal-range b').textContent) === `${await G(() => window.game.range.struck)} of 11`, await G(() => document.querySelector('#goal-range b').textContent));
  await p.keyboard.press('t'); await run(0.1);
  check('T opens the tuning panel without pausing', await G(() => !document.getElementById('tune').hidden && window.game.playing && document.querySelectorAll('#tune input').length > 15));
  await G(() => { const i = document.getElementById('tune-full'); i.value = '0.5'; i.dispatchEvent(new Event('input')); });
  await p.mouse.move(500, 300); await p.mouse.down(); await run(0.56); await p.mouse.up(); await run(0.1);
  check('a slider changes the bow at once', await G(() => window.game.bow.last.kind) === 'perfect', await G(() => window.game.bow.last.kind));
  await G(() => document.getElementById('tune-reset').click()); await p.keyboard.press('t'); await run(0.1);
  check('the panel resets and hides', await G(() => document.getElementById('tune').hidden && document.getElementById('tune-full').value === '0.75'));
  await p.keyboard.down('w'); await p.keyboard.down('Shift'); await run(0.8);
  check('W and Shift sprint', await f.evaluate(() => window.game.mover.speed) > 8);
  await f.evaluate(() => { const g = window.game, t = [...g.world.trees].sort((a, c) => Math.hypot(a.x - 4, a.z - 30) - Math.hypot(c.x - 4, c.z - 30))[0], q = g.world.branches[t.trunk.tree].slice().sort((a, c) => a.a.y - c.a.y)[0]; const dx = q.b.x - q.a.x, dz = q.b.z - q.a.z, l = Math.hypot(dx, dz); g.mover.pos.set(t.x + dx / l * (t.r + 2), 0, t.z + dz / l * (t.r + 2)); g.mover.pos.y = window.__h(g.mover.pos.x, g.mover.pos.z); g.mover.mode = 'ground'; g.mover.on = null; g.mover.vel.set(0, 0, 0); g.input.yaw = Math.atan2(-dx, -dz); });
  for (let k = 0; k < 16 && await f.evaluate(() => window.game.mover.on?.kind) !== 'branch'; k++) await run(0.25);
  await p.keyboard.up('w'); await p.keyboard.up('Shift');
  check('holding W and Shift climbs onto a bough', await f.evaluate(() => window.game.mover.on?.kind) === 'branch');
  // walk out along the bough: right by the trunk, the lowest ones have nothing in reach
  await f.evaluate(() => { const g = window.game, o = g.mover.on; g.input.yaw = Math.atan2(o.b.x - o.a.x, o.b.z - o.a.z); });
  await p.keyboard.down('w'); await run(0.7); await p.keyboard.up('w'); await run(0.3);
  await f.evaluate(() => { const g = window.game; for (let a = 0; a < 6.3; a += 0.25) { g.input.yaw = a; window.run(0.02); if (g.mover.target) break; } });
  await p.keyboard.press('Space'); await run(0.1);
  check('Space leaps to the ring', await f.evaluate(() => !!window.game.mover.guided)); await run(1.7);
  // shoot lanterns from the nearest boughs, aiming only with the crosshair
  let lit = 0;
  for (let i = 0; i < 4; i++) {
    await f.evaluate((i) => { const g = window.game, l = g.world.lanterns[i].p; let best = null, bd = 1e9; for (const b of g.world.branches.flat()) { const q = b.perch(0.9, b.a.clone()); const d = Math.abs(q.distanceTo(l) - 20); if (d < bd) { const w = l.clone().sub(q).setY(0).normalize(); let clear = true; for (let s = 1; s < 19; s++) { const c = q.clone().setY(q.y + 1.6).lerp(l, s / 20); for (const o of g.world.grid.near(c.x, c.z)) { const h = { t: 0, dist: 0, n: l.clone(), c: l.clone() }; if (o !== b && o.closest(c, h).dist < 0.9) clear = false; } } if (clear) { bd = d; best = b; } } } best.perch(0.9, g.mover.pos); g.mover.on = best; g.mover.mode = 'ground'; g.mover.vel.set(0, 0, 0); g.mover.guided = null; window.run(0.3); }, i);
    await p.mouse.down(); await run(0.5);
    await f.evaluate((i) => { window.at(window.game.world.lanterns[i].p); window.run(0.2); window.at(window.game.world.lanterns[i].p); }, i);
    await p.mouse.up(); await run(1.2);
    if (await f.evaluate((i) => window.game.world.lanterns[i].lit, i)) lit++;
  }
  check('arrows hit lanterns under the crosshair', lit === 4, `${lit} of 4`);
  // the knees, while it walks
  await f.evaluate(() => { const g = window.game, l = g.beast.legs[0].knot, r = g.beast.spine.side, fy = g.beast.yaw; g.mover.pos.set(l.x + r.x * 13 + Math.sin(fy) * 5, 0, l.z + r.z * 13 + Math.cos(fy) * 5); g.mover.pos.y = window.__h(g.mover.pos.x, g.mover.pos.z); g.mover.on = null; window.run(0.2); });
  let shots = 0;
  while (shots < 14 && !await f.evaluate(() => window.game.beast.buckled)) {
    await p.mouse.down(); await run(0.6); await f.evaluate(() => window.at(window.game.beast.legs[0].knot)); await p.mouse.up(); await run(0.5); shots++;
  }
  check('arrows in the knee bring the Elderhorn down', await f.evaluate(() => window.game.beast.buckled), `${shots} shots`);
  await run(1);
  // slow time: draw in mid-air
  await f.evaluate(() => { const m = window.game.mover; m.pos.y += 14; m.on = null; m.mode = 'air'; });
  await p.mouse.down(); await run(0.4);
  check('time slows for a shot in the air', await f.evaluate(() => document.body.classList.contains('slow'))); await p.mouse.up(); await run(3);
  const cost = await f.evaluate(() => { const t = performance.now(); window.run(2); return (performance.now() - t) / 120; });
  check('game logic is cheap', cost < 5, cost.toFixed(2) + ' ms a frame');
  const info = await f.evaluate(() => { const g = window.game; g.renderer.info.autoReset = false; g.renderer.info.reset(); window.real(g.scenery.scene, g.camera); return { ...g.renderer.info.render }; });
  console.log('drawn per frame, shadows included:', info.calls, 'calls,', (info.triangles / 1e6).toFixed(2) + 'M triangles');
  await p.keyboard.press('Escape');
  check('Escape pauses', await f.evaluate(() => !window.game.playing && !document.getElementById('menu').hidden));
  check('no errors', !errs.length, errs.join('; '));
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
