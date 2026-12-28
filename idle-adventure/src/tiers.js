// The upgrade path of this obstacle. The statue grows with every small upgrade; what stands around it changes only with a whole tier, and there are few things, each with its reason.
import { FORT as F } from './land.js';
import { CRANES, CRANE_END } from './decks.js';
const { cos, sin, PI } = Math, ring = (a, b, r, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [F.x + sin(q) * r, F.z + cos(q) * r]; }), f = (x, z) => [F.x + x, F.z + z];
// scenery from the start, and what stands by itself after big steps. off: gone from that tier on
const START = [['haycart', -8.3, 16, .12], ['road', 0, 16, 0, { from: -40, to: -8.4 }], ['road', 14, 14, 0, { from: 6, to: 34 }], ['road', 70, 12, 0, { from: 34, to: 118 }], ['sealed', 67.5, -8.6, -.06], ['olive', 56, 5, 0, { h: 5 }], ['olive', 58.6, 0, 0, { h: 4 }], ['olive', 53, -3, 0, { h: 4.6 }], ['cypress', 57.4, -7.6, 0, { h: 9 }], ['cypress', 60, -11, 0, { h: 7.4 }], ['cypress', 77, -9.6, 0, { h: 9 }], ['cypress', 79.4, -5.6, 0, { h: 7 }], ['cypress', 55, -13, 0, { h: 6.4 }], ['olive', 78.4, 3, 0, { h: 5 }], ['olive', 83, 6.4, 0, { h: 4 }], ['bush', 60.4, 7.6, 0, { r: .8 }], ['bush', 73.4, 5.6, 0, { r: .9 }], ['bush', 50, 9.6, 0, { r: .9 }], ['rocks', 62, 17.4, 0, { r: 1.3 }], ['rocks', 80, 16.6, 0, { r: 1.1 }], ['rocks', 47, 4, 0, { r: 1.4 }], ['ruin', 73, 17, .3, {}, { y: -6 }], ['columns', 61.4, 2.6, .5, { h: 4.4, n: 1 }], ['columns', 71.8, 1.6, -.4, { h: 3.4, n: 1 }], ['olive', 40, 6, 0, { h: 5 }], ['olive', 35.6, 3.6, 0, { h: 4 }], ['cypress', 43.6, 8.4, 0, { h: 7 }], ['cypress', 38, 16.4, 0, { h: 5 }], ['bush', 31, 14, 0, { r: .8 }], ['bush', 24, 13.6, 0, { r: .7 }], ['olive', -19.6, 9.4, 0, { h: 4.6 }], ['cypress', -17, 7.6, 0, { h: 7 }], ['rocks', -20, 17, 0, { r: 1.2 }], ['bush', -9, 14, 0, { r: .8 }], ['rocks', 3.4, 14.4, 0, { r: .9 }], ['bush', 8.6, 19.4, 0, { r: .7 }], ['cypress', 11.9, -6, 0, { h: 6 }], ['cypress', 11.4, -15, 0, { h: 7 }], ['cypress', 9, -27, 0, { h: 6 }], ['cypress', 6.4, -30, 0, { h: 7.5 }], ['olive', 8.4, -22.6, 0, { h: 4 }], ['olive', 5, -25, 0, { h: 3.6 }], ['rocks', -1.5, -23, 0, { r: 1.4 }], ['cypress', -9.4, -51, 0, { h: 5 }], ['olive', -.6, -55, 0, { h: 3.4 }], ['olive', 37.6, -27.6, 0, { h: 4 }], ['olive', 40, -31, 0, { h: 4.4 }], ['bush', 20.3, -30.6, 0, { r: 1.4 }], ['bush', 10.6, -11, 0, { r: .8 }], ['olive', 18.4, -4.6, 0, { h: 3.8 }, { off: 6 }], ['olive', 21.8, -7.6, 0, { h: 3.4 }, { off: 6 }], ['cypress', 19.6, 1.4, 0, { h: 5 }, { off: 6 }], ['cypress', 24, -2.4, 0, { h: 6 }, { off: 6 }], ['olive', 23, -17, 0, { h: 4 }, { off: 10 }], ['cypress', 19.4, -21, 0, { h: 6 }, { off: 10 }], ['olive', 22, -43, 0, { h: 5 }, { off: 4 }], ['cypress', 27, -39, 0, { h: 7 }, { off: 4 }], ['cypress', 30, -47, 0, { h: 8 }, { off: 4 }], ['olive', 31, -40, 0, { h: 5 }, { off: 4 }], ['rocks', 24, -52, 0, { r: 1.6 }, { off: 4 }], ['ruin', -20.5, -17, 0, {}, { y: 'sea' }], ['rocks', -13.4, 19.8, 0, { r: 1.1 }], ['bush', 9.6, -20, 0, { r: 1.4 }], ['olive', 11.4, -1, 0, { h: 4 }]];
const scaf = (x, z, h, w, slot) => ['scaffold', x, z, PI / 2, { h, w }, { slot, off: 19 }], crane = i => ['crane', CRANES[i][1], CRANES[i][2], CRANES[i][3], { h: CRANES[i][4], i }, { slot: 'crane', off: CRANE_END }];
// storm: 0 clear day … 1 Zeus's own weather. ships: how many sail in the bay. men: soldiers on the road
// a piece takes the place of the one before in the same slot; off: gone from that tier on
const road = lv => ['paving', -1, 17, 0, { lv }, { slot: 'road' }], homes = lv => ['village', 20, -4, 0, { lv }, { slot: 'village' }], steps = lv => ['stairrail', 9, 10, 0, { lv }, { slot: 'stairs' }], fire = (h, r) => ['L', 'R'].map((k, i) => ['brazier', [-8.3, 7.6][i], [10.5, 1.2][i], 0, { h, r }, { slot: 'fire' + k }]);
export const TIERS = [
  { big: 'A foot of stone', storm: 0, ships: 2, men: 0 },
  { big: 'The stonemasons arrive', storm: 0, ships: 3, men: 2, build: [scaf(-6.6, .6, 6.4, 4, 'left'), scaf(6.3, -1.2, 5, 4, 'right'), crane(0), ['tent', -5.2, 21.5, .35, { w: 3.4, d: 3.2, h: 2.3, front: '#b8412f' }, { slot: 'camp' }]] },
  { big: 'The shin rises', storm: 0, ships: 4, men: 3 },
  { big: 'War camp', storm: 0, ships: 4, men: 5, build: [['tents', ...f(-3, 6), 0, {}, { s: 1.15, slot: 'tents' }], ['tents', ...f(2, -6), 0, { c: '#c23a2c', c2: '#e2cda0' }, { s: 1.2, off: 11 }], ['harbour', -6, -28, 0, { lv: 1 }, { slot: 'harbour' }], road(1)] },
  { big: 'The god kneels', storm: 0, ships: 5, men: 6, build: [scaf(6.3, -1.4, 7.4, 4, 'right'), crane(1), ...fire(2.1, 1.05)] },
  { big: 'Palisade fort', storm: .02, ships: 6, men: 9, build: [['palisade', 0, 0, 0, { pts: ring(.28, 2.8, 13, 8), h: 4 }, { slot: 'ringA' }], ['palisade', 0, 0, 0, { pts: ring(-.42, -2.8, 13, 8), h: 4 }, { slot: 'ringB' }], ['tower', ...f(-6, 11), 0, { h: 6, w: 2.6 }, { s: 1.4, off: 9 }], ['tower', ...f(4, 11.6), 0, { h: 6, w: 2.6 }, { s: 1.4, off: 9 }], homes(1)] },
  { big: 'Harbour of galleys', storm: .02, ships: 14, men: 10, build: [['harbour', -6, -28, 0, { lv: 2 }, { slot: 'harbour' }], steps(1)] },
  { big: 'Robe of stone', storm: .03, ships: 14, men: 11, build: [scaf(-7.3, -.6, 10, 4, 'left')] },
  { big: 'Stone walls', storm: .04, ships: 14, men: 12, build: [['wall', 0, 0, 0, { pts: ring(.28, 1.9, 14, 6), h: 5 }, { slot: 'ringA' }], ['wall', 0, 0, 0, { pts: ring(-.42, -1.9, 14, 6), h: 5 }, { slot: 'ringB' }], ['tower', ...f(-9.6, 7.6), 0, { h: 9, w: 2.6, roof: 1 }, { s: 1.35, slot: 'towL' }], ['tower', ...f(6.4, 9.6), 0, { h: 9, w: 2.8, roof: 1 }, { s: 1.35, slot: 'towR' }]] },
  { big: 'The waist is set', storm: .05, ships: 14, men: 13, build: [scaf(6.6, -2, 12, 4, 'right'), crane(2)] },
  { big: 'Red war hall', storm: .06, ships: 14, men: 15, build: [['hall', ...f(1, -4), 0, { lv: 1, w: 12, d: 9 }, { s: 1.75, slot: 'hall' }], road(2), ['pavilion', -5.2, 21.6, .35, { r: 1.7, h: 1.7 }, { slot: 'camp' }]] },
  { big: 'The chest of a god', storm: .08, ships: 14, men: 16, build: [scaf(-7.6, -1.8, 15, 4, 'left')] },
  { big: 'Town across the bay', storm: .1, ships: 14, men: 17, town: 1, build: [homes(2)] },
  { big: 'War fleet', storm: .12, ships: 19, men: 18, build: [['flags', ...f(-1, 6), 0, { h: 9, w: 3.2, gap: 5 }, { slot: 'flags' }], steps(2)] },
  { big: 'The reaching arm', storm: .1, ships: 19, men: 20, build: [scaf(7.0, -3, 17, 4.4, 'right')] },
  { big: 'Great war hall', storm: .14, ships: 19, men: 22, build: [['hall', ...f(1, -4), 0, { lv: 2, w: 13, d: 10 }, { s: 1.75, slot: 'hall' }], ...fire(3, 1.4)] },
  { big: 'Clouds gather', storm: .3, ships: 19, men: 23, build: [homes(3)] },
  { big: 'The head is raised', storm: .36, ships: 19, men: 24 },
  { big: 'Scaffolds come down', storm: .42, ships: 19, men: 26, build: [['rail', 0, 9, 0, { lv: 2 }, { slot: 'rail' }]] },
  { big: 'Zeus is whole', storm: .5, ships: 19, men: 27 },
  { big: 'Dark storm sky', storm: .84, ships: 20, men: 28 },
  { big: 'The lightning bolt', storm: .94, ships: 20, men: 30, bolt: 1 },
  { big: 'Hall of the war god', storm: .97, ships: 22, men: 32, bolt: 1, build: [['court', 0, 0, 0, {}, { slot: 'court' }], ['hall', ...f(1, -4.4), 0, { lv: 3, w: 14, d: 11 }, { s: 1.7, slot: 'hall' }]] },
  { big: 'Lightning strikes', storm: 1, ships: 22, men: 34, bolt: 2 },
  { big: 'Light through the clouds', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1 },
  { big: 'Crown of gold', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 1 },
  { big: 'Eagle of Zeus', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 2 },
  { big: 'Lightning in the stone', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 3 },
  { big: 'The whole sky answers', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 4 },
  { big: 'Zeus awakens', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 5 },
];
export const LAST = TIERS.length, CRATE = 2; // the crates on the trail where the hero hides come with this tier
// what stands at a tier
export function standing(tier) {
  const out = new Map(); START.forEach(([type, x, z, turn, o, m = {}], i) => tier >= (m.off || 99) || out.set('s' + i, { type, x, z, turn, o: o || {}, y: m.y })); if (tier >= 5) out.set('kneestone', { type: 'plinth', x: 3.9, z: .8, turn: 0, o: {} }); if (tier >= CRATE) out.set('crate', { type: 'crate', x: -2.6, z: 17.1, turn: 0, o: { w: 1.5, h: .95, d: .9 } });
  for (let t = 1; t <= tier; t++) TIERS[t - 1].build?.forEach(([type, x, z, turn, o, m = {}], i) => { const k = m.slot || t + 'b' + i; out.delete(k); if (!(m.off && tier >= m.off)) out.set(k, { type, x, z, turn, o, s: m.s, y: m.y, v: t }); });
  return [...out].map(([k, p]) => ({ ...p, id: k + '/' + (p.v ?? 0), place: k }));
}
