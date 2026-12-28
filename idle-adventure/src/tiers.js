// The upgrade path of this obstacle. The statue grows with every small upgrade; what stands around it changes only with a whole tier, and there are few things, each with its reason.
import { CRANES, CRANE_END } from './decks.js';
const { PI } = Math;
// scenery from the start, and what stands by itself after big steps. off: gone from that tier on
const tree = (list, type) => list.map(([x, z, h, off]) => [type, x, z, 0, { [type === 'bush' || type === 'rocks' ? 'r' : 'h']: h }, off ? { off } : {}]);
const START = [['haycart', -9.4, 21.6, .12], ['ladder', 0, 0, 0], ['caves', 0, 0, 0], ['road', 0, 16, 0, { from: -40, to: -9.8 }], ['road', 14, 14, 0, { from: 7, to: 34 }], ['road', 70, 12, 0, { from: 34, to: 118 }],
  // on the mountain: at the foot of the walls, on the outer corners and behind, never on the way up
  ...tree([[9.9, 5.2, 4.4], [-12.4, 9.6, 5], [-8.9, -3.4, 5.4], [4.2, -8.6, 6.4], [-2.6, -8.4, 5], [-8.8, 8, 3.4], [9.2, 15.2, 3.6], [-11.2, 11, 3.8]], 'cypress'), ...tree([[19.4, 5.4, 3.4], [-13, -2.2, 3.2], [-10.2, 9.4, 3]], 'olive'), ...tree([[4.9, 13.7, .6], [-3.4, 13.5, .5], [7.6, 14.4, .7], [-10.6, 12, .7], [-9.3, 8.6, .6], [1.6, 10.4, .5], [6.6, 10.3, .5], [11.2, 6.6, .8], [-3.6, 17.2, .6], [6.8, -3.4, .8], [8.3, 14.9, .45], [-10.1, 12.6, .42], [-2.9, 17.3, .38], [-4.6, 9.6, .5], [-8.6, 10, .4], [9.6, 14.2, .55], [-.4, 17.6, .4]], 'bush'),
  // round its foot
  ...tree([[-14.6, 12.6, 6.4], [-16.2, 9.4, 7.6], [13.1, 17.4, 4.6], [-17.6, 14.6, 5.4], [12.6, 1.4, 7], [13, -4.6, 8.4], [11.6, -13, 9], [-13.2, -4.4, 7]], 'cypress'), ...tree([[-13.2, 15.6, 4.4], [12.3, 13.4, 3.6], [-19.6, 17, 4.6], [12.4, -9, 5], [18.6, 9.2, 4], [23.4, 11, 3.6]], 'olive'), ...tree([[-11.8, 18, .9], [-8.6, 18.1, .7], [-1.4, 21.5, .6], [13.8, 14.8, .9], [-18, 16.4, 1], [18.4, 19, .8], [10, 25.4, .8], [-5, 26.6, .9], [23.6, 14.2, .8]], 'bush'),
  // the woods on the hills behind and beside the village
  ...tree([[7.4, -23, 7], [3.6, -27, 6], [9.6, -30.6, 8], [17.6, -29, 8.6], [21, -33.6, 9.6], [25.6, -30, 8], [18.4, -39, 9], [24.4, -40.4, 11], [30, -35.6, 9.4], [28.6, -46, 11.4], [35, -41, 9.6], [21.4, -49, 10], [33.6, -51, 10.4], [39.4, -46.6, 8.6], [26, -56, 9], [14.6, -45, 8], [38.6, -33, 7.6]], 'cypress'), ...tree([[5.8, -31.6, 4.6], [13.6, -34, 5.4], [22.6, -26.6, 5], [27, -34.6, 6], [15.4, -40.4, 5.6], [21.4, -44.6, 6.4], [32, -30.6, 5.4], [34, -46.6, 6], [27.6, -51.4, 6.4], [17.6, -53, 5.6], [40, -39.4, 5.4], [30.6, -40.8, 6], [11, -25.4, 4.6], [31, -24, 4.6], [36, -20, 4.4]], 'olive'), ...tree([[8.6, -26.6, 1.3], [19.6, -30.8, 1.5], [24, -36.6, 1.5], [12.4, -20, 1.2], [29.6, -28, 1.3], [17.8, -23.6, 1.1], [33, -26.6, 1.3]], 'bush'),
  ...tree([[18.4, -14.4, 6], [23, -21, 7], [28, -14.6, 6.4], [22.4, 5.8, 5.6], [28.4, 7.6, 6]], 'cypress'), ...tree([[23.4, -14.6, 4], [28.4, -19.6, 4.4], [22.4, -4.9, 3.4], [28, -5, 3.6], [33.6, -10.4, 4.2], [34, 4.6, 4]], 'olive'), ...tree([[18.4, -4.6, 3.8, 6], [21.8, -7.6, 3.4, 6], [23, -12, 4, 6]], 'olive'), ...tree([[19.6, 1.4, 5, 6], [24, -2.4, 6, 6]], 'cypress'), ...tree([[-20, 21, 1.2], [6.2, 25.6, .8], [-12.6, 25.4, 1], [-1.5, -23, 1.4], [11.6, 23.6, .7], [7.4, 20.3, 1.1], [-2.2, 21.7, .7], [-14.6, 15.6, 1.2]], 'rocks'), ['ruin', -20.5, -17, 0, {}, { y: 'sea' }], ['cypress', -9.4, -51, 0, { h: 5 }], ['olive', -.6, -55, 0, { h: 3.4 }],
  // the next place
  ['sealed', 67.5, -8.6, -.06], ['olive', 56, 5, 0, { h: 5 }], ['olive', 58.6, 0, 0, { h: 4 }], ['olive', 53, -3, 0, { h: 4.6 }], ['cypress', 57.4, -7.6, 0, { h: 9 }], ['cypress', 60, -11, 0, { h: 7.4 }], ['cypress', 77, -9.6, 0, { h: 9 }], ['cypress', 79.4, -5.6, 0, { h: 7 }], ['cypress', 55, -13, 0, { h: 6.4 }], ['olive', 78.4, 3, 0, { h: 5 }], ['olive', 83, 6.4, 0, { h: 4 }], ['bush', 60.4, 7.6, 0, { r: .8 }], ['bush', 73.4, 5.6, 0, { r: .9 }], ['bush', 50, 9.6, 0, { r: .9 }], ['rocks', 62, 17.4, 0, { r: 1.3 }], ['rocks', 80, 16.6, 0, { r: 1.1 }], ['rocks', 47, 4, 0, { r: 1.4 }], ["ruin", 73, 17, .3, {}, { y: -14.4 }], ['columns', 61.4, 2.6, .5, { h: 4.4, n: 1 }], ['columns', 71.8, 1.6, -.4, { h: 3.4, n: 1 }], ['olive', 40, 6, 0, { h: 5 }], ['olive', 35.6, 3.6, 0, { h: 4 }], ['cypress', 43.6, 8.4, 0, { h: 7 }], ['cypress', 38, 16.4, 0, { h: 5 }], ['bush', 31, 14, 0, { r: .8 }], ['olive', 37.6, -27.6, 0, { h: 4 }], ['olive', 40, -31, 0, { h: 4.4 }], ['olive', 31, -40, 0, { h: 5 }, { off: 4 }]];
