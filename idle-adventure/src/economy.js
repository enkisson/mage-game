// Coins and prices, without any drawing, so that tests can play weeks in a moment.
import { TIERS, LAST } from './tiers.js';
export const STEPS = 5, AWAY = 8 * 3600; // purchases per tier; the hero keeps earning for up to 8 hours alone
// how many minutes of earning a whole tier costs
const MIN = [.7, 1.5, 3, 5, 8, 13, 20, 32, 48, 70, 95, 120, 150, 180, 205, 225, 240, 250, 260, 270, 280, 290, 300, 305, 310, 315, 320, 325, 330];
export const index = (tier, n) => (tier - 1) * STEPS + n;
export const rate = (tier, n) => 60 * 1.097 ** index(tier, n); // coins per minute
const nice = x => { if (x < 20) return Math.max(1, Math.round(x)); const p = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
export const price = (tier, n) => tier >= LAST ? Infinity : nice(rate(tier, n) * MIN[tier - 1] * (n < STEPS - 1 ? .125 : .5));
export const fresh = () => ({ v: 1, tier: 1, n: 0, coins: 6, runs: 0, at: 0, fast: true, sound: true, tilt: .5 });
export const buy = s => { const c = price(s.tier, s.n); if (s.coins < c) return null; s.coins -= c; if (s.n < STEPS - 1) { s.n++; return 'piece'; } s.tier++; s.n = 0; return 'tier'; };
export const away = (s, seconds) => Math.floor(rate(s.tier, s.n) / 60 * Math.min(AWAY, Math.max(0, seconds)) * (s.fast ? 100 : 1));
// a save from anywhere is only taken if it makes sense
export function mend(o) { if (!o || typeof o !== 'object' || o.v !== 1) return null; const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b; if (!int(o.tier, 1, LAST) || !int(o.n, 0, STEPS - 1) || !Number.isFinite(o.coins) || o.coins < 0) return null; return { ...fresh(), ...o, runs: int(o.runs, 0, 1e9) ? o.runs : 0, at: Number.isFinite(o.at) ? o.at : 0, fast: o.fast !== false, sound: o.sound !== false, tilt: o.tilt >= 0 && o.tilt <= 1 ? o.tilt : .5 }; }
export const further = (a, b) => index(a.tier, a.n) - index(b.tier, b.n) || a.coins - b.coins;
const U = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'];
export const fmt = x => { x = Math.floor(x); if (x < 10000) return x.toLocaleString('en-US'); let i = 0; while (x >= 999.5 && i < U.length - 1) { x /= 1000; i++; } return (x < 9.995 ? x.toFixed(2) : x < 99.95 ? x.toFixed(1) : Math.round(x)) + U[i]; };
export const wait = s => s < 60 ? Math.max(1, Math.ceil(s)) + ' s' : s < 5400 ? Math.ceil(s / 60) + ' min' : (s / 3600).toFixed(1) + ' h';
if (TIERS.length !== MIN.length + 1) throw new Error('every tier needs a length');
