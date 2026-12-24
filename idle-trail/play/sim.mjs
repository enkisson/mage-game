// Balance: node out/sim.mjs [fit]. Tiers should arrive at the times in GOAL (minutes); fit prints the FIRST and THRILL costs that do it.
import * as E from './economy.js';import {basicClip,filmClip} from './routes.js';import {layout} from './land.js';import {Show} from './show.js';
const D={},dur=(t,th)=>D[t+'_'+th]??=new Show(t>=25&&th>=8?filmClip(th,t):basicClip(t,th,layout(t)),layout(t),null).dur+E.WAIT;
const GOAL=[0,0];for(let t=1;t<30;t++)GOAL[t+1]=GOAL[t]+11*1.1243**(t-1)/60; // 11 seconds for the first tier, 5.5 minutes for the last, 42 minutes in all
// a player who buys a thrill first when one is open, then small upgrades
const play=(first,upto=30,smart=true,TH=null)=>{const s={tier:1,thrill:0,lv:0},at=[0,0];let g=0,T=0,longest=0;const cost=(t,l)=>first?first[t]*1.25**(l/E.STEPS[t]):E.stepCost(t,l);
  const pay=c=>{const r=E.perRun(s.tier,s.thrill,s.lv)/dur(s.tier,s.thrill),w=Math.max(0,(c-g)/r);longest=Math.max(longest,w);T+=w;g+=w*r-c};
  while(s.tier<upto){if(E.canThrill(s)&&(smart||s.tier===24)){pay(TH?TH[s.thrill]:E.thrillCost(s.thrill));s.thrill++;continue}pay(cost(s.tier,s.lv));if(++s.lv>=E.STEPS[s.tier]){s.lv=0;s.tier++;at[s.tier]=T/60}}return{at,longest,T}};
if(process.argv[2]==='fit'){const F=[0],TH=[];for(let t=1;t<30;t++){const k=E.NEED.indexOf(t);if(k>=0){const r=E.perRun(t,k)/dur(t,k);TH[k]=Number((r*(GOAL[t+1]-GOAL[t])*60*.36).toPrecision(2))}
  let a=1,b=1e13;for(let i=0;i<60;i++){const m=Math.sqrt(a*b);F[t]=m;play(F,t+1,true,TH).at[t+1]>GOAL[t+1]?b=m:a=m}F[t]=Number(a.toPrecision(2))}console.log(JSON.stringify({F,TH}))}
else for(const smart of[true,false]){const r=play(null,30,smart);console.log(smart?'thrills first':'thrills only when forced','| minutes at tier',[2,3,5,8,10,15,20,25,28,29,30].map(t=>t+':'+r.at[t].toFixed(1)).join(' '),'| longest wait for one thing',r.longest.toFixed(0)+'s')}
if(process.argv[2]!=='fit'){console.log('upgrades',E.STEPS.slice(1).join(' '),'total',E.STEPS.reduce((a,b)=>a+b));for(const[t,h]of[[1,0],[5,3],[10,4],[20,8],[25,8],[29,8],[30,9]])console.log('tier',t,'per run',E.fmt(E.perRun(t,h)),'first cost',t<30?E.fmt(E.stepCost(t,0)):'-','last',t<30?E.fmt(E.stepCost(t,E.STEPS[t]-1)):'-')}
