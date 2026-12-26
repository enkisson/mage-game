// Gold rules. Pure functions, so they can be simulated and tested.
// Each world has five paths: the land and four obstacles. An obstacle earns by its own tier and thrills, and the land multiplies what all of them earn.
// How the gold reaches the player is up to the quest (play/main.js), so a longer route never earns less. Prices are set as time: how long a step should take at what the world earns by then.
import {WORLDS,PATHS,thrillsOf,partOf} from './worlds.js';
export {PATHS,partOf};
export const TIERPAY=5; // seconds of gold that every finished tier hands over at once
export const MAX_TIER=30,WAIT=.9; // WAIT: gap between adventurers at one place
// A fully grown first obstacle keeps earning legend levels: 3% more gold each, dearer every time, without end. Every CREST levels calls for a celebration.
export const CREST=25,HONOR=['A floating crown','A guardian dragon','A ring of lanterns','A golden champion','A golden dragon','Northern lights','A golden wizard','A circle of stars'];
// Grandeur: small upgrades fill the bar, a full bar builds the next tier. 10 of them to leave tier 1, slowly rising to 150 to leave tier 29.
export const STEPS=[0,...Array.from({length:29},(_,i)=>{const n=10*15**(i/28);return n<60?Math.round(n):Math.round(n/5)*5})];
export const stepsOf=t=>STEPS[t]||0;
const nice=n=>{const k=10**Math.max(0,Math.floor(Math.log10(n))-2);return Math.round(n/k)*k};
const JUMP=[[5,1.3],[10,1.35],[15,1.35],[20,1.4],[25,1.5],[30,1.6]],jump=t=>JUMP.reduce((k,[a,b])=>t>=a?k*b:k,1);
// how the growth of a world is split between its obstacles and its land, and how much all the thrills of one obstacle together add to it
const OB=.72,LA=.28,ALL=5.2;
const own=(w,id)=>id==='land'||id===WORLDS[w].mark?1:WORLDS[w].spots[id].at; // the world's own progress (1 to 30) when a path begins
const pace=(w,id)=>(30-own(w,id))/29,when=(w,id,t)=>own(w,id)+(t-1)*pace(w,id); // how far the world is when a path stands at tier t
export const thrillK=(w,id)=>ALL**(1/thrillsOf(w,id).length);
const part=(w,id,t,l,n)=>{if(!t)return 0;const x=t-1+(STEPS[t]?l/STEPS[t]:0);return id==='land'?(1.24**x*jump(t))**LA:(id===WORLDS[w].mark?1:.8)*(1.24**(own(w,id)-1+x*pace(w,id))*jump(t))**OB*(t===MAX_TIER?1.03**l:1)*thrillK(w,id)**n};
// what a world earns when everything in it has grown evenly up to e
const even=(w,e)=>{let n=0;for(const id of PATHS[w]){if(id==='land'||e<own(w,id))continue;const t=1+(e-own(w,id))/pace(w,id),k=Math.min(30,Math.floor(t+1e-9));n+=part(w,id,k,(t-k)*(STEPS[k]||0),thrillsOf(w,id).filter(q=>q.at<=k&&q.at<30).length)}const k=Math.floor(e);return n*part(w,'land',k,(e-k)*(STEPS[k]||0),0)};
const crowd=(w,e)=>PATHS[w].reduce((n,id)=>id==='land'?n:n+Math.max(0,Math.min(1,(e-own(w,id)+(own(w,id)===1?9:0))/4)),0); // how many obstacles share the gold by then
const SEC=t=>(8+10*t+1.15*t*t)*(.6+.4*Math.min(1,t/12)),LONG=[1.3,2.5,3.1],AT=20;
export const PAY=[4,0,0];for(const w of[1,2])PAY[w]=PAY[w-1]*even(w-1,AT)*.8/even(w,1);
const ref=(w,e)=>PAY[w]*even(w,e)*SEC(e)*LONG[w];
// one path: what it adds, and what its next step costs
export const stepCost=(w,id,t,l)=>{if(t>=MAX_TIER)return nice(PAY[w]*even(w,29)*14*LONG[w]*1.06**l);const e=when(w,id,t),k=l/STEPS[t];return nice(Math.max(4,ref(w,e)*pace(w,id)*(id==='land'?.27:.8/crowd(w,e))/STEPS[t]*(.82+.36*k)*(1-.24*Math.max(0,1-Math.abs(t+k-7.5)/4))*(own(w,id)>1?.3+.7*Math.min(1,(t-1+k)/7):1)))};
export const thrillCost=(w,id,n)=>{const at=thrillsOf(w,id)[n].at,e=when(w,id,Math.min(at,29));return nice(Math.max(9,ref(w,e)/crowd(w,e)*(thrillK(w,id)-1)*(id===WORLDS[w].mark?1.5:.8)*(e===1?.6:1)))};
export const openCost=(w,id)=>nice(ref(w,own(w,id))*.55);
export const openAt=(w,id)=>WORLDS[w].spots[id]?.at||0,canOpen=(o,w,id)=>!!WORLDS[w].spots[id]&&!o.p[id].tier&&o.tier>=openAt(w,id);
export const rateOf=(w,o)=>{if(!o.tier)return 0;let n=0;for(const id of PATHS[w])if(id!=='land'){const q=partOf(o,w,id);n+=part(w,id,q.tier,q.lv,q.thrill)}return PAY[w]*n*part(w,'land',o.p.land.tier,o.p.land.lv,0)};
// the same with one path changed: what a purchase brings
export const withPart=(w,o,id,d)=>id===WORLDS[w].mark?{...o,...d}:{...o,p:{...o.p,[id]:{...o.p[id],...d}}};
export const rateWith=(w,o,id,d)=>rateOf(w,withPart(w,o,id,d));
export const obstacleRate=(w,o,id)=>{const q=partOf(o,w,id);return PAY[w]*part(w,id,q.tier,q.lv,q.thrill)*part(w,'land',o.p.land.tier,o.p.land.lv,0)};
// The next world opens for gold once the five paths of this one have reached so many tiers together. The one left behind keeps earning a quarter, and all gold is worth half as much again for good.
export const tiers=(o,w)=>PATHS[w].reduce((n,id)=>n+partOf(o,w,id).tier,0);
export const OPEN=[null,...[1,2].map(w=>({tiers:85,cost:nice(PAY[w-1]*even(w-1,AT)*300)}))],KEEP=.25,BONUS=.5,GREAT=.25,SLAIN=.5;
export const mayOpen=(s,i)=>i>0&&tiers(s.o[i-1],i-1)>=OPEN[i].tiers;
// A land that is finished pays everywhere: its great rebuild at tier 25 and the fall of its last boss each raise all gold for good, so an old land is worth coming back to.
export const top=s=>s.o[2].tier?2:s.o[1].tier?1:0,crown=s=>1+BONUS*top(s)+s.o.reduce((n,o,w)=>n+(o.tier>=25?GREAT:0)+(o.thrill>=WORLDS[w].thrills.length?SLAIN:0),0);
// gold per second of every world together, before bonuses. share: how much of a world's gold counts
export const share=(s,w)=>w===top(s)?1:KEEP,income=s=>s.o.reduce((n,o,w)=>n+(o.tier?rateOf(w,o)*share(s,w):0),0);
export const MAX_THRILL=(w,id=WORLDS[w].mark)=>thrillsOf(w,id).length;
// tier 25 of the first obstacle is the great rebuild: it wants every thrill but the last boss
export const canGrade=(o,w,id)=>{const q=partOf(o,w,id);return q.tier>0&&(id!==WORLDS[w].mark?q.tier<MAX_TIER:!(q.tier===24&&q.thrill<MAX_THRILL(w)-1&&q.lv>=STEPS[24]-1))},canThrill=(o,w,id)=>{const q=partOf(o,w,id),T=thrillsOf(w,id);return q.tier>0&&q.thrill<T.length&&q.tier>=T[q.thrill].at};
// everything that could be bought in a world right now: [kind, path, price, gold a second it adds]
export const offers=(s,w=s.w)=>{const o=s.o[w],r=rateOf(w,o),L=[];for(const id of PATHS[w]){const q=partOf(o,w,id);if(canOpen(o,w,id)){L.push(['open',id,openCost(w,id),rateWith(w,o,id,{tier:1,lv:0,thrill:0})-r]);continue}if(canThrill(o,w,id))L.push(['thrill',id,thrillCost(w,id,q.thrill),rateWith(w,o,id,{thrill:q.thrill+1})-r]);if(canGrade(o,w,id))L.push(['grade',id,stepCost(w,id,q.tier,q.lv),q.tier<MAX_TIER?(rateWith(w,o,id,{tier:q.tier+1,lv:0})-rateWith(w,o,id,{lv:0}))/STEPS[q.tier]:rateWith(w,o,id,{lv:q.lv+1})-r])}return L};
export const freshWorld=(w,on)=>({tier:on?1:0,lv:0,thrill:0,p:Object.fromEntries(PATHS[w].filter(id=>id!==WORLDS[w].mark).map(id=>[id,{tier:id==='land'?1:0,lv:0,thrill:0}]))});
// Before every obstacle had a path of its own, a world had one tier for everything and one row of thrills. Those worlds keep all they had.
const OLD=[[['gorge',1],['mill',1],['gorge',1],['gorge',1],['tower',1],['gorge',1],['mine',1],['gorge',1],['mill'],['gorge',1],['tower'],['gorge',1],['mine'],['gorge',1],['gorge',1]],[['hold',1],['bones',1],['hold',1],['hold',1],['lava',1],['hold',1],['wargs',1],['hold',1],['bones'],['hold',1],['lava'],['hold',1],['wargs'],['hold',1],['hold',1]],[['tree',1],['caps',1],['tree',1],['tree',1],['moon',1],['tree',1],['webs',1],['tree',1],['caps'],['tree',1],['moon'],['tree',1],['webs'],['tree',1],['tree',1]]];
export const upgradeSave=o=>{if(o&&o.v===5&&Array.isArray(o.o)&&o.o.length===3&&o.o.every(q=>q&&Number.isInteger(q.tier)&&q.tier>=0&&q.tier<=MAX_TIER)){const O=o.o.map((q,w)=>{const n=freshWorld(w,false);if(!q.tier)return n;const h=Math.max(0,Math.min(15,q.thrill|0));Object.assign(n,{tier:q.tier,lv:q.tier===MAX_TIER?Math.max(0,q.lv|0):0,pk:q.pk});n.p.land.tier=q.tier;OLD[w].slice(0,h).forEach(([id,k])=>{if(id===WORLDS[w].mark)n.thrill++;else if(k)n.p[id]={tier:Math.min(30,Math.max(1,Math.round(1+(q.tier-own(w,id))/pace(w,id)))),lv:0,thrill:0}});for(const id in n.p)if(id!=='land'&&n.p[id].tier)n.p[id].thrill=thrillsOf(w,id).filter(t=>t.at<=n.p[id].tier).length;return n});return{...o,v:6,o:O,goal:null,wait:[]}}return o&&o.v===6?o:null};
const SUM=STEPS.reduce((a,n,i)=>(a.push((a[i-1]||0)+n),a),[]);
export const progress=s=>s.o.reduce((a,o,w)=>a+(o.tier?1+PATHS[w].reduce((n,id)=>{const q=partOf(o,w,id);return n+(q.tier?SUM[q.tier-1]+q.lv+1+(q.thrill||0)*50:0)},0):0),0); // only ever goes up
const fine=(q,w,id,lo)=>!!q&&Number.isInteger(q.tier)&&q.tier>=lo&&q.tier<=MAX_TIER&&q.lv>=0&&(q.tier===MAX_TIER?q.lv<1e4:q.lv<=stepsOf(q.tier))&&(q.thrill||0)>=0&&(q.thrill||0)<=thrillsOf(w,id).length;
export const good=s=>!!s&&Number.isFinite(s.gold)&&Array.isArray(s.o)&&s.o.length===3&&[0,1,2].includes(s.w)&&s.o[s.w]?.tier>0&&(!s.o[2]?.tier||s.o[1]?.tier>0)&&s.o.every((o,w)=>!!o&&!!o.p&&PATHS[w].every(id=>fine(partOf(o,w,id),w,id,id==='land'||!w&&id===WORLDS[0].mark?1:0)));
export const OFF_CAP=10*3600,OFF_RATE=.2,OFF_LATE=.08; // away: a fifth of the usual gold for two hours, then less, so a whole night still counts
export const offline=(s,sec)=>sec<60||!s.rate?0:Math.floor(s.rate*(Math.min(sec,7200)*OFF_RATE+Math.max(0,Math.min(sec,OFF_CAP)-7200)*OFF_LATE));
const U=['','K','M','B','T','Qa','Qi','Sx'];
export function fmt(n){n=Math.floor(n);if(n<1e4)return n.toLocaleString('en-US');let i=0;while(n>=1e3&&i<U.length-1){n/=1e3;i++}return(n<10?Math.floor(n*100)/100:n<100?Math.floor(n*10)/10:Math.floor(n))+U[i]}
