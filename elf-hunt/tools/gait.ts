// When each foot is in the air: one character for every 0.1 s, and how long it stands on four feet. npx vite-node tools/gait.ts
import { World } from '../src/world';
import { Beast } from '../src/beast';
const b = new Beast(new World()), rows = ['', '', '', ''], n = [0, 0, 0, 0, 0]; const was = [false, false, false, false], starts: string[] = []; let last = 0, four = 0, most = 0, speed = 0, m = 0;
for (let k = 0; k < 60 * 34; k++) {
  b.update(1 / 60, false); if (k < 60 * 14) continue;
  const up = b.legs.filter((l) => l.swing >= 0).length; n[up]++; m++; speed += (b as any).speed; four = up ? 0 : four + 1 / 60; most = Math.max(most, four);
  b.legs.forEach((l, i) => { const u = l.swing >= 0; if (u && !was[i]) { starts.push(['FL', 'FR', 'HL', 'HR'][i] + ' +' + (k / 60 - last).toFixed(2)); last = k / 60; } was[i] = u; });
  if (k % 6 === 0) b.legs.forEach((l, i) => (rows[i] += l.swing >= 0 ? '#' : '.'));
}
rows.forEach((r, i) => console.log(['front L (root)', 'front R       ', 'hind L        ', 'hind R        '][i], r));
console.log('share of time with 0, 1, 2 feet up', n.slice(0, 3).map((v) => (v / m).toFixed(2)).join(' '), 'longest on four', most.toFixed(2), 's; speed', (speed / m).toFixed(2));
console.log('each step after the one before:', starts.join('  '));
