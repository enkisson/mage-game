// Trail decorations that appear while the Grandeur bar fills, so small upgrades show too. Wood until tier 10, then stone, then gold.
import * as THREE from 'three';
import {V,clamp} from '../src/kit.js';
import {solidGeo} from './actors.js';
import {skull} from '../src/goblin.js';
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
const BO=['#efe6d0','#e4d9bf','#f5eedd'],IR='#3a3038',LV='#ff8a2e',EL=['#d6d2ea','#bcb6dc','#e6e2f4'],G='#f0b93c';
// the badlands: skull poles, fire bowls and hides, then iron and lava glass, then gold and dragon bone
const BAD=[
  [B=>{B.beam([0,-.1,0],[.1,2.1,0],.1,'#5a3f30',{n:5});B.at(.1,2,.05,{s:.62},()=>skull(B,0,0,0,1));B.beam([-.4,1.55,.05],[.6,1.6,.05],.07,BO[1],{n:4});for(const q of[-1,1])B.cone(.09,.5,4,'#b8402c',q*.4+.1,1.2,.05,{rx:Math.PI})},
   B=>{for(let k=0;k<3;k++){const a=k*2.09;B.beam([Math.cos(a)*.6,-.05,Math.sin(a)*.6],[-Math.cos(a)*.22,1.15,-Math.sin(a)*.22],.07,'#5a3f30',{n:4})}B.cyl(.5,.28,.34,8,IR,0,.72,0);B.flame(0,1.02,0,1)},
   B=>{for(const q of[-1,1])B.beam([q*.75,-.1,0],[q*.62,2.2,0],.08,'#5a3f30',{n:5});B.beam([-.9,2.05,0],[.9,2.1,0],.08,'#5a3f30',{n:5});B.box(1.05,1.35,.08,'#a84a34',0,.55,0,{jit:.08});B.box(.5,.5,.1,'#f0d9a8',0,.98,.02,{rz:.785});B.ball(.12,LV,0,1.22,.09,{layer:'glow',mul:1.6,d:0})}],
  [B=>{B.cyl(.34,.5,.4,6,'#4b3a40');B.cyl(.12,.2,1.7,6,IR,0,.35,0);B.cyl(.46,.2,.34,6,IR,0,1.95,0);for(let k=0;k<6;k++)B.cone(.08,.4,4,'#6a5a62',Math.cos(k*1.05)*.42,2.2,Math.sin(k*1.05)*.42);B.flame(0,2.2,0,1.05)},
   B=>{for(const[x,z,h,r]of[[0,0,2.5,.42],[.45,.15,1.5,.3],[-.42,.1,1.2,.28],[.1,-.4,1.7,.3]])B.cone(r,h,5,'#2f252c',x,-.1,z,{rz:-x*.3});for(let k=0;k<3;k++)B.beam([-.12+k*.14,.2+k*.35,.36-k*.05],[.06+k*.05,.85+k*.45,.26-k*.06],.05,LV,{n:3,layer:'glow',mul:2})},
   B=>{B.cyl(.4,.5,.3,6,'#4b3a40');B.beam([0,.1,0],[0,3.1,0],.09,IR,{n:5});B.beam([-.6,2.85,0],[.6,2.85,0],.06,IR,{n:4});B.box(1,1.55,.07,'#8e2320',0,1.25,.07);B.cone(.5,.5,3,'#8e2320',0,.82,.07,{rx:Math.PI});B.at(0,2.05,.16,{s:.42},()=>skull(B,0,0,0,1));B.at(0,3.1,0,{s:.5},()=>skull(B,0,0,0,1))}],
  [B=>{for(const q of[-1,1]){B.beam([q*.55,-.1,0],[q*.8,1.3,0],.17,BO[0],{n:5,t2:.13});B.beam([q*.8,1.3,0],[q*.2,2.5,0],.13,BO[2],{n:5,t2:.03})}B.cyl(.5,.3,.36,8,G,0,.75,0);B.flame(0,1.1,0,1.35)},
   B=>{B.cyl(.75,.9,.45,8,'#4b3a40');B.cyl(.62,.75,.2,8,G,0,.42,0);B.at(0,.85,0,{s:1.15},()=>skull(B,0,0,0,1));for(let k=0;k<5;k++)B.cone(.1,.5,4,G,-.4+k*.2,1.75,-.05);for(const q of[-1,1])B.ball(.12,LV,q*.3,1.15,.62,{layer:'glow',mul:3,d:0})},
   B=>{B.cyl(.5,.62,.3,8,'#4b3a40');B.cyl(.1,.13,3.3,7,G);B.cone(.3,.8,5,LV,0,3.3,0,{layer:'glow',mul:2.2});B.beam([-.7,3,0],[.7,3,0],.08,BO[0]);B.box(1.2,1.8,.07,'#5e1518',0,1.15,.08);B.box(1.2,.16,.1,G,0,1.1,.08);B.at(0,2.05,.18,{s:.55},()=>skull(B,0,0,0,1))}]];
