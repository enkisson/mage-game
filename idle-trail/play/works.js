// The building yard. Every upgrade drops a plank, a block of stone or a bar of gold on a pile beside the place it is for,
// and when the next tier is reached the whole pile flies into the building.
import * as THREE from 'three';
import {V,clamp,hash} from '../src/kit.js';
import {solidGeo} from './actors.js';
// what the pile stands on: a deck on long posts, so it can stand on a slope, over a drop or in the water
const stage=B=>{for(let k=0;k<7;k++)B.box(4.1,.16,.54,['#7a5236','#6b4730','#875d3d'][k%3],0,-.17,(k-3)*.585);for(const a of[-1,1]){B.box(.2,.24,4.1,'#5a3b28',a*1.7,-.4,0);for(const b of[-1,1]){B.beam([a*1.75,-9.5,b*1.75],[a*1.75,-.1,b*1.75],.17,'#5a3b28',{n:5});B.beam([a*1.75,-2.2,b*1.75],[a*1.75,-.4,-b*.3],.09,'#6b4730',{n:4})}}B.beam([-1.9,-.1,-1.9],[-1.9,2.7,-1.9],.1,'#5a3b28',{n:5});B.beam([-1.9,2.55,-1.9],[-1.2,2.7,-1.9],.07,'#5a3b28',{n:4});B.lantern(-1.25,2.1,-1.9,1.2)};
// where the building fills the picture there is no ground left: the pile hangs from a balloon in front of it
const deck=(B,c,r)=>{for(let k=0;k<7;k++)B.box(4.1,.16,.54,c[k%3],0,-.17,(k-3)*.585);for(const a of[-1,1]){B.box(.2,.24,4.1,c[3],a*1.7,-.4,0);B.box(4.2,.5,.14,c[3],0,.05,a*2.05);for(const b of[-1,1])B.beam([a*1.95,0,b*1.95],[a*.9,5.2,b*.9-.4],.06,r,{n:4})}};
const oval=(B,R,L,cols,y=6.7)=>{for(let k=0;k<8;k++)B.at(0,y,-.4,{ry:k*.785},()=>{for(let j=0;j<5;j++){const f=t=>[Math.sin(t)*R,-Math.cos(t)*L],[r0,y0]=f(.35+j*.5585),[r1,y1]=f(.35+(j+1)*.5585);B.beam([r0*.93,y0,0],[r1*.93,y1,0],.8*Math.max(.3,(r0+r1)/(2*R))*R/2.05,cols[k%cols.length],{n:4})}})};
// each land has a carrier of its own: a balloon, a patched goblin airship, a great pale moth
const RAFT=[B=>{deck(B,['#7a5236','#6b4730','#875d3d','#5a3b28'],'#e8dcc0');oval(B,2.05,2.2,['#e9dcbb','#4f74a8']);B.cyl(.6,.85,.45,8,'#8a5a3c',0,4.7,-.4);B.lantern(1.9,.4,1.9,1.4);B.lantern(-1.9,.4,1.9,1.4)},
  B=>{deck(B,['#5c3a2a','#4d3024','#6b4632','#3a251c'],'#2e2224');B.ball(1.9,'#7a4a32',0,6.6,-.3,{sq:[1.75,.95,1],d:1});for(const x of[-2.1,-.7,.7,2.1])B.beam([x,5.2,-.3],[x,8.2-Math.abs(x)*.25,-.3],.12,'#2e2224',{n:4});for(const[x,y,z,c]of[[-1.3,7,1.3,'#a0522d'],[.9,6.2,1.5,'#8c6b3a'],[1.8,7.2,.9,'#5e3a50']])B.box(1,.8,.12,c,x,y,z,{ry:x*.2,rx:-.2});for(const q of[-1,1])B.box(1.1,.12,1.3,'#8c2f22',-3.5,6.6,-.3+q*.9,{ry:q*.4});B.box(1.1,1.3,.12,'#8c2f22',-3.5,7.4,-.3);B.cone(.35,1.1,5,'#e8dcc0',3.6,6.6,-.3,{rz:-Math.PI/2});B.lantern(1.9,.4,1.9,1.4)},
  B=>{deck(B,['#8a7fb8','#7a6fa8','#9a90c8','#5f5590'],'#d9d2ff');B.ball(.75,'#d9d2f4',0,6,-.4,{sq:[.8,.8,1.9]});B.ball(.55,'#f0ecff',0,6.2,1.1);for(const q of[-1,1]){B.ball(.16,'#7ff0ff',q*.32,6.35,1.5,{layer:'glow',mul:2});B.beam([q*.2,6.6,1.3],[q*.9,7.5,1.9],.05,'#d9d2f4',{n:4});for(const[z,l,c]of[[.35,3.1,'#b9a6f0'],[-1.3,2.3,'#8f7be0']]){B.ball(1.1,c,q*(l*.55+.3),6.9,z-.4,{sq:[l*.52,.1,1.05],rz:q*.38});B.ball(.3,'#7ff0ff',q*(l*.75+.3),7.35,z-.3,{sq:[1,.3,1],layer:'glow',mul:1.5})}}}];
