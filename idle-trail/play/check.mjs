// Every tier with every allowed set of thrills: positions stay valid, moments match the gold rules, nobody jumps through space.
import * as E from './economy.js';import {basicClip,filmClip} from './routes.js';import {layout} from './land.js';import {compile} from '../src/film.js';import {Show} from './show.js';
let n=0,bad=0;const say=m=>{bad++;if(bad<25)console.log(m)};
for(let t=1;t<=30;t++){const Y=layout(t);for(let h=0;h<=9;h++){if(t>=25&&h<8||h&&E.NEED[h-1]>t)continue;n++;const c=t>=25?filmClip(h,t):basicClip(t,h,Y),s=new Show(c,Y,null),ch=s.ch,id=`tier ${t} thrills ${h}`;
  if(s.n!==E.moments(t,h))say(`${id}: ${s.n} moments, gold rules say ${E.moments(t,h)}`);
  if(!(s.dur>1.5&&s.dur<60))say(`${id}: lasts ${s.dur}`);
  let p=null,z=null;for(let q=0;q<ch.T;q+=.02){const v=ch.pos(q),g=ch.at(q);if(!Number.isFinite(v.x+v.y+v.z)){say(`${id}: invalid position at ${q.toFixed(2)} (${g.name||g.a})`);break}if(p&&z===g.zone&&!c.full&&t<25&&v.distanceTo(p)>1.3)say(`${id}: jumps ${v.distanceTo(p).toFixed(1)} at ${q.toFixed(2)} (${g.name||g.a})`);p=v;z=g.zone}
  const e=ch.pos(ch.T-.001);if(Math.abs(e.z-Y.z1/Y.s)>1.2)say(`${id}: ends at z ${e.z.toFixed(1)}, trail starts at ${(Y.z1/Y.s).toFixed(1)}`)}}
// saves and offline gold
const near=(a,b,m)=>a===b||say(`${m}: ${a} not ${b}`);near(E.offline({rate:100},30),0,'under a minute');near(E.offline({rate:100},3600),36000,'one hour');near(E.offline({rate:100},1e6),72000,'capped at 2 hours');
for(let t=1;t<30;t++)if(E.gradeCost(t)>=E.gradeCost(t+1)&&t<29)say('cost falls at tier '+t);
console.log(n,'routes checked,',bad,'problems');process.exit(bad?1:0);
