// The one fixed view of the obstacle. The player can turn and zoom a little; it never follows the hero.
import { clamp, lerp } from './shapes.js';
import { stageAt } from './route.js';
const F = { foot: [60, .6], shin: [61, 1], knee: [63, 2], lap: [64, 2.6], waist: [65, 3.2], chest: [67, 4], arm: [69, 4.6], head: [71, 5.6], whole: [73, 6.9] };
export const frameFor = tier => { const [d, y] = F[stageAt(tier).id]; return { d, y, x: 1.5, z: 2, yaw: -.2, pitch: .112 }; };
export const LIMIT = { yaw: .62, up: .32, down: -.1, zoom: [.92, 3.4] };
export function setView(cam, f, v, w, h, panel) {
  const free = (h - panel) / h, a = w / h, want = 22.4 / 2 / Math.tan(15 * Math.PI / 180) / a, d = Math.max(f.d, Math.min(want, 96)) / v.zoom, yaw = f.yaw + v.yaw, p = clamp(f.pitch + v.pitch, .02, .6), x = f.x + v.x * Math.cos(yaw), y = f.y + v.y, z = f.z - v.x * Math.sin(yaw);
  cam.fov = 30; cam.aspect = a; cam.position.set(x + Math.sin(yaw) * Math.cos(p) * d, Math.max(-8.4, y + Math.sin(p) * d), z + Math.cos(yaw) * Math.cos(p) * d); cam.lookAt(x, y, z); cam.setViewOffset(w, h, 0, h * (1 - free) / 2, w, h); cam.updateProjectionMatrix(); return cam; }
