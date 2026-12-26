// Pictures of the Elderhorn in the built game. Usage: npm run build && node tools/elk-look.cjs <outDir> [shot ...]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
// eye and look-at are in the animal's own frame: [left, up, ahead]; tools/elk-spots.ts finds times when no tree is in the way
const S = {
  hero: { t: 3, eye: [11.5, 2.2, 19], at: [0, 11.2, 1.5], fov: 62, elf: [4.5, 0, 9] },
  side: { t: 8.5, eye: [21, 8, 17], at: [0, 11.2, 1.2], fov: 58, elf: 'back' },
  other: { t: 3, eye: [-20, 6, 16], at: [0, 11.2, 1.6], fov: 58 },
  front: { t: 5, eye: [1.5, 3, 27], at: [0, 11.6, 3], fov: 54 },
  back: { t: 5, eye: [-11, 8, -20], at: [0, 10.6, 0], fov: 50 },
  face: { t: 6, eye: [4.4, 12.2, 14.2], at: [0, 12.4, 8], fov: 42 },
  profile: { t: 6, eye: [-7.5, 12.2, 11], at: [0, 12.4, 7.6], fov: 42 },
  heart: { t: 6, eye: [7.4, 9.2, 2.4], at: [0.4, 8.5, 0.3], fov: 48 },
  legs: { t: 3.4, eye: [10, 2.4, 8], at: [0.5, 3.4, 0.4], fov: 50 },
  below: { t: 4.4, eye: [4.5, 0.9, 10], at: [0, 9, 2], fov: 68 },
  bugle: { t: 10, bugle: 3.4, eye: [17.5, 4, 12.5], at: [0, 9.9, 2], fov: 63 },
  kneel: { t: 5, strike: 0, after: 3.3, eye: [13, 3, 14], at: [0, 7.4, 2], fov: 58 },
  sit: { t: 11, strike: 2, after: 3, eye: [17, 3.5, 9], at: [0, 7.8, 0], fov: 58 },
  far: { t: 5, eye: [-9, 4, 40], at: [0, 9.5, 0], fov: 40 },
  ride: { t: 5, eye: [-5.5, 15, -10], at: [0, 11.6, 5], fov: 62, elf: 'back' },
  foot: { t: 9, eye: [7, 2.2, 17], at: [0, 8.6, 3], fov: 72, elf: [2.6, 0, 6.5] },
  clay: { t: 0, bare: 1, eye: [22, 8, 11], at: [0, 10.6, 1.5], fov: 60 },
  clayside: { t: 0, bare: 1, eye: [26, 9, 1.6], at: [0, 10.6, 1.6], fov: 56 },
};
const PRE = `const g = window.game, B = g.beast, real = g.renderer.render.bind(g.renderer); g.renderer.render = () => {};
  document.getElementById('menu').hidden = true;
  const run = (s) => { for (let k = 0; k < Math.round(s * 60); k++) { B.update(1/60, false, window.gaze || null); g.body.update(1/60); g.scenery.update(1/60, B.pos); } };
  const see = (c) => { const V = g.camera.position.constructor, Y = B.yaw, w = (p) => new V(B.pos.x + p[0]*Math.cos(Y) + p[2]*Math.sin(Y), B.pos.y + p[1], B.pos.z - p[0]*Math.sin(Y) + p[2]*Math.cos(Y));
    const e = w(c.eye); e.y = Math.max(e.y, window.__h(e.x, e.z) + .7); g.camera.position.copy(e); g.camera.fov = c.fov; g.camera.near = c.clear ? c.clear : .08; g.camera.updateProjectionMatrix(); g.camera.lookAt(w(c.at)); g.elf.root.visible = !!c.elf; g.elf.world.visible = !!c.elf; g.marker.visible = false;
    if (c.elf) { const m = g.mover, q = c.elf === 'back' ? B.spine.perch(.62, new V()) : w(c.elf); if (c.elf !== 'back') q.y = window.__h(q.x, q.z); m.pos.copy(q); m.vel.set(0,0,0); m.mode = 'ground'; m.on = c.elf === 'back' ? B.spine : null; m.facing = c.elf === 'back' ? Y : Y + Math.PI; for (let k = 0; k < 30; k++) g.elf.update(1/60, m, 0, false, 0, k / 60); } };
  const show = () => { const off = g.renderer.render; g.renderer.render = real; g.picture(); g.renderer.render = off; };
  const bare = () => { const keep = new Set([g.body.tree.group, g.body.tree.ring, g.body.mesh, g.body.fur, g.body.light, ...g.body.rigid.map((r) => r.g), ...g.body.strands.map((s) => s.mesh), g.scenery.sun, g.scenery.sun.target]); g.scenery.scene.children.forEach((c) => { if (!keep.has(c) && !c.isLight) c.visible = false; }); g.scenery.scene.fog = null; };
  const call = () => { B.alarm = 0; B.bugle(); for (let k = 0; k < 40 && B.mood !== 'bugle'; k++) run(.1); };
  window.K = { g, B, run, call, see, show, bare };`;
