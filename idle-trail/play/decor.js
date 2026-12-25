// Trail decorations that appear while the Grandeur bar fills, so small upgrades show too. Wood until tier 10, then stone, then gold.
import * as THREE from 'three';
import {V,clamp} from '../src/kit.js';
import {solidGeo} from './actors.js';
const START=[1,10,20],LEN=[9,10,10],MAX=26;
const flower=(B,x,y,z,c)=>{B.cyl(.03,.03,.3,4,'#4f8440',x,y,z);B.ball(.12,c,x,y+.34,z,{d:0,rough:0})};
const ITEMS=[
  [B=>{B.cyl(.09,.13,1.7,6,'#6b4730');B.beam([0,1.55,0],[.5,1.7,0],.07,'#6b4730');B.lantern(.5,1.2,0,1.5);B.cyl(.24,.3,.14,6,'#8a7f74')},
   B=>{B.cyl(.55,.42,.5,8,'#8a5d38');B.cyl(.58,.58,.1,8,'#5e3f29',0,.42,0);B.ball(.48,'#5d9144',0,.55,0,{sq:[1,.5,1]});['#ff8fb4','#ffd34d','#fff3e0','#ff8fb4','#b48cff'].forEach((c,i)=>flower(B,Math.cos(i*1.26)*.3,.62,Math.sin(i*1.26)*.3,c))},
   B=>{B.cyl(.07,.1,2.5,6,'#5e3f29');B.ball(.13,'#e8b84a',0,2.55,0,{d:0,rough:0});for(const f of[0,1]){const a=V(.05,2.4,0),b=V(.05,1.65,0),c=V(1.15,2.05,.12);f?B.tri(a,b,c,'#d8503c'):B.tri(a,c,b,'#d8503c')}B.cyl(.22,.28,.14,6,'#8a7f74')}],
  [B=>{B.box(.8,.3,.8,'#8d9098');B.cyl(.2,.28,1.3,8,'#b1b3b8',0,.3,0);B.box(.62,.12,.62,'#8d9098',0,1.6,0);B.box(.4,.42,.4,'#ffc860',0,1.72,0,{layer:'glow',mul:3});B.cone(.52,.42,4,'#5f6470',0,2.14,0,{ry:.785})},
   B=>{B.box(1.3,.55,1.3,'#a3a4a8');B.box(1.45,.14,1.45,'#c2bfb6',0,.5,0);B.ball(.66,'#4f8440',0,1.05,0,{sq:[1,.95,1]});B.ball(.34,'#6fa24a',.1,1.6,0);for(let i=0;i<7;i++)B.ball(.09,i%2?'#ffffff':'#ff9cc0',Math.cos(i*.9)*.6,1+.3*Math.sin(i*2),Math.sin(i*.9)*.6,{d:0,rough:0})},
   B=>{B.box(.6,.24,.6,'#8d9098');B.cyl(.08,.1,3.1,6,'#4a4e58');B.ball(.15,'#ffcf4d',0,3.16,0,{d:0,rough:0});B.beam([-.55,2.9,.0],[.55,2.9,0],.05,'#4a4e58');B.box(.95,1.5,.06,'#2f58b8',0,1.38,.07);B.box(.95,.14,.08,'#ffcf4d',0,1.34,.07);B.box(.34,.34,.05,'#ffcf4d',0,1.95,.12,{rz:.785})}],
  [B=>{B.cyl(.55,.7,.3,8,'#d9d2c0');B.cyl(.22,.3,1.3,8,'#efe6cc',0,.3,0);B.cyl(.6,.28,.4,8,'#f0b93c',0,1.6,0);B.flame(0,1.95,0,1.1)},
   B=>{B.box(1.3,.45,1.3,'#d9d2c0');B.box(1,.35,1,'#efe6cc',0,.45,0);const g='#f0b93c',d='#d89a24';for(const q of[-1,1])B.box(.22,.55,.24,d,q*.16,.8,0);B.cyl(.24,.32,.75,7,g,0,1.3,0);B.ball(.24,g,0,2.25,0,{d:1});B.cone(.1,.45,5,'#fff0b0',0,2.4,-.03);B.beam([.3,1.9,0],[.62,2.35,.1],.13,g);B.beam([.62,2.2,.1],[.62,3.3,.1],.08,'#fff0b0');B.cyl(.34,.34,.08,8,d,-.42,1.6,.12,{rx:1.57})},
   B=>{B.cyl(.5,.62,.3,8,'#d9d2c0');B.cyl(.1,.13,3.2,7,'#f0b93c');B.ball(.3,'#8fe8ff',0,3.5,0,{layer:'glow',mul:1.9,d:0,rough:0,sq:[.8,1.35,.8]});B.beam([-.65,3,0],[.65,3,0],.07,'#f0b93c');B.box(1.15,1.8,.06,'#a3243b',0,1.15,.08);B.box(1.15,.16,.09,'#ffcf4d',0,1.1,.08);B.box(.42,.42,.06,'#ffcf4d',0,1.9,.13,{rz:.785})}]];
