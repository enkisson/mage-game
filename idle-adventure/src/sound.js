// Sound and music, all made on the fly. Nothing plays until the first tap, as phones require. Everything is in D major, so that no sound rubs against the music.
let A = null, out, mus, hall, verb, noise, wind, sea, last = {}, pluck = [];
const N = m => 440 * 2 ** ((m - 69) / 12), SCALE = [0, 2, 4, 5, 7, 9, 11], pick = a => a[Math.random() * a.length | 0];
const clampI = (x, n) => Math.max(0, Math.min(n, x));
const major = d => SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7); // steps of the scale, 0 = D

// a plucked string: a short burst of noise that runs round and round and grows softer
function string(note, seconds) {
  const sr = A.sampleRate, n = Math.round(sr / N(note)), b = A.createBuffer(1, sr * seconds | 0, sr), d = b.getChannelData(0), ring = new Float32Array(n); let y = 0;
  for (let i = 0; i < n; i++) { y += (Math.random() * 2 - 1 - y) * .55; ring[i] = y * Math.min(1, i / 8); }
  for (let i = 0, k = 0; i < d.length; i++) { const m = (k + 1) % n, v = ring[k]; d[i] = v * Math.min(1, (d.length - i) / (sr * .1)); ring[k] = (v * .52 + ring[m] * .48) * .9965; k = m; }
  return { b, f: sr / n };
}

