// What happens to a hero on the open trail: a boulder comes down the hill, goblins jump out of the grass, a herd runs across, a ghostly stag leaps overhead.
// Each one is a small troupe that is only drawn while it plays. q: seconds from the moment itself (before it: negative), u: how big people are here.
import * as THREE from 'three';
import {V,clamp,ss,hash} from '../src/kit.js';
import {goblin} from '../src/chars.js';
const TAU=Math.PI*2,out=t=>1-(1-clamp(t))**3;
const deer=(B,c,g)=>{const o=g?{layer:'glow',mul:g}:{};B.ball(.42,c,0,1.05,0,{sq:[.72,.8,1.35],...o});B.beam([0,1.2,.42],[0,1.75,.72],.26,c,{n:6,t2:.17,...o});B.ball(.2,c,0,1.86,.84,{sq:[.8,.85,1.35],d:1,...o});B.cone(.07,.26,4,c,.16,1.95,.66,{rz:-.8,...o});B.cone(.07,.26,4,c,-.16,1.95,.66,{rz:.8,...o});B.ball(.1,g?c:'#fff4e2',0,1.2,-.56,{d:0,...o});
  for(const a of[-1,1]){const h=g?'#ffffff':'#e8d3a8';B.beam([a*.08,2,.72],[a*.34,2.45,.62],.055,h,{n:4,...o});B.beam([a*.34,2.45,.62],[a*.3,2.85,.8],.045,h,{n:4,...o});B.beam([a*.22,2.25,.67],[a*.2,2.5,.95],.04,h,{n:4,...o})}
  // caught in mid-stride: the whole herd bounds along, so four stretched legs do for all of it
  for(const a of[-1,1]){B.beam([a*.18,.9,.42],[a*.2,.45,.86],.1,c,{n:5,t2:.07,...o});B.beam([a*.2,.45,.86],[a*.2,.1,1.02],.07,c,{n:4,...o});B.beam([a*.18,.9,-.42],[a*.2,.5,-.84],.12,c,{n:5,t2:.07,...o});B.beam([a*.2,.5,-.84],[a*.2,.12,-1.06],.07,c,{n:4,...o})}};
