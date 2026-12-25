// Gold rules. Pure functions, so they can be simulated and tested.
export const MAX_TIER=30,MAX_THRILL=9,NEED=[1,3,5,8,11,14,17,20,30],WAIT=.9; // NEED: tier each thrill opens at; WAIT: gap between adventurers
// A fully grown place keeps earning legend levels: 3% more gold each, dearer every time, without end. Every CREST levels calls for a celebration.
export const CREST=25,HONOR=['A floating crown','A guardian dragon','A ring of lanterns','A golden champion','A golden dragon','Northern lights','A golden wizard','A circle of stars'];
// Grandeur: small upgrades fill the bar, a full bar builds the next tier. 10 of them to leave tier 1, slowly rising to 500 to leave tier 29.
export const STEPS=[0,...Array.from({length:29},(_,i)=>{const n=10*50**(i/28);return n<30?Math.round(n):n<100?Math.round(n/5)*5:Math.round(n/10)*10})];
export const stepsOf=t=>STEPS[t]||0;
const nice=n=>{const k=10**Math.max(0,Math.floor(Math.log10(n))-2);return Math.round(n/k)*k};
// The opening goes fast; from tier 13 every tier is a longer pull than the last, so all three obstacles together take about five hours of play.
const LONG=t=>1.13**Math.max(0,t-13);
// First upgrade in each tier. Fitted by sim.mjs, then smoothed so prices never drop.
export const FIRST=[0,45,80,120,190,280,440,580,730,1100,1700,2200,3000,4000,5000,7900,10000,13000,19000,27000,40000,72000,92000,120000,155000,270000,350000,470000,600000,770000].map((n,t)=>nice(n*LONG(t)));
const THRILL=[170,540,1700,8000,21000,130000,480000,2300000,640000000].map((n,i)=>nice(n*(i<8?LONG(NEED[i]):1.25)));
// One obstacle's rules. pay: how much richer it is than the gorge; price: how much dearer; boss: the same again for the last thrill; jump: [tier, extra gold]; worth: extra for a thrill that takes long; lead: extra at the very start, gone by tier 5; grow: a little extra with every tier, for a route that gets longer with each; film: moments in its route from tier 25, without and with the boss.
const rules=({pay,price,film,jump,boss=1,worth=[],lead=1,grow=1,early=1,open=[],ease=[]})=>{
  const dear=t=>price*early**Math.max(0,(14-t)/13); // early: how much dearer its first tiers are, for a place that opens when gold already pours in
  const first=[0];for(let t=1;t<MAX_TIER;t++)first[t]=Math.max(FIRST[t]*dear(t)*(open[t]||1),first[t-1]*1.25); // a new tier never starts cheaper than the last one ended. open: dearer first tiers, so that every new look of the first place gets its moment

  // Gold a tier starts with. Small upgrades climb 1.3x across a tier; the jumps arrive with a new building and make up for its longer route.
  const base=(t,l=0)=>pay*40*grow**(t-1)*1.3**(t-1+(STEPS[t]?l/STEPS[t]:0))*(t===MAX_TIER?1.03**l:1)*lead**Math.max(0,(5-t-(STEPS[t]?l/STEPS[t]:0))/4)*jump.reduce((k,[a,b])=>t>=a?k*b:k,1),R={price,film,base,
    cross:(t,l)=>Math.round(base(t,l)),chestGold:(t,l)=>Math.round(base(t,l)*3),moment:(t,i,l)=>Math.round(base(t,l)*2*(i+1)*(worth[i]||1)*(i===film[1]-1?3:1)), // i: position in the chain, from 0; the final strike pays triple
    moments:(t,th)=>{const n=NEED.slice(0,th).filter(a=>a<=t).length;return t>=25&&n>=8?film[n-8]:n},
    perRun:(t,th,l=0)=>{let g=R.cross(t,l)+R.chestGold(t,l);for(let i=0;i<R.moments(t,th);i++)g+=R.moment(t,i,l);return g},
    stepCost:(t,l)=>t===MAX_TIER?nice(FIRST[29]*price*1.6*1.06**l):nice(first[t]*1.25**(l/STEPS[t])),thrillCost:th=>nice(THRILL[th]*dear(NEED[th])*(th===8?boss:1)*(ease[th]||1))};return R}; // thrillCost: the next thrill when you own th
