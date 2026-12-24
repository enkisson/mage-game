import './style.css';
import { GOALS, Game } from './game';
import { Input } from './input';
import { height } from './world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view'), menu = $('menu'), hint = $('hint'), ret = $('reticle'), go = $<HTMLButtonElement>('go');
const list = $('goals');
for (const g of GOALS) {
  const li = document.createElement('li'); li.id = 'goal-' + g.id;
  const t = document.createElement('span'); t.textContent = g.text; li.append(t);
  if (g.n > 1) { const n = document.createElement('b'); n.textContent = `0 of ${g.n}`; li.append(n); }
  list.append(li);
}
let hintTimer = 0;
const input = new Input(canvas);
const sens = $<HTMLInputElement>('sens');
try { sens.value = localStorage.getItem('elf-sens') ?? '1'; } catch { /* default */ }
const setSens = () => { input.sens = Number(sens.value) || 1; try { localStorage.setItem('elf-sens', sens.value); } catch { /* not kept */ } };
sens.addEventListener('input', setSens); setSens();

try {
  const game = new Game(canvas, input, {
    goal(id, n, done) {
      const li = $('goal-' + id); li.classList.toggle('done', done);
      const b = li.querySelector('b'); if (b) b.textContent = `${n} of ${GOALS.find((g) => g.id === id)!.n}`;
    },
    hint(t) { hint.textContent = t; hint.classList.add('on'); clearTimeout(hintTimer); hintTimer = window.setTimeout(() => hint.classList.remove('on'), 7000); },
    bars(s, f, slow) {
      $('stamina').style.setProperty('--v', String(s)); $('stamina').classList.toggle('on', s < 0.99); $('stamina').classList.toggle('low', s < 0.25);
      $('focus').style.setProperty('--v', String(f)); $('focus').classList.toggle('on', f < 0.99); document.body.classList.toggle('slow', slow);
    },
    reticle(d, on) { ret.style.setProperty('--d', String(1 - d)); ret.classList.toggle('on', on); },
    beat() { ret.classList.remove('hit'); void ret.offsetWidth; ret.classList.add('hit'); },
  });
  Object.assign(window, { game, __h: height });
  const play = () => { menu.hidden = true; document.body.classList.add('playing'); game.playing = true; game.sound.start(); input.hold(); };
  const pause = () => { if (!game.playing) return; game.playing = false; input.release(); go.textContent = 'Carry on'; menu.hidden = false; document.body.classList.remove('playing'); go.focus(); };
  go.addEventListener('click', play);
  input.onPause = pause;
  input.onKey = (c) => { if (c === 'KeyM') game.sound.mute(!game.sound.muted); if (c === 'KeyP') pause(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('resize', () => game.resize());
  new ResizeObserver(() => game.resize()).observe(canvas);
  let last = performance.now();
  const manual = location.hash === '#manual';
  const loop = (t: number) => { game.frame(Math.max(0.001, (t - last) / 1000)); last = t; requestAnimationFrame(loop); };
  if (!manual) requestAnimationFrame(loop);
  go.disabled = false; go.textContent = 'Enter the forest';
} catch (e) {
  go.textContent = 'This browser could not start 3D graphics';
  console.error(e);
}
