// The one fixed view of the obstacle: from high up, looking down over the whole landscape. The player can move and zoom it a little, but never turn it, and it never follows the hero.
import { lerp } from './shapes.js';
import { stageAt } from './route.js';
export const VIEW = { fov: 50, pitch: .56, yaw: -.2, wide: 32.5 };
// where each building stage is looked at (height), and how much of the land beside it is in the picture
const F = { foot: [2, 1], shin: [2.4, 1], knee: [3.4, 1.02], lap: [4, 1.04], waist: [4.6, 1.06], chest: [5.4, 1.1], arm: [6, 1.12], head: [7, 1.16], whole: [7.6, 1.2] };
export const frameFor = tier => { const [y, w] = F[stageAt(tier).id]; return { w: w * VIEW.wide, y, x: 1.5, z: VIEW.z ?? 0 }; };
export const LIMIT = { zoom: [.85, 3.6] };
export function setView(cam, f, v, w, h, panel) {
  const free = (h - panel) / h, a = w / h, half = Math.tan(VIEW.fov * Math.PI / 360), d = Math.max(f.w / 2 / (half * a), f.w * .95) / v.zoom, { yaw, pitch: p } = VIEW, c = Math.cos(yaw), s = Math.sin(yaw), x = f.x + v.x * c + v.y * s, z = f.z - v.x * s + v.y * c;
  cam.fov = VIEW.fov; cam.aspect = a; cam.position.set(x + s * Math.cos(p) * d, f.y + Math.sin(p) * d, z + c * Math.cos(p) * d); cam.lookAt(x, f.y, z); cam.setViewOffset(w, h, 0, h * (1 - free) / 2, w, h); cam.updateProjectionMatrix(); return cam; }
