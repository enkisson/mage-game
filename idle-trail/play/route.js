// Helps to write the way through a place: steps, camera wishes and effects, one after the other. Units are place units (a hero is about .7 tall).
import * as THREE from 'three';
import {V,lerp,clamp,ss,hash} from '../src/kit.js';
export const PI=Math.PI,TAU=PI*2,BACK=[4.6,3.2,8.4];
let clock=0;export const setClock=t=>{clock=t},now=()=>clock;
export const line=(pts,tight=false)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),false,tight?'catmullrom':'centripetal',.5);c.arcLengthDivisions=400;return c};
export const pick=(v,k,n)=>Math.floor(hash(v*3.7+.3,k*1.9)*n)%n;
export function quest(Y,v=0){const route=[],T={},ev={fx:[],sfx:[],shakes:[],slow:[],waves:[],cam:[]};let t=0,p=V(Y.def.x0||0,0,Y.def.z0),foe=[];const at=q=>q.isVector3?q:V(...q);
  const R={T,ev,P:{},v,get now(){return t},get p(){return p.clone()},
    add(id,o){const s={id,...o};if(s.name){s.gold=1;s.nt??=s.d*.45}T[id]=t;route.push(s);t+=s.d;if(s.fn)p=s.fn(1,p.clone(),t);else if(s.to)p=at(Array.isArray(s.to[0])?s.to.at(-1):s.to).clone();return T[id]},
    // on foot along a few points; y only where it is not the ground
    run(pts,sp=4.9,o={}){const Q=pts.map(q=>q.length===2?[q[0],0,q[1]]:q),c=line([p,...Q]);return R.add(o.id||'r'+t.toFixed(3),{d:Math.max(.12,c.getLength()/sp),a:'run',to:Q,...o})},
    // across a gap the hero's own way, after winding up
    way(id,to,d,arc,o={}){if(!o.quick)R.add(id+'0',{d:o.c||.45,a:'charge'});return R.add(id,{d,a:'way',to,arc,free:1,...(o.name?{name:o.name}:{}),...o.s})},
    jump(id,to,d,arc,o={}){return R.add(id,{d,a:o.a||'jump',spin:o.spin||1,to,arc,...o})},
    land(d=.28){return R.add('l'+t.toFixed(3),{d,a:'land'})},
    // carried along a curve between two points of it (0 to 1)
    along(id,c,d,o={}){const a=o.from||0,b=o.till??1,E=o.pace||(k=>k),up=o.up||0;return R.add(id,{d,a:o.a||'surf',free:1,fn:k=>c.getPointAt(clamp(lerp(a,b,E(k)))).add(V(0,up,0)),...o})},
    cam(dt,off,look=[0,.7,-.6],fov=56,o={}){ev.cam.push({t:t+dt,off,look,fov,...o})},fx(dt,at,kind,n=16,pw=1,sz=1,o={}){ev.fx.push({t:t+dt,at:at.isVector3||typeof at==='function'?at:V(...at),kind,n,pw,sz,...o})},
    sfx(dt,k,g=1){ev.sfx.push([t+dt,k,g])},shake(dt,g=1){ev.shakes.push([t+dt,g])},slow(a,b,k=.45){ev.slow.push([t+a,t+b,k])},wave(dt,at,s=4,c='#ffe6a0',o={}){ev.waves.push({t:t+dt,at:at.isVector3?at:V(...at),s,c,...o})},
    boom(dt,at,z=1){const a=at.isVector3?at:V(...at);R.fx(dt,a,'blast',Math.round(18*z),z,1.1*z);R.fx(dt+.05,a,'smoke',Math.round(11*z),z,1.1*z);R.fx(dt,a,'ember',Math.round(16*z),.8*z,1.1*z);R.fx(dt,a,'rock',Math.round(12*z),1.1*z,z);R.sfx(dt,'explode',.6);R.shake(dt,.9*z)},
    foe(f){foe.push(f)},
    // the finished clip. props: moves everything that is not the hero
    done(props){const z1=[Y.def.x1||0,Y.def.z1],last=t;if(Math.hypot(p.x-z1[0],p.z-z1[1])>.3)R.run([z1]);const C=ev.cam;C.unshift({t:0,off:[...BACK],look:[0,.7,-.6],fov:54});C.sort((a,b)=>a.t-b.t);C.push({t:Math.max(t-.3,C.at(-1).t+.4),off:[...BACK],look:[0,.8,0],fov:54});
      return{hero:'knight',hs:.74,cz:1,start:[Y.def.x0||0,0,Y.def.z0],route,T,basic:true,fx:()=>ev.fx,sfx:()=>ev.sfx,shakes:()=>ev.shakes,slow:()=>ev.slow,waves:()=>ev.waves,cam:()=>C,foe:q=>foe.flatMap(f=>f(q)||[]),props}}};
  return R}
export const aim=(g,p,f,u=V(0,1,0))=>{const m=new THREE.Matrix4(),x=u.clone().cross(f).normalize();g.position.copy(p);g.quaternion.setFromRotationMatrix(m.makeBasis(x,f.clone().cross(x),f))};
