// What an adventurer does at the goblin stronghold. Tiers 1-24 use routes made here from the thrills you own; tier 25 and up play the film's route.
import * as THREE from 'three';
import {V,lerp,clamp,ss,hash,VIEW} from '../src/kit.js';
import {C} from '../src/nature.js';
import {goblin,troll} from '../src/chars.js';
import {king} from '../src/goblin.js';
import {CLIPS} from '../src/clips.js';
import {FORT} from './land.js';
import {BEHIND} from './routes.js';
import {inStyle} from './ways.js';

export const THRILLS=[{at:1,name:'Leap the campfire'},{at:3,name:'Storm of arrows'},{at:5,name:'Under the war beast'},{at:8,name:'Goblin bounce'},{at:11,name:'Catapult launch'},{at:14,name:'Troll toss'},{at:17,name:'Chased by explosions'},{at:20,name:'Dodge the green fire'},{at:30,name:'Final boss: Grumgar'}];
export const LOOKS=[[1,'Goblin campfire'],[5,'Goblin camp'],[7,'Skull gate'],[10,'Palisade fort'],[13,'Troll fort'],[15,'War hall'],[20,'Stone fortress'],[25,'Mountain citadel'],[30,'Throne of Grumgar']];
const PI=Math.PI,blast=(t,at,z=1)=>[{t,at,n:18,kind:'blast',pw:z,sz:1.1*z},{t:t+.05,at,n:12,kind:'smoke',pw:z,sz:1.1*z},{t,at,n:18,kind:'ember',pw:.8*z,sz:1.1*z},{t,at,n:12,kind:'rock',pw:1.1*z,sz:z}];
// where the run through the arrows ends, with room left for the beast and the goblins
const ARR=(t,on)=>t<5?3.6:FORT(t)+(on(3)?on(4)?13.8:8.6:on(4)?12:6.8);
export const fireZ=t=>t<5?.2:t<10?-.5:t<15?-1.2:t<20?3.1:2.6;
const wall=t=>t<20?[FORT(t)-1.05,t<15?2.24:3.04]:[FORT(t),4.78],cat=t=>t<15?4.3:5.3;