export const sound = {
  on: true, tune: true, quiet: 0, mood: 0,
  start() {
    if (document.hidden || !this.on) return; if (A) { if (A.state !== 'running') A.resume().catch(() => {}); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try {
      A = new C(); const c = A.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; const all = A.createGain(); all.gain.value = 1.2; c.connect(all); const top = A.createDynamicsCompressor(); top.threshold.value = -3; top.ratio.value = 20; top.attack.value = .001; top.release.value = .12; top.knee.value = 0; all.connect(top); top.connect(A.destination); /* the loudest moments stay clean */ out = A.createGain(); out.gain.value = .95; out.connect(c); mus = A.createGain(); mus.gain.value = 0; mus.connect(c); hall = A.createGain(); hall.gain.value = 0; // the part of the music that goes into the echo has to grow quiet with it
     
      noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // a hall for the big sounds: noise that dies away
      const L = A.sampleRate * 1.9 | 0, b = A.createBuffer(2, L, A.sampleRate); for (let k = 0; k < 2; k++) { const q = b.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { y += (Math.random() * 2 - 1 - y) * .4; q[i] = y * (1 - i / L) ** 3.2; } } verb = A.createConvolver(); verb.buffer = b; const w = A.createGain(); w.gain.value = .5; verb.connect(w); w.connect(c); hall.connect(verb);
      const bed = (f, q, type = 'lowpass') => { const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l); l.connect(g); s.start(0, Math.random()); return { g, l }; };
      wind = bed(420, .4); wind.g.connect(out); sea = bed(620, .3, 'bandpass'); const swell = A.createGain(), lfo = A.createOscillator(), lg = A.createGain(); swell.gain.value = .55; lfo.frequency.value = .13; lg.gain.value = .45; lfo.connect(lg); lg.connect(swell.gain); lfo.start(); sea.g.connect(swell); swell.connect(out);
      pluck = [50, 62, 74].map(m => string(m, m < 60 ? 2.6 : 1.9));
    } catch { A = null; } },
  hush() { A?.suspend?.().catch(() => {}); },
  play(k, v = 1) {
    if (!A || !this.on || A.state !== 'running' || document.hidden || v < .02) return; const t = A.currentTime; if (last[k] && t - last[k] < .05) return; last[k] = t; const J = .94 + Math.random() * .12;
    const env = (g, at, d, peak, att = .008) => { const a = A.createGain(); a.gain.setValueAtTime(0, t + at); a.gain.linearRampToValueAtTime(peak * v, t + at + att); a.gain.exponentialRampToValueAtTime(.0008, t + at + Math.max(att + .01, d)); g.connect(a); a.connect(out); return a; };
    const tone = (f0, f1, d, g, type = 'sine', at = 0, wet = 0) => { const o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + d); const a = env(o, at, d, g); if (wet) a.connect(verb); o.start(t + at); o.stop(t + at + d + .05); };
    const hiss = (f0, f1, d, g, q = .8, at = 0, wet = 0, type = 'bandpass') => { const s = A.createBufferSource(), f = A.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t + at); f.frequency.exponentialRampToValueAtTime(f1, t + at + d); s.connect(f); const a = env(f, at, d, g, d * .15); if (wet) a.connect(verb); s.start(t + at, Math.random()); s.stop(t + at + d + .05); };
    // a low blow that a phone can play too: its body lies between 200 and 700 Hz
    const body = (f, d, g, at = 0) => { tone(f * J, f * .45, d, g, 'triangle', at, 1); hiss(f * 2.2, f * .9, d * .7, g * .9, 1.1, at, 1); };
    // a throat: two rough voices, shaken fast, through moving vowels
    const growl = (f0, f1, d, g, sh = 27) => { const m = A.createGain(), lfo = A.createOscillator(), lg = A.createGain(), v1 = A.createBiquadFilter(), v2 = A.createBiquadFilter(); lfo.frequency.value = sh; lg.gain.value = .45; m.gain.value = .6; lfo.connect(lg); lg.connect(m.gain); v1.type = v2.type = 'bandpass'; v1.Q.value = 2.5; v2.Q.value = 4; v1.frequency.setValueAtTime(320, t); v1.frequency.linearRampToValueAtTime(760, t + d * .35); v1.frequency.linearRampToValueAtTime(260, t + d); v2.frequency.setValueAtTime(900, t); v2.frequency.linearRampToValueAtTime(1500, t + d * .35); v2.frequency.linearRampToValueAtTime(700, t + d);
      for (const k of [1, .503, 1.26]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * k * .7, t); o.frequency.linearRampToValueAtTime(f0 * k, t + d * .25); o.frequency.exponentialRampToValueAtTime(f1 * k, t + d); o.connect(m); o.start(t); o.stop(t + d + .05); } m.connect(v1); m.connect(v2); for (const q of [v1, v2]) { const a = env(q, 0, d, g, d * .18); a.connect(verb); } lfo.start(t); lfo.stop(t + d + .05); hiss(500, 180, d, g * .5, 1.2, 0, 1); };
    // a crowd: many short voices, each its own pitch and vowel
    const voices = (n, d, g, f = 300) => { for (let i = 0; i < n; i++) { const o = A.createOscillator(), q = A.createBiquadFilter(), at = Math.random() * .18, p = f * (.6 + Math.random() * 1.1), D = d * (.6 + Math.random() * .5); o.type = 'sawtooth'; o.frequency.setValueAtTime(p * .85, t + at); o.frequency.linearRampToValueAtTime(p * 1.25, t + at + D * .4); o.frequency.linearRampToValueAtTime(p * .95, t + at + D); q.type = 'bandpass'; q.Q.value = 3; q.frequency.value = 650 + Math.random() * 700; o.connect(q); const a = env(q, at, D, g, .07); if (i % 2) a.connect(verb); o.start(t + at); o.stop(t + at + D + .05); } };
    const chord = (l, gap, d, g, at = 0, type = 'triangle') => l.forEach((m, i) => tone(N(m), N(m), d, g, type, at + i * gap, 1));
    ({
      coin: () => { const f = N(69 + [0, 2, 5, 7, 9, 12, 14, 17, 19, 21, 24, 26, 29][clampI((v | 0) - 1, 12)]); v = 1; tone(f, f, .09, .11, 'triangle'); tone(f * 1.5, f * 1.5, .24, .11, 'triangle', .06); },
      no: () => tone(330, 247, .16, .2, 'triangle'),
      build: () => { hiss(420, 160, .3, .3); tone(240, 90, .2, .3, 'triangle'); chord([74, 78, 81], .07, .32, .11, .1); },
      big: () => { this.quiet = 2; hiss(500, 90, 1, .4, .8, 0, 1); tone(90, 38, .9, .5); body(330, .5, .4); const r = [0, 3, 1, 5, 4][this.mood] - (this.mood > 2 ? 7 : 0), l = [-3, 0, 2, 4, 7].map(d => 74 + major(d + r)); chord(l, .09, .75, .11, .12); chord(l.map(m => m - 12), .09, .6, .05, .12, 'sawtooth'); },
      chime: () => chord([86, 90, 93], .05, .45, .07, 0, 'sine'),
      chest: () => { chord([78, 81, 86, 90, 93], .055, .36, .08); for (let i = 0; i < 7; i++) tone(2349 + 294 * (i % 3), 2300, .09, .025, 'square', .1 + i * .045); },
      eagle: () => { for (const [at, f, d] of [[0, 2350, .5], [.42, 2050, .75]]) { tone(f, f * .62, d, .06, 'sawtooth', at, 1); tone(f * 1.01, f * .63, d, .06, 'triangle', at, 1); } },
      gull: () => { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const f = (1500 - i * 90) * J; tone(f, f * .72, .26, .05, 'triangle', i * .33, 1); tone(f * 2.01, f * 1.45, .22, .014, 'sawtooth', i * .33, 1); } },
      cricket: () => { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) tone(4180, 4180, .03, .02, 'sine', i * .42 + j * .045); },
      step: () => { hiss(1500 * J, 500, .055, .3, 1.1); tone(190 * J, 90, .05, .2, 'triangle'); },
      whoosh: () => hiss(400, 1700 * J, .42, .5, 1.2),
      splash: () => { hiss(2600, 420, .85, .28, .5, 0, 1); hiss(900, 260, .5, .26, .7); for (let i = 0; i < 8; i++) tone(700 + Math.random() * 1300, 350, .07, .03, 'sine', .15 + Math.random() * .6); },
      crash: () => { hiss(700, 180, .7, .35, .8, 0, 1); tone(85, 38, .45, .25); body(260, .35, .3); for (let i = 0; i < 5; i++) hiss(1500 * J, 500, .07, .2, 2, .08 + i * .09); },
      boom: () => { hiss(220, 60, .8, .3, .8, 0, 1); tone(76, 32, .7, .4); body(300, .5, .5); hiss(1400, 500, .12, .2, 1); },
      explode: () => { hiss(1200, 90, 1.3, .5, .6, 0, 1, 'lowpass'); hiss(3000, 400, .3, .28, .8, 0, 1); tone(90, 28, 1, .4); body(340, .8, .45); },
      thunder: () => { hiss(2200, 420, .22, .4, .6, 0, 1); hiss(700, 160, 1.6, .32, .5, .05, 1); hiss(260, 45, 2.8, .5, .5, .06, 1, 'lowpass'); tone(58, 28, 2.2, .25, 'sine', .05); body(320, 1.2, .35, .05); },
      giant: () => { growl(98 * J, 55, 1.7, .6, 19); body(240, 1, .3); },
      rumble: () => { hiss(150, 70, 1.5, .45, .8, 0, 1, 'lowpass'); hiss(420, 200, 1.5, .2, .9, 0, 1); body(260, 1.4, .25); },
      horn: () => { for (const k of [1, 1.5, 2]) tone(146.8 * k, 146.8 * k, .95, .1, 'sawtooth', 0, 1); },
      clang: () => { tone(1980 * J, 1800, .35, .15, 'square', 0, 1); tone(2960 * J, 2800, .55, .11, 'triangle', 0, 1); hiss(5200, 2600, .09, .34, 2); },
      thud: () => { hiss(700, 220, .14, .5, .9); tone(130 * J, 55, .16, .3); body(290, .13, .45); },
      // a point that goes in, a spear that flies and one that sticks, a hand on stone
      stab: () => { hiss(900 * J, 260, .09, .55, 1.1); tone(235 * J, 95, .11, .38, 'triangle'); hiss(2600, 1500, .03, .2, 2); },
      whizz: () => { hiss(1500 * J, 3200, .26, .34, 3); tone(620 * J, 980, .24, .035, 'triangle'); },
      knock: () => { hiss(1300, 420, .07, .5, 1.4); tone(310 * J, 175, .13, .42, 'triangle'); tone(470 * J, 300, .09, .2, 'triangle', .012); },
      grip: () => { hiss(1250 * J, 480, .07, .42, 1); tone(250 * J, 150, .06, .2, 'triangle'); },
      pile: () => { for (let i = 0; i < 10; i++) { const f = N(93 + pick([0, 2, 5, 7, 9, 12])) * (.99 + Math.random() * .02); tone(f, f * .98, .14, .075, 'triangle', .02 + i * .045 + Math.random() * .03); } },
      // one voice for each part of the statue, so that a big step can be told apart with closed eyes
      tick: () => { const k = 2 ** (this.rise || 0); tone(1318 * k, 1290 * k, .09, .13, 'triangle', 0, 1); hiss(3600, 1700, .045, .3, 2); tone(210 * J, 150, .06, .16, 'triangle'); },
      chisel: () => { for (let i = 0; i < 5; i++) { tone((2637 + 220 * (i % 2)) * J, 2500, .11, .11, 'triangle', i * .17, 1); hiss(3400, 1800, .04, .22, 2, i * .17); } },
      bell: () => { for (const [k, d, g] of [[1, 2.6, .16], [2.01, 1.9, .1], [2.76, 1.2, .07], [5.4, .5, .04]]) tone(293.7 * k, 293 * k, d, g, 'sine', 0, 1); hiss(2400, 1200, .06, .2, 2); },
      harp: () => chord([74, 78, 81, 85, 86, 90, 93, 98], .055, .7, .07),
      drums: () => { for (const [i, at] of [0, .22, .44, .55, .66].entries()) { body(230 + 25 * (i % 2), .22, .4, at); tone(120, 60, .18, .25, 'sine', at); } },
      choir: () => { for (const m of [62, 69, 74, 78]) for (const q of [-1, 1]) { const o = A.createOscillator(), f = A.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = N(m) * (1 + q * .004); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(950, t + 1.1); o.connect(f); env(f, 0, 2.6, .075, .7).connect(verb); o.start(t); o.stop(t + 2.7); } },
      slash: () => { hiss(3600 * J, 800, .26, .55, 1.5); tone(2100 * J, 900, .14, .08, 'square'); },
      crowd: () => { voices(12, 1.25, .06); hiss(1300, 900, 1.2, .07, .7, .05, 1); },
    })[k]?.(); },

  // ---- music: a lyre all the time, soft strings, a flute for the tune, and a frame drum when it comes to a fight. One song of 32 bars lasts about as long as a run
  bar: 0, beat: 0, next: 0, heat: 0, lead: 78, tick: 0, call: 6,
  update(dt, { run = 0, fight = 0, mood = 0, storm = 0 }) {
    this.mood = mood; if (!A) return; if (!this.on) { if (A.state === 'running' && (this.tick += dt) > 1) { this.tick = 0; this.hush(); } if (this.tick < .1) for (const b of [wind, sea]) b.g.gain.setTargetAtTime(0, A.currentTime, .1); for (const g of [mus, hall]) g.gain.setTargetAtTime(0, A.currentTime, .1); return; }
    if (A.state !== 'running') return; const t = A.currentTime; this.quiet -= dt;
    if ((this.tick += dt) > .25) { this.tick = 0; wind.g.gain.setTargetAtTime(.014 + .03 * storm, t, .8); wind.l.frequency.setTargetAtTime(380 + 200 * Math.sin(t * .23) + 260 * storm, t, .8); sea.g.gain.setTargetAtTime(.03 + .022 * storm, t, 1); for (const g of [mus, hall]) g.gain.setTargetAtTime(this.tune ? (this.quiet > 0 ? .065 : .125) : 0, t, this.quiet > 0 ? .06 : .7); }
    // the bay lives: gulls by day, crickets at dusk
    if ((this.call -= dt) < 0) { this.call = mood === 3 ? 5 + Math.random() * 6 : 11 + Math.random() * 16; if (mood < 3) this.play('gull', .55 + Math.random() * .4); else if (mood === 3) this.play('cricket', .9); }
    this.heat += (Math.max(fight, run > .72 ? .75 : 0) - this.heat) * Math.min(1, dt * (fight > this.heat ? 2.5 : .5));
    if (!this.tune) { this.next = 0; return; } const st = 60 / 92 / 2; if (this.next < t) this.next = t + .08; while (this.next < t + .2) { this.note(this.next, st, mood, run); this.next += st; } },
  note(t, st, mood, run) {
    const b = this.beat++ % 8, bar = (this.beat - 1 >> 3) % 32, part = bar >> 3, k = bar % 8, loop = this.beat - 1 >> 8, // every time the song comes round, tune and broken chords are paired differently
      h = this.heat, S = SONGS[mood], root = S[part > 1 ? 1 : 0][k], calm = part === 3 && h < .3;
    const voice = (type, m, d, g, cut, att, wet, at = t) => { const o = A.createOscillator(), a = A.createGain(), l = A.createBiquadFilter(); o.type = type; o.frequency.value = N(m); l.type = 'lowpass'; l.frequency.value = cut; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + att); a.gain.setValueAtTime(g, at + Math.max(att, d * .6)); a.gain.linearRampToValueAtTime(0, at + d); o.connect(l); l.connect(a); a.connect(mus); if (wet) a.connect(hall); o.start(at); o.stop(at + d + .05); return o; };
    const lyre = (m, g, at = t) => { const q = pluck[m < 57 ? 0 : m < 70 ? 1 : 2], s = A.createBufferSource(), a = A.createGain(); s.buffer = q.b; s.playbackRate.value = N(m) / q.f; a.gain.value = g; s.connect(a); a.connect(mus); a.connect(hall); s.start(at); };
    const drum = (f0, f1, d, g) => { const o = A.createOscillator(), a = A.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a); a.connect(mus); o.start(t); o.stop(t + d + .03); }, tek = (f, d, g) => { const s = A.createBufferSource(), l = A.createBiquadFilter(), a = A.createGain(); s.buffer = noise; l.type = 'bandpass'; l.Q.value = 1.2; l.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(l); l.connect(a); a.connect(mus); s.start(t, Math.random()); s.stop(t + d + .03); };
    const D = 50, at = d => D + major(root + d); // d: steps above the chord's own note
    // lyre: broken chords, another pattern in every part, now and then a note left out
    const P = PICK[(part + mood + loop) % PICK.length][b]; if (P !== null && (b === 0 || Math.random() < (calm ? .72 : .93))) lyre(at(P) + 12, (b % 4 === 0 ? .62 : .42) * (.85 + Math.random() * .25), t + Math.random() * .012); if (b === 0) lyre(at(0), .7);
    // strings: two bars long, slow to come and go
    if (b === 0 && !calm && (part > 0 || h > .2)) for (const d of [0, 2, 4]) voice('triangle', at(d) + 12, st * 9.4, .05 + .02 * h, 900 + 700 * h, st * 2.6, 1);
    // the tune: a flute, resting in the first part
    if (part === 1 || part === 2 || part === 3 && run > .72) { const M = TUNE[(part * 2 + (k >> 2) + mood + loop) % TUNE.length][k % 4]; for (const [q, len, d] of M) if (q === b) { let m = at(d); while (m < this.lead - 6 || m < 71) m += 12; while (m > this.lead + 6 && m - 12 >= 71 || m > 86) m -= 12; this.lead = m; const L = st * len * .96, o = voice('sine', m, L, .15 + .04 * h, 4000, .07, 1), o2 = voice('triangle', m + 12, L, .022, 3200, .09, 1), v = A.createOscillator(), g = A.createGain(); v.frequency.value = 5.1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(N(m) * .007, t + L * .7); v.connect(g); g.connect(o.frequency); g.connect(o2.frequency); v.start(t); v.stop(t + L + .1); } }
    // the drum: a heartbeat on the climb, more of it in a fight
    if (h > .25) { if (b === 0 || b === 3 && h > .6 || b === 6 && h > .8) drum(190, 84, .24, .5 * Math.min(1, h + .2)); if (b === 4 || h > .6 && b % 2 === 0) tek(1500, .08, .3 * h); if (h > .7 && b % 2 === 1) tek(3600, .04, .12); if (b === 0) voice('triangle', at(0) - 0, st * 3, .16 * h, 500, .02, 0); }
  } };
