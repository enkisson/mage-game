// The shape of the ravine, read off the picture: where the rock is sculpted, where the chasm is cut, and the rock pads the bridges land on.
import './realkit.js'; import { fort } from '../mountain/fort.js';
const { T } = fort(1), U = T.hang, L = T.span;
// corners on the ground's own grid (every 60 cm from -90 / -206), cells of 30 cm
export const REGION = { x0: -66, x1: 78, y0: -46, y1: 26, z0: -152, z1: -80, v: .36 };
// the chasm under the bridges, seen from above: open to the front, closed behind the upper bridge
export const CHASMS = [{ poly: [[-17.6, -98], [-17.2, -107.5], [L.a[0] + .7, L.a[2] - .9], [-14.9, -112.6], [U.b[0] + .7, U.b[2] - .6], [-12.8, -120.4], [-6.6, -120.4], [U.a[0] - .7, U.a[2] - .8], [-3.4, -111.6], [L.b[0] - .7, L.b[2] - .6], [-5.6, -104], [-4.4, -98]], floor: (x, z) => -30.5 + Math.min(1, Math.max(0, (-98 - z) / 21)) * 4 },
  // room below the second waterfall, so the water reaches the lake
  { poly: [[23.5, -121.5], [28.5, -121.5], [29, -114.5], [23, -114.5]], floor: () => -37.5, light: true }];
// the third bridge, deep in the chasm
export const DEEP = { a: [-14.6, -23.2, -106.2], b: [-5.9, -23.6, -105.6], sag: .8 };
// rock brought up under flights of stairs that would otherwise stand clear of the cliff: from, to, half width, how far below the steps
export const RAMPS = [{ a: [6.09, -23.17, -100.37], b: [-0.84, -19.78, -106.73], w: 2.6, under: .7 }, { a: [-21.08, -17.69, -109.55], b: [-28.74, -13.7, -113.63], w: 2.4, under: .7 }];
export const PADS = [{ x: -5.03, z: -121.81, y: -2.95, r: 1.6 }, { x: -29.5, z: -107.2, y: -22.42, r: 1.2 }, { x: DEEP.a[0] - 1.6, z: DEEP.a[2] - .2, y: DEEP.a[1] - .12, r: 1.5 }, { x: DEEP.b[0] + 1.5, z: DEEP.b[2], y: DEEP.b[1] - .12, r: 1.5 }, { x: U.b[0] - 1.6, z: U.b[2] - .2, y: U.b[1] - .12, r: 2.1 }, { x: U.a[0] + 1.5, z: U.a[2] + .1, y: U.a[1] - .12, r: 1.7 }, { x: L.a[0] - 1.5, z: L.a[2] - .2, y: L.a[1] - .12, r: 1.9 }, { x: L.b[0] + 1.5, z: L.b[2] + .2, y: L.b[1] - .12, r: 1.9 }];