export function basicClip(t,th,Y,v=0){const S=FORT(t),s=Y.s,z0=Y.z0/s,z1=Y.z1/s,zf=fireZ(t),on=n=>th>=n&&t>=THRILLS[n-1].at,pick=(k,n)=>Math.floor(hash(v*3.7+.3,k*1.9)*n)%n,m=pick(1,2)?-1:1,route=[],T={},ev={fx:[],sfx:[],shakes:[],slow:[],waves:[],cam:[]},P={};let now=0,x=0,z=z0;
  const add=(id,o)=>{T[id]=now;route.push(o);now+=o.d;return T[id]},way=(id,to,D,arc,o={})=>{if(!o.quick)add(id+'0',{d:o.c||.5,a:'charge'});add(id,{d:D,a:'way',to,arc,...(o.name?{name:o.name,gold:1,nt:D*.5}:{}),...o.s});x=to[0];z=to[2]},run=(X,Z,sp=4.9)=>{const d=Math.hypot(X-x,Z-z);if(d<.15)return;add('r'+now.toFixed(3),{d:d/sp,a:'run',to:[[X,0,Z]]});x=X;z=Z},C1=ev.cam;
  C1.push({t:0,off:[...BEHIND],look:[0,.7,-.6],fov:54});
  // 1. arrows on the way in
  if(on(2)){const e=ARR(t,on),n=t<5?3:5,pts=[];for(let i=1;i<=n;i++)pts.push([i===n?0:m*(i%2?1.7:-1.5),0,lerp(z,e,i/n)]);add('arrows',{d:t<5?1.9:Math.max(2.2,(z-e)/3),a:'run',to:pts,name:'Storm of arrows',gold:1,nt:.7});z=e;ev.sfx.push([T.arrows,'arrows',1]);
    C1.push({t:T.arrows+.1,off:[5.4,2,5.6],look:[0,.8,-1],fov:58},{t:T.arrows+(now-T.arrows)*.8,off:[4.6,1.4,6.6],look:[0,1,-1],fov:60});for(let i=0;i<4;i++)ev.sfx.push([T.arrows+.25+i*.4,'whoosh',.5])}
  // 2. flat on the back under a galloping beast
  if(on(3)){if(!on(2))run(0,ARR(t,on));add('beast',{d:1.6,a:'slide',to:[0,0,z-6],ease:'out',name:'Under the war beast',gold:1,nt:.6});P.bz=z-2.8;z-=6;ev.sfx.push([T.beast-.7,'gallop',1.4],[T.beast+.05,'roar',.9]);ev.shakes.push([T.beast-.1,.8],[T.beast+1.38,1.3]);ev.sfx.push([T.beast+1.38,'boom',.8]);ev.fx.push({t:T.beast-.12,at:V(m*7.5,.2,P.bz),n:14,kind:'dust',pw:1.6,sz:1.6},{t:T.beast+1.38,at:V(-m*8,.2,P.bz),n:22,kind:'dust',pw:2,sz:1.9});
    ev.slow.push([T.beast+.35,T.beast+.8,.42]);C1.push({t:T.beast-.5,off:[1.2*m,.9,8.5],look:[0,3.2,-1],fov:76,low:1,far:1.35,hold:7,big:1},{t:T.beast+1.1,off:[1.6*m,.9,8.5],look:[0,3.2,-1],fov:76,low:1,far:1.35,hold:7,big:1},{t:T.beast+1.9,off:[3*m,2.4,7.4],look:[0,.8,-1],fov:58})}
  // 3. off the guards' heads and over the gate
  if(on(4)){const H=t<10?3.6:t<15?6.4:t<20?6.6:7.6,q=pick(2,2)?-1:1;if(z>S+7.9)run(0,S+7.8);P.b=[[1*q,S+6],[-1*q,S+3.9],[.7*q,S+1.8]];P.bt=[];let p=[0,z];
    for(let i=0;i<3;i++){const[X,Z]=P.b[i];add('b'+i,{d:i?.62:.55,a:pick(3+i,2)?'flip':'jump',spin:i%2?-1:1,to:[X,.95,Z],arc:i?1.5:1.1,...(i===1?{name:'Goblin bounce',gold:1,nt:.4}:{})});P.bt.push(now);ev.fx.push({t:now,at:V(X,.95,Z),n:6,kind:'dust',pw:.8});ev.sfx.push([now,'boing',1+i*.2])}
    way('over',[0,0,S-2.6],1.8,H,{quick:1,s:{free:1}});add('overland',{d:.3,a:'land',face:PI});ev.shakes.push([now,.6]);C1.push({t:T.b0,off:[5.2,2.4,5.8],look:[0,.6,-.8],fov:56},{t:T.over+.3,off:[5.4,1.2,6.6],look:[0,.3,-1],fov:62},{t:now-.1,off:[4.8,3.2,7],look:[0,.4,-1],fov:58})}
  else if(t>=5){run(0,S-2.6)}
  // 4. over the fire; with the catapult the leap goes sideways, straight at it
  const cx=cat(t),bz=zf+(t<15?.3:0),up=on(5);
  if(on(1)){if(up){run(-1.9,zf+1.3);way('leap',[2.5,0,zf-.2],1.3,2.9,{name:'Leap the campfire'})}else{run(0,Math.min(z,zf+2.3));way('leap',[0,0,zf-2.2],t<5?1.15:1.3,t<5?2.1:2.9,{name:'Leap the campfire'})}
    ev.fx.push({t:T.leap+.55,at:V(up?.3:0,.9,zf),n:16,kind:t>=20?'green':'ember',pw:.6,sz:1.6});ev.sfx.push([T.leap+.1,'fire',.8]);C1.push({t:T.leap-.05,off:[5.4,1.9,5.4],look:[0,.6,-.6],fov:56})}
  else{ // before any thrill is bought: the gate guard is in the way, so the hero goes over the top of him
    const e=zf+3.4;P.vault=1;P.b=[[0,e]];P.bt=[];run(0,Math.min(z,e+3.6));add('b0c',{d:.4,a:'charge'});add('b0',{d:.62,a:'jump',to:[0,.95,e],arc:1.35,name:'Bounce off the guard',gold:1,nt:.5});P.bt.push(now);z=e;ev.fx.push({t:now,at:V(0,.95,e),n:12,kind:'dust',pw:1});ev.sfx.push([now,'boing',1.1]);ev.shakes.push([now,.5]);
    const E=[2.5,0,zf-.4];add('b0o',{d:1.15,a:'flip',spin:2,to:E,arc:2.7});ev.sfx.push([T.b0o+.1,'whoosh',1.1]);ev.slow.push([T.b0o+.3,T.b0o+.6,.5]);add('b0l',{d:.3,a:'land',face:PI});ev.fx.push({t:T.b0l,at:V(...E),n:16,kind:'dust',pw:1.2});ev.waves.push({t:T.b0l,at:V(E[0],.1,E[2]),s:3.4,c:'#ffe6a0'});ev.shakes.push([T.b0l,.7]);x=E[0];z=E[2];
    C1.push({t:T.b0c,off:[5,1.5,4.6],look:[0,.8,-.8],fov:58},{t:T.b0o+.4,off:[5.4,.9,4.8],look:[0,.4,-.6],fov:64,low:1},{t:now,off:[4.8,2.4,6.6],look:[0,.7,-.6],fov:56});run(0,zf-3.4)}
  // 5. the catapult
  const[wx,wy]=wall(t);
  if(up){const f=[cx,.75,bz];run(cx-.7,bz);add('hop',{d:.45,a:'jump',to:f,arc:.8});add('wait',{d:.6,a:'crouch',face:PI});const w=on(7),E=w?[wx,wy,1.6]:on(6)?[2.1,1.9,-S-4.7]:[1.2,0,-S-3.8],k=pick(8,3);P.c=[cx,bz];
    add('fly',{d:w?2.1:2.4,a:k===1?'skyfall':'flip',spin:k===2?4:3,to:E,arc:w?8:t<15?9:t<20?11:13,name:'Catapult launch',gold:1,nt:.5});x=E[0];z=E[2];ev.fx.push({t:T.fly,at:V(cx,2,bz-1),n:22,kind:'dust',pw:1.4,sz:1.5},{t:T.fly+.6,at:V(cx,8,lerp(bz,z,.35)),n:16,kind:'gold',pw:.5},{t:now,at:V(...E).add(V(0,.1,0)),n:16,kind:'dust',pw:1.2});ev.sfx.push([T.fly,'boom',.8],[T.fly+.1,'whoosh',1.2]);ev.shakes.push([T.fly,1.5],[now,.8]);ev.slow.push([T.fly+.9,T.fly+1.2,.45]);ev.waves.push({t:now,at:V(...E).add(V(0,.08,0)),s:3.6,c:'#ffe6a0'});
    C1.push({t:T.hop,off:[-4.6,1.6,6.4],look:[0,.9,-1],fov:56},{t:T.fly+.45,off:[-6.4,-.6,7.4],look:[0,.6,0],fov:66},{t:now-.1,off:[-5.8,3.2,7],look:[0,0,0],fov:60});
    // 6. along the wall with the barrels going up behind
    if(w){const e=-S+(t<20?1.9:2.6),D=2.5;add('boom',{d:D,a:'run',to:[[wx,wy,lerp(z,e,.33)],[wx,wy,lerp(z,e,.66)],[wx,wy,e]],hops:3,name:'Chased by explosions',gold:1,nt:.8});P.k=[0,1,2,3,4].map(i=>({z:lerp(z,e,.08+i*.2),t:T.boom+(.08+i*.2)*D+.24,x:wx-(t<20?.5:.95)}));for(const q of P.k){ev.fx.push(...blast(q.t,V(q.x,wy+.4,q.z),.62));ev.sfx.push([q.t,'explode',.6]);ev.shakes.push([q.t,.8])}z=e;x=wx;C1.push({t:T.boom+.1,off:[6.2,3.4,-3.6],look:[0,.6,.8],fov:60},{t:now-.1,off:[6.6,3.6,-1],look:[0,.4,0],fov:60});
      const G=[2.1,1.9,-S-4.7];way('club',G,t<20?1.35:1.6,t<20?2.2:4.6,{s:{free:1,...(t<20?{}:{warp:(k,v)=>{v.x-=2.4*Math.sin(k*PI)*(1-k*.6);return v}})}})}
    // 7. the troll
    if(on(6)){const k=pick(9,3),e=-S-(on(8)?11.6:11.8);add('held',{d:.22,a:'crouch',face:PI});add('toss',{d:1.9,a:k===1?'skyfall':'flip',spin:k===2?-3:2,to:[-.6,0,e],arc:6.4,name:'Troll toss',gold:1,nt:.45});x=-.6;z=e;ev.sfx.push([T.held-.2,'giant',.8],[T.toss,'boom',.8]);ev.fx.push({t:T.toss,at:V(2.1,1.6,-S-4.7),n:16,kind:'dust',pw:1.3},{t:now,at:V(x,.1,z),n:18,kind:'dust',pw:1.2});ev.shakes.push([T.toss,1.2],[now,.9]);ev.waves.push({t:now,at:V(x,.1,z),s:4,c:'#ffe6a0'});C1.push({t:T.held-.1,off:[-6,2.4,5.6],look:[0,.9,0],fov:58},{t:T.toss+.6,off:[-6.4,.4,6.4],look:[0,.2,0],fov:64},{t:now,off:[-4.6,2.6,7.4],look:[0,.5,-1],fov:58})}
    // 8. green fire raining from the wall
    if(on(8)){const n=5,e=z1+1.2,pts=[];for(let i=1;i<=n;i++)pts.push([i===n?0:m*(i%2?-1.9:1.7),0,lerp(z,e,i/n)]);add('green',{d:3.1,a:'run',to:pts,hops:0,name:'Dodge the green fire',gold:1,nt:1.1});z=e;x=0;P.g=[0,1,2,3,4,5].map(i=>T.green+.35+i*.46);for(const q of P.g)ev.sfx.push([q,'fire',.7]);C1.push({t:T.green+.2,off:[3.6,2.2,-6.6],look:[0,.7,1],fov:60},{t:now-.5,off:[4.2,2,-5.6],look:[0,.7,.6],fov:58})}}
  else if(t>=15)run(0,t<20?-6.6:-6.2,5.6);
  if(v===1&&t<10)for(const k of C1)if(k.t&&k.off&&!k.low)k.off=[-k.off[0],k.off[1],k.off[2]];
  run(0,z1);C1.push({t:Math.max(now-.3,C1.at(-1).t+.4),off:[...BEHIND],look:[0,.8,0],fov:54});
  // the beast: gallops in, leaps clean over the hero, gallops off
  const beast=q=>{if(!on(3))return null;const d=(q-T.beast-.62)*10.5;return Math.abs(d)>17?null:V(-m*d,Math.max(0,2.7*(1-(d/8)**2)),P.bz)};
  return{hero:'barb',hs:.74,cz:1,start:[0,0,z0],route,T,basic:true,fx:()=>{if(P.g)P.g.forEach(q=>ev.fx.push({t:q,at:()=>T.pos(q-.2),n:18,kind:'green',pw:1.1}));return ev.fx},sfx:()=>ev.sfx,shakes:()=>ev.shakes,slow:()=>ev.slow,waves:()=>ev.waves,cam:()=>C1,
    foe:q=>{const o=[],b=beast(q);if(b)for(const e of[-2.6,0,2.6]){o.push([b.clone().add(V(e,5.6,0)),2.7,1]);if(e)for(const f of[-2.1,2.1])for(const y of[.6,1.9,3.2])o.push([b.clone().add(V(e*1.06,y,f)),1.2,1])}if(on(6)&&q>T.held-3.2&&q<T.toss+2.6)o.push([V(2.3,2.4,-S-7.6),2.5,1],[V(2.3,4.8,-S-7.4),1.8,1]);return o},
    props:A=>fort(A,{t,S,T,P,on,m,beast,z0})}}

