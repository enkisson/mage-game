// Every tier with every allowed set of thrills: positions stay valid, moments match the gold rules, nobody jumps through space.
import * as E from './economy.js';import {basicClip,filmClip} from './routes.js';import {layout} from './land.js';import {compile} from '../src/film.js';import {Show} from './show.js';import {Vector3 as V3} from 'three';
let n=0,bad=0;const say=m=>{bad++;if(bad<25)console.log(m)};
for(let t=1;t<=30;t++){const Y=layout(t);for(let h=0;h<=9;h++){if(t>=25&&h<8||h&&E.NEED[h-1]>t)continue;n++;const c=t>=25?filmClip(h,t):basicClip(t,h,Y),s=new Show(c,Y),ch=s.ch,id=`tier ${t} thrills ${h}`;
  if(s.n!==E.moments(t,h))say(`${id}: ${s.n} moments, gold rules say ${E.moments(t,h)}`);
  if(!(s.dur>1.5&&s.dur<60))say(`${id}: lasts ${s.dur}`);
  let p=null,z=null;for(let q=0;q<ch.T;q+=.02){const v=ch.pos(q),g=ch.at(q);if(!Number.isFinite(v.x+v.y+v.z)){say(`${id}: invalid position at ${q.toFixed(2)} (${g.name||g.a})`);break}if(p&&z===g.zone&&!c.full&&t<25&&v.distanceTo(p)>1.3)say(`${id}: jumps ${v.distanceTo(p).toFixed(1)} at ${q.toFixed(2)} (${g.name||g.a})`);p=v;z=g.zone}
  const e=ch.pos(ch.T-.001);if(Math.abs(e.z-Y.z1/Y.s)>1.2)say(`${id}: ends at z ${e.z.toFixed(1)}, trail starts at ${(Y.z1/Y.s).toFixed(1)}`)}}
// saves and offline gold
const near=(a,b,m)=>a===b||say(`${m}: ${a} not ${b}`);near(E.offline({rate:100},30),0,'under a minute');near(E.offline({rate:100},3600),36000,'one hour');near(E.offline({rate:100},1e6),72000,'capped at 2 hours');
near(E.STEPS[1],10,'upgrades to leave tier 1');near(E.STEPS[29],500,'upgrades to leave tier 29');
let c0=0,g0=0;for(let t=1;t<30;t++){if(E.STEPS[t]<=E.STEPS[t-1])say('fewer upgrades at tier '+t);for(let l=0;l<E.STEPS[t];l++){const c=E.stepCost(t,l),g=E.perRun(t,0,l);if(c<c0)say(`cost falls at tier ${t} upgrade ${l}: ${c0} to ${c}`);if(g<g0)say(`gold falls at tier ${t} upgrade ${l}`);if(!(g*1.0001<E.perRun(t,Math.max(1,E.moments(t,9)),l)))say('thrill adds nothing at '+t);c0=c;g0=g}}
{const o=E.upgradeSave({v:1,tier:12,thrill:4,gold:345,rate:7});near(o.gold,3450,'old save gold');near(o.lv,0,'old save level');near(E.upgradeSave(o).gold,3450,'new save untouched')}
// the ride camera: no jumps, never far from the hero's eye line, valid everywhere (no walls or film routes here; robot.cjs ride checks those)
for(const[t,h]of[[1,0],[1,1],[4,2],[7,3],[10,4],[13,5],[16,6],[19,7],[24,8]]){const Y=layout(t),s=new Show(basicClip(t,h,Y),Y);s.flow(null,Y.s);let A=null;for(let q=0;q<s.ch.T;q+=1/60){s.t=q;const P=new V3(),L=new V3(),o=s.camera(P,L),z=s.ch.at(q).zone;if(!Number.isFinite(P.x+P.y+P.z+L.x+L.y+L.z+o.fov)){say(`camera ${t}/${h} invalid at ${q}`);break}const d=L.clone().sub(P).normalize();if(A&&A.z===z&&d.angleTo(A.d)*57.3>5.5)say(`camera ${t}/${h} snaps ${(d.angleTo(A.d)*57.3).toFixed(1)} degrees in a frame at ${q.toFixed(2)}`);A={d,z}}}
console.log(n,'routes checked,',bad,'problems');process.exit(bad?1:0);