// each time of day has its own chords: steps of the D major scale (0 = D, 1 = Em, 2 = F#m, 3 = G, 4 = A, 5 = Bm). First eight bars, then the answer
const SONGS = [[[0, 3, 0, 4, 5, 3, 1, 4], [3, 0, 1, 4, 3, 5, 4, 0]], [[0, 5, 3, 4, 0, 2, 3, 4], [1, 4, 0, 5, 1, 3, 4, 4]], [[3, 4, 0, 5, 3, 4, 2, 5], [1, 5, 3, 0, 1, 3, 4, 4]], [[5, 3, 0, 4, 5, 1, 3, 2], [3, 4, 5, 5, 1, 3, 4, 5]], [[5, 5, 3, 4, 1, 5, 3, 4], [3, 0, 4, 5, 3, 1, 4, 4]]].map(s => s.map(l => l.map(d => d > 4 ? d - 7 : d)));
const PICK = [[0, 4, 7, 4, 9, 7, 4, 7], [0, 2, 4, 7, 4, 2, 7, 4], [0, 4, 9, null, 7, 4, 2, 4], [0, null, 4, 7, null, 4, 9, null]];
// four bars each: when in the bar, how long, which step above the chord's own note
const TUNE = [[[[0, 3, 4], [3, 1, 3], [4, 4, 2]], [[0, 3, 2], [3, 1, 1], [4, 4, 0]], [[0, 2, 0], [2, 2, 2], [4, 4, 4]], [[0, 6, 2]]], [[[0, 4, 2], [4, 2, 4], [6, 2, 5]], [[0, 6, 4]], [[0, 3, 4], [3, 1, 2], [4, 2, 1], [6, 2, 2]], [[0, 7, 0]]], [[[2, 2, 0], [4, 2, 2], [6, 2, 4]], [[0, 4, 4], [4, 4, 2]], [[2, 2, 2], [4, 2, 4], [6, 2, 5]], [[0, 6, 4]]], [[[0, 1.5, 4], [1.5, 1.5, 3], [3, 5, 2]], [[0, 4, 2], [4, 4, 4]], [[0, 3, 5], [3, 1, 4], [4, 4, 2]], [[0, 7, 0]]]].map(p => p.map(l => l.map(([q, n, d]) => [Math.round(q), n, d])));