export function makeProps(t,mk,mats,Y,grp,solidGeo){const A={grp},S=FORT(t),put=(k,g)=>{grp.add(g);g.visible=false;return A[k]=g},w='#6b4730';
  if(t>=3){const m=new THREE.InstancedMesh(solidGeo(B=>{B.beam([0,0,-.36],[0,0,.34],.028,C.woodD);B.cone(.07,.24,4,'#ffae3a',0,0,.32,{rx:1.57,layer:'glow',mul:2.4});B.box(.11,.02,.15,'#b8382c',0,0,-.32)}),mats.actor.solid,46);m.frustumCulled=false;m.setColorAt(0,new THREE.Color(1,1,1));for(let i=0;i<46;i++)m.setColorAt(i,new THREE.Color(1,1,1));m.count=0;put('aro',m);m.visible=true}
  if(t>=5)put('beast',mk(B=>king(B,0,0,0,0,1.9)));
  if(t>=8||t<3)A.gb=(t<3?[0]:[0,1,2]).map(i=>{const g=mk(B=>goblin(B,0,0,0,0,.82,{raw:1,armor:t>=12}),i+3);g.visible=false;grp.add(g);return g});
  if(t>=11){put('frame',mk(B=>{for(const q of[-1,1]){B.box(.26,.36,3.6,C.woodD,q*.95,.5,.6);for(const v of[-.6,1.8])B.cyl(.6,.6,.24,9,w,q*1.2,.6,v,{rz:PI/2*q});B.beam([q*.95,.7,-.8],[q*.95,2.3,.1],.22,C.wood);B.beam([q*.95,.7,1.3],[q*.95,2.3,.1],.22,C.wood)}B.beam([-1.1,2.2,.1],[1.1,2.2,.1],.24,C.woodD)}));put('arm',mk(B=>{B.beam([0,.35,-1.1],[0,-1.5,3],.26,C.plank);B.cyl(.75,.55,.35,8,w,0,-1.75,3.15);B.box(.8,.8,.7,C.rockD,0,.1,-1.4)}));put('lever',mk(B=>goblin(B,0,0,0,0,.72,{raw:1})))}
  if(t>=14)put('troll',mk(B=>troll(B,0,0,0,0,2.1,{armor:t>=18})));
  if(t>=17)A.kegs=[0,1,2,3,4].map(i=>{const g=mk(B=>{B.cyl(.4,.4,.85,8,'#8a5430');for(const y of[.12,.6])B.cyl(.43,.43,.09,8,'#3a3d48',0,y,0);B.ball(.13,'#8dff4a',0,.95,0,{layer:'glow',mul:3,d:0})},i+520);g.visible=false;grp.add(g);return g});
  if(t>=20){A.sh=[-4.6,0,4.6].map((x,i)=>{const g=mk(B=>goblin(B,0,0,0,0,.95,{raw:1,w:'staff',hood:1}),i+9);g.position.set(x,i===1?7:4.78,-S);g.rotation.y=PI;grp.add(g);return g});A.balls=[0,1,2,3,4,5].map(i=>{const g=mk(B=>{B.ball(.36,'#8dff4a',0,0,0,{layer:'glow',mul:3});B.cone(.27,1.2,5,'#45d820',0,.1,0,{layer:'glow',mul:1.6})});g.visible=false;grp.add(g);return g})}
  return A}