const bird=(B,c,o={})=>{B.ball(.16,c,0,0,0,{sq:[.7,.7,1.5],d:1,...o});B.cone(.05,.16,4,'#f0b04a',0,0,.24,{rx:1.57});for(const a of[-1,1]){const p=[V(0,.05,.12),V(a*.62,.3,-.06),V(0,.05,-.16)];B.tri(p[0],a>0?p[2]:p[1],a>0?p[1]:p[2],c,o);B.tri(p[0],a>0?p[1]:p[2],a>0?p[2]:p[1],c,o)}};
// f: the way the hero runs, r: to their right. P: the spot where it happens
const at=(m,M,x,y,z)=>m.position.set(M.P.x+M.r.x*x+M.f.x*z,M.P.y+y,M.P.z+M.r.z*x+M.f.z*z);
export const MEET={
  boulder:{name:'Dodge the boulder',n:1,hop:1.7,make:()=>B=>{B.rock(1,'#8d8592',0,0,0);B.rock(.62,'#7c7484',.42,.38,.2);B.rock(.55,'#9a929e',-.4,-.3,.35);B.rock(.5,'#6fa04a',-.1,.62,-.3)},
    play(g,q,M){const x=-q*6.6,m=g[0];m.visible=q<1.9;m.scale.setScalar(.8*(1-ss(1.5,1.9,q)));at(m,M,x*M.side,.72+Math.abs(Math.sin(q*4.2))*.5*(q<-.2||q>.4?1:.25),.0);m.rotation.set(0,Math.atan2(M.r.x,M.r.z),0);m.rotateX(-x*M.side*1.2)},dust:[-1.4,1.4]},
  ambush:{name:'Goblin ambush',n:4,hop:1.1,make:i=>B=>{B.gs=1;goblin(B,0,0,0,0,1.15,{armor:i===1,raw:1})},
    play(g,q,M){g.forEach((m,i)=>{const a=i%2?1:-1,x0=a*(1.5+.5*(i>>1)),z0=.5+(i>>1)*1.1-.4,up=out((q+1.1+i*.08)/.35),fl=q>i*.05?q-i*.05:0;m.visible=up>0&&fl<1.5;m.scale.setScalar(.95);if(!fl){at(m,M,x0,-1.3+1.3*up+Math.max(0,Math.sin((q+i*.3)*13))*.22*up,z0);m.rotation.set(0,Math.atan2(-M.f.x,-M.f.z)+a*.4,0)}else{at(m,M,x0+a*4.4*fl,.2+5.2*fl-6*fl*fl,z0+3.2*fl);m.rotation.set(-fl*7,Math.atan2(-M.f.x,-M.f.z),a*fl*5)}})},burst:0},
  herd:{name:'Stampede!',n:6,hop:1.3,make:i=>B=>deer(B,['#a8703c','#96602f','#b98048'][i%3]),
    play(g,q,M){g.forEach((m,i)=>{const t=q-(i-2.5)*.17,x=-t*7.4*M.side,z=(i%3-1)*1.7+(i>2?.6:0),j=t*2.1+i*.37,b=Math.abs(Math.sin(j*Math.PI));m.visible=t>-1.7&&t<1.7;m.scale.setScalar(.92*ss(1.7,1.35,Math.abs(t)));at(m,M,x,b*1.05,z);m.rotation.set(0,Math.atan2(-M.r.x*M.side,-M.r.z*M.side),0);m.rotateX(-Math.cos((j%1)*Math.PI)*.42)})},dust:[-1.1,1.2],rumble:1},
  crows:{name:'Startled flock',n:12,hop:0,make:i=>B=>bird(B,['#fff6ea','#ffe9c8','#dfe9f6'][i%3]),
    play(g,q,M){g.forEach((m,i)=>{const h=hash(i,3,1),a=i*2.4,t=q+.5-h*.25,r=.6+1.6*h;m.visible=q>-1.7&&t<2.2;const up=Math.max(0,t);at(m,M,Math.cos(a)*(r+up*3),.18+up*3.4+up*up*.9,1.2+Math.sin(a)*(r+up*2.2));m.scale.set(1.5*(t>0?.55+.6*Math.abs(Math.sin(uf(t,i))):.35),1.5,1.5);m.rotation.set(-.3,a+up,0)})},feather:-.45},
  bats:{name:'Cloud of bats',n:14,hop:0,make:i=>B=>bird(B,i%2?'#4a3048':'#5c3440'),
    play(g,q,M){g.forEach((m,i)=>{const h=hash(i,5,2),a=i*2.4,t=q*1.05+(h-.5)*.5;m.visible=Math.abs(t)<1.6;at(m,M,Math.cos(a)*(1+Math.abs(t)*.9),1.2+Math.sin(a)*1+Math.abs(t)*1.3,-t*9);m.scale.set(1.9*(.5+.6*Math.abs(Math.sin(uf(q,i)*1.3))),1.9,1.9);m.rotation.set(0,Math.atan2(-M.f.x,-M.f.z),0)})}},
  meteor:{name:'Falling fire',n:2,hop:2,make:i=>B=>i?B.ball(1.25,'#ff7a2a',0,0,0,{layer:'glow',mul:1.5,d:1,rough:.3}):(B.rock(1,'#4a3436',0,0,0),B.rock(.5,'#ffb04a',.3,.5,.4)),
    play(g,q,M){const t=Math.min(0,q),d=2.3*M.side,m=g[0],f=g[1];m.visible=q>-1.5&&q<2.6;f.visible=q>-1.5&&q<.12;const S=ss(2.6,2.1,q);m.scale.setScalar(.95*S||.01);at(m,M,d-t*5*M.side,.35-t*14,1-t*4);m.rotation.set(t*6,t*4,0);f.position.copy(m.position);f.scale.set(1,1.1,1).multiplyScalar(1+.12*Math.sin(q*50));f.rotation.set(0,q*9,0)},boom:[2.3,1],trail:'fire'},
  vents:{name:'Through the fire vents',n:6,hop:1.4,make:i=>B=>{B.cone(.34,2.9,6,'#ff8a2e',0,0,0,{layer:'glow',mul:1.25,jit:.1});B.cone(.18,2,5,'#ffe08a',.05,0,.05,{layer:'glow',mul:1.9})},
    play(g,q,M){g.forEach((m,i)=>{const a=i%2?1:-1,z=(i-2.5)*1.5,t=q-z/M.v,k=ss(-.35,-.05,t)*(1-ss(.35,.8,t));m.visible=k>.01;at(m,M,a*1.75,-.1,z+.8);m.scale.set(1+.15*Math.sin(q*31+i),k*(1.1+.18*Math.sin(q*43+i*2)),1+.15*Math.cos(q*27+i))})},vent:1},
  stag:{name:'The spirit stag',n:1,hop:0,make:()=>B=>deer(B,'#8ff0ff',1.15),
    play(g,q,M){const m=g[0],z=q*(M.v+4.5),k=clamp(1-(q/1.15)**2);m.visible=Math.abs(q)<1.9;at(m,M,.5*M.side*(1-k),k*2.9,z);m.scale.setScalar(1.45*ss(1.9,1.4,Math.abs(q)));m.rotation.set(0,Math.atan2(M.f.x,M.f.z),0);m.rotateX(clamp(q/1.1,-1,1)*.5)},trail:'spark'},
  wisps:{name:'Dance of the wisps',n:12,hop:1.5,make:i=>B=>B.ball(.16,['#8ff0ff','#ffd98a','#c9a4ff'][i%3],0,0,0,{layer:'glow',mul:2.2,d:1,rough:0}),
    play(g,q,M){g.forEach((m,i)=>{const h=hash(i,9,4),k=ss(-1.6,-.3,q)*(1-ss(1,1.9,q)),a=i/12*TAU+q*3.4,r=1.1+2.6*(1-ss(-1.5,0,q))+1.8*ss(.8,1.9,q);m.visible=k>.01;at(m,M,Math.cos(a)*r,.3+((i*.37+q*.8+9)%1.9)+1.5*ss(.6,1.9,q),Math.sin(a)*r+q*M.v);m.scale.setScalar((.8+.7*h)*k)})}}};
