// Pictures of one shot, moment by moment. Usage: npm run build && node tools/bow-look.cjs <outDir> [target index] [hold seconds]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || 'shots', target = Number(process.argv[3] ?? 0), hold = Number(process.argv[4] ?? 0.8), close = !process.argv[5];
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.route(/fonts\.g/, (r) => r.abort());
  await p.goto('file://' + path.join(__dirname, '..', 'dist', 'elf-hunt.html') + '#manual');
  await p.waitForFunction(() => window.game, null, { timeout: 60000 });
  await p.addStyleTag({ content: '*{transition:none!important}' });
  await p.evaluate(({ target }) => {
    const g = window.game; window.real = g.renderer.render.bind(g.renderer);
    window.step = (s, draw) => { const n = Math.max(1, Math.round(s * 120)); for (let k = n; k > 0; k--) { g.renderer.render = draw && k === 1 ? window.real : () => {}; g.frame(1 / 120); } };
    document.getElementById('menu').hidden = true; document.body.classList.add('playing'); g.playing = true; g.input.active = true;
    window.aim = () => { const t = g.range.targets[target].c; for (let k = 0; k < 4; k++) { const c = g.camera.position; g.input.yaw = Math.atan2(t.x - c.x, t.z - c.z); g.input.pitch = Math.atan2(t.y - c.y, Math.hypot(t.x - c.x, t.z - c.z)); g.follow(0, g.bow.raised); } };
    window.step(0.5, false); window.aim();
  }, { target });
  const shot = async (n) => {
    fs.writeFileSync(path.join(out, n + '.jpg'), await p.screenshot({ type: 'jpeg', quality: 86 }));
    // the same moment from beside the elf, close, to judge the pose
    for (const [name, ang, dist] of close ? [['side', -1.35, 2.6], ['front', 0.75, 2.6]] : []) {
      await p.evaluate(({ ang, dist }) => { const g = window.game, c = g.camera.clone(), m = g.mover.pos, y = g.input.yaw + ang; c.fov = 50; c.updateProjectionMatrix(); c.position.set(m.x + Math.sin(y) * dist, m.y + 1.45, m.z + Math.cos(y) * dist); c.lookAt(m.x, m.y + 1.25, m.z); c.updateMatrixWorld(); window.real(g.scenery.scene, c); }, { ang, dist });
      fs.writeFileSync(path.join(out, `${n}-${name}.jpg`), await p.screenshot({ type: 'jpeg', quality: 86, clip: { x: 340, y: 60, width: 600, height: 600 } }));
    }
  };
  const go = (s) => p.evaluate((s) => window.step(s, true), s);
  await go(0.02); await shot('0-ready');
  await p.evaluate(() => { const i = window.game.input; i.aim = true; i.press = true; });
  let t = 0;
  for (const at of [0.1, 0.3, hold]) { if (at > hold) break; await go(at - t); t = at; await p.evaluate(() => window.aim()); await go(1 / 120); t += 1 / 120; await shot(`1-draw-${at.toFixed(2)}`); }
  await p.evaluate(() => { const i = window.game.input; i.aim = false; i.loose = true; });
  t = 0;
  for (const at of close ? [0.017, 0.06, 0.15, 0.3, 0.7] : [0.03, 0.2, 0.45, 0.8]) { await go(at - t); t = at; await shot(`2-after-${at.toFixed(3)}`); }
  console.log(await p.evaluate(() => { const g = window.game; return JSON.stringify({ kind: g.bow.last.kind, hits: g.range.targets.map((t) => t.hits).join('') }); }));
  await b.close();
})();
