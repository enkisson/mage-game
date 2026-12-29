import { clamp, lerp, smooth } from './math';

/** Every number that shapes how a shot feels. The tuning panel edits these while you play. */
export const TUNE = {
  snap: 0.25, full: 0.75, perfect: 0.15, quick: 0.8,
  heavySpeed: 95, snapSpeed: 70, drop: 14, zero: 25,
  snapForce: 0.34, perfectForce: 1.3,
  freeze: 0.1, freezePerfect: 0.13, freezeSnap: 0,
  wide: 0.3, fov: 46, aimLook: 0.6, kick: 1, glide: 3.6, trail: 12,
};
export type Tune = typeof TUNE;
export const DEFAULTS: Tune = { ...TUNE };
/** What the panel shows: which number, in plain words, and how far it may go. */
export const TUNING: { key: keyof Tune; label: string; min: number; max: number; step: number; unit: string }[] = [
  { key: 'snap', label: 'Snap shot: let go before', min: 0.1, max: 0.5, step: 0.01, unit: 's' },
  { key: 'full', label: 'Time to full draw', min: 0.3, max: 1.6, step: 0.01, unit: 's' },
  { key: 'perfect', label: 'Perfect release window', min: 0.04, max: 0.4, step: 0.01, unit: 's' },
  { key: 'quick', label: 'Next draw after a perfect one', min: 0.5, max: 1, step: 0.01, unit: '×' },
  { key: 'heavySpeed', label: 'Heavy arrow speed', min: 50, max: 160, step: 1, unit: 'm/s' },
  { key: 'snapSpeed', label: 'Snap arrow speed', min: 30, max: 130, step: 1, unit: 'm/s' },
  { key: 'drop', label: 'How fast arrows fall', min: 4, max: 24, step: 0.5, unit: 'm/s²' },
  { key: 'zero', label: 'Crosshair is exact out to', min: 5, max: 60, step: 1, unit: 'm' },
  { key: 'snapForce', label: 'Snap shot strength', min: 0.1, max: 1, step: 0.01, unit: '×' },
  { key: 'perfectForce', label: 'Perfect shot strength', min: 1, max: 2, step: 0.05, unit: '×' },
  { key: 'freeze', label: 'Freeze on a heavy hit', min: 0, max: 0.25, step: 0.01, unit: 's' },
  { key: 'freezePerfect', label: 'Freeze on a perfect hit', min: 0, max: 0.3, step: 0.01, unit: 's' },
  { key: 'freezeSnap', label: 'Freeze on a snap hit', min: 0, max: 0.1, step: 0.005, unit: 's' },
  { key: 'wide', label: 'Camera closeness for a snap shot', min: 0, max: 1, step: 0.05, unit: '' },
  { key: 'fov', label: 'View angle at full draw', min: 30, max: 66, step: 1, unit: '°' },
  { key: 'aimLook', label: 'Look speed at full draw', min: 0.3, max: 1, step: 0.05, unit: '×' },
  { key: 'kick', label: 'Camera kick on release', min: 0, max: 3, step: 0.1, unit: '×' },
  { key: 'glide', label: 'Walking speed at full draw', min: 1, max: 11.5, step: 0.1, unit: 'm/s' },
  { key: 'trail', label: 'Length of the arrow’s trail', min: 0, max: 30, step: 1, unit: 'm' },
];

/** How long the quick first pull takes, and the longest a tap waits for it. Both are below what a hand can feel. */
const TAP = 0.1, LAG = 0.05, BUFFER = 0.15;

export type ShotKind = 'snap' | 'early' | 'heavy' | 'perfect';
export interface Shot { kind: ShotKind; hold: number; heft: number; speed: number; force: number }
export interface Pull { held: boolean; pressed: boolean; loosed: boolean; cancel: boolean }