const N=36,FLY=14,COL=[[['#b98250','#a8713f','#c79561'],['#b9bcc4','#a3a7b1','#cbccd0'],['#f4c24a','#e3a933','#ffd975']],[['#8a5a3c','#774a32','#9b6a48'],['#6d5663','#5a4652','#7d6672'],['#f4c24a','#e3a933','#ffd975']],[['#a08cd0','#8d79bf','#b5a3de'],['#d3cdf0','#bfb8e2','#e4e0f7'],['#f4c24a','#e3a933','#ffd975']]];
// where piece i lies, and its size: planks crosswise in layers of four, blocks in shrinking layers
const PLANK=i=>{const l=i>>2,k=(i%4-1.5)*.86,t=l%2;return[t?k:0,l*.36+.18,t?0:k,t?Math.PI/2:0,3.3,.34,.7]};
const BLOCK=(()=>{const o=[];for(const[y,a,b]of[[0,4,3],[1,3,3],[2,3,2],[3,2,2],[4,2,1],[5,1,1],[6,1,1]])for(let j=0;j<b;j++)for(let i=0;i<a;i++)o.push([(i-(a-1)/2)*1.08,y*.6+.3,(j-(b-1)/2)*1.02,0,1,.57,.94]);while(o.length<N)o.push(o.at(-1));return o})();
const slot=(i,k)=>k?BLOCK[i]:PLANK(i);
export function makeWorks(scene,mats){const M=new THREE.InstancedMesh(solidGeo(B=>B.box(1,1,1,'#ffffff',0,-.5,0),5),mats.actor.solid,N+FLY),c=new THREE.Color();M.frustumCulled=false;M.castShadow=M.receiveShadow=true;for(let i=0;i<N+FLY;i++)M.setColorAt(i,c.set('#fff'));M.count=0;scene.add(M);const D=new THREE.Mesh(solidGeo(stage,8),mats.actor.solid);D.castShadow=D.receiveShadow=true;D.visible=false;scene.add(D);const G=[D.geometry,...RAFT.map((f,i)=>solidGeo(f,9+i))];
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=V(),s=V();let at=null,key='',n=0,w=0,k=0,u=1,sq=1,fly=[],up=[],dirty=false,was=0,airy=false,lift=0,stay=0;
  const paint=(i,j)=>M.setColorAt(i,c.set(COL[w][k][(j*7+(j>>2))%3]).multiplyScalar(.93+.14*hash(j,3)));
  const put=(i,x,y,z,rx,ry,rz,a,b,d)=>M.setMatrixAt(i,m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(a,b,d)));
  return{mesh:M,deck:D,get at(){return at},get n(){return n},get key(){return key},
    // the pile of one place: shown as it stands in the save
    show(id,where,world,tier,share,scale,air){const kk=tier>=20?2:tier>=10?1:0;if(id===key&&at&&kk===k&&world===w&&at.distanceToSquared(where)<.01){const g=Math.ceil(share*N-1e-6);if(g>n&&!fly.length){n=g;dirty=true}return}key=id;at=where.clone();D.position.copy(at);D.scale.setScalar(scale);airy=!!air;if(airy){lift=1;stay=0}else lift=0;D.geometry=G[air?1+world:0];D.castShadow=M.castShadow=!air;w=world;k=kk;u=scale;n=Math.ceil(share*N-1e-6);fly=[];for(let i=0;i<N;i++)paint(i,i);M.instanceColor.needsUpdate=true;dirty=true},
    hide(){key='';at=null;fly=[];dirty=true},
    // another piece from above; share is how full the pile is now
    drop(share){if(!at)return false;stay=4.5;const to=Math.min(N-1,Math.ceil(share*N-1e-6)-1);if(to<0||fly.length>=FLY)return false;fly.push({t:0,i:Math.max(0,to),r:Math.random()*2-1});return true},
    // the pile rises, turns over the place and goes into it
    burst(goal){if(!at||!n)return;up=[];for(let i=0;i<n;i++){const[x,y,z,ry,a,b,d]=slot(i,k);up.push({t:-i*.014,i,f:V(at.x+x*u,at.y+y*u,at.z+z*u),g:goal(i),ry,a:a*u,b:b*u,d:d*u})}n=0;dirty=true},
    update(dt,on,land){if(airy&&at){stay-=dt;const L=clamp(lift+(stay>0?-dt*3.4:dt*.55));if(L!==lift||L<1){lift=L;dirty=true}D.position.y=at.y+lift*lift*26+(lift<1?Math.sin(performance.now()/620)*.18:0)}const v=!!(on&&at&&lift<1),oy=D.position.y;if(D.visible!==v){D.visible=v;dirty=true;was=1}if(!on||!at&&!up.length){if(M.count){M.count=0;return true}return false}
      let settled=false;for(const f of fly){f.t+=dt/.34;if(f.t>=1){f.done=true;n=Math.max(n,f.i+1);sq=0;settled=true;const[x,y,z]=slot(f.i,k);land(p.set(at.x+x*u,at.y+y*u,at.z+z*u).clone())}}fly=fly.filter(f=>!f.done);
      const moving=fly.length||up.length||sq<1;if(!moving&&!dirty){return was&&!(was=0)}was=1;dirty=false;sq=Math.min(1,sq+dt*3.6);const b=1-.14*Math.sin(sq*Math.PI*2.5)*(1-sq);let c1=0;
      if(at&&lift<1)for(let i=0;i<n;i++){const[x,y,z,ry,a,h,d]=slot(i,k);put(c1++,at.x+x*u*(2-b),oy+y*u*b,at.z+z*u*(2-b),0,ry,0,a*u,h*u*b,d*u)}
      const pn=c1;for(const f of fly){const[x,y,z,ry,a,h,d]=slot(f.i,k),v=1-f.t*f.t;put(c1++,at.x+x*u+f.r*2*v,oy+y*u+13*v,at.z+z*u,f.r*v*3,ry+f.r*v*2,v*2,a*u,h*u,d*u)}
      for(const f of up){f.t+=dt;const t=clamp(f.t/1.05),g=t*t*(3-2*t),z=1-Math.max(0,t-.8)/.2*.98;if(c1<N+FLY)put(c1++,f.f.x+(f.g.x-f.f.x)*g+Math.sin(t*6+f.i)*1.6*t*(1-t)*4,f.f.y+(f.g.y-f.f.y)*g+Math.sin(t*Math.PI)*9,f.f.z+(f.g.z-f.f.z)*g+Math.cos(t*6+f.i)*1.6*t*(1-t)*4,t*7*(f.i%2?1:-1),f.ry+t*5,t*4,f.a*z,f.b*z,f.d*z)}
      if(up.length&&up.every(f=>f.t>1.05))up=[],dirty=true;for(let i=pn;i<c1;i++)paint(i,i);M.count=c1;M.instanceMatrix.needsUpdate=M.instanceColor.needsUpdate=true;return settled&&!fly.length}}}