const m4=new THREE.Matrix4(),qt=new THREE.Quaternion(),one=V(1,1,1),fwd=V(0,0,1),a0=V(),a1=V();
function fort(A,{t,S,T,P,on,m,beast,z0}){const N=t<5?22:46,e=ARR(t,on),D0=T.r0;
  const aim=Array.from({length:N},(_,i)=>{const k=(i+.5)/N,side=i%2?1:-1;return{T:(T.arrows||0)+k*(t<5?1.9:Math.max(2.2,(z0-e)/3))+.02,to:V(side*(.9+2.6*((i*.618)%1))+(side*m>0?.5:0),.3,lerp(z0,e,k)-1.2+2.2*((i*.377)%1)),fr:V((i%5-2)*2.2,15,-13)}});
  const down=V();
  return(q,p,idle)=>{const off=!!idle;
    if(A.aro){let n=0;if(!off&&on(2))for(const a of aim){const u=(a.T-q)/.6;if(u>1||q>a.T+2.6)continue;a0.copy(a.to).addScaledVector(a.fr,Math.max(0,u));a1.copy(a.fr).negate().normalize();const s=q>a.T+2?1-(q-a.T-2)/.6:1;A.aro.setMatrixAt(n++,m4.compose(a0,qt.setFromUnitVectors(fwd,a1),down.setScalar(Math.max(.01,s))))}A.aro.count=n;if(n)A.aro.instanceMatrix.needsUpdate=true}
    if(A.beast){const b=off?null:beast(q);A.beast.visible=!!b;if(b){A.beast.scale.setScalar(lerp(.6,1,VIEW.k));A.beast.position.copy(b);if(!b.y)A.beast.position.y=Math.abs(Math.sin(q*11))*.35;A.beast.rotation.set(b.y?.055*(q-T.beast-.62)*10.5:Math.sin(q*22)*.05,-m*PI/2,0,'YXZ')}}
    if(A.gb)A.gb.forEach((g,i)=>{g.visible=on(4)||!!P.vault;if(!g.visible)return;const b=P.b?P.b[i]:[i-1,S+4];if(off){g.position.set(b[0],Math.max(0,Math.sin(uTime()*5+i*2))*.12,b[1]);g.rotation.y=.2*(i-1);g.scale.set(1,1,1);return}const d=q-P.bt[i];let y=1;if(d>-.05&&d<.7){y=1-.55*Math.exp(-Math.max(0,d)*7)*Math.cos(d*16)}g.position.set(b[0],d<0?Math.max(0,Math.sin(q*7+i*2))*.12:0,b[1]);g.scale.set(1/Math.sqrt(y),y,1/Math.sqrt(y));g.rotation.y=Math.atan2(p.x-b[0],p.z-b[1])});
    if(A.frame){const v=on(5);A.frame.visible=A.arm.visible=A.lever.visible=v;if(v){const c=P.c||[cat(t),fireZ(t)],z=c[1]-3.05,sw=off||q<T.fly?0:q>T.fly+3?Math.max(0,1-(q-T.fly-3)/1.2):Math.min(1,(q-T.fly)/.16);A.frame.position.set(c[0],0,z-.1);A.arm.position.set(c[0],2.2,z);A.arm.rotation.x=-1.75*sw+(!off&&q>T.fly+.16&&q<T.fly+3?.2*Math.exp(-(q-T.fly)*3)*Math.sin((q-T.fly)*18):0);A.lever.position.set(c[0]-2,Math.abs(Math.sin((off?uTime():q)*6))*.12,z+1.4);A.lever.rotation.y=1.6}}
    if(A.troll){A.troll.visible=on(6);const w=off||!on(6)?-9:q-T.toss;A.troll.position.set(2.3,0,-S-7.6);A.troll.rotation.set(w<-.6||w>1.4?.05*Math.sin((off?uTime():q)*3):w<0?.36*ss(-.6,-.1,w):.36-.85*ss(0,.15,w)*(1-ss(.6,1.3,w)),w>.3&&w<5?ss(.3,1,w)*PI*.8:0,0,'YXZ')}
    if(A.kegs)A.kegs.forEach((g,i)=>{const k=P.k?.[i];g.visible=on(7)&&!!k&&(off||q<k.t||q>k.t+5);if(g.visible)g.position.set(k.x,wall(t)[1],k.z)});
    if(A.sh){A.sh.forEach((g,i)=>{g.visible=on(8);g.position.y=(i===1?7.05:4.78)+Math.max(0,Math.sin((off?uTime():q)*8+i*2))*.22});A.balls.forEach((g,i)=>{const T0=P.g?.[i],k=off||!T0?-1:(q-T0+.7)/.7;g.visible=k>0&&k<1;if(g.visible){const b=T.pos(T0-.2);g.position.copy(A.sh[i%3].position).add(V(0,1.2,0)).lerp(b,k);g.position.y+=2.6*4*k*(1-k);g.rotation.set(q*7,q*5,0)}})}}}