const uf=(t,i)=>t*17+i*1.7;
const LIST=[['boulder','herd','ambush','crows'],['ambush','meteor','bats','vents','boulder'],['stag','wisps','herd','bats']];
// the encounters on one stretch: where along its two paths, and which
export function meetings(w,Y,n0){const L=LIST[w],R=[];let n=n0;for(const[c,len]of[[Y.inn,Y.il],[Y.out,Y.ol]]){const U=Y.u,gap=40*U,k=Math.max(1,Math.round((len-10*U)/gap));if(len<18*U)continue;for(let i=0;i<k;i++){const d=8*U+(len-14*U)*((i+.5)/k);R.push({c,d,kind:L[n%L.length],side:n%2?1:-1});n++}}return R}
export function makeMeet(scene,mk){const kept={},V1=()=>new THREE.Vector3();let on=null;
  const troupe=k=>kept[k]??=Array.from({length:MEET[k].n},(_,i)=>{const g=mk(MEET[k].make(i),i+3);g.visible=false;g.traverse(o=>{o.castShadow=!['stag','wisps','vents'].includes(k)});scene.add(g);return g});
  const st={get on(){return on},troupe,
    begin(e,P,f,u,t0,who,v){this.end();const g=troupe(e.kind);on={e,g,t0,who,u,v,hit:0,n:0,P:P.clone(),f:f.clone(),r:V(-f.z,0,f.x),side:e.side,K:MEET[e.kind]};return on},
    end(){if(on)for(const m of on.g)m.visible=false;on=null},
    // sizes are written for people one unit tall; everything is scaled about the spot to fit the land
    step(t){if(!on)return;const q=t-on.t0;if(q>2.7||q<-3)return this.end();on.q=q;on.K.play(on.g,q,on);const s=on.u;for(const m of on.g){m.position.sub(on.P).multiplyScalar(s).add(on.P);m.scale.multiplyScalar(s)}return on}};return st}
