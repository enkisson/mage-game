// The hero alone, on plain ground, from every side and in each moment of a shot.
// Usage: npm run build && node tools/elf-look.cjs <outDir> [state ...]   states: idle draw loose fetch run air climb
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const VIEWS = { front: [0.5, 3.3, 1.25, 0.92], side: [-1.45, 3.3, 1.25, 0.92], back: [2.7, 3.3, 1.35, 0.92], face: [0.4, 0.62, 1.66, 1.66], bowhand: [1.2, 0.42, 0.1, 0, 'bow'], bowpalm: [-1.3, 0.42, 0.1, 0, 'bow'], stringhand: [-2.2, 0.42, 0.12, 0, 'hook'], anchor: [-0.5, 0.75, 0.1, 0, 'hook'] };
(async () => {
  const out = process.argv[2] || 'shots', want = process.argv.slice(3).length ? process.argv.slice(3) : ['idle', 'draw', 'loose', 'fetch', 'run'];
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 600, height: 700 } });
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.route(/fonts\.g/, (r) => r.abort());
  await p.goto('file://' + path.join(__dirname, '..', 'dist', 'elf-hunt.html') + '#manual');
  await p.waitForFunction(() => window.game, null, { timeout: 60000 });
  await p.addStyleTag({ content: '.hud,#menu,#goals{display:none!important}' });
  await p.evaluate(() => {
    const g = window.game, real = g.renderer.render.bind(g.renderer); window.real = real; g.renderer.render = () => {};
    g.playing = true; g.input.active = true;
    window.step = (s) => { for (let k = Math.max(1, Math.round(s * 120)); k > 0; k--) g.frame(1 / 120); };
    window.aim = () => { const t = g.range.targets[0].c; for (let k = 0; k < 4; k++) { const c = g.camera.position; g.input.yaw = Math.atan2(t.x - c.x, t.z - c.z); g.input.pitch = Math.atan2(t.y - c.y, Math.hypot(t.x - c.x, t.z - c.z)); g.follow(0, g.bow.raised); } };
    // everything but the hero is put away, and a plain backdrop hung behind
    window.snap = (ang, dist, eye, at, focus) => {
      const sc = g.scenery.scene, keep = new Set([g.elf.root, g.elf.world]), was = [];
      for (const o of sc.children) if (!keep.has(o) && !o.isLight) { was.push([o, o.visible]); o.visible = false; }
      const bg = sc.background, fog = sc.fog; sc.background = bg && bg.isColor ? bg.clone().set('#8d93a8') : null; sc.fog = null;
      const c = g.camera.clone(), m = focus === 'bow' ? g.elf.bow.getWorldPosition(g.mover.pos.clone()) : focus === 'hook' ? g.elf.hook : g.mover.pos, y = g.mover.facing + ang; c.fov = 34; c.near = 0.05; c.aspect = g.renderer.domElement.width / g.renderer.domElement.height; c.updateProjectionMatrix();
      c.position.set(m.x + Math.sin(y) * dist, m.y + eye, m.z + Math.cos(y) * dist); c.lookAt(m.x, m.y + at, m.z); c.updateMatrixWorld();
      const col = g.renderer.getClearColor(new (c.position.constructor)()); void col;
      real(sc, c);
      for (const [o, v] of was) o.visible = v; sc.background = bg; sc.fog = fog;
    };
    window.step(0.6); window.aim();
  });
  const STATES = {
    idle: async () => p.evaluate(() => window.step(0.5)),
    draw: async () => p.evaluate(() => { const i = window.game.input; window.aim(); i.aim = true; i.press = true; window.step(0.8); window.aim(); window.step(0.02); }),
    loose: async () => { await STATES.draw(); await p.evaluate(() => { const i = window.game.input; i.aim = false; i.loose = true; window.step(0.07); }); },
    fetch: async () => { await STATES.draw(); await p.evaluate(() => { const i = window.game.input; i.aim = false; i.loose = true; window.step(0.58); }); },
    carry: async () => { await STATES.draw(); await p.evaluate(() => { const i = window.game.input; i.aim = false; i.loose = true; window.step(0.74); }); },
    run: async () => p.evaluate(() => { const i = window.game.input; i.keys.add('KeyW'); window.step(1.13); }),
    air: async () => p.evaluate(() => { const i = window.game.input; i.keys.add('KeyW'); window.step(0.6); i.jump = true; window.step(0.35); }),
  };
  for (const s of want) {
    await p.evaluate(() => { const i = window.game.input; i.keys.clear(); i.aim = false; window.step(1.2); });
    await STATES[s]();
    for (const [v, a] of Object.entries(VIEWS)) {
      if (a[4] && !['idle', 'draw', 'loose', 'fetch', 'carry'].includes(s)) continue;
      await p.evaluate((a) => window.snap(...a), a);
      fs.writeFileSync(path.join(out, `${s}-${v}.png`), await p.screenshot());
    }
  }
  await b.close();
})();
