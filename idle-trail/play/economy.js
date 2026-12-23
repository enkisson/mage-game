// Gold rules. Pure functions, so they can be simulated and tested.
export const MAX_TIER=30,MAX_THRILL=9,NEED=[1,3,5,8,11,14,17,20,30],WAIT=.9; // NEED: tier each thrill opens at; WAIT: gap between adventurers
export const base=t=>4*1.3**(t-1)*(t>=10?1.5:1)*(t>=20?1.5:1)*(t>=25?1.4:1);
export const cross=t=>Math.round(base(t)),chestGold=t=>Math.round(base(t)*3),moment=(t,i)=>Math.round(base(t)*2*(i+1)); // i: position in the chain, from 0
export const moments=(t,th)=>{const n=NEED.slice(0,th).filter(a=>a<=t).length;return t>=25&&n>=8?(n>=9?12:11):n};
export const perRun=(t,th)=>{let g=cross(t)+chestGold(t);for(let i=0;i<moments(t,th);i++)g+=moment(t,i);return g};
const GRADE=[0,35,51,120,170,360,520,750,1200,1800,3800,6700,9700,14000,25000,36000,52000,100000,150000,220000,570000,830000,1200000,1700000,2500000,5700000,8300000,12000000,17000000,25000000]; // cost to leave each tier, set so waits grow from seconds to minutes
export const gradeCost=t=>GRADE[t];
export const thrillCost=th=>[26,94,270,1400,6900,26000,94000,490000,46000000][th]; // cost of the next thrill when you own th
export const canGrade=s=>s.tier<MAX_TIER&&!(s.tier===24&&s.thrill<8),canThrill=s=>s.thrill<MAX_THRILL&&s.tier>=NEED[s.thrill];
export const OFF_CAP=2*3600,OFF_RATE=.1;
export const offline=(s,sec)=>sec<60||!s.rate?0:Math.floor(Math.min(sec,OFF_CAP)*s.rate*OFF_RATE);
const U=['','K','M','B','T'];
export function fmt(n){n=Math.floor(n);if(n<1e4)return n.toLocaleString('en-US');let i=0;while(n>=1e3&&i<4){n/=1e3;i++}return(n<10?Math.floor(n*100)/100:n<100?Math.floor(n*10)/10:Math.floor(n))+U[i]}
