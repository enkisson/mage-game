// The shape of the ravine, read off the picture: where the rock is sculpted, where the chasm is cut, and the rock pads the bridges land on.
import './realkit.js'; import { fort } from '../mountain/fort.js';
const { T } = fort(1), U = T.hang, L = T.span;
// corners on the ground's own grid (every 60 cm from -90 / -206), cells of 30 cm
export const REGION = { x0: -48, x1: 24, y0: -42, y1: 8.1, z0: -134, z1: -92, v: .3 };
// the chasm under the bridges, seen from above: open to the front, closed behind the upper bridge
export const CHASMS = [{ poly: [[-17.6, -98], [-17.2, -107.5], [L.a[0] + .7, L.a[2] - .9], [-14.9, -112.6], [U.b[0] + .7, U.b[2] - .6], [-12.9, -122.4], [-3.9, -122.6], [U.a[0] - .7, U.a[2] - .8], [-3.4, -111.6], [L.b[0] - .7, L.b[2] - .6], [-5.6, -104], [-4.4, -98]], floor: (x, z) => -40 + Math.min(1, Math.max(0, (-98 - z) / 21)) * 7 }];
// the third bridge, deep in the chasm
export const DEEP = { a: [-14.6, -23.2, -106.2], b: [-5.9, -23.6, -105.6], sag: .8 };
export const PADS = [{ x: DEEP.a[0] - 1.6, z: DEEP.a[2] - .2, y: DEEP.a[1] - .12, r: 1.5 }, { x: DEEP.b[0] + 1.5, z: DEEP.b[2], y: DEEP.b[1] - .12, r: 1.5 }, { x: U.b[0] - 1.6, z: U.b[2] - .2, y: U.b[1] - .12, r: 2.1 }, { x: U.a[0] + 1.5, z: U.a[2] + .1, y: U.a[1] - .12, r: 1.7 }, { x: L.a[0] - 1.5, z: L.a[2] - .2, y: L.a[1] - .12, r: 1.9 }, { x: L.b[0] + 1.5, z: L.b[2] + .2, y: L.b[1] - .12, r: 1.9 }];
