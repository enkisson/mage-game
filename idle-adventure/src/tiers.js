// The upgrade path of this obstacle. Every purchase makes one place in the everyday view grow; the new piece takes the place of the old one.
import { FORT as F } from './land.js';
const { cos, sin, PI } = Math, ring = (a, b, r, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [F.x + sin(q) * r, F.z + cos(q) * r]; }), f = (x, z) => [F.x + x, F.z + z], BLUE = '#2a4f9c';
// place: [x, z, turn, [[name, builder, options, { s: size, y: height }], …]] ('sea' = on the water)
export const PLACES = {
  tree: [4.5, 19.4, 0, [['Olive tree', 'olive', { h: 4.2 }], ['Old olive', 'olive', { h: 5.4, wide: 1.2 }], ['Ancient olive', 'olive', { h: 6.6, wide: 1.35 }], ['Golden olive', 'olive', { h: 7.2, wide: 1.4, gold: 1 }]]],
  camp: [-5.2, 20.6, .35, [['Workers’ tent', 'tent', { w: 3.4, d: 3.2, h: 2.3 }], ['Fisher’s house', 'house', {}, { s: 1.4 }], ['Captain’s tent', 'tent', { w: 5, d: 4, h: 3, c: '#c23a2c', c2: '#e2cda0' }], ['Hero’s tent', 'tent', { w: 5.6, d: 4.2, h: 3.3, c: BLUE, c2: '#ffcf5a' }]]],
  shore: [-.4, 20.7, 0, [['Camp fire', 'fire', { r: 1.6 }], ['Market stall', 'stall', {}, { s: 1.35 }], ['Fish market', 'market', {}], ['Bronze altar', 'altar', { r: 1.4 }], ['Treasure heap', 'gold', { r: 2.8 }]]],
  boat: [-9.0, 8.8, .3, [['Lookout post', 'tower', { h: 5.4, w: 2 }], ['Roofed lookout', 'tower', { h: 7.4, w: 2.3, roof: 1 }], ['Beacon of heroes', 'lighthouse', { h: 20, gold: 1 }, { s: .48 }]]],
  market: [-6.1, 12.9, .1, [['Clay jars', 'jars', { n: 6, big: 1.7 }], ['Cloth market', 'market', {}], ['Marble fountain', 'fountain', {}, { s: 1.1 }], ['Golden fountain', 'fountain', { gold: 1 }, { s: 1.4 }]]],
  guard: [4.9, 12.5, -.3, [['Stone lion', 'lion', { k: 1.45 }], ['Great lion', 'lion', { k: 1.85 }], ['Bronze lion', 'lion', { k: 1.95, c: '#b8772f' }], ['Golden lion', 'lion', { k: 2.05, c: '#ffc24a' }]]],
  hangL: [-6.4, 0, 0, [['Red hanging', 'hanging', { x: -6.4, w: 1.9, h: 4 }], ['Lightning cloth', 'hanging', { x: -6.4, w: 2.4, h: 5, sign: 1 }], ['Cloth of the gods', 'hanging', { x: -6.4, w: 2.8, h: 5.4, sign: 1, c: BLUE }]]],
  hangR: [6.4, 0, 0, [['Second hanging', 'hanging', { x: 6.2, w: 1.9, h: 4 }], ['Second lightning cloth', 'hanging', { x: 6.2, w: 2.4, h: 5, sign: 1 }], ['Second cloth of the gods', 'hanging', { x: 6.2, w: 2.8, h: 5.4, sign: 1, c: BLUE }]]],
  ivy: [0, 0, 0, [['Ivy on the cliff', 'ivy', { n: 26 }], ['Flowers on the cliff', 'ivy', { n: 40, c: '#e8527c' }], ['Hanging gardens', 'ivy', { n: 64, c: '#ffb43a' }]]],
  spring: [2.9, 0, 0, [['Spring in the rock', 'spring', { x: 3.1, w: .9 }], ['Waterfall', 'spring', { x: 3.1, w: 1.7 }]]],
  fireL: [-6.9, 5.9, 0, [['Fire basket', 'brazier', { h: 1.8, r: .95 }], ['Fire bowl', 'brazier', { h: 2.3, r: 1.2 }], ['Great brazier', 'brazier', { h: 2.8, r: 1.45 }], ['Olympian flame', 'brazier', { h: 3.2, r: 1.65, gold: 1 }]]],
  fireC: [2.6, 8.8, 0, [['Second fire basket', 'brazier', { h: 1.8, r: .95 }], ['Second fire bowl', 'brazier', { h: 2.3, r: 1.2 }], ['Second great brazier', 'brazier', { h: 2.8, r: 1.45 }], ['Second Olympian flame', 'brazier', { h: 3.2, r: 1.65, gold: 1 }]]],
  fireR: [7.6, 1.2, 0, [['Third fire basket', 'brazier', { h: 1.8, r: .95 }], ['Third fire bowl', 'brazier', { h: 2.3, r: 1.2 }], ['Third great brazier', 'brazier', { h: 2.8, r: 1.45 }], ['Third Olympian flame', 'brazier', { h: 3.2, r: 1.65, gold: 1 }]]],
  offer: [-1, 9.0, 0, [['Offering altar', 'altar', { r: 1.15 }], ['Marble altar', 'altar', { r: 1.6 }], ['Gold for Zeus', 'gold', { r: 1.9 }]]],
  rail: [0, 9, 0, [['Rope fence', 'rail', { lv: 1 }], ['Marble railing', 'rail', { lv: 2 }], ['Golden railing', 'rail', { lv: 3 }]]],
  arch: [9.2, 4.6, -1, [['Two columns', 'columns', { h: 4.6 }], ['Marble arch', 'arch', { w: 3.8, h: 5, t: .85 }], ['Great arch', 'arch', { w: 4.2, h: 6.8, t: 1.1 }], ['Hero’s gate', 'columns', { h: 8, n: 2, gap: 4.2, gold: 1 }]]],
  cypress: [8.4, 11.6, 0, [['Young cypress', 'cypress', { h: 6 }], ['Tall cypress', 'cypress', { h: 8.6 }], ['Giant cypress', 'cypress', { h: 11.5 }]]],
  stairs: [9, 10, 0, [['Torches on the stairs', 'stairrail', { lv: 1 }], ['Marble stairs', 'stairrail', { lv: 2 }], ['Fires on the stairs', 'stairrail', { lv: 3 }]]],
  banL: [-8.7, 12.2, .25, [['Red banner', 'banner', { h: 6, w: 1.6 }], ['Tall banner', 'banner', { h: 7.6, w: 2 }], ['Storm banner', 'banner', { h: 9.4, w: 2.4, sign: 1 }], ['Banner of the gods', 'banner', { h: 11, w: 2.8, sign: 1, c: BLUE }]]],
  banR: [7.1, 13.9, -.2, [['Second red banner', 'banner', { h: 6, w: 1.6 }], ['Second tall banner', 'banner', { h: 7.6, w: 2 }], ['Second storm banner', 'banner', { h: 9.4, w: 2.4, sign: 1 }], ['Second banner of the gods', 'banner', { h: 11, w: 2.8, sign: 1, c: BLUE }]]],
  colL: [-8.3, 1.2, 0, [['Marble column', 'columns', { h: 6, n: 1 }], ['High column', 'columns', { h: 10, n: 1 }], ['Sky column', 'columns', { h: 14, n: 1 }], ['Golden sky column', 'columns', { h: 15, n: 1, gold: 1 }]]],
  colR: [10.6, -2.4, 0, [['Second marble column', 'columns', { h: 10, n: 1 }], ['Second high column', 'columns', { h: 14, n: 1 }], ['Second sky column', 'columns', { h: 18, n: 1 }], ['Second golden sky column', 'columns', { h: 19.5, n: 1, gold: 1 }]]],
  gate: [...f(-1.4, 13), 0, [['Fort gate', 'gate', { w: 5, h: 6 }, { s: 1.3 }], ['Gate of horns', 'gate', { w: 6, h: 8 }, { s: 1.45 }], ['Golden war gate', 'columns', { h: 14, gap: 9, gold: 1 }]]],
  towL: [...f(-5.8, 9), 0, [['Watchtower', 'tower', { h: 7, w: 2.6 }, { s: 1.4 }], ['High watchtower', 'tower', { h: 9, w: 2.6, roof: 1 }, { s: 1.55 }], ['War tower', 'tower', { h: 11, w: 3, roof: 1 }, { s: 1.75 }], ['Tower of fire', 'lighthouse', { h: 24, gold: 1 }, { s: .95 }]]],
  towR: [...f(3, 9.6), 0, [['Second watchtower', 'tower', { h: 7, w: 2.6 }, { s: 1.4 }], ['Second high watchtower', 'tower', { h: 9, w: 2.6, roof: 1 }, { s: 1.55 }], ['Second war tower', 'tower', { h: 11, w: 3, roof: 1 }, { s: 1.75 }], ['Second tower of fire', 'lighthouse', { h: 24, gold: 1 }, { s: .95 }]]],
  flags: [...f(-1, 5), 0, [['War banners', 'flags', { h: 11, w: 2.8, gap: 4 }], ['High war banners', 'flags', { h: 15, w: 3.6, gap: 4.2, sign: 1 }], ['Black war banners', 'flags', { h: 19, w: 4.4, gap: 4.4, sign: 1, c: '#5d1512' }], ['Banners of Olympus', 'flags', { h: 22, w: 5, gap: 4.6, sign: 1, c: BLUE }]]],
  ffire: [...f(-5, 17), 0, [['Camp fires', 'brazier', { h: 4, r: 2.1 }], ['Great camp fire', 'brazier', { h: 5, r: 2.8 }], ['War fire', 'altar', { r: 3.8 }]]],
  light: [2, -88, 0, [['Lighthouse', 'lighthouse', { h: 16 }, { y: 'sea' }], ['Great lighthouse', 'lighthouse', { h: 27 }, { y: 'sea', s: 1.1 }], ['Golden lighthouse', 'lighthouse', { h: 36, gold: 1 }, { y: 'sea', s: 1.25 }]]],
  road: [-1, 17, 0, [['Stone path', 'paving', { lv: 1 }], ['Marble road', 'paving', { lv: 2 }], ['Mosaic road', 'paving', { lv: 3 }]]],
  temple: [-.9, 12.7, 0, [['Small temple', 'temple', { w: 3.6, d: 2.4, h: 2.7, n: 4 }], ['Temple of the storm', 'temple', { w: 4.6, d: 2.6, h: 3.5, n: 5 }], ['Golden lightning altar', 'altar', { r: 2 }]]],
  hill: [23, -190, .15, [['Temple on the mountain', 'temple', { w: 17, d: 20, h: 12, n: 4 }], ['Great mountain temple', 'temple', { w: 25, d: 26, h: 18, n: 6 }], ['Temple of all gods', 'temple', { w: 34, d: 32, h: 25, n: 7 }]]],
};
// scenery from the start, and what stands by itself after big steps. off: gone from that tier on
const START = [['haycart', -8.3, 16, .12], ['bush', -9, 14, 0, { r: .8 }], ['rocks', 3.4, 14.4, 0, { r: .9 }], ['bush', 6.8, 17.6, 0, { r: .7 }], ['cypress', 14, -4, 0, { h: 6 }], ['cypress', 13, -14, 0, { h: 7 }], ['rocks', -9.6, 18.6, 0, { r: 1.1 }], ['bush', 12, -22, 0, { r: 1.6 }], ['olive', 11.4, -1, 0, { h: 4 }]];
const scaf = (x, z, h, w, slot) => ['scaffold', x, z, PI / 2, { h, w }, { slot, off: 19 }], crane = (x, z, t, h, r) => ['crane', x, z, t, { h, r }, { slot: 'crane', off: 19 }];
// storm: 0 clear day … 1 Zeus's own weather. ships: how many sail in the bay. men: soldiers on the road
export const TIERS = [
  { big: 'A foot of stone', storm: 0, ships: 2, men: 0, add: ['tree', 'camp', 'fireL', 'market'] },
  { big: 'Workers’ scaffold', storm: 0, ships: 3, men: 2, build: [scaf(-6.6, .6, 6.4, 4, 'left'), scaf(3.4, 2.4, 5, 4, 'right'), crane(.4, -1.4, 2.7, 9, 5)], add: ['banL', 'cypress', 'shore', 'colL'] },
  { big: 'The shin rises', storm: 0, ships: 4, men: 3, add: ['guard', 'fireC', 'ivy', 'road'] },
  { big: 'War camp', storm: 0, ships: 5, men: 5, build: [['tents', ...f(-3, 6), 0, {}, { s: 1.5, slot: 'tents' }], ['tents', ...f(2, -6), 0, { c: '#c23a2c', c2: '#e2cda0' }, { s: 1.7, off: 11 }]], add: ['banR', 'arch', 'boat', 'fireR'] },
  { big: 'Both legs stand', storm: 0, ships: 6, men: 6, build: [scaf(6.3, -1.4, 7.4, 4, 'right'), crane(1.2, -4.6, 2.2, 13, 6)], add: ['light', 'hangL', 'rail', 'camp'] },
  { big: 'Palisade fort', storm: .02, ships: 7, men: 9, build: [['palisade', 0, 0, 0, { pts: [[9.6, -9.4], [12.4, -12.6], [19.6, -14.4]], h: 6 }, { slot: 'near' }], ['tower', 12.4, -12.6, .3, { h: 7, w: 2.6 }, { s: 1.35, slot: 'near2' }], ['palisade', 0, 0, 0, { pts: ring(.28, 2.8, 13, 8), h: 4 }, { slot: 'ringA' }], ['palisade', 0, 0, 0, { pts: ring(-.42, -2.8, 13, 8), h: 4 }, { slot: 'ringB' }], ['tower', ...f(-6, 11), 0, { h: 6, w: 2.6 }, { s: 1.4, off: 9 }], ['tower', ...f(4, 11.6), 0, { h: 6, w: 2.6 }, { s: 1.4, off: 9 }]], add: ['towL', 'offer', 'hangR', 'tree'] },
  { big: 'Harbour of galleys', storm: .02, ships: 14, men: 10, add: ['stairs', 'shore', 'gate', 'colR'] },
  { big: 'Robe of stone', storm: .03, ships: 14, men: 11, build: [scaf(-7.3, -.6, 10, 4, 'left')], add: ['market', 'towR', 'fireL', 'spring'] },
  { big: 'Stone walls', storm: .04, ships: 15, men: 12, build: [['wall', 0, 0, 0, { pts: [[9.6, -9.4], [12.4, -12.6], [19.6, -14.4]], h: 6 }, { slot: 'near' }], ['tower', 12.4, -12.6, .3, { h: 9, w: 3, roof: 1 }, { s: 1.6, slot: 'near2' }], ['wall', 0, 0, 0, { pts: ring(.28, 1.9, 14, 6), h: 5 }, { slot: 'ringA' }], ['wall', 0, 0, 0, { pts: ring(-.42, -1.9, 14, 6), h: 5 }, { slot: 'ringB' }]], add: ['guard', 'flags', 'banL', 'cypress'] },
  { big: 'The waist is set', storm: .05, ships: 16, men: 13, build: [scaf(6.6, -2, 12, 4, 'right'), crane(1.6, -5.6, 2.1, 19, 7)], add: ['road', 'arch', 'hill', 'fireC'] },
  { big: 'Red war hall', storm: .06, ships: 17, men: 15, build: [['hall', ...f(1, -3), 0, { lv: 1, w: 12, d: 9 }, { s: 1.6, slot: 'hall' }]], add: ['ivy', 'camp', 'ffire', 'banR'] },
  { big: 'The chest of a god', storm: .08, ships: 18, men: 16, build: [scaf(-7.6, -1.8, 15, 4, 'left')], add: ['hangL', 'boat', 'colL', 'towL'] },
  { big: 'Town across the bay', storm: .1, ships: 19, men: 17, town: 1, add: ['fireR', 'rail', 'light', 'tree'] },
  { big: 'War fleet', storm: .12, ships: 34, men: 18, add: ['shore', 'towR', 'stairs', 'hangR'] },
  { big: 'The reaching arm', storm: .15, ships: 35, men: 20, build: [scaf(7.0, -3, 17, 4.4, 'right')], add: ['market', 'gate', 'colR', 'offer'] },
  { big: 'Great war hall', storm: .22, ships: 36, men: 22, build: [['hall', ...f(1, -3), 0, { lv: 2, w: 13, d: 10 }, { s: 1.65, slot: 'hall' }]], add: ['banL', 'cypress', 'fireL', 'hill'] },
  { big: 'Clouds gather', storm: .5, ships: 37, men: 23, add: ['guard', 'flags', 'arch', 'spring'] },
  { big: 'The head is raised', storm: .55, ships: 38, men: 24, add: ['temple', 'fireC', 'banR', 'towL'] },
  { big: 'Scaffolds come down', storm: .6, ships: 39, men: 26, add: ['colL', 'ffire', 'shore', 'hangL'] },
  { big: 'Zeus stands whole', storm: .68, ships: 40, men: 27, add: ['fireR', 'towR', 'camp', 'light'] },
  { big: 'Dark storm sky', storm: .88, ships: 42, men: 28, add: ['road', 'colR', 'banL', 'temple'] },
  { big: 'The lightning bolt', storm: .94, ships: 44, men: 30, bolt: 1, add: ['fireL', 'flags', 'hangR', 'stairs'] },
  { big: 'Hall of the war god', storm: .97, ships: 48, men: 32, bolt: 1, build: [['hall', ...f(1, -3), 0, { lv: 3, w: 14, d: 11 }, { s: 1.7, slot: 'hall' }]], add: ['tree', 'banR', 'rail', 'ivy'] },
  { big: 'Lightning strikes', storm: 1, ships: 52, men: 34, bolt: 2, add: ['guard', 'fireC', 'hill', 'arch'] },
  { big: 'Light through the clouds', storm: 1, ships: 60, men: 38, bolt: 2, rays: 1, add: ['colL', 'market', 'fireR', 'boat'] },
  { big: 'Crown and veins of gold', storm: 1, ships: 60, men: 38, bolt: 2, rays: 1, god: 1, add: ['colR', 'towL', 'offer', 'shore'] },
  { big: 'Eagle of Zeus', storm: 1, ships: 60, men: 38, bolt: 2, rays: 1, god: 2, add: ['gate', 'towR', 'temple', 'ffire'] },
  { big: 'Trident from the sea', storm: 1, ships: 60, men: 38, bolt: 2, rays: 1, god: 3, add: ['flags', 'crates', 'jars', 'gold'] },
  { big: 'Ruins take flight', storm: 1, ships: 60, men: 38, bolt: 2, rays: 1, god: 4, add: ['statueL', 'statueR', 'hearth', 'crown'] },
  { big: 'Zeus awakens', storm: 1, ships: 60, men: 38, bolt: 2, rays: 1, god: 5, add: [] },
];
Object.assign(PLACES, {
  crates: [-9.4, 5.6, .4, [['Bronze eagle', 'eagle', { k: 1.6, c: '#b8772f' }]]], jars: [8.6, 7.6, -.6, [['Second bronze eagle', 'eagle', { k: 1.5, c: '#b8772f' }, { y: -2.2 }]]], gold: [2.2, 19.8, 0, [['Spoils of the sea', 'gold', { r: 1.7 }]]],
  statueL: [-3.9, 12.6, .1, [['Column of heroes', 'columns', { h: 5.4, n: 1, gold: 1 }]]], statueR: [2.0, 12.4, -.1, [['Second column of heroes', 'columns', { h: 5.4, n: 1, gold: 1 }]]], hearth: [-7.6, 19, 0, [['Hearth of heroes', 'altar', { r: 1.3 }]]], crown: [6.7, 17.9, 0, [['Golden laurel', 'olive', { h: 6, wide: 1.2, gold: 1 }]]],
});
export const LAST = TIERS.length, CRATE = 5; // the crate on the trail that the hero vaults comes with this tier
// which level of which place every purchase is
const seq = (() => { const n = {}; return TIERS.map((t, i) => t.add.map(id => { const lv = n[id] = (n[id] ?? -1) + 1, q = PLACES[id]?.[3][lv]; if (!q) throw new Error(`tier ${i + 1}: nothing left to buy at ${id}`); return { id, lv, name: q[0] }; })); })();
export const unused = Object.entries(PLACES).flatMap(([id, p]) => p[3].slice(seq.flat().filter(q => q.id === id).length).map(q => q[0]));
// what stands after `tier` big steps and `n` purchases in the current one
export function standing(tier, n) {
  const out = new Map(); START.forEach(([type, x, z, turn, o], i) => out.set('s' + i, { type, x, z, turn, o: o || {} })); if (tier >= CRATE) out.set('crate', { type: 'crate', x: -2.6, z: 17.1, turn: 0, o: { w: 1.5, h: .95, d: .9 } });
  for (let t = 1; t <= tier; t++) { TIERS[t - 1].build?.forEach(([type, x, z, turn, o, m = {}], i) => { const k = m.slot || t + 'b' + i; out.delete(k); if (!(m.off && tier >= m.off)) out.set(k, { type, x, z, turn, o, s: m.s, y: m.y, v: t }); }); seq[t - 1].slice(0, t < tier ? 9 : n).forEach(({ id, lv }) => { const [x, z, turn, L] = PLACES[id], [, type, o, m = {}] = L[lv]; out.set(id, { type, x, z, turn, o, s: m.s, y: m.y, v: lv }); }); }
  return [...out].map(([k, p]) => ({ ...p, id: k + '/' + (p.v ?? 0), place: k }));
}
// what the button offers next
export const next = (tier, n) => n < seq[tier - 1].length ? { name: seq[tier - 1][n].name, big: false } : tier < LAST ? { name: TIERS[tier].big, big: true } : null;
