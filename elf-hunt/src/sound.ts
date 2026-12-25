/** Every sound is made here, from noise and simple tones. No audio files. */
export class Sound {
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private wind!: BiquadFilterNode;
  private windGain!: GainNode;
  private bird = 3;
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
  draw() { this.tone(150, 0.035, 0.45, 'sawtooth', 1.7); }
  loose(p: number) { this.tone(230, 0.2 * p, 0.22, 'triangle', 0.55); this.hiss(2400, 1.1, 0.22 * p, 0.24, 'bandpass', 0.4); }
  thunk(far: number) { const v = 0.35 / (1 + far * 0.05); this.tone(210, v, 0.09, 'triangle', 0.5); this.hiss(1500, 1, v * 0.7, 0.06); }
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
