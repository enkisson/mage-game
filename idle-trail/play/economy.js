// Gold rules. Pure functions, so they can be simulated and tested.
export const MAX_TIER=30,MAX_THRILL=9,NEED=[1,3,5,8,11,14,17,20,30],WAIT=.9; // NEED: tier each thrill opens at; WAIT: gap between adventurers
// Grandeur: small upgrades fill the bar, a full bar builds the next tier. 10 of them to leave tier 1, slowly rising to 500 to leave tier 29.
export const STEPS=[0,...Array.from({length:29},(_,i)=>{const n=10*50**(i/28);return n<30?Math.round(n):n<100?Math.round(n/5)*5:Math.round(n/10)*10})];
export const stepsOf=t=>STEPS[t]||0;
// Gold a tier starts with. Small upgrades climb 1.3x across a tier; the jumps at 5, 10, 15, 20 and 25 arrive with the new building and make up for its longer route.
export const base=(t,l=0)=>40*1.3**(t-1+(STEPS[t]?l/STEPS[t]:0))*(t>=5?1.25:1)*(t>=10?1.5:1)*(t>=15?1.12:1)*(t>=20?1.5:1)*(t>=25?1.4:1);
export const cross=(t,l)=>Math.round(base(t,l)),chestGold=(t,l)=>Math.round(base(t,l)*3),moment=(t,i,l)=>Math.round(base(t,l)*2*(i+1)*(i===11?3:1)); // i: position in the chain, from 0; the final strike pays triple
export const moments=(t,th)=>{const n=NEED.slice(0,th).filter(a=>a<=t).length;return t>=25&&n>=8?(n>=9?12:11):n};
export const perRun=(t,th,l=0)=>{let g=cross(t,l)+chestGold(t,l);for(let i=0;i<moments(t,th);i++)g+=moment(t,i,l);return g};
// First upgrade in each tier. Fitted by sim.mjs so tiers arrive when they did with one big upgrade each, then smoothed so prices never drop.
const nice=n=>{const k=10**Math.max(0,Math.floor(Math.log10(n))-2);return Math.round(n/k)*k};
export const FIRST=[0,45,80,120,190,280,440,580,730,1100,1700,2200,3000,4000,5000,7900,10000,13000,19000,27000,40000,72000,92000,120000,155000,270000,350000,470000,600000,770000];
export const stepCost=(t,l)=>nice(FIRST[t]*1.25**(l/STEPS[t]));
export const thrillCost=th=>[170,540,1700,8000,38000,130000,480000,2300000,640000000][th]; // cost of the next thrill when you own th
export const canGrade=s=>s.tier<MAX_TIER&&!(s.tier===24&&s.thrill<8&&s.lv>=STEPS[24]-1),canThrill=s=>s.thrill<MAX_THRILL&&s.tier>=NEED[s.thrill];
// Saves from before the small upgrades: gold numbers are ten times bigger now.
export const upgradeSave=o=>o&&o.v===1?{...o,v:2,lv:0,gold:(o.gold||0)*10,rate:(o.rate||0)*10}:o;
export const OFF_CAP=2*3600,OFF_RATE=.1;
export const offline=(s,sec)=>sec<60||!s.rate?0:Math.floor(Math.min(sec,OFF_CAP)*s.rate*OFF_RATE);
const U=['','K','M','B','T'];
export function fmt(n){n=Math.floor(n);if(n<1e4)return n.toLocaleString('en-US');let i=0;while(n>=1e3&&i<4){n/=1e3;i++}return(n<10?Math.floor(n*100)/100:n<100?Math.floor(n*10)/10:Math.floor(n))+U[i]}
