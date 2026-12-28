// The view of the obstacle. Two fingers tilt it between high up, looking down over the whole landscape (0), and low, with lots of sky (1).
// The player can also move and zoom it, but never turn it. It never follows the hero.
import { lerp, clamp, smooth } from './shapes.js';
import { land, LOWER } from './land.js';
import { stageAt } from './route.js';
export const VIEW = { fov: 50, yaw: -.2, wide: 30.5, high: .56, low: .17, start: .6 };
export const pitchAt = tilt => lerp(VIEW.high, VIEW.low, tilt);
// the lower the view, the closer it comes, so that the statue towers over the land
export const nearer = tilt => lerp(1, .83, smooth(0, .55, tilt));
// where each building stage is looked at (height), and how much of the land beside it is in the picture
const F = { foot: [-5, 1], shin: [-4.5, 1.02], knee: [-3.6, 1.1], lap: [-3, 1.12], waist: [-2.2, 1.15], chest: [-1.4, 1.18], arm: [-.8, 1.21], head: [0, 1.25], whole: [.6, 1.28] };
export const frameFor = tier => { const [y, w] = F[stageAt(tier).id]; return { w: w * VIEW.wide, y, x: 1.5, z: 3, top: 'arm head whole'.includes(stageAt(tier).id) ? 22 : 0 }; };
// the places of this world, in the order they are visited. They can lie in any direction. room: how far the finger can scroll over the land (left, right, back, front)
export const STOPS = [{ name: 'The giant statue', room: [-15, 23, -44, 5] }, { name: 'The sealed gate', frame: { w: 33, y: 0, x: 66, z: -1 }, room: [-20, 20, -24, 6] }];
// the picture between two places: it rises, glides over and comes down again, like a nudge to a globe
export const along = (statue, from, to, k, out = {}) => { const a = STOPS[from].frame || statue, b = STOPS[to].frame || statue; for (const q of ['x', 'y', 'z', 'w']) out[q] = lerp(a[q], b[q], k); out.top = k < .5 ? a.top : b.top; out.w *= 1 + .5 * Math.sin(k * Math.PI) ** 2; return out; };
export const LIMIT = { zoom: [.85, 3.6] };
export function setView(cam, f, v, w, h, panel) {
  const free = (h - panel) / h, a = w / h, half = Math.tan(VIEW.fov * Math.PI / 360), wide = f.w * nearer(v.tilt), d0 = Math.max(wide / 2 / (half * a), wide * .95, wide * 1.5 / 2 / (half * free));
  // short phones: the camp at the water has to stay above the panel. The view moves to the front first, then steps back
  let front = 0, d1 = d0; const C = Math.cos(pitchAt(v.tilt)), S = Math.sin(pitchAt(v.tilt)); if (panel && f.x < 21) { const over = () => { const q = (24.6 - f.z - front) * Math.cos(VIEW.yaw), dy = LOWER - f.y; return h * free / 2 - (dy * C - q * S) / (d1 - q * C - dy * S) / half * h / 2 > h * free - 10; }; for (let i = 0; i < 24 && over(); i++) if (i < 8) front += .8; else d1 *= 1.025; }
    // and the raised fist below the coins and the settings
    if (panel && f.top) { const high = () => { const q = (1 - f.z - front) * Math.cos(VIEW.yaw), dy = f.top - f.y; return h * free / 2 - (dy * C - q * S) / (d1 - q * C - dy * S) / half * h / 2 < 58; }; for (let i = 0; i < 24 && high(); i++) d1 *= 1.02; } const near = clamp(1 - (f.x - 1.5) / 20); front *= near; const d = lerp(d0, d1, near) / v.zoom;
  const pitch = pitchAt(v.tilt), c = Math.cos(VIEW.yaw), s = Math.sin(VIEW.yaw), x = f.x + v.x * c + v.y * s, z = f.z + front / Math.max(1, v.zoom) - v.x * s + v.y * c;
  // close up, look at the ground people walk on rather than at the middle of the statue
  const y = lerp(f.y, Math.min(f.y, 2), clamp((v.zoom - 1.2) / 2) * .7);
  cam.fov = VIEW.fov; cam.aspect = a; cam.position.set(x + s * Math.cos(pitch) * d, y + Math.sin(pitch) * d, z + c * Math.cos(pitch) * d);
  cam.position.y = Math.max(cam.position.y, land(cam.position.x, cam.position.z) + 3.5);
  cam.lookAt(x, y, z); cam.setViewOffset(w, h, 0, h * (1 - free) / 2, w, h); cam.updateProjectionMatrix(); return cam;
}
