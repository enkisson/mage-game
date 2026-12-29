const lerp2 = (a: number, b: number, t: number) => a + (b - a) * t;
/** Every sound is made here, from noise and simple tones. No audio files. */
export class Sound {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private wind!: BiquadFilterNode;
  private windGain!: GainNode;
  private bird = 3;
  private pullO: OscillatorNode | null = null;
  private pullG!: GainNode;
  private singG!: GainNode;
  private creak = 0;
  muted = false;

  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try { this.ctx = new AudioContext(); } catch { return; }
    const c = this.ctx;
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.7; this.out.connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    this.wind = c.createBiquadFilter(); this.wind.type = 'bandpass'; this.wind.frequency.value = 420; this.wind.Q.value = 0.5;
    this.windGain = c.createGain(); this.windGain.gain.value = 0.05;
    s.connect(this.wind).connect(this.windGain).connect(this.out); s.start();
  }
  mute(m: boolean) { this.muted = m; if (this.ctx) this.out.gain.value = m ? 0 : 0.7; }

  private hiss(freq: number, q: number, vol: number, len: number, type: BiquadFilterType = 'bandpass', slide = 1) {
    const c = this.ctx; if (!c) return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.noise; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + len);
  }
  private tone(freq: number, vol: number, len: number, type: OscillatorType = 'sine', slide = 1, wait = 0) {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len);
  }

  step(wood: boolean, hard: number) { if (wood) { this.tone(190 + Math.random() * 40, 0.09 * hard, 0.07, 'triangle', 0.6); this.hiss(900, 1, 0.05 * hard, 0.05); } else this.hiss(520 + Math.random() * 200, 0.8, 0.13 * hard, 0.09); }
  leap() { this.hiss(500, 0.9, 0.16, 0.32, 'bandpass', 2.6); }
  land(hard: number) { this.tone(120, 0.2 * hard, 0.14, 'sine', 0.5); this.hiss(700, 0.7, 0.18 * hard, 0.16); }
  climb() { this.hiss(1300 + Math.random() * 500, 1.5, 0.07, 0.08); }
  /** A breath taken as the string is caught. */
  draw() { this.hiss(1700, 0.7, 0.03, 0.2, 'bandpass', 1.5); }
  /**
   * The bow under load, every frame: the string tightens in pitch, the wood ticks as it bends,
   * and at full draw one quiet note sounds for as long as the perfect moment lasts.
   */
  tension(dt: number, draw: number, sing: boolean) {
    const c = this.ctx; if (!c) return;
    if (!this.pullO) {
      const o = this.pullO = c.createOscillator(), f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 520;
      this.pullG = c.createGain(); this.pullG.gain.value = 0; o.connect(f).connect(this.pullG).connect(this.out); o.start();
      this.singG = c.createGain(); this.singG.gain.value = 0; this.singG.connect(this.out);
      for (const [hz, v] of [[1318.5, 1], [1975.5, 0.45], [2637, 0.2]]) { const s = c.createOscillator(), g = c.createGain(); s.frequency.value = hz; g.gain.value = v; s.connect(g).connect(this.singG); s.start(); }
    }
    const t = c.currentTime;
    this.pullO.frequency.setTargetAtTime(74 + 92 * draw * draw, t, 0.03);
    this.pullG.gain.setTargetAtTime(draw > 0.02 ? 0.012 + 0.03 * draw : 0, t, draw > 0.02 ? 0.05 : 0.015);
    this.singG.gain.setTargetAtTime(sing ? 0.05 : 0, t, sing ? 0.02 : 0.09);
    // wood ticking under strain, quicker and higher as the limbs come back
    this.creak -= dt * (draw > 0.42 && draw < 0.995 ? 1 : 0);
    if (this.creak < 0 && draw > 0.42) { this.creak = 0.05 + Math.random() * 0.07; this.hiss(500 + draw * 900 + Math.random() * 300, 7, 0.05 + 0.05 * draw, 0.035); this.tone(180 + draw * 160, 0.012, 0.03, 'square', 0.8); }
  }
  /** Letting the string down without shooting. */
  ease() { this.hiss(900, 0.8, 0.04, 0.15, 'bandpass', 0.5); }
  /** The release: a thin slap for a snap shot; string, wood and air together for a full draw; a clear note on top of a perfect one. */
  loose(heft: number, perfect: boolean) {
    const v = 0.5 + 0.5 * heft;
    this.tone(lerp2(420, 300, heft), 0.16 * v, 0.07 + 0.16 * heft, 'triangle', lerp2(0.5, 0.3, heft));
    this.hiss(lerp2(3200, 2300, heft), 1.1, 0.12 + 0.16 * heft, 0.12 + 0.18 * heft, 'bandpass', 0.4);
    if (heft > 0.15) { this.tone(96, 0.42 * heft, 0.2, 'sine', 0.5); this.hiss(190, 0.7, 0.3 * heft, 0.16, 'lowpass'); }
    if (perfect) [1318.5, 1975.5, 2637].forEach((f, i) => this.tone(f, 0.07 / (i + 1), 1.1, 'sine', 1, i * 0.012));
  }
  /** An arrow arriving. Flesh is deep and wet, wood knocks, stone clacks, earth only thuds. */
  hit(kind: 'hide' | 'weak' | 'wood' | 'straw' | 'stone' | 'ground', force: number, far: number, bull = false) {
    const v = (0.22 + 0.4 * Math.min(1.3, force)) / (1 + far * 0.025), big = Math.min(1, force);
    if (kind === 'hide' || kind === 'weak') {
      this.tone(lerp2(150, 105, big), v * 1.1, 0.12 + 0.12 * big, 'sine', 0.45); this.hiss(420, 0.8, v * 0.9, 0.11, 'lowpass', 0.5); this.hiss(1400, 2, v * 0.3, 0.05);
      if (kind === 'weak') { this.tone(880, v * 0.35, 0.5, 'sine', 0.7); this.tone(1320, v * 0.2, 0.7, 'sine', 0.8, 0.02); this.hiss(3200, 3, v * 0.4, 0.09); }
    } else if (kind === 'wood') { this.tone(lerp2(260, 190, big), v, 0.08, 'triangle', 0.55); this.hiss(1500, 1, v * 0.6, 0.05); if (big > 0.6) this.tone(92, v * 0.6, 0.12, 'sine', 0.6); }
    else if (kind === 'straw') {
      this.tone(lerp2(210, 150, big), v * 0.9, 0.09, 'triangle', 0.5); this.hiss(700, 0.9, v, 0.09, 'bandpass', 0.6); if (big > 0.6) this.tone(80, v * 0.7, 0.14, 'sine', 0.6);
      if (bull) [988, 1482].forEach((f, i) => this.tone(f, v * 0.3, 0.8, 'sine', 1, i * 0.03));
    } else if (kind === 'stone') { this.tone(1500, v * 0.5, 0.035, 'square', 0.6); this.hiss(4200, 3, v, 0.04); this.tone(240, v * 0.4, 0.05, 'triangle', 0.7); }
    else this.hiss(320, 0.7, v * 0.8, 0.09, 'lowpass');
  }
  chime() { [659, 880, 1318].forEach((f, i) => this.tone(f, 0.1, 1.5, 'sine', 1, i * 0.07)); }
  goal() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.07, 1.1, 'triangle', 1, i * 0.1)); }
  thud(near: number) { this.tone(58, 0.65 * near, 0.45, 'sine', 0.5); this.hiss(130, 0.6, 0.6 * near, 0.35, 'lowpass'); }
  groan(near: number, pained: boolean) {
    const f = pained ? 105 : 72;
    this.tone(f, 0.16 * near, 1.7, 'sawtooth', pained ? 0.55 : 1.25); this.tone(f * 1.51, 0.08 * near, 1.5, 'triangle', 0.7); this.hiss(320, 1.5, 0.22 * near, 1.3, 'bandpass', 0.5);
  }
  /** An elk's call: a low growl that breaks upward into a long whistle, then falls away. */
  bugle(near: number) {
    const c = this.ctx; if (!c || near < 0.02) return;
    const t = c.currentTime + 0.05, v = 0.16 * near;
    for (const [mul, vol, type] of [[1, 1, 'triangle'], [1.503, 0.35, 'sine'], [0.25, 0.7, 'sawtooth']] as [number, number, OscillatorType][]) {
      const o = c.createOscillator(), g = c.createGain(), w = c.createOscillator(), wg = c.createGain();
      o.type = type; w.frequency.value = 6.5; wg.gain.value = 9 * mul; w.connect(wg).connect(o.frequency);
      const f = o.frequency; f.setValueAtTime(150 * mul, t); f.linearRampToValueAtTime(210 * mul, t + 0.55); f.exponentialRampToValueAtTime(610 * mul, t + 1.0); f.setValueAtTime(610 * mul, t + 2.2); f.exponentialRampToValueAtTime(230 * mul, t + 3.0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * vol, t + 0.4); g.gain.setValueAtTime(v * vol, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      o.connect(g).connect(this.out); o.start(t); w.start(t); o.stop(t + 3.3); w.stop(t + 3.3);
    }
    this.hiss(700, 0.8, 0.12 * near, 3.4, 'bandpass', 2);
  }
  update(dt: number, speed: number, high: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(0.035 + high * 0.05 + Math.max(0, speed - 7) * 0.013, t, 0.25);
    this.wind.frequency.setTargetAtTime(360 + speed * 28 + high * 160, t, 0.25);
    this.bird -= dt;
    if (this.bird < 0) {
      this.bird = 2 + Math.random() * 6;
      const f = 1900 + Math.random() * 1700;
      for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) this.tone(f * (1 + Math.random() * 0.2), 0.014, 0.11, 'sine', 0.75 + Math.random() * 0.6, i * 0.13);
    }
  }
}