let clock=0;const uTime=()=>clock;export const setClock=t=>{clock=t};

// Tier 25 and up: the film's route. Until the boss is bought the king stays asleep and the run ends with a jump off the keep.
export function filmClip(th,t){const F={...CLIPS.goblin,route:inStyle(CLIPS.goblin.route,{climb:'long',armj:1,dive:1,glide:'long'})},flow=(k,T)=>[{t:0,off:[...BEHIND],look:[0,.7,-.6],fov:54},...k.filter(q=>q.t>1.5&&q.t<T-1.2),{t:T-.2,off:[...BEHIND],look:[0,.8,0],fov:54}],mood=F.mood;
  const quick=r=>r.map(s=>s.a==='ready'?{...s,d:.25}:s.id==='end'?{...s,d:th>=9&&t>=30?3.4:1.1,name:th>=9&&t>=30?s.name:undefined}:s);
  if(th>=9&&t>=30)return{...F,route:quick(F.route),full:true,mood,foe:q=>F.foe(q,false),fx:c=>{const e=c.byId('end').t0,o=F.fx(c).filter(f=>!(f.t>e+.3&&f.t<e+2.4&&f.at.z>-10));[[.45,-5,3.4,1],[.95,0,4.6,1.5],[1.15,-3.4,3.6,1.8],[1.4,.8,3,1.2],[1.6,-5,5.4,1.6],[1.9,-1,3.8,1.6]].forEach(([t,x,y,s])=>{const at=V(x,y,-13);o.push({t:e+t,at,n:Math.round(24*s),kind:'blast',pw:1.1*s,sz:1.25*s},{t:e+t,at,n:30,kind:'ember',pw:s,sz:1.3*s},{t:e+t+.05,at,n:22,kind:'rock',pw:1.4*s,sz:1.2*s})});return o},slow:c=>[...F.slow(c).slice(0,-1),[c.byId('end').t0+.75,c.byId('end').t0+1.75,.5]],
    // the last shot runs ahead of the hero and looks back up at the castle going off behind
    cam:c=>{const e=c.byId('end').t0,K={off:[-2.6,2,-9],look:[1,3.9,3.4],hold:7,fov:74,low:1,big:1};return flow([...F.cam(c).filter(k=>k.t<c.byId('roll').t0-.45),{t:c.byId('roll').t0+.1,...K},{t:e+2.05,...K}],c.T)}};
  const drop=new Set(['fall','armj','arm','hop2','crown']),route=quick(F.route).filter(s=>!drop.has(s.id)).map(s=>s.id==='climb'?{...s,name:'Climb the black keep'}:s.id==='top'?{...s,d:1.5,name:"Steal the king's flag",face:.75}:s.id==='dive'?{...s,d:.95,arc:2.6}:s);
  let S0=null;const cut=c=>{const a=c.byId('climb').t0,b=c.byId('dive').t0,e=c.byId('end').t0;return x=>x.t===undefined?x[0]<a+.01||x[0]>b&&x[0]<e:x.t<a+.01||x.t>b&&x.t<e},K=(f,c)=>{const k=cut(c);return f(shim(c)).filter(k)};
  return{...F,route,solo:true,boss:undefined,actors:o=>F.actors({...o,ch:shim(o.ch),solo:true}),mood:()=>['blood',.35],fx:c=>K(F.fx,c),waves:c=>K(F.waves,c),flash:()=>[],cards:()=>[],shakes:c=>K(F.shakes,c),slow:c=>F.slow(shim(c)).filter(s=>s[0]<c.byId('climb').t0),sfx:c=>K(F.sfx,c),foe:q=>F.foe(q,true),
    cam:c=>flow([...F.cam(shim(c)).filter(k=>k.t<c.byId('climb').t0+1.6||k.t>c.byId('glide').t0+.1),{t:c.byId('top').t0+.3,off:[-6.4,2.4,6.4],look:[0,.6,0],fov:62},{t:c.byId('dive').t0+.2,off:[-6.6,3.4,7.4],look:[.6,-.6,0],fov:62}].sort((a,b)=>a.t-b.t),c.T)}}
// stands in for a compiled route when parts of it were left out: missing steps are never reached
const far={t0:1e6,t1:1e6+1,d:1,from:V(),end:V()};export const shim=c=>({...c,pos:c.pos,byId:id=>c.byId(id)||far});