/** What an arrow is worth after the string was held for `hold` seconds, with full draw at `span`. */
export function shotFor(hold: number, span = TUNE.full): Shot {
  const snap = Math.min(TUNE.snap, span * 0.7);
  if (hold < snap) return { kind: 'snap', hold, heft: 0, speed: TUNE.snapSpeed, force: TUNE.snapForce };
  if (hold < span) {
    const k = clamp((hold - snap) / (span - snap), 0, 1);
    return { kind: 'early', hold, heft: k, speed: lerp(TUNE.snapSpeed, TUNE.heavySpeed, k), force: lerp(TUNE.snapForce, 0.92, k * k) };
  }
  if (hold <= span + TUNE.perfect) return { kind: 'perfect', hold, heft: 1, speed: TUNE.heavySpeed * 1.04, force: TUNE.perfectForce };
  return { kind: 'heavy', hold, heft: 1, speed: TUNE.heavySpeed, force: 1 };
}

/**
 * The string hand. A click always looses an arrow: let go early for a snap shot, hold for a
 * heavy one, and let go just as the draw completes for a perfect one.
 */
export class Bow {
  /** Seconds the string has been held this draw. */
  hold = 0;
  /** The string is in the hand. */
  up = false;
  /** Seconds since the last arrow left. */
  since = 9;
  /** Seconds to full draw for this pull: shorter straight after a perfect release. */
  span = TUNE.full;
  last: Shot | null = null;
  /** How far back the string was when it was let go. */
  was = 0;
  readonly events: ('draw' | 'full' | 'late' | 'cancel')[] = [];
  private pend = -1;
  private wait = 0;
  private fast = 0;
  private rung = false;
  private late = false;

  /** A tap that is finishing its quick pull. */
  get pending() { return this.pend >= 0; }
  get raised() { return this.up || this.pend >= 0; }
  /** How far the string is back, 0 to 1: a quick pull to the snap position, then the slow heavy draw. */
  get draw() {
    if (!this.raised) return 0;
    const t = this.hold;
    if (t < TAP) return 0.42 * smooth(0, TAP, t);
    const k = clamp((t - TAP) / Math.max(0.05, this.span - TAP), 0, 1);
    return 0.42 + 0.58 * (1 - (1 - k) * (1 - k));
  }
  /** 0 to 1 through the heavy part of the draw. */
  get heavy() { return this.up ? smooth(Math.min(TUNE.snap, this.span * 0.7), this.span, this.hold) : 0; }
  get meter() { return this.raised ? clamp(this.hold / this.span, 0, 1) : 0; }
  get perfectNow() { return this.up && this.hold >= this.span && this.hold <= this.span + TUNE.perfect; }

  update(dt: number, p: Pull, able: boolean): Shot | null {
    this.events.length = 0;
    this.since += dt;
    this.wait -= dt;
    let shot: Shot | null = null;
    if (p.cancel) { if (this.raised) this.events.push('cancel'); this.up = false; this.pend = -1; this.wait = 0; this.hold = 0; return null; }
    if (this.pend >= 0) {
      this.pend -= dt; this.hold += dt;
      if (this.pend <= 0 || p.pressed) shot = this.fire();
    }
    if (this.up && !able) { this.up = false; this.hold = 0; this.events.push('cancel'); }
    if (!able && (p.loosed || (p.pressed && !p.held))) this.wait = BUFFER;
    const remembered = this.wait > 0 && !p.held;
    if (!this.up && this.pend < 0 && able && (p.held || p.pressed || remembered)) {
      this.up = true; this.hold = 0; this.rung = this.late = false;
      this.span = TUNE.full * (this.fast > 0 ? TUNE.quick : 1);
      this.events.push('draw');
      if (remembered) { this.wait = 0; this.up = false; this.pend = LAG; }
    } else if (!this.up) this.fast -= dt;
    if (this.up) {
      if (p.loosed || (p.pressed && !p.held)) {
        if (this.hold < TAP) { this.up = false; this.pend = Math.min(LAG, TAP - this.hold); }
        else shot = shot ?? this.fire();
      } else if (!p.held) { this.up = false; this.hold = 0; this.events.push('cancel'); }
      else {
        this.hold += dt;
        if (!this.rung && this.hold >= this.span) { this.rung = true; this.events.push('full'); }
        if (!this.late && this.hold > this.span + TUNE.perfect) { this.late = true; this.events.push('late'); }
      }
    }
    return shot;
  }

  private fire() {
    const s = shotFor(this.hold, this.span);
    this.was = this.draw; this.last = s; this.since = 0; this.up = false; this.pend = -1; this.hold = 0;
    this.fast = s.kind === 'perfect' ? 2 : 0;
    return s;
  }
}
