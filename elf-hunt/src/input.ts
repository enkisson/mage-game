import { clamp } from './math';
/** Keyboard and mouse. If the browser refuses to hold the cursor, moving it still looks around. */
export class Input {
  yaw = 0; pitch = -0.05;
  aim = false; jump = false; drop = false; loose = false;
  /** Edges, cleared by the game once read: the string was taken, or the draw was called off. */
  press = false; cancel = false;
  /** Which arrow is chosen: the wheel and the number keys change it. */
  pick = 0; kinds = 1;
  /** Look speed while the bow is drawn, set by the game as the draw deepens. */
  lookK = 1;
  /** The mouse has been freed for the tuning panel: do not pause. */
  free = false;
  sens = 1;
  active = false;
  locked = false;
  onPause = () => {};
  onKey: (code: string) => void = () => {};
  private keys = new Set<string>();
  private edge = { x: 0, y: 0 };

  constructor(private el: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space') this.jump = true;
      if (e.code === 'KeyC') this.drop = true;
      if (/^Digit[1-9]$/.test(e.code) && Number(e.code[5]) <= this.kinds) this.pick = Number(e.code[5]) - 1;
      if (e.code === 'Escape' && !this.locked) this.onPause();
      this.onKey(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.aim = false; });
    el.addEventListener('mousedown', (e) => {
      if (!this.active) return;
      if (e.button === 0) { this.aim = true; this.press = true; if (this.free && !this.locked) this.lock(); }
      if (e.button === 2) { if (this.aim) this.cancel = true; this.aim = false; }
    });
    addEventListener('mouseup', (e) => { if (e.button === 0 && this.aim) { this.aim = false; this.loose = true; } });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { if (!this.active) return; e.preventDefault(); this.pick = (this.pick + (e.deltaY > 0 ? 1 : this.kinds - 1)) % this.kinds; }, { passive: false });
    addEventListener('mousemove', (e) => {
      if (!this.active || (e.target as HTMLElement | null)?.closest?.('#tune')) return;
      const k = 0.0023 * this.sens * this.lookK;
      this.yaw -= clamp(e.movementX, -200, 200) * k;
      this.pitch = clamp(this.pitch - clamp(e.movementY, -200, 200) * k, -1.35, 1.25);
      const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1;
      this.edge.x = Math.abs(x) > 0.82 ? Math.sign(x) * (Math.abs(x) - 0.82) / 0.18 : 0;
      this.edge.y = Math.abs(y) > 0.86 ? Math.sign(y) * (Math.abs(y) - 0.86) / 0.14 : 0;
    });
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === el;
      if (was && !this.locked && this.active && !this.free) this.onPause();
    });
  }
  hold() { this.active = true; this.edge.x = this.edge.y = 0; this.lock(); }
  /** Hold the cursor, asking for the mouse's own movement with the system's smoothing left out where the browser can. */
  lock() {
    const plain = () => { try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* looking around still works without it */ } };
    try {
      const p = (this.el.requestPointerLock as (o?: { unadjustedMovement: boolean }) => Promise<void> | undefined)({ unadjustedMovement: true });
      if (p?.catch) p.catch(plain);
    } catch { plain(); }
  }
  /** Give the cursor back without pausing, for the tuning panel. */
  loosen(on: boolean) { this.free = on; if (on) { this.aim = false; if (this.locked) document.exitPointerLock(); } else if (this.active) this.lock(); }
  release() { this.active = false; this.free = false; this.keys.clear(); this.aim = false; if (this.locked) document.exitPointerLock(); }
  has(...k: string[]) { return k.some((c) => this.keys.has(c)); }
  update(dt: number) {
    if (!this.active) return;
    this.yaw += ((this.has('ArrowLeft') ? 1 : 0) - (this.has('ArrowRight') ? 1 : 0)) * 2.2 * dt;
    this.pitch = clamp(this.pitch + ((this.has('ArrowUp') ? 1 : 0) - (this.has('ArrowDown') ? 1 : 0)) * 1.5 * dt, -1.35, 1.25);
    if (!this.locked) { this.yaw -= this.edge.x * 2.4 * dt; this.pitch = clamp(this.pitch - this.edge.y * 1.4 * dt, -1.35, 1.25); }
  }
  get x() { return (this.has('KeyD') ? 1 : 0) - (this.has('KeyA') ? 1 : 0); }
  get y() { return (this.has('KeyW') ? 1 : 0) - (this.has('KeyS') ? 1 : 0); }
  get sprint() { return this.has('ShiftLeft', 'ShiftRight'); }
}