async function open(b, w = 1280, h = 720) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) console.log(m.text().slice(0, 900)); });
  await p.route(/fonts\.g/, (r) => r.abort());
  await p.goto('file://' + path.join(__dirname, '..', 'dist', 'elf-hunt.html') + '#manual');
  await p.waitForFunction(() => window.game, null, { timeout: 60000 });
  await p.addStyleTag({ content: '*{transition:none!important}.hud,#menu{display:none!important}' });
  await p.evaluate(PRE);
  return p;
}
// frames of a movement laid side by side: [seconds before, seconds between, frames, camera, action]
const STRIPS = {
  walk: { from: 22.5, step: 0.27, n: 12, eye: [23, 5, -1], at: [0, 9.2, 1], fov: 54, clear: 13 },
  fall: { from: 10, step: 0.22, n: 12, strike: 0, eye: [18, 3.5, 9.5], at: [0, 10.3, 2], fov: 66 },
  rise: { from: 10, skip: 6.9, step: 0.4, n: 12, strike: 0, eye: [18, 3.5, 9.5], at: [0, 10.3, 2], fov: 66 },
  sitting: { from: 11, step: 0.24, n: 12, strike: 2, eye: [18, 3.5, 9.5], at: [0, 9.2, 0], fov: 64 },
  call: { from: 10, step: 0.58, n: 12, bugle: 1, eye: [18.5, 4, 13], at: [0, 10.2, 2], fov: 66 },
  walkfront: { from: 22.5, step: 0.27, n: 12, eye: [4, 5, 26], at: [0, 10.8, 2], fov: 56 },
};
async function strip(b, name, out) {
  const c = STRIPS[name], p = await open(b, 640, 360);
  await p.evaluate((c) => { const K = window.K; K.run(c.from); if (c.strike !== undefined) { const l = K.B.legs[c.strike]; K.B.strike(l); K.B.strike(l); K.g.body.shed(60); } if (c.bugle) K.call(); if (c.skip) K.run(c.skip);
    window.cv = document.createElement('canvas'); cv.width = 640 * 4; cv.height = 360 * 3; }, c);
  for (let i = 0; i < c.n; i++) await p.evaluate(([c, i]) => { const K = window.K; if (i) K.run(c.step); K.see(c); K.show(); const x = cv.getContext('2d'); x.drawImage(K.g.renderer.domElement, (i % 4) * 640, Math.floor(i / 4) * 360, 640, 360); x.fillStyle = '#fff'; x.font = '20px sans-serif'; x.fillText((i * c.step).toFixed(2) + ' s', (i % 4) * 640 + 10, Math.floor(i / 4) * 360 + 26); }, [c, i]);
  fs.writeFileSync(path.join(out, 'strip-' + name + '.jpg'), Buffer.from((await p.evaluate(() => cv.toDataURL('image/jpeg', 0.88))).split(',')[1], 'base64'));
  await p.close();
}
module.exports = { open, S, STRIPS };
if (require.main === module) (async () => {
  const out = process.argv[2] || 'shots'; fs.mkdirSync(out, { recursive: true });
  const want = process.argv.slice(3).length ? process.argv.slice(3) : [...Object.keys(S), ...Object.keys(STRIPS)];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([0, 1, 2, 3].map(async (lane) => {
    for (const n of want.filter((_, i) => i % 4 === lane)) {
      if (STRIPS[n]) { await strip(b, n, out); continue; }
      const p = await open(b);
      await p.evaluate((c) => { const K = window.K; K.run(c.t || 0.5);
        if (c.bugle) { K.call(); K.run(c.bugle); }
        if (c.strike !== undefined) { const l = K.B.legs[c.strike]; K.B.strike(l); K.B.strike(l); g = K.g; g.body.shed(60); K.run(c.after); }
        if (c.bare) K.bare(); K.see(c); K.show(); }, S[n]);
      fs.writeFileSync(path.join(out, n + '.jpg'), await p.screenshot({ type: 'jpeg', quality: 90 }));
      await p.close();
    }
  }));
  await b.close();
})();