// the forest: bell flowers that shine, toadstools and hanging lights, then elven stone, then crystal and gold
const bell=(B,x,z,h,c,s=1)=>{B.beam([x,-.05,z],[x*1.1,h,z],.06*s,'#5a7f9a',{n:4});B.beam([x*1.1,h,z],[x*1.1+.35*s,h+.12*s,z],.045*s,'#5a7f9a',{n:4});B.cone(.27*s,.42*s,7,c,x*1.1+.38*s,h-.36*s,z,{layer:'glow',mul:1.5});B.ball(.08*s,'#fff6d8',x*1.1+.38*s,h-.4*s,z,{layer:'glow',mul:3,d:0})};
const tub=(B,x,z,h,r,c)=>{B.beam([x,-.05,z],[x,h,z],r*.3,'#e4dcf0',{n:6,t2:r*.22});B.cyl(r*.25,r,r*.6,8,c,x,h-.02,z);B.cyl(r*.95,r*.6,r*.12,8,'#ffe9d2',x,h-.1*r,z,{layer:'glow',mul:.9});for(let k=0;k<3;k++)B.ball(r*.13,'#fff6e0',x+Math.cos(k*2.1)*r*.55,h+r*.36,z+Math.sin(k*2.1)*r*.55,{d:0})};
const ELF=[
  [B=>{bell(B,0,0,1.7,'#8ff0ff',1.35);bell(B,-.3,.2,1.05,'#c9a4ff',1)},
   B=>{tub(B,0,0,1,.62,'#ff6fa8');tub(B,.6,.25,.55,.38,'#4fc8d8');tub(B,-.5,.2,.4,.3,'#c98bff')},
   B=>{B.beam([0,-.1,0],[.15,2.3,0],.12,'#7a6a98',{n:5,t2:.08});B.beam([.15,2.2,0],[.95,2.5,0],.08,'#7a6a98',{n:4,t2:.04});for(const[x,y,c]of[[.35,1.8,'#ffd0f4'],[.65,1.5,'#8ff0ff'],[.92,1.9,'#fff2a8']]){B.beam([x,y+.15,0],[x,2.35,0],.02,'#7a6a98',{n:3});B.ball(.14,c,x,y,0,{layer:'glow',mul:2.6,d:0})}}],
  [B=>{B.cyl(.4,.52,.26,8,EL[1]);B.cyl(.16,.24,1.5,8,EL[0],0,.2,0);B.cyl(.4,.18,.24,8,EL[2],0,1.65,0);B.ball(.34,'#8ff0ff',0,2.12,0,{layer:'glow',mul:1.9,d:1})},
   B=>{B.cyl(.72,.6,.5,8,EL[1]);B.cyl(.8,.8,.12,8,EL[2],0,.46,0);for(let k=0;k<5;k++)bell(B,Math.cos(k*1.26)*.32,Math.sin(k*1.26)*.32,.95+.22*(k%3),['#ffd0f4','#8ff0ff','#c9a4ff'][k%3],.75)},
   B=>{for(const q of[-1,1]){B.cyl(.12,.17,1.9,7,EL[0],q*.62,0,0);B.box(.34,.12,.34,EL[2],q*.62,1.88,0)}for(let k=0;k<7;k++){const a=Math.PI*(k+.5)/7;B.box(.3,.24,.28,EL[k%3],Math.cos(a)*.62,2+Math.sin(a)*.62,0,{rz:a-Math.PI/2})}B.lantern(0,1.75,0,1.7,'#c9a4ff')}],
  [B=>{B.cyl(.5,.64,.3,8,EL[2]);for(const q of[-1,1])B.beam([q*.12,.2,0],[q*.62,1.7,0],.09,G,{n:5,t2:.05});for(const q of[-1,1])B.beam([q*.62,1.7,0],[q*.2,2.5,0],.05,G,{n:4,t2:.02});B.cone(.3,.9,6,'#8ff0ff',0,1.5,0,{layer:'glow',mul:1.7});B.cone(.3,.45,6,'#8ff0ff',0,1.5,0,{rx:Math.PI,layer:'glow',mul:1.5})},
   B=>{B.cyl(.8,.9,.4,8,EL[2]);B.cyl(.55,.6,.18,8,G,0,.4,0);for(const[x,z,h,c]of[[0,0,1.9,'#8ff0ff'],[.36,.12,1.15,'#c9a4ff'],[-.34,.1,1,'#ffb0f0'],[.05,-.34,1.25,'#8ff0ff']])B.cone(.24,h,5,c,x,.5,z,{rz:-x*.7,layer:'glow',mul:.9,jit:.12})},
   B=>{B.cyl(.5,.62,.3,8,EL[2]);B.cyl(.1,.13,2.4,7,G);for(let k=0;k<12;k++){const a=.9+k*.4,b=a+.42;B.beam([Math.cos(a)*.75,3+Math.sin(a)*.75,0],[Math.cos(b)*.75,3+Math.sin(b)*.75,0],.1,'#fff0b8',{n:4,layer:'glow',mul:1.4})}B.ball(.2,'#8ff0ff',.15,3,0,{layer:'glow',mul:2.8,d:1})}]];