export function makeDecor(scene,mats){const M=ITEMS.map(r=>r.map((f,i)=>{const m=new THREE.InstancedMesh(solidGeo(f,i+3),mats.actor.solid,MAX);m.frustumCulled=false;m.receiveShadow=m.castShadow=true;m.count=0;const c=new THREE.Color(1,1,1);for(let k=0;k<MAX;k++)m.setColorAt(k,c);scene.add(m);return m}));
  let slots=[],have=[],ages=[],gone=[],busy=false;const mt=new THREE.Matrix4(),q=new THREE.Quaternion(),s=V(),up=V(0,1,0);
  const count=(t,lv,steps,n)=>{const r=t>=20?2:t>=10?1:0,p=clamp((t-START[r]+(steps?lv/steps:0))/LEN[r]);return[r,Math.ceil(p*n-1e-6)]};
  const write=()=>{const n=M.map(r=>r.map(()=>0));slots.forEach((o,i)=>{const r=have[i];if(r<0)return;const m=M[r][o.k],a=ages[i],z=o.s*(1-.99*(gone[i]||0))*(a>=1?1:Math.max(.01,1+2.2*(a-1)**3+1.2*(a-1)**2));m.setMatrixAt(n[r][o.k]++,mt.compose(o.p,q.setFromAxisAngle(up,o.ry),s.setScalar(z)))});M.forEach((r,i)=>r.forEach((m,k)=>{m.count=n[i][k];m.instanceMatrix.needsUpdate=true}))};
  return{meshes:M.flat(),get spots(){return slots},
    // spots beside the trail, nearest the bridge first
    place(Y){slots=[];if(!Y.t){have=[];ages=[];return}const lamps=[];if(Y.t>=10)[...Y.inn.getSpacedPoints(60),...Y.out.getSpacedPoints(60)].forEach((p,i)=>{if(i%14===7)for(const a of[-1,1])lamps.push(V(p.x+(Y.pw+1.1)*a,0,p.z))});
      const side=(c,len,from,to,step)=>{let n=0;for(let d=from;step>0?d<to:d>to;d+=step){const u=clamp(d/len),p=c.getPointAt(u),g=c.getTangentAt(u);for(const a of[-1,1]){const x=p.x+g.z*a*(Y.pw+1.55),z=p.z-g.x*a*(Y.pw+1.55);if(Y.seen?.(x,z)||Y.pd(x,z)<Y.pw+1.1||Math.abs(z-Y.zs)<3||z>Y.sh(x)-4.5||Math.hypot(x-Y.cx,z-Y.cz)<(Y.t>=15?12.5:Y.t<5?4:8.4)||Math.abs(z)<Y.s*Y.L+1||lamps.some(l=>Math.hypot(l.x-x,l.z-z)<1.7))continue;const y=Y.h(x,z);if(y<-.12)continue;slots.push({d:Math.abs(d-from),p:V(x,y-.06,z),ry:a>0?.25:-.25,k:(n+(a>0?1:0))%3,s:clamp(Y.u*.7,1.2,1.6)})}n++}};
      side(Y.inn,Y.il,Y.il-.6,0,-2.5);side(Y.out,Y.ol,.8,Y.ol,2.5);slots.sort((a,b)=>a.d-b.d);slots.length=Math.min(slots.length,MAX);have=slots.map(()=>-1);ages=slots.map(()=>1);gone=slots.map(()=>0)},
    // on a ride: whatever stands between the camera and the hero sinks out of the way
    clear(on,c,h,dt){let moved=false;slots.forEach((o,i)=>{let w=0;if(on&&have[i]>=0){const dx=h.x-c.x,dz=h.z-c.z,l=dx*dx+dz*dz||1,u=((o.p.x-c.x)*dx+(o.p.z-c.z)*dz)/l;if(u>-.15&&u<.96&&Math.hypot(c.x+dx*u-o.p.x,c.z+dz*u-o.p.z)<o.s*.95&&c.y+(h.y-c.y)*u<o.p.y+o.s*4)w=1}const g=gone[i]+clamp(w-gone[i],-dt*3,dt*9);if(g!==gone[i]){gone[i]=g;moved=true}});if(moved)write()},
    // returns the spots that just changed
    set(t,lv,steps,quiet){const[r,n]=count(t,lv,steps,slots.length),news=[];slots.forEach((o,i)=>{const w=i<n?r:r-1;if(have[i]!==w){if(!quiet&&w===r){news.push(o.p);ages[i]=0}have[i]=w}});if(news.length||quiet){busy=true;write()}return news},
    update(dt){if(!busy)return false;let on=false;ages=ages.map(a=>{if(a>=1)return 1;on=true;return Math.min(1,a+dt*2.4)});write();busy=on;return !on}}}
