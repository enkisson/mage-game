// Gold rules. Pure functions, so they can be simulated and tested.
// Each world has one tier (Grandeur) and one row of thrills. What it earns is a plain function of those: gold per second. How it reaches the player is
// up to the quest (play/main.js), so a longer route never earns less. Prices are set as time: how long a tier should take at what the world earns by then.
import {WORLDS,NEEDS} from './worlds.js';
export const MAX_TIER=30,WAIT=.9; // WAIT: gap between adventurers at one place
// A fully grown world keeps earning legend levels: 3% more gold each, dearer every time, without end. Every CREST levels calls for a celebration.
export const CREST=25,HONOR=['A floating crown','A guardian dragon','A ring of lanterns','A golden champion','A golden dragon','Northern lights','A golden wizard','A circle of stars'];
// Grandeur: small upgrades fill the bar, a full bar builds the next tier. 10 of them to leave tier 1, slowly rising to 500 to leave tier 29.
export const STEPS=[0,...Array.from({length:29},(_,i)=>{const n=10*50**(i/28);return n<30?Math.round(n):n<100?Math.round(n/5)*5:Math.round(n/10)*10})];
export const stepsOf=t=>STEPS[t]||0;
const nice=n=>{const k=10**Math.max(0,Math.floor(Math.log10(n))-2);return Math.round(n/k)*k};
const JUMP=[[5,1.3],[10,1.35],[15,1.35],[20,1.4],[25,1.5],[30,1.6]];
export const OPENS=1.3,THRILL=1.14; // what a new place and any other thrill add to what the world earns
const boost=(w,n)=>WORLDS[w].thrills.slice(0,n).reduce((k,q)=>k*(q.opens?OPENS:THRILL),1);
const raw=(w,t,l,n)=>1.24**(t-1+(STEPS[t]?l/STEPS[t]:0))*(t===MAX_TIER?1.03**l:1)*JUMP.reduce((k,[a,b])=>t>=a?k*b:k,1)*boost(w,n);
const owned=(w,t)=>NEEDS[w].filter(a=>a<=t).length;
// seconds of income the tier after t should take: quick at first, then every tier a longer pull than the last
const SEC=t=>(8+10*t+1.15*t*t)*(.6+.4*Math.min(1,t/12)),LONG=[1,1.75,2.2];
export const PAY=[4,0,0];for(const w of[1,2])PAY[w]=PAY[w-1]*raw(w-1,20,0,owned(w-1,20))*.8;
export const SITE=[0,1,2].map(w=>{const ref=t=>PAY[w]*raw(w,t,STEPS[t]/2,owned(w,t)),R={rate:(t,l,n)=>t?PAY[w]*raw(w,t,l,n):0,
  stepCost:(t,l)=>t===MAX_TIER?nice(ref(29)*14*LONG[w]*1.06**l):nice(Math.max(5,ref(t)*SEC(t)*LONG[w]/STEPS[t]*(.82+.36*l/STEPS[t]))),
  thrillCost:n=>{const t=NEEDS[w][n];return nice(ref(Math.min(t,29))*SEC(t)*LONG[w]*(WORLDS[w].thrills[n].opens?.42:.3)*(t===1?.55:1))}};return R});
// The next world opens for gold once this one stands at tier 20. The one left behind keeps earning a quarter, and all gold is worth half as much again for good.
export const OPEN=[null,...[1,2].map(w=>({tier:20,cost:nice(PAY[w-1]*raw(w-1,20,0,owned(w-1,20))*300)}))],KEEP=.25,BONUS=.5,GREAT=.25,SLAIN=.5;
// A land that is finished pays everywhere: its great rebuild at tier 25 and the fall of its last boss each raise all gold for good, so an old land is worth coming back to.
export const top=s=>s.o[2].tier?2:s.o[1].tier?1:0,crown=s=>1+BONUS*top(s)+s.o.reduce((n,o,w)=>n+(o.tier>=25?GREAT:0)+(o.thrill>=WORLDS[w].thrills.length?SLAIN:0),0);
// gold per second of every world together, before bonuses. share: how much of a world's gold counts
export const share=(s,w)=>w===top(s)?1:KEEP,income=s=>s.o.reduce((n,o,w)=>n+(o.tier?SITE[w].rate(o.tier,o.lv,o.thrill)*share(s,w):0),0);
export const MAX_THRILL=w=>WORLDS[w].thrills.length;
// tier 25 is the great rebuild: it wants every thrill but the last boss
export const canGrade=(o,w=0)=>o.tier>0&&!(o.tier===24&&o.thrill<MAX_THRILL(w)-1&&o.lv>=STEPS[24]-1),canThrill=(o,w=0)=>o.tier>0&&o.thrill<MAX_THRILL(w)&&o.tier>=NEEDS[w][o.thrill];
export const upgradeSave=o=>o&&o.v===5?o:null; // the game before the long quests kept other saves, under another name
const SUM=STEPS.reduce((a,n,i)=>(a.push((a[i-1]||0)+n),a),[]);
export const progress=s=>s.o.reduce((a,o)=>a+(o.tier?SUM[o.tier-1]+o.lv+1+o.thrill*50:0),0); // only ever goes up
export const good=s=>!!s&&Number.isFinite(s.gold)&&Array.isArray(s.o)&&s.o.length===3&&[0,1,2].includes(s.w)&&s.o[s.w]?.tier>0&&(!s.o[2]?.tier||s.o[1]?.tier>0)&&s.o.every((o,i)=>o&&o.tier>=(i?0:1)&&o.tier<=MAX_TIER&&o.lv>=0&&(o.tier===MAX_TIER?o.lv<1e4:o.lv<=stepsOf(o.tier))&&o.thrill>=0&&o.thrill<=MAX_THRILL(i));
export const OFF_CAP=10*3600,OFF_RATE=.2,OFF_LATE=.08; // away: a fifth of the usual gold for two hours, then less, so a whole night still counts
export const offline=(s,sec)=>sec<60||!s.rate?0:Math.floor(s.rate*(Math.min(sec,7200)*OFF_RATE+Math.max(0,Math.min(sec,OFF_CAP)-7200)*OFF_LATE));
const U=['','K','M','B','T','Qa','Qi','Sx'];
export function fmt(n){n=Math.floor(n);if(n<1e4)return n.toLocaleString('en-US');let i=0;while(n>=1e3&&i<U.length-1){n/=1e3;i++}return(n<10?Math.floor(n*100)/100:n<100?Math.floor(n*10)/10:Math.floor(n))+U[i]}
