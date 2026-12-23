import * as E from './economy.js';import {basicClip,filmClip} from './routes.js';import {layout} from './land.js';import {compile} from '../src/film.js';import {gt} from '../src/clips.js';
const D={};const dur=(t,th)=>D[t+'_'+th]??=t>=25&&th>=8?compile(filmClip(th,t)).T:compile(basicClip(t,th,layout(t))).T;
for(const[t,h]of[[1,0],[1,1],[3,2],[5,3],[8,4],[11,5],[14,6],[17,7],[20,8],[25,8],[30,9]]){const c=t>=25?filmClip(h,t):basicClip(t,h,layout(t)),ch=compile(c),ids=ch.segs.filter(s=>s.name);console.log('t',t,'th',h,'secs',ch.T.toFixed(1),'moments',ids.length,E.moments(t,h),'per run',E.fmt(E.perRun(t,h)),'per sec',E.fmt(E.perRun(t,h)/(ch.T+E.WAIT)))}
// a player who always buys the cheaper upgrade as soon as it is affordable
let s={tier:1,thrill:0},g=0,T=0,log=[];while((s.tier<30||s.thrill<9)&&T<4e5){const r=E.perRun(s.tier,s.thrill)/(dur(s.tier,s.thrill)+E.WAIT),a=E.canGrade(s)?E.gradeCost(s.tier):1e99,b=E.canThrill(s)?E.thrillCost(s.thrill):1e99,c=Math.min(a,b);const w=Math.max(0,(c-g)/r);T+=w;g+=w*r-c;if(b<=a)s.thrill++;else s.tier++;log.push(`${b<=a?'th'+s.thrill:'t'+s.tier}@${(T/60).toFixed(1)}m(+${w|0}s)`)}
console.log(log.join(' '));