const scaf = (x, z, h, w, slot) => ['scaffold', x, z, PI / 2, { h, w }, { slot, off: 19 }], crane = i => ['crane', CRANES[i][1], CRANES[i][2], CRANES[i][3], { h: CRANES[i][4], i }, { slot: 'crane', off: CRANE_END }];
// storm: 0 clear day … 1 Zeus's own weather. ships: how many sail in the bay.
// a piece takes the place of the one before in the same slot; off: gone from that tier on
const gate = lv => ['gate', -4.7, 20.4, Math.atan2(2, -.8), { lv }, { slot: 'gate' }], road = lv => ['paving', -1, 22, 0, { lv }, { slot: 'road' }], homes = lv => ['village', 20, -4, 0, { lv }, { slot: 'village' }], steps = lv => ['stairrail', 9, 10, 0, { lv }, { slot: 'stairs' }], fire = (h, r) => ['L', 'R'].map((k, i) => ['brazier', [-9.4, 7.8][i], [18.4, 1][i], 0, { h, r }, { slot: 'fire' + k }]);
export const TIERS = [
  { big: 'A foot of stone', storm: 0, ships: 2 },
  { big: 'The stonemasons arrive', storm: 0, ships: 3, build: [scaf(-6.6, .6, 6.4, 4, 'left'), scaf(6.3, -1.2, 5, 4, 'right'), crane(0), ['tent', -14, 19.6, .5, { w: 3.4, d: 3.2, h: 2.3, front: '#b8412f' }, { slot: 'camp' }]] },
  { big: 'The shin rises', storm: 0, ships: 4 },
  { big: 'Guards at the gate', storm: 0, ships: 4, build: [gate(1), ['harbour', -6, -28, 0, { lv: 1 }, { slot: 'harbour' }], road(1)] },
  { big: 'The god kneels', storm: 0, ships: 5, build: [scaf(6.3, -1.4, 7.4, 4, 'right'), crane(1), ...fire(2.1, 1.05)] },
  { big: 'Village by the sea', storm: .02, ships: 6, build: [homes(1)] },
  { big: 'Torches up the mountain', storm: .02, ships: 10, build: [['harbour', -6, -28, 0, { lv: 2 }, { slot: 'harbour' }], steps(1)] },
  { big: 'Robe of stone', storm: .03, ships: 10, build: [scaf(-7.3, -.6, 10, 4, 'left')] },
  { big: 'Gate of stone', storm: .04, ships: 10, build: [gate(2)] },
  { big: 'The waist is set', storm: .05, ships: 10, build: [scaf(6.6, -2, 12, 4, 'right'), crane(2)] },
  { big: 'Red banners', storm: .06, ships: 10, build: [['flags', -1, 10.85, 0, { h: 4, w: 1.2, gap: 2.8 }, { slot: 'flags' }], road(2), ['pavilion', -14, 19.6, .5, { r: 1.7, h: 1.7 }, { slot: 'camp' }]] },
  { big: 'The chest of a god', storm: .08, ships: 10, build: [scaf(-7.6, -1.8, 15, 4, 'left')] },
  { big: 'Town across the bay', storm: .1, ships: 10, town: 1, build: [homes(2)] },
  { big: 'Stairs of marble', storm: .12, ships: 15, build: [steps(2)] },
  { big: 'The reaching arm', storm: .1, ships: 15, build: [scaf(7.0, -3, 17, 4.4, 'right')] },
  { big: 'Great fires', storm: .14, ships: 15, build: [gate(3), ...fire(3, 1.4)] },
  { big: 'Clouds gather', storm: .3, ships: 15, build: [homes(3)] },
  { big: 'The head is raised', storm: .36, ships: 15 },
  { big: 'Scaffolds come down', storm: .42, ships: 15, build: [['rail', 0, 9, 0, { lv: 2 }, { slot: 'rail' }]] },
  { big: 'Zeus is whole', storm: .5, ships: 15 },
  { big: 'Dark storm sky', storm: .84, ships: 15 },
  { big: 'The lightning bolt', storm: .94, ships: 15, bolt: 1 },
  { big: 'Marble at his feet', storm: .97, ships: 15, bolt: 1, build: [['court', 0, 0, 0, {}, { slot: 'court' }]] },
  { big: 'Lightning strikes', storm: 1, ships: 15, bolt: 2 },
  { big: 'Light through the clouds', storm: 1, ships: 15, bolt: 2, rays: 1 },
  { big: 'Crown of gold', storm: 1, ships: 15, bolt: 2, rays: 1, god: 1 },
  { big: 'Eagle of Zeus', storm: 1, ships: 15, bolt: 2, rays: 1, god: 2 },
  { big: 'Lightning in the stone', storm: 1, ships: 15, bolt: 2, rays: 1, god: 3 },
  { big: 'The whole sky answers', storm: 1, ships: 15, bolt: 2, rays: 1, god: 4 },
  { big: 'Zeus awakens', storm: 1, ships: 15, bolt: 2, rays: 1, god: 5 },
];
export const LAST = TIERS.length, CRATE = 2; // the crates on the trail where the hero hides come with this tier
// what stands at a tier
export function standing(tier) {
  const out = new Map(); START.forEach(([type, x, z, turn, o, m = {}], i) => tier >= (m.off || 99) || out.set('s' + i, { type, x, z, turn, o: o || {}, y: m.y })); if (tier >= 5) out.set('kneestone', { type: 'plinth', x: 3.9, z: .8, turn: 0, o: {} }); if (tier >= CRATE) out.set('crate', { type: 'crate', x: 3.6, z: 23.1, turn: 0, o: { w: 1.5, h: .95, d: .9 } });
  for (let t = 1; t <= tier; t++) TIERS[t - 1].build?.forEach(([type, x, z, turn, o, m = {}], i) => { const k = m.slot || t + 'b' + i; out.delete(k); if (!(m.off && tier >= m.off)) out.set(k, { type, x, z, turn, o, s: m.s, y: m.y, v: t }); });
  return [...out].map(([k, p]) => ({ ...p, id: k + '/' + (p.v ?? 0), place: k }));
}
