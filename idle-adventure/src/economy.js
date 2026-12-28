// Coins and prices, without any drawing, so that tests can play weeks in a moment.
import { TIERS, LAST } from './tiers.js';
export const AWAY = 8 * 3600; // the hero keeps earning for up to 8 hours alone
// small upgrades per tier: 10 at first, growing to 35. From tier 11 on there are few and big ones, so that each of them shows
export const steps = tier => tier < 2 ? 10 : tier > 10 ? 35 : 5 * Math.round((10 + 90 * ((tier - 1) / (LAST - 2)) ** 1.15) / 5);
const WAS = tier => 5 * Math.round((10 + 90 * ((tier - 1) / (LAST - 2)) ** 1.15) / 5); // steps in older games
// how many minutes of earning a whole tier costs
const MIN = [.7, 1.5, 3, 6, 13, 22, 32, 44, 56, 70, 95, 120, 150, 180, 205, 225, 240, 259, 278, 296, 293, 311, 328, 325, 342, 358, 374, 370, 386];
export const index = (tier, n) => tier * 1000 + n;
const UP = 1.589; // each tier earns this much more than the one before, in even small steps
export const rate = (tier, n) => 60 * UP ** (tier - 1 + n / steps(tier)); // drachmas per minute
const nice = x => { if (x < 20) return Math.max(1, Math.round(x)); const p = 10 ** (Math.floor(Math.log10(x)) - 2); return Math.round(x / p) * p; };
export const price = (tier, n) => tier >= LAST ? Infinity : nice(rate(tier, n) * MIN[tier - 1] * .96 / steps(tier));
// what the next part of the way costs together, counted in tiers
export const ahead = (s, far) => { let sum = 0, t = s.tier, n = s.n; for (; far > 0 && t < LAST;) { sum += price(t, n); far -= 1 / steps(t); if (++n === steps(t)) { n = 0; t++; } } return sum || Infinity; };
export const FAST = 100; // what the test mode earns, times
export const fresh = (fast = false) => ({ v: 2, late: 2, tier: 1, n: 0, coins: 7, runs: 0, at: 0, fast, sound: true, tilt: .6, extra: 0, rest: null });
export const buy = s => { const c = price(s.tier, s.n); if (s.coins < c) return null; s.coins -= c; if (s.n < steps(s.tier) - 1) { s.n++; return 'piece'; } s.tier++; s.n = 0; return 'tier'; };
export const away = (s, seconds) => Math.floor(rate(s.tier, s.n) / 60 * Math.min(AWAY, Math.max(0, seconds)) * (s.fast ? FAST : 1));
// Coming back pays a part of it at once. The rest comes with the next runs, so a visit goes on having something to buy
export const PILE = .2, HAUL = .25;
// never so much at once that the steps blur together: the pile pays a good tier at most, a run half of one more (the test mode is in a hurry)
export const pile = (s, all) => s.tier >= LAST ? all : Math.ceil(Math.min(all * PILE, s.fast ? Infinity : ahead(s, 1.2)));
// what the next run brings of it: most of it soon, and small remains all at once
export const haul = s => Math.min(s.extra > rate(s.tier, s.n) * (s.fast ? FAST : 1) * 3 ? s.extra * HAUL : s.extra, s.fast ? Infinity : ahead(s, .4));
// The real game and the test game (100 times the drachmas) each keep their own progress: one is played, the other waits in `rest`
export const part = (s, fast) => s.fast === fast ? s : s.rest;
export const parked = (s, now) => ({ ...s, coins: Math.floor(s.coins), at: now, rest: null });
// changes from one to the other. The first test game starts where the real one is
export const swap = (s, now) => ({ ...(s.rest || (s.fast ? { ...fresh(false), born: now } : { ...s, fast: true, at: now, born: now })), sound: s.sound, tilt: s.tilt, rest: parked(s, now) });
// a save from anywhere is only taken if it makes sense
export function mend(o, inner) { if (!o || typeof o !== 'object') return null; if (o.v === 1 && Number.isInteger(o.tier) && o.tier >= 1 && o.tier <= LAST && Number.isInteger(o.n) && o.n >= 0 && o.n < 5) o = { ...o, v: 2, late: 2, n: Math.round(o.n / 5 * steps(o.tier)) }; /* a game from when a tier had five purchases */ if (o.v === 2 && Number.isInteger(o.tier) && o.tier > 10 && o.tier <= LAST && Number.isInteger(o.n) && o.n >= 0) o = { ...o, late: 2, n: Math.min(steps(o.tier) - 1, o.late > (o.tier > 20 ? 0 : 1) || o.tier === LAST ? o.n : Math.floor(o.n / WAS(o.tier) * steps(o.tier))) }; /* a game from when the later tiers had more and smaller steps: those above 20 changed first (late 1), then those from 11 on (late 2) */ if (o.v !== 2) return null; const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b; if (!int(o.tier, 1, LAST) || !int(o.n, 0, steps(o.tier) - 1) || !Number.isFinite(o.coins) || o.coins < 0) return null; const fast = o.fast === true, rest = inner ? null : mend(o.rest, true); return { ...fresh(), ...o, rest: rest && rest.fast !== fast ? rest : null, runs: int(o.runs, 0, 1e9) ? o.runs : 0, extra: Number.isFinite(o.extra) && o.extra > 0 ? o.extra : 0, at: Number.isFinite(o.at) ? o.at : 0, fast, sound: o.sound !== false, tilt: o.tilt >= 0 && o.tilt <= 1 && o.tilt !== .5 ? o.tilt : .6 }; }
export const further = (a, b) => index(a.tier, a.n) - index(b.tier, b.n) || a.coins - b.coins;
const U = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'];
export const fmt = x => { x = Math.floor(x); if (x < 10000) return x.toLocaleString('en-US'); let i = 0; while (x >= 1000 && i < U.length - 1) { x /= 1000; i++; } const d = x < 10 ? 2 : x < 100 ? 1 : 0; return (Math.floor(x * 10 ** d + 1e-6) / 10 ** d).toFixed(d) + U[i]; }; // always down: a purse that reads 1.7M can pay 1.7M
export const short = x => fmt(x).replace(/\.0+(?=\D)|(\.\d*?[1-9])0+(?=\D)/, '$1'); // 36K for a price; the purse keeps its places, so that it does not jump about
export const wait = s => s < 100 ? Math.max(1, Math.ceil(s)) + ' s' : s < 5400 ? Math.ceil(s / 60) + ' min' : (s / 3600).toFixed(1).replace('.0', '') + ' h';
if (TIERS.length !== MIN.length + 1) throw new Error('every tier needs a length');