export const SITE=[rules({pay:1.3,price:1,open:[1,1,1.05,1.6,1.8,1.7,1.7,1.7,1.6,1.35,1.12,1.05],film:[11,12],worth:[1,1,1,1.45,1.12,1.32],jump:[[5,1.25],[10,1.5],[15,1.12],[20,1.85],[25,1.4]]}),
  rules({pay:15,price:26,boss:.35,ease:[1,1,1,.6],film:[9,13],lead:1.7,jump:[[5,2],[10,1.3],[14,1.27],[15,1.05],[20,1.4],[25,1.35]]}),
  rules({pay:140,price:350,early:4,boss:.22,film:[10,12],lead:1.7,grow:1.03,worth:[1,1,1.4,1.3,1.35],jump:[[5,1.4],[10,1.3],[15,1.1],[20,1.3],[25,1.35]]})];
export const OPEN=[null,{tier:10,cost:60000},{tier:15,cost:1e7}]; // each obstacle opens once the one before it reaches this tier
export const canGrade=o=>o.tier>0&&!(o.tier===24&&o.thrill<8&&o.lv>=STEPS[24]-1),canThrill=o=>o.tier>0&&o.thrill<MAX_THRILL&&o.tier>=NEED[o.thrill];
// Saves: v1 had one big upgrade a tier and ten times less gold, v2 had only the gorge, v3 had no tree.
export const upgradeSave=o=>{if(!o)return o;if(o.v===1)o={...o,v:2,lv:0,gold:(o.gold||0)*10,rate:(o.rate||0)*10};if(o.v===2){const{tier,lv,thrill,...r}=o;o={...r,v:3,o:[{tier,lv:lv||0,thrill},{tier:0,lv:0,thrill:0}]}}if(o.v===3&&Array.isArray(o.o))o={...o,v:4,o:[...o.o.slice(0,2),{tier:0,lv:0,thrill:0}]};return o};
const SUM=STEPS.reduce((a,n,i)=>(a.push((a[i-1]||0)+n),a),[]);
export const progress=s=>s.o.reduce((a,o)=>a+(o.tier?SUM[o.tier-1]+o.lv+1+o.thrill*50:0),0); // only ever goes up
export const good=s=>!!s&&Number.isFinite(s.gold)&&Array.isArray(s.o)&&s.o.length===3&&(!s.o[2]?.tier||s.o[1]?.tier>0)&&s.o.every((o,i)=>o&&o.tier>=(i?0:1)&&o.tier<=MAX_TIER&&o.lv>=0&&(o.tier===MAX_TIER?o.lv<1e4:o.lv<=stepsOf(o.tier))&&o.thrill>=0&&o.thrill<=MAX_THRILL);
export const OFF_CAP=10*3600,OFF_RATE=.1,OFF_LATE=.04; // away: a tenth of the usual gold for two hours, then less, so a whole night still counts
export const offline=(s,sec)=>sec<60||!s.rate?0:Math.floor(s.rate*(Math.min(sec,7200)*OFF_RATE+Math.max(0,Math.min(sec,OFF_CAP)-7200)*OFF_LATE));
const U=['','K','M','B','T','Qa','Qi','Sx'];
export function fmt(n){n=Math.floor(n);if(n<1e4)return n.toLocaleString('en-US');let i=0;while(n>=1e3&&i<U.length-1){n/=1e3;i++}return(n<10?Math.floor(n*100)/100:n<100?Math.floor(n*10)/10:Math.floor(n))+U[i]}
