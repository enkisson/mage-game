// The upgrade path of this obstacle. Every purchase makes one place in the everyday view grow; the new piece takes the place of the old one.
import { FORT as F } from './land.js';
import { CRANES, CRANE_END, POST } from './decks.js';
const { cos, sin, PI } = Math, ring = (a, b, r, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [F.x + sin(q) * r, F.z + cos(q) * r]; }), f = (x, z) => [F.x + x, F.z + z], BLUE = '#2a4f9c';
// place: [x, z, turn, [[name, builder, options, { s: size, y: height }], …]] ('sea' = on the water)
export const PLACES = {
  tree: [11.1, -14.4, 0, [['Olive tree', 'olive', { h: 5 }]]],
  mill: [-3.4, -22.6, .1, [['Windmill', 'mill', {}, { s: 1.25, y: -6.5 }], ['Windmill with red sails', 'mill', { red: 1 }, { s: 1.4, y: -6.4 }]]],
  camp: [-4.4, 21.7, .35, [['Workers’ tent', 'tent', { w: 3.4, d: 3.2, h: 2.3, front: '#b8412f' }], ['Fisher’s house', 'house', {}, { s: 1.2 }], ['Captain’s tent', 'pavilion', { r: 1.7, h: 1.7 }], ['Hero’s tent', 'pavilion', { r: 1.75, h: 1.8, c: BLUE, c2: '#ffcf5a', annex: 1 }, { x: -.6 }], ['Ship of Odysseus', 'argo', {}, { turn: .22, x: -.4, z: .3 }]]],
  shore: [.9, 21.3, 0, [['Camp fire', 'fire', { r: 1.6 }], ['Market stall', 'stall', {}, { s: 1.25 }], ['Fish market', 'market', {}, { x: .4, s: .9 }], ['Bronze altar', 'altar', { r: 1.4 }], ['Treasure heap', 'gold', { r: 2.1 }]]],
  market: [-5.6, 12.9, .1, [['Clay jars', 'jars', { n: 6, big: 1.7 }], ['Cloth market', 'clothstall', {}, { x: .5 }], ['Marble fountain', 'fountain', {}, { s: 1.1 }], ['Lyre of Apollo', 'lyre', {}]]],
  guard: [3.9, 12.6, -.3, [['Stone lion', 'lion', { k: 1.6 }], ['Golden-horned stag', 'stag', { k: 1.6 }, { turn: .4 }], ['Bronze bull', 'bull', { k: 1.5 }], ['White marble lion', 'lion', { k: 2.3, c: '#f8f1e2' }, { x: .5 }]]],
  hangL: [-6.4, 0, 0, [['Red hanging', 'hanging', { x: -6.4, w: 2.2, h: 4.6 }], ['Shield of a giant', 'starshield', { x: -6.3 }], ['Cloth of the gods', 'hanging', { x: -6.4, w: 2.8, h: 5.4, sign: 1, c: BLUE }]]],
  ivy: [0, 0, 0, [['Ivy on the cliff', 'ivy', { n: 26 }], ['Flowers on the cliff', 'ivy', { n: 40, c: '#e8527c' }]]],
  spring: [2.9, 0, 0, [['Spring in the rock', 'spring', { x: 3.1, w: .9 }], ['Waterfall', 'spring', { x: 3.0, w: 2.8 }], ['Face of the river god', 'rivergod', { x: 3.0 }]]],
  fireL: [-8.3, 10.5, 0, [['Fire basket', 'brazier', { h: 1.8, r: .95 }], ['Smithy', 'smithy', {}, { x: .25, s: .95 }], ['Great fire bowl', 'brazier', { h: 3, r: 1.4 }], ['Helmet of a giant', 'helmet', { k: 1.25 }]]],
  fireC: [6.5, 13.7, 0, [['Stair fire', 'brazier', { h: 1.8, r: .95 }], ['Stone owl', 'owl3', { k: 1.15 }], ['Pilgrims’ fire', 'brazier', { h: 2.8, r: 1.4 }], ['Owl of Athena', 'owl3', { k: 1.25, c: '#ffc24a', spread: 1 }]]],
  fireR: [7.6, 1.2, 0, [['Watch fire', 'brazier', { h: 2.3, r: 1.2 }], ['Bronze gong', 'gong', {}, { s: 1.1 }], ['Beacon', 'brazier', { h: 3.3, r: 1.75 }], ['Sun of Helios', 'sundisc', { y: 8.2, r: 1.8 }, { x: -.5, z: -.6 }]]],
  offer: [-12.0, 2.7, 0, [['Offering altar', 'altar', { r: 1.3 }], ['Marble altar', 'altar', { r: 1.6, tall: 1 }, { s: 1.25 }], ['Horn of plenty', 'plenty', {}, { s: 1.35, turn: .25 }]]],
  rail: [0, 9, 0, [['Rope with pennants', 'pennants', {}], ['Marble railing', 'rail', { lv: 2 }], ['Blue cloth and roses', 'drapes', {}]]],
  arch: [9.2, 4.6, -1, [['Two columns', 'columns', { h: 4.6 }], ['Marble arch', 'arch', { w: 3.8, h: 5, t: .85 }], ['Arch of triumph', 'arch', { w: 4.2, h: 6.8, t: 1.1, top: 1 }], ['Hero’s gate', 'columns', { h: 8, n: 2, gap: 4.2, gold: 3 }], ['Gate of Olympus', 'godsgate', {}]]],
  cypress: [-10.9, 20.4, 0, [['Young cypress', 'cypress', { h: 6 }], ['Grape arbour', 'arbour', {}, { x: -.1 }], ['Cypress grove', 'grove', {}, { x: -1.6 }], ['Chariot of Zeus', 'chariot', {}, { x: -.2, z: .4, turn: -.35 }]]],
  stairs: [9, 10, 0, [['Torches on the stairs', 'stairrail', { lv: 1 }], ['Marble stairs', 'stairrail', { lv: 2 }], ['Blue carpet and fire bowls', 'carpet', {}]]],
  banL: [-3.0, 10.4, .1, [['Red banner', 'banner', { h: 4.6, w: 2 }], ['Spears and shields', 'rack', {}, { x: .1 }], ['Storm banner', 'banner', { h: 5.4, w: 3.5, sign: 1, c: '#5a2350' }], ['Banner of the gods', 'banner', { h: 4.9, w: 4, sign: 1, c: BLUE }]]],
  banR: [11.0, -.6, -.1, [['Herald’s banner', 'banner', { h: 8, w: 3.6, l: .6 }, { x: 5.2, z: -8.4 }], ['Dovecote', 'dovecote', {}, { s: 1.6, x: -.45 }], ['Winged Victory', 'onpillar', { h: 4, r: .95, what: 'victory', o: { k: 1.2 } }, { x: 1.4, z: -.2 }], ['Peacock of Hera', 'onpillar', { h: 4.2, r: 1.1, what: 'peacock', o: { k: 1.35 } }]]],
  colL: [-8.3, 1.2, 0, [['Marble column', 'columns', { h: 6, n: 1 }], ['Column of the sun', 'columns', { h: 10, n: 1, top: 'sun' }], ['Column of the moon', 'columns', { h: 13, n: 1, top: 'moon' }], ['Golden sky column', 'columns', { h: 15, n: 1, gold: 1 }]]],
  gate: [...f(-1, 12.6), 0, [['Fort gate', 'gate', { w: 5, h: 6 }, { s: 1.3 }], ['Gate of horns', 'gate', { w: 6, h: 8 }, { s: 1.45 }], ['Golden war gate', 'columns', { h: 14, gap: 9, gold: 3 }]]],
  towL: [...f(-9.6, 7.6), 0, [['Watchtower', 'tower', { h: 7, w: 2.6 }, { s: 1.3 }], ['Red-roofed tower', 'tower', { h: 9, w: 2.6, roof: 1 }, { s: 1.35 }], ['War tower', 'tower', { h: 11, w: 3, roof: 1, hung: 1 }, { s: 1.4 }]]],
  towR: [...f(6.4, 9.6), 0, [['Archers’ tower', 'tower', { h: 8, w: 2.8, flag: 3.4 }, { s: 1.35 }], ['Signal tower', 'tower', { h: 10, w: 2.8, flag: 4.4, c: '#e9b53a' }, { s: 1.4 }], ['Captain’s tower', 'tower', { h: 11, w: 3, roof: 1, hung: 1 }, { s: 1.45 }]]],
  flags: [...f(-1, 6), 0, [['War banners', 'flags', { h: 9, w: 3.2, gap: 5 }], ['Purple war banners', 'flags', { h: 20, w: 8.6, gap: 7.4, sign: 1, c: '#8a35b0' }]]],
  shields: [F.x, F.z + 13, 0, [['Shields on the walls', 'shieldwall', { x: F.x, z: F.z, r: 14.5 }]]],
  village: [20, -4, 0, [['Farm houses', 'village', { lv: 1 }], ['Hill village', 'village', { lv: 2 }], ['Village temple', 'village', { lv: 3 }], ['White houses, blue roofs', 'village', { lv: 4 }]]],
  theatre: [21.5, -19, 0, [['Open-air theatre', 'theatre', { lv: 2 }]]],
  dolphins: [-8.6, -21, 0, [['Dolphins in the bay', 'reef', {}, { y: 'sea' }]]],
  isle: [-4.6, -51, .15, [['Island shrine', 'tholos', { lv: 1 }], ['Round temple', 'tholos', { lv: 2 }, { s: 1.25 }], ['Temple with two crowns', 'tholos', { lv: 3, two: 1 }, { s: 1.3 }]]],
  horse: [5.1, 20.3, -1.2, [['Fishing boat', 'fishboat', {}, { turn: .2, x: .3, z: .5 }], ['Stone horse', 'horse', { k: 1 }], ['Bronze horse', 'horse', { k: 1.1, c: '#b8772f' }], ['Golden Pegasus', 'horse', { k: 1, c: '#ffc24a', wings: 1 }]]],
  harbour: [-6, -28, 0, [['Harbour', 'harbour', { lv: 2 }]]],
  light: [-9, -74, 0, [['Lighthouse', 'lighthouse', { h: 10 }, { y: 'sea' }], ['Striped lighthouse', 'lighthouse', { h: 15, bands: 1 }, { y: 'sea', s: 1.1 }], ['Golden lighthouse', 'lighthouse', { h: 18, gold: 1 }, { y: 'sea', s: 1.2 }]]],
  road: [-1, 17, 0, [['Stone path', 'paving', { lv: 1 }], ['Marble road', 'paving', { lv: 2 }], ['Mosaic road', 'paving', { lv: 3 }], ['Golden road', 'paving', { lv: 4 }], ['Road of stars', 'starroad', {}]]],
  temple: [-.9, 12.7, 0, [['Small temple', 'temple', { w: 3.6, d: 2.4, h: 2.7, n: 4 }], ['Temple of the storm', 'temple', { w: 4.6, d: 2.6, h: 3.5, n: 5 }], ['Altar of lightning', 'altar', { r: 2 }]]],
};
// scenery from the start, and what stands by itself after big steps. off: gone from that tier on
const START = [['haycart', -8.3, 16, .12], ['road', 0, 16, 0, { from: -40, to: -8.4 }], ['road', 14, 14, 0, { from: 6, to: 34 }], ['road', 70, 12, 0, { from: 34, to: 118 }], ['sealed', 67.5, -8.6, -.06], ['olive', 56, 5, 0, { h: 5 }], ['olive', 58.6, 0, 0, { h: 4 }], ['olive', 53, -3, 0, { h: 4.6 }], ['cypress', 57.4, -7.6, 0, { h: 9 }], ['cypress', 60, -11, 0, { h: 7.4 }], ['cypress', 77, -9.6, 0, { h: 9 }], ['cypress', 79.4, -5.6, 0, { h: 7 }], ['cypress', 55, -13, 0, { h: 6.4 }], ['olive', 78.4, 3, 0, { h: 5 }], ['olive', 83, 6.4, 0, { h: 4 }], ['bush', 60.4, 7.6, 0, { r: .8 }], ['bush', 73.4, 5.6, 0, { r: .9 }], ['bush', 50, 9.6, 0, { r: .9 }], ['rocks', 62, 17.4, 0, { r: 1.3 }], ['rocks', 80, 16.6, 0, { r: 1.1 }], ['rocks', 47, 4, 0, { r: 1.4 }], ['ruin', 73, 17, .3, {}, { y: -6 }], ['columns', 61.4, 2.6, .5, { h: 4.4, n: 1 }], ['columns', 71.8, 1.6, -.4, { h: 3.4, n: 1 }], ['olive', 40, 6, 0, { h: 5 }], ['olive', 35.6, 3.6, 0, { h: 4 }], ['cypress', 43.6, 8.4, 0, { h: 7 }], ['cypress', 38, 16.4, 0, { h: 5 }], ['bush', 31, 14, 0, { r: .8 }], ['bush', 24, 13.6, 0, { r: .7 }], ['olive', -19.6, 9.4, 0, { h: 4.6 }], ['cypress', -17, 7.6, 0, { h: 7 }], ['rocks', -20, 17, 0, { r: 1.2 }], ['bush', -9, 14, 0, { r: .8 }], ['rocks', 3.4, 14.4, 0, { r: .9 }], ['bush', 8.6, 19.4, 0, { r: .7 }], ['cypress', 11.9, -6, 0, { h: 6 }], ['cypress', 11.4, -15, 0, { h: 7 }], ['cypress', 9, -27, 0, { h: 6 }], ['cypress', 6.4, -30, 0, { h: 7.5 }], ['olive', 8.4, -22.6, 0, { h: 4 }], ['olive', 5, -25, 0, { h: 3.6 }], ['rocks', -1.5, -23, 0, { r: 1.4 }], ['cypress', -9.4, -51, 0, { h: 5 }], ['olive', -.6, -55, 0, { h: 3.4 }], ['olive', 37.6, -27.6, 0, { h: 4 }], ['olive', 40, -31, 0, { h: 4.4 }], ['bush', 20.3, -30.6, 0, { r: 1.4 }], ['bush', 10.6, -11, 0, { r: .8 }], ['olive', 18.4, -4.6, 0, { h: 3.8 }, { off: 6 }], ['olive', 21.8, -7.6, 0, { h: 3.4 }, { off: 6 }], ['cypress', 19.6, 1.4, 0, { h: 5 }, { off: 6 }], ['cypress', 24, -2.4, 0, { h: 6 }, { off: 6 }], ['olive', 23, -17, 0, { h: 4 }, { off: 10 }], ['cypress', 19.4, -21, 0, { h: 6 }, { off: 10 }], ['olive', 22, -43, 0, { h: 5 }, { off: 4 }], ['cypress', 27, -39, 0, { h: 7 }, { off: 4 }], ['cypress', 30, -47, 0, { h: 8 }, { off: 4 }], ['olive', 31, -40, 0, { h: 5 }, { off: 4 }], ['rocks', 24, -52, 0, { r: 1.6 }, { off: 4 }], ['ruin', -20.5, -17, 0, {}, { y: 'sea' }], ['rocks', -13.4, 19.8, 0, { r: 1.1 }], ['bush', 9.6, -20, 0, { r: 1.4 }], ['olive', 11.4, -1, 0, { h: 4 }]];
const scaf = (x, z, h, w, slot) => ['scaffold', x, z, PI / 2, { h, w }, { slot, off: 19 }], crane = i => ['crane', CRANES[i][1], CRANES[i][2], CRANES[i][3], { h: CRANES[i][4], i }, { slot: 'crane', off: CRANE_END }];
// storm: 0 clear day … 1 Zeus's own weather. ships: how many sail in the bay. men: soldiers on the road
export const TIERS = [
  { big: 'A foot of stone', storm: 0, ships: 2, men: 0, add: ['fireL', 'market', 'camp', 'tree'] },
  { big: 'Workers’ scaffold', storm: 0, ships: 3, men: 2, build: [scaf(-6.6, .6, 6.4, 4, 'left'), scaf(6.3, -1.2, 5, 4, 'right'), crane(0)], add: ['banL', 'cypress', 'shore', 'colL'] },
  { big: 'The shin rises', storm: 0, ships: 4, men: 3, add: ['guard', 'fireC', 'ivy', 'road'] },
  { big: 'War camp', storm: 0, ships: 4, men: 5, build: [['tents', ...f(-3, 6), 0, {}, { s: 1.15, slot: 'tents' }], ['tents', ...f(2, -6), 0, { c: '#c23a2c', c2: '#e2cda0' }, { s: 1.2, off: 11 }], ['harbour', -6, -28, 0, { lv: 1 }, { slot: 'harbour' }]], add: ['banR', 'horse', 'arch', 'fireR'] },
  { big: 'The god kneels', storm: 0, ships: 5, men: 6, build: [scaf(6.3, -1.4, 7.4, 4, 'right'), crane(1)], add: ['light', 'hangL', 'rail', 'camp'] },
  { big: 'Palisade fort', storm: .02, ships: 6, men: 9, build: [['palisade', 0, 0, 0, { pts: ring(.28, 2.8, 13, 8), h: 4 }, { slot: 'ringA' }], ['palisade', 0, 0, 0, { pts: ring(-.42, -2.8, 13, 8), h: 4 }, { slot: 'ringB' }], ['tower', ...f(-6, 11), 0, { h: 6, w: 2.6 }, { s: 1.4, off: 9 }], ['tower', ...f(4, 11.6), 0, { h: 6, w: 2.6 }, { s: 1.4, off: 9 }]], add: ['towL', 'offer', 'village', 'mill'] },
  { big: 'Harbour of galleys', storm: .02, ships: 14, men: 10, add: ['stairs', 'shore', 'gate', 'isle'] },
  { big: 'Robe of stone', storm: .03, ships: 14, men: 11, build: [scaf(-7.3, -.6, 10, 4, 'left')], add: ['market', 'towR', 'fireL', 'spring'] },
  { big: 'Stone walls', storm: .04, ships: 14, men: 12, build: [['wall', 0, 0, 0, { pts: ring(.28, 1.9, 14, 6), h: 5 }, { slot: 'ringA' }], ['wall', 0, 0, 0, { pts: ring(-.42, -1.9, 14, 6), h: 5 }, { slot: 'ringB' }]], add: ['guard', 'flags', 'cypress', 'banL'] },
  { big: 'The waist is set', storm: .05, ships: 14, men: 13, build: [scaf(6.6, -2, 12, 4, 'right'), crane(2)], add: ['road', 'arch', 'dolphins', 'fireC'] },
  { big: 'Red war hall', storm: .06, ships: 14, men: 15, build: [['hall', ...f(1, -4), 0, { lv: 1, w: 12, d: 9 }, { s: 1.75, slot: 'hall' }]], add: ['ivy', 'camp', 'horse', 'banR'] },
  { big: 'The chest of a god', storm: .08, ships: 14, men: 16, build: [scaf(-7.6, -1.8, 15, 4, 'left')], add: ['hangL', 'harbour', 'colL', 'towL'] },
  { big: 'Town across the bay', storm: .1, ships: 14, men: 17, town: 1, add: ['fireR', 'rail', 'light', 'mill'] },
  { big: 'War fleet', storm: .12, ships: 19, men: 18, add: ['shore', 'towR', 'stairs', 'village'] },
  { big: 'The reaching arm', storm: .1, ships: 19, men: 20, build: [scaf(7.0, -3, 17, 4.4, 'right')], add: ['market', 'gate', 'theatre', 'offer'] },
  { big: 'Great war hall', storm: .14, ships: 19, men: 22, build: [['hall', ...f(1, -4), 0, { lv: 2, w: 13, d: 10 }, { s: 1.75, slot: 'hall' }]], add: ['banL', 'cypress', 'fireL', 'isle'] },
  { big: 'Clouds gather', storm: .3, ships: 19, men: 23, add: ['guard', 'shields', 'arch', 'spring'] },
  { big: 'The head is raised', storm: .36, ships: 19, men: 24, add: ['temple', 'fireC', 'banR', 'towL'] },
  { big: 'Scaffolds come down', storm: .42, ships: 19, men: 26, add: ['colL', 'village', 'shore', 'hangL'] },
  { big: 'Zeus is whole', storm: .5, ships: 19, men: 27, add: ['fireR', 'towR', 'camp', 'light'] },
  { big: 'Dark storm sky', storm: .84, ships: 20, men: 28, add: ['road', 'horse', 'banL', 'temple'] },
  { big: 'The lightning bolt', storm: .94, ships: 20, men: 30, bolt: 1, add: ['fireL', 'flags', 'spring', 'stairs'] },
  { big: 'Hall of the war god', storm: .97, ships: 22, men: 32, bolt: 1, build: [['court', 0, 0, 0, {}, { slot: 'court' }], ['hall', ...f(1, -4.4), 0, { lv: 3, w: 14, d: 11 }, { s: 1.7, slot: 'hall' }]], add: ['crown', 'banR', 'rail', 'meadow'] },
  { big: 'Lightning strikes', storm: 1, ships: 22, men: 34, bolt: 2, add: ['guard', 'isle', 'fireC', 'arch'] },
  { big: 'Light through the clouds', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, add: ['colL', 'market', 'fireR', 'camp'] },
  { big: 'Crown and veins of gold', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 1, add: ['offer', 'village', 'road', 'shore'] },
  { big: 'Eagle of Zeus', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 2, add: ['gate', 'cypress', 'temple', 'wreath'] },
  { big: 'Trident from the sea', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 3, add: ['arch', 'pond', 'horse', 'iris'] },
  { big: 'Ruins take flight', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 4, add: ['fountain', 'road', 'crown', 'ring'] },
  { big: 'Zeus awakens', storm: 1, ships: 22, men: 38, bolt: 2, rays: 1, god: 5, add: [] },
];
Object.assign(PLACES, {
  wreath: [0, 0, 0, [['Wreath of the gods', 'wreath', { x: .3, y: -2.1, r: 2.25 }]]],
  pond: [-13.0, 13.2, .1, [['Pond with swans', 'swans', {}, { s: 1.2 }]]], meadow: [0, 15, 0, [['Poppies in the meadow', 'meadow', {}]]],
  iris: [9, -70, 0, [['Rainbow of Iris', 'iris', {}]]],
  fountain: [-13.2, 8.8, 0, [['Fountain of the sea-horses', 'seahorses', {}, { s: 1.1 }]]], crown: [8.4, 21.6, -.3, [['Golden olive', 'olive', { h: 5.6, wide: 1.2, gold: 1 }], ['Your hero in marble', 'heroimage', { k: 1.25 }]]], ring: [0, 9, 0, [['Ring of fire', 'firering', {}]]],
});
export const LAST = TIERS.length, CRATE = 5; // the crate on the trail that the hero vaults comes with this tier
// which level of which place every purchase is
const seq = (() => { const n = {}; return TIERS.map((t, i) => t.add.map(id => { const lv = n[id] = (n[id] ?? -1) + 1, q = PLACES[id]?.[3][lv]; if (!q) throw new Error(`tier ${i + 1}: nothing left to buy at ${id}`); return { id, lv, name: q[0] }; })); })();
export const unused = Object.entries(PLACES).flatMap(([id, p]) => p[3].slice(seq.flat().filter(q => q.id === id).length).map(q => q[0]));
// what stands after `tier` big steps and `n` purchases in the current one
export function standing(tier, n) {
  const out = new Map(); START.forEach(([type, x, z, turn, o, m = {}], i) => tier >= (m.off || 99) || out.set('s' + i, { type, x, z, turn, o: o || {}, y: m.y })); if (tier >= CRATE + 2) out.set('ropepost', { type: 'ropepost', x: POST.x, z: POST.z, turn: 0, o: {} }); if (tier >= 5) out.set('kneestone', { type: 'plinth', x: 3.9, z: .8, turn: 0, o: {} }); if (tier >= CRATE) out.set('crate', { type: 'crate', x: -2.6, z: 17.1, turn: 0, o: { w: 1.5, h: .95, d: .9 } }); if (tier >= CRATE && tier < CRATE + 2) out.set('barrier', { type: 'crate', x: 14.1, z: -21.6, turn: -.28, o: { w: 2, h: .95, d: .9 } });
  for (let t = 1; t <= tier; t++) { TIERS[t - 1].build?.forEach(([type, x, z, turn, o, m = {}], i) => { const k = m.slot || t + 'b' + i; out.delete(k); if (!(m.off && tier >= m.off)) out.set(k, { type, x, z, turn, o, s: m.s, y: m.y, v: t }); }); seq[t - 1].slice(0, t < tier ? 9 : n).forEach(({ id, lv }) => { const [x, z, turn, L] = PLACES[id], [, type, o, m = {}] = L[lv]; out.set(id, { type, x: x + (m.x || 0), z: z + (m.z || 0), turn: m.turn ?? turn, o, s: m.s, y: m.y, v: lv }); }); }
  { const c = tier > 26 && out.get('colL'); if (c) out.set('colL', { ...c, o: { ...c.o, gold: 2 }, v: 9 }); } return [...out].map(([k, p]) => ({ ...p, id: k + '/' + (p.v ?? 0), place: k }));
}
// what the button offers next
export const next = (tier, n) => n < seq[tier - 1].length ? { name: seq[tier - 1][n].name, big: false } : tier < LAST ? { name: TIERS[tier].big, big: true } : null;