const GEO=[];export const decorGeo=w=>GEO[w]??=[ITEMS,BAD,ELF][w].map(r=>r.map((f,i)=>solidGeo(f,i+3+w*20)));
export function makeDecor(scene,mats){const M=ITEMS.map(r=>r.map((f,i)=>{const m=new THREE.InstancedMesh(decorGeo(0)[ITEMS.indexOf(r)][i],mats.actor.solid,MAX);m.frustumCulled=false;m.receiveShadow=m.castShadow=true;m.count=0;const c=new THREE.Color(1,1,1);for(let k=0;k<MAX;k++)m.setColorAt(k,c);scene.add(m);return m}));
  let slots=[],have=[],ages=[],gone=[],busy=false;const mt=new THREE.Matrix4(),q=new THREE.Quaternion(),s=V(),up=V(0,1,0);
  const count=(t,lv,steps,n)=>{const r=t>=20?2:t>=10?1:0,p=clamp((t-START[r]+(steps?lv/steps:0))/LEN[r]);return[r,Math.ceil(p*n-1e-6)]};
  const write=()=>{const n=M.map(r=>r.map(()=>0));slots.forEach((o,i)=>{const r=have[i];if(r<0)return;const m=M[r][o.k],a=ages[i],z=o.s*(1-.99*(gone[i]||0))*(a>=1?1:Math.max(.01,1+2.2*(a-1)**3+1.2*(a-1)**2));m.setMatrixAt(n[r][o.k]++,mt.compose(o.p,q.setFromAxisAngle(up,o.ry),s.setScalar(z)))});M.forEach((r,i)=>r.forEach((m,k)=>{m.count=n[i][k];m.instanceMatrix.needsUpdate=true}))};
  return{meshes:M.flat(),get spots(){return slots},
    // spots beside the trail, nearest the bridge first
    place(Y){slots=[];const G=decorGeo(Y.w||0);M.forEach((r,i)=>r.forEach((m,k)=>{m.geometry=G[i][k]}));if(!Y.t){have=[];ages=[];return}const lamps=[];if(Y.t>=10)[...Y.inn.getSpacedPoints(60),...Y.out.getSpacedPoints(60)].forEach((p,i)=>{if(i%14===7)for(const a of[-1,1])lamps.push(V(p.x+(Y.pw+1.1)*a,0,p.z))});
      const side=(c,len,from,to,step)=>{let n=0;for(let d=from;step>0?d<to:d>to;d+=step){const u=clamp(d/len),p=c.getPointAt(u),g=c.getTangentAt(u);for(const a of[-1,1]){const x=p.x+g.z*a*(Y.pw+1.55),z=p.z-g.x*a*(Y.pw+1.55);if(Y.seen?.(x,z)||Y.pd(x,z)<Y.pw+1.1||Math.abs(z-Y.zs)<3||z>Y.sh(x)-4.5||Math.hypot(x-Y.cx,z-Y.cz)<(Y.t>=15?12.5:Y.t<5?4:8.4)||Math.abs(z)<Y.s*Y.L+1||lamps.some(l=>Math.hypot(l.x-x,l.z-z)<1.7))continue;const y=Y.h(x,z);if(y<-.12)continue;slots.push({d:Math.abs(d-from),p:V(x,y-.06,z),ry:a>0?.25:-.25,k:(n+(a>0?1:0))%3,s:clamp(Y.u*.7,1.2,1.6)})}n++}};
      side(Y.inn,Y.il,Y.il-.6,0,-2.5);side(Y.out,Y.ol,.8,Y.ol,2.5);slots.sort((a,b)=>a.d-b.d);slots.length=Math.min(slots.length,MAX);have=slots.map(()=>-1);ages=slots.map(()=>1);gone=slots.map(()=>0)},
    // on a ride: whatever stands between the camera and the hero sinks out of the way
    clear(on,c,h,dt){let moved=false;slots.forEach((o,i)=>{let w=0;if(on&&have[i]>=0){const dx=h.x-c.x,dz=h.z-c.z,l=dx*dx+dz*dz||1,u=((o.p.x-c.x)*dx+(o.p.z-c.z)*dz)/l;if(u>-.15&&u<.96&&Math.hypot(c.x+dx*u-o.p.x,c.z+dz*u-o.p.z)<o.s*.95&&c.y+(h.y-c.y)*u<o.p.y+o.s*4)w=1}const g=gone[i]+clamp(w-gone[i],-dt*3,dt*9);if(g!==gone[i]){gone[i]=g;moved=true}});if(moved)write()},
    // returns the spots that just changed
    set(t,lv,steps,quiet){const[r,n]=count(t,lv,steps,slots.length),news=[];slots.forEach((o,i)=>{const w=i<n?r:r-1;if(have[i]!==w){if(!quiet&&w===r){news.push(o.p);ages[i]=0}have[i]=w}});if(news.length||quiet){busy=true;write()}return news},
    update(dt){if(!busy)return false;let on=false;ages=ages.map(a=>{if(a>=1)return 1;on=true;return Math.min(1,a+dt*2.4)});write();busy=on;return !on}}}
