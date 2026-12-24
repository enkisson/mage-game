// Screenshots of the built game in set situations. Usage: npm run build && node tools/look.cjs <outDir> [shot ...]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const S = {
  title: `run(0.6)`,
  start: `play(); run(0.5)`,
  run: `play(); keys('KeyW','ShiftLeft'); run(1.1)`,
  climb: `play(); const t = tree(); put(t.x + t.r + 1.2, null, t.z); g.input.yaw = -Math.PI/2; g.input.pitch = .15; keys('KeyW'); run(1.0)`,
  bough: `play(); bough(b => b.b.y > 14); run(0.6)`,
  leap: `play(); bough(b => b.b.y > 13); run(0.1); for (let a = 0; a < 6.3 && !g.mover.target; a += .3) { g.input.yaw = a; run(.05); } run(.3); g.input.jump = true; run(0.32)`,
  aim: `play(); bough(b => b.b.y > 12 && b.b.y < 20); const l = g.world.lanterns[0].p; at(l); g.input.aim = true; run(0.8)`,
  beast: `play(); const p = g.beast.pos, y = g.beast.yaw; put(p.x + Math.sin(y)*20 + Math.cos(y)*7, null, p.z + Math.cos(y)*20 - Math.sin(y)*7); at(g.beast.spine.a); run(0.4)`,
  side: `play(); const p = g.beast.pos, y = g.beast.yaw; put(p.x + Math.cos(y)*15, null, p.z - Math.sin(y)*15); at(g.beast.spine.a); run(0.4)`,
  ride: `play(); const s = g.beast.spine; put(s.a.x, s.a.y + 5, s.a.z); g.input.yaw = g.beast.yaw; g.input.pitch = -.25; run(1.6)`,
  cling: `play(); const s = g.beast.spine, r = s.side; put(s.a.x + r.x*2.6, s.a.y - 1.2, s.a.z + r.z*2.6); g.input.yaw = Math.atan2(-r.x, -r.z); keys('KeyW'); run(.55); keys(); run(.2)`,
  knee: `play(); const p = g.beast.pos, y = g.beast.yaw; put(p.x + Math.sin(y)*15 + Math.cos(y)*9, null, p.z + Math.cos(y)*15 - Math.sin(y)*9); g.beast.strike(g.beast.legs[0]); g.beast.strike(g.beast.legs[0]); run(1.6); at(g.beast.spine.a); run(.3)`,
  arch: `play(); bough(b => Math.abs(Math.hypot(b.b.x+52, b.b.z+46) - 26) < 1.5 && b.b.y > 26 && b.b.y < 29); at({x:-52,y:28,z:-46}); run(.4)`,
};
const PRE = `const g = window.game; const run = (s) => { for (let k = Math.round(s*30); k > 0; k--) step(1/30, k === 1); };
  const real = g.renderer.render.bind(g.renderer); const step = (d, draw) => { g.renderer.render = draw ? real : () => {}; g.frame(d); };
  const play = () => { document.getElementById('menu').hidden = true; document.body.classList.add('playing'); g.playing = true; g.input.active = true; };
  const keys = (...k) => { g.input.keys = new Set(k); };
  const put = (x, y, z) => { const m = g.mover; m.pos.set(x, y ?? -99, z); m.on = null; m.vel.set(0,0,0); m.mode = 'air'; if (y == null) { m.pos.y = 200; const h = g.world.trees; m.pos.y = window.__h(x, z); m.mode = 'ground'; } };
  const at = (p) => { const m = g.mover.pos, d = Math.hypot(p.x-m.x, p.z-m.z); g.input.yaw = Math.atan2(p.x-m.x, p.z-m.z); g.input.pitch = Math.atan2(p.y-m.y-1.6, d); };
  const tree = () => [...g.world.trees].sort((a,b) => Math.hypot(a.x-10,a.z-10)-Math.hypot(b.x-10,b.z-10))[0];
  const bough = (f) => { const b = g.world.branches.flat().filter(f).sort((p,q) => Math.hypot(p.b.x,p.b.z)-Math.hypot(q.b.x,q.b.z))[0]; const m = g.mover; b.perch(.75, m.pos); m.on = b; m.mode = 'ground'; g.input.yaw = Math.atan2(b.b.x-b.a.x, b.b.z-b.a.z); };`;
(async () => {
  const out = process.argv[2] || 'shots'; fs.mkdirSync(out, { recursive: true });
  const want = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(S);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([0, 1, 2].map(async (lane) => {
    for (const n of want.filter((_, i) => i % 3 === lane)) {
      const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
      p.on('pageerror', (e) => console.log(n, 'ERROR', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) console.log(n, m.text().slice(0, 400)); });
      await p.route(/fonts\.g/, (r) => r.abort());
      await p.goto('file://' + path.join(__dirname, '..', 'dist', 'elf-hunt.html') + '#manual');
      await p.waitForFunction(() => window.game, null, { timeout: 60000 });
      await p.addStyleTag({ content: '*{transition:none!important}' });
      await p.evaluate(PRE + S[n]);
      fs.writeFileSync(path.join(out, n + '.jpg'), await p.screenshot({ type: 'jpeg', quality: 85 }));
      await p.close();
    }
  }));
  await b.close();
})();
