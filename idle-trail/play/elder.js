// What an adventurer does at the giant tree. Tiers 1-24 use routes made here from the thrills you own; tier 25 and up play the film's route.
// The way through: over the toadstools, up the spiral stair, blown off it by the waking tree, across the sky on floating islands, through the
// treehouses, round the trunk on a vine, up over the crown with the fireflies, and down in one dive to the glowing pool.
import * as THREE from 'three';
import {V,lerp,clamp,ss,hash} from '../src/kit.js';
import {dims,dragonPath,bend} from '../src/tree.js';
import {floatIsle} from '../src/env.js';
import {CLIPS} from '../src/clips.js';
import {WOOD} from './land.js';
import {BEHIND} from './routes.js';
import {inStyle} from './ways.js';

export const THRILLS=[{at:1,name:'Vine swing'},{at:3,name:'Mushroom bounce'},{at:5,name:'Race up the stair'},{at:8,name:'Treehouse leap'},{at:11,name:'Carried by fireflies'},{at:14,name:'Dive into the glowing pool'},{at:17,name:'Blown sky high'},{at:20,name:'Floating islands'},{at:30,name:'Final boss: Umbra'}];
export const LOOKS=[[1,'Climbing tree'],[5,'Treehouse oak'],[7,'Treehouse lookout'],[10,'Treehouse village'],[15,'Ancient tree'],[20,'Elven tree'],[25,'Elder tree'],[30,'Crown of stars']];
const PI=Math.PI,TAU=PI*2,cy=(a,r,y)=>V(Math.cos(a)*r,y,Math.sin(a)*r),flat=(p,q)=>V(q.x-p.x,0,q.z-p.z).normalize();
// where the pieces of the tree are at a tier (src/tree.js puts them there)
export function spots(t){const{H,R,CR,rad}=dims(t),turns=t<10?1.6:t<20?2.1:2.6,top=H*.92,wide=turns*6.28,L=WOOD(t),st=u=>{const y=.2+u*top;return cy(1.3+u*wide,rad(y)+.72*(t>=20?1.15:1),y+.13)},uAt=(a,k)=>(a-1.3+TAU*k)/wide,at=(a,h,r,up=0)=>cy(a,CR*r,H*h+up);
  // a and b: the two platforms the treehouse leap joins; k: which time round the stair passes a
  // rr: how far from its middle the deck of a house is run round
  const[a,b,ka,s,k]=t<10?[at(.75,.72,.62),null,.75,.95,1]:t<15?[at(.75,.55,.66),at(2.1,.72,.6),.75,1.05,1]:t<20?[at(5.75,.84,.8),at(1.75,.8,.8),-.533,1.05,2]:[at(-.25,.5,.9,1),at(1.85,.66,.9,1),-.25,.95,2],rr=t<20?1.68*1.05:1.71;
  return{H,R,CR,L,st,uAt,rr,turn:TAU/wide,a,b,ka,s,k,edge:r=>H+CR*.28+CR*.58*Math.sqrt(Math.max(0,1-(r/CR)**2))+CR*.1,pool:V(R*2.9,.02,R*1.2),face:{y:.2+((-.51+6.28*1.5)/wide)*top+.9,s:R*.4},rad:y=>rad(y),isl:[cy(.72,CR*1.5,H*.66),cy(1.12,CR*1.72,H*.84),cy(.12,CR*1.74,H*.98)]}}
const caps=(t,m)=>{const L=WOOD(t);return t<5?[V(-.9*m,.9,L+3.7),V(.9*m,1.3,L+2),V(-.7*m,1.7,L+.4)]:[V(-1.5*m,1.3,L+3.7),V(1.4*m,2,L+1.7),V(-.9*m,2.7,L-.2)]};

export function basicClip(t,th,Y,v=0){const s=Y.s,z0=Y.z0/s,z1=Y.z1/s,G=spots(t),{H,R,CR,L}=G,on=n=>th>=n&&t>=THRILLS[n-1].at,pick=(k,n)=>Math.floor(hash(v*5.3+.7,k*2.3)*n)%n,m=pick(1,2)?-1:1,route=[],T={},P={},FO=on(8)?G.isl.flatMap(q=>[[q.clone().add(V(0,-2.3,0)),1.3,0],[q.clone().add(V(0,4.6,0)),1.9,0],...[0,1,2,3,4,5].map(i=>[q.clone().add(cy(i*PI/3,1.7,-.55)),.85,0])]):[],ev={fx:[],sfx:[],shakes:[],slow:[],waves:[],cam:[]},C=ev.cam;let now=0,p=V(0,0,z0);
  const add=(id,o,to)=>{T[id]=now;route.push(o);now+=o.d;p=(to||(o.fn?o.fn(1):V(...(Array.isArray(o.to?.[0])?o.to.at(-1):o.to||p.toArray())))).clone();return T[id]},gold=(n,nt)=>({name:THRILLS[n-1].name,gold:1,nt}),run=(q,sp=4.9)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d>.15)add('r'+now.toFixed(3),{d:d/sp,a:'run',to:[q.toArray()]})},
    way=(id,to,D,arc,o={})=>{if(!o.quick)add(id+'0',{d:o.c||.45,a:'charge'});add(id,{d:D,a:'way',to:to.toArray(),arc,...o.g,...o.s},to)},puff=(q,k=1,c='dust')=>{ev.fx.push({t:now,at:q.clone().add(V(0,.1,0)),n:Math.round(16*k),kind:c,pw:1.1*k});ev.waves.push({t:now,at:q.clone().add(V(0,.08,0)),s:3+k,c:'#ffe6a0'})};
  C.push({t:0,off:[...BEHIND],look:[0,.7,-.6],fov:54});
  const high=on(3),mouth=on(7),M=caps(t,m),uF=G.uAt(.78,1),uA=G.uAt(G.ka-1.05,G.k),uTop=mouth?uF:on(4)?uA:(()=>{let u=0;for(let k=0;k<4;k++){const q=G.uAt(.4,k);if(q<=.97)u=q}return u})();
  const u0=Math.max(.02,uTop-G.turn*.66); // the last toadstool throws the hero as far up as leaves a good part of a turn to run
  const G0=t<5?cy(2.15,2.3+R,0):cy(1.0,R*1.75+2.3,0);
  const cs=high?Math.cos(1.3+u0/G.turn*TAU)<-.2?-1:1:m; // the side the camera is on: where the hero comes down
  // 1. off three toadstools, higher each time
  if(on(2)){run(V(M[0].x*.4,0,M[0].z+1.7));P.m=M;P.mt=[];M.forEach((q,i)=>{add('m'+i,{d:[.62,.72,.8][i],a:i?'flip':'jump',spin:(pick(2+i,2)?1:-1)*(i===2&&t>=10?2:1),to:q.toArray(),arc:[1.3,t<5?1.5:2.3,t<5?1.8:3.1][i],...(i===1?gold(2,.45):{})});P.mt.push(now);ev.sfx.push([now,'boing',1+i*.2]);ev.fx.push({t:now,at:q,n:12,kind:'leaf',pw:.9});ev.waves.push({t:now,at:q.clone().add(V(0,.1,0)),s:2.6,c:['#ff9ac4','#8ff0e0','#dcb0ff'][i]})});
    const E=high?G.st(u0):G0;add('m3',{d:high&&u0>.1?1.25:.9,a:'flip',spin:pick(6,2)?1:-1,to:E.toArray(),arc:high&&u0>.1?2.6:t<5?1.2:2.2});puff(E,.7);
    C.push({t:T.m0-.1,off:[5.4*cs,2,6.4],look:[0,.5,-.6],fov:56},{t:T.m1+.5,off:[6*cs,2.4,5.8],look:[0,.3,-.8],fov:60},{t:T.m3+(high?.7:.4),...(high?{cyl:[8,.45,2.2]}:{off:[5.6*m,2.6,6.8]}),look:[0,.3,-.4],fov:62})}
  else run(high?G.st(u0):G0);
  // 2. up the stair
  if(high){let len=0;for(let i=0,a=G.st(u0);i<40;i++){const b=G.st(lerp(u0,uTop,(i+1)/40));len+=a.distanceTo(b);a=b}const D=clamp(len/6.4,1.8,3.9);add('stair',{d:D,a:'run',fn:k=>G.st(lerp(u0,uTop,k)),free:1,...gold(3,D*.5)});
    for(let i=1;i<6;i++)ev.fx.push({t:T.stair+D*i/6,at:G.st(lerp(u0,uTop,i/6)),n:5,kind:'dust',pw:.6});C.push({t:T.stair+.25,cyl:[8,.55,2],look:[0,.7,0],fov:58},{t:now-.4,cyl:[8,.4,1.4],look:[0,.7,0],fov:58})}
  // 3. the tree wakes up and blows the hero off the stair
  if(mouth){const out=cy(.78,1,0),from=p.clone(),isles=on(8),E=isles?G.isl[0].clone().add(V(0,.52,0)):null,A=rimA(),to=E||A;P.wake=now;add('face',{d:1.05,a:'freeze',face:t=>.78+PI*ss(0,.25,t-T.face)});const O=isles?3.4:CR*1.25,U=isles?3:H*.28,D=isles?1.9:2.9;
    add('gust',{d:D,a:'float',free:1,fn:k=>{const w=from.clone().lerp(to,ss(0,1,k)),q=Math.sin(k*PI);return w.addScaledVector(out,q*O).add(V(0,q*U,0))},face:t=>t*3,...gold(7,.6)});puff(to,1);
    const F=cy(.78,G.rad(G.face.y)+1,G.face.y-G.face.s);for(let i=0;i<7;i++)ev.fx.push({t:T.gust-.25+i*.12,at:F,n:22,kind:'leaf',pw:1.2,dir:V(6,1.5,6),sz:1.4});ev.sfx.push([T.face+.05,'giant',.8],[T.gust-.15,'wind',2]);ev.shakes.push([T.face+.1,.7],[T.gust-.1,1.4],[now,.6]);
    C.push({t:T.face+.2,cyl:[10,.4,-.8],look:[0,3,0],fov:68,low:1,hold:5.2},{t:T.gust+.5,cyl:[8,.6,-.6],look:[0,.8,0],fov:66,low:1},{t:now-.2,cyl:[7.4,.5,2.6],look:[0,.4,0],fov:62});
    // 4. from island to island
    if(isles){P.i=[];G.isl.forEach((q,i)=>{const e=q.clone().add(V(0,.52,0));if(i)add('i'+i,{d:1.05,a:'flip',spin:(pick(8+i,2)?1:-1)*(pick(3,3)===1?2:1),to:e.toArray(),arc:2.8,free:1,...(i===1?gold(8,.5):{})});P.i.push(now);puff(e,.8,'leaf');if(i<2)add('c'+i,{d:.26,a:'crouch'})});ev.sfx.push([T.i1,'whoosh',.8],[T.i2,'whoosh',.8]);
      C.push({t:T.i1+.4,cyl:[8,.7,1.6],look:[0,.2,0],fov:64},{t:T.i2+.6,cyl:[7.6,.5,2.2],look:[0,0,0],fov:64});way('drop',A,1.7,1.6,{c:.35,s:{free:1}});puff(A,.9);C.push({t:now-.4,cyl:[8,.55,2.4],look:[0,.1,0],fov:60})}}
  function rim(P,w){return P.clone().add(cy(w,G.rr,0))}
  function rimA(){return rim(G.a,G.ka+(mouth?.35:-1.4))}
  function round(id,P,w0,w1){add(id,{d:Math.abs(w1-w0)*G.rr/5.2,a:'run',free:1,fn:k=>rim(P,lerp(w0,w1,k))})}
  // 5. through the treehouses
  let dir=1;if(on(4)){const A=rimA();if(!mouth){way('tl',A,1.25,2.1,{c:.4,s:{free:1},...(G.b?{}:{g:gold(4,.6)})});puff(A,.8);C.push({t:T.tl+.2,cyl:[8,.5,1.8],look:[0,.4,0],fov:58})}
    const w0=G.ka+(mouth?.35:-1.4);if(G.b){const B=G.b,W=bend(G.a,B,G.rr,t>=20?.75:-.6),wA=G.ka+1.45,aB=G.ka+W.wb-W.wa;round('ra',G.a,w0,wA);const D=clamp(W.len/5.6,.7,2.2);add('walk',{d:D,a:'run',free:1,fn:W.at,...gold(4,D*.45)});P.wk=[T.walk,now];for(let i=1;i<5;i++)ev.sfx.push([T.walk+D*i/5,'knock',.35]);C.push({t:T.walk+.2,cyl:[8,.5,1.9],look:[0,.5,0],fov:58},{t:Math.max(T.walk+.3,now-.1),cyl:[8,.3,1.8],look:[0,.5,0],fov:58});round('rb',B,aB-1.45,aB+.15)}
    else round('ra',G.a,w0,G.ka+1.1)}
  // 6. the vine: from up in the tree all the way round the trunk, or along the ground beside it
  const fly=on(5)&&on(4),back=cy(-PI/2,L-.6,0);
  if(on(1)){let S=p.clone();if(!high){S=t<5?cy(2.35,2+R,1.25):cy(.85,R*1.75+2.5,2.1+R*.55);if(t>=5)dir=-1;add('grab',{d:.5,a:'jump',to:S.toArray(),arc:.5,free:1})}else{const q=cy(Math.atan2(p.z,p.x)+dir*.12,Math.hypot(p.x,p.z)+1.5,p.y+.4);add('grab',{d:.45,a:'jump',to:q.toArray(),arc:.8,free:1});S=q}
    const E=fly?cy(4.35,CR*1.16,H*.6):t<5?cy(4.35,2.6+R,0):back,a0=Math.atan2(S.z,S.x);let a1=Math.atan2(E.z,E.x);while((a1-a0)*dir<.4)a1+=TAU*dir;const r0=Math.hypot(S.x,S.z),r1=Math.hypot(E.x,E.z),far=high?Math.max(CR*1.2,R*1.75+3.2):Math.max(r0,r1)+.5,dip=high?(fly?H*.2:Math.max(.5,Math.min(S.y/2-1.5,3))):t<5?.35:Math.max(.2,S.y/2-1.1-R*.25),D=high?clamp(Math.abs(a1-a0)*far/8.6,1.9,2.9):t<5?1.55:1.9;
    P.piv=cy((a0+a1)/2,CR*(high?.62:.5),high?H+CR*.1:H*(t<5?1.05:.95));P.sw=[now,now+D];add('swing',{d:D,a:'hang',free:1,fn:k=>{const q=(1-Math.cos(k*PI))/2*.75+k*.25,b=Math.sin(q*PI),r=lerp(r0,r1,q)+(far-(r0+r1)/2)*b;return cy(lerp(a0,a1,q),r,lerp(S.y,E.y,q)-dip*b)},face:q=>{const k=clamp((q-T.swing)/D),a=lerp(a0,a1,k);return Math.atan2(-Math.sin(a)*dir,Math.cos(a)*dir)},...gold(1,D*.45)},E);
    ev.sfx.push([T.swing,'whoosh',1.4],[T.swing+D*.5,'whoosh',.9]);if(high)C.push({t:T.swing+.15,cyl:[7.6,.55*dir,1.6],look:[0,.5,0],fov:60},{t:now-.3,cyl:[7.8,.35*dir,1],look:[0,.3,0],fov:64});else C.push({t:T.swing-.2,cyl:[7.6,.7*dir,.6],look:[0,2.2,0],fov:68,low:1,big:1,hold:6},{t:T.swing+D*.5,cyl:[7.4,.5*dir,-.2],look:[0,2.4,0],fov:72,low:1,big:1,hold:6},{t:now-.1,cyl:[7.8,.2*dir,.6],look:[0,1.4,0],fov:66,low:1,hold:4}); // from below, so that the swing stands against the sky
    if(!fly){add('swland',{d:.3,a:'land',face:PI});ev.shakes.push([T.swland,.5]);puff(E,.9)}}
  // 7. the fireflies catch the hero and carry them up over the crown
  if(fly){const S=p.clone(),r0=Math.hypot(S.x,S.z),a0=Math.atan2(S.z,S.x)+TAU,a1=.4+TAU,rE=CR*.66,E=cy(.4,rE,G.edge(rE)),D=2.9;P.fly=[now-.25,now+D];add('flies',{d:D,a:'float',free:1,fn:k=>cy(lerp(a0,a1,ss(0,1,k)*.6+k*.4),lerp(lerp(r0,CR*1.34,ss(0,.4,k)),rE,ss(.62,1,k)),lerp(S.y,E.y+1.5*(1-ss(.85,1,k)),ss(0,.8,k))),face:q=>-lerp(a0,a1,clamp((q-T.flies)/D)),...gold(5,.8)});puff(E,.8,'leaf');ev.sfx.push([T.flies,'chime',.8],[T.flies+1.2,'chime',.6]);
    for(let i=0;i<9;i++)ev.fx.push({t:T.flies+i*.3,at:()=>T.pos(T.flies+i*.3).add(V(0,.4,0)),n:7,kind:'spark',pw:1.6,sz:1.7});C.push({t:T.flies+.4,cyl:[8.6,.5,.6],look:[0,.5,0],fov:62},{t:T.flies+2.2,cyl:[8,.4,2.4],look:[0,.2,0],fov:62});
    // 8. one long dive into the pool, or down on a golden leaf until that is bought
    if(on(6)){const A=p.clone(),B=G.pool.clone().setY(-.3),D=1.75,E=cy(-.72,L-.4,0),k0=pick(4,3);add('brink',{d:.55,a:'ready',face:PI/2-.4});add('dive',{d:D,a:k0===1?'skyfall':'flip',spin:k0===2?-3:3,free:1,fn:k=>{const w=1-(1-k)**2.4;return V(lerp(A.x,B.x,w),lerp(A.y,B.y,k**2.3)+1.7*Math.sin(Math.min(1,k*1.9)*PI),lerp(A.z,B.z,w))},...gold(6,D-.25)});P.dive=now;
      const W=G.pool.clone().setY(.2);ev.fx.push({t:now,at:W,n:44,kind:'splash',pw:1.9,sz:2.1},{t:now,at:W,n:26,kind:'blue',pw:1.5,sz:1.5,dir:V(0,7,0)});for(let i=0;i<3;i++)ev.waves.push({t:now+i*.13,at:W,s:3+i*1.6,c:'#8ff0ff',d:.9});ev.sfx.push([T.dive+.1,'whoosh',1.4],[now,'splash',1.6],[now,'boom',.6]);ev.shakes.push([now,1.6]);ev.slow.push([T.dive+.25,T.dive+.55,.45]);
      add('under',{d:.42,a:'float',free:1,fn:k=>V(B.x,-.3-.9*Math.sin(k*PI),B.z)});add('spout',{d:1.45,a:'flip',spin:pick(7,2)?2:-2,to:E.toArray(),arc:4.4,free:1});ev.fx.push(...[0,1,2,3].map(i=>({t:T.spout+i*.1,at:W.clone().add(V(0,i*1.2,0)),n:16,kind:'splash',pw:1.3,sz:1.7,dir:V(1,7,-2)})));ev.sfx.push([T.spout,'splash',1.1]);puff(E,1);ev.shakes.push([now,.7]);
      C.push({t:T.brink+.2,cyl:[8,.7,2],look:[0,.3,0],fov:60},{t:T.dive+.5,cyl:[7,.75,1.4],look:[0,-.6,0],fov:68},{t:P.dive-.05,cyl:[7.4,.6,2.8],look:[0,.2,0],fov:64},{t:T.spout+.6,cyl:[8,-.5,1.6],look:[0,.2,0],fov:62});run(cy(-1.15,L-.5,0),5.6)}
    else{const A=p.clone(),D=3.3;P.leaf=[now+.35,now+.35+D];add('up',{d:.35,a:'crouch'});add('leaf',{d:D,a:'glide',free:1,fn:k=>cy(lerp(.4,-PI/2,ss(0,1,k)*.5+k*.5),lerp(lerp(rE,CR*1.42,ss(0,.3,k)),L-.8,ss(.55,1,k)),lerp(A.y+1.2*Math.sin(Math.min(1,k*3)*PI)*.8,0,k**1.2)),face:q=>{const a=lerp(.4,-PI/2,clamp((q-T.leaf)/D));return Math.atan2(Math.sin(a),-Math.cos(a))}});for(let i=0;i<12;i++)ev.fx.push({t:T.leaf+i*.27,at:()=>T.pos(T.leaf+i*.27).add(V(0,1.2,0)),n:3,kind:'leaf',pw:.6});ev.sfx.push([T.leaf,'wind',3]);puff(p,.8);C.push({t:T.leaf+.5,cyl:[8.4,.4,1],look:[0,.4,0],fov:62},{t:now-.4,cyl:[8,.3,1.4],look:[0,.4,0],fov:58})}}
  if(!on(1)&&!high){const r=R*1.75+2.4;for(const a of[.2,-.5,-1.1])run(cy(a,t<5?3:r,0))}
  run(V(0,0,z1),5.2);C.push({t:Math.max(now-.3,C.at(-1).t+.4),off:[...BEHIND],look:[0,.8,0],fov:54});
  return{hero:'elf',hs:.74,cz:1,start:[0,0,z0],route,T,basic:true,fx:()=>ev.fx,sfx:()=>ev.sfx,shakes:()=>ev.shakes,slow:()=>ev.slow,waves:()=>ev.waves,cam:()=>C,foe:()=>FO,props:A=>wood(A,{t,G,T,P,on,m})}}

const RED=['#ff6fa8','#4fe0d0','#c98bff'];
const golden=B=>{const P=(u,v)=>V(v*Math.sin(Math.min(1,u*1.15)*PI)**.8*1.05,.4-1.1*(u-.5)**2-Math.abs(v)*.34,(u-.5)*3.1);for(let i=0;i<8;i++)for(const q of[-1,1]){const a=P(i/8,0),b=P((i+1)/8,0),c=P(i/8,q),e=P((i+1)/8,q);for(const t of[[a,b,e],[a,e,c]]){const k=i%2?'#ffd257':'#f5b93a';B.tri(...t,k);B.tri(t[0],t[2],t[1],k)}}B.tube([P(0,0).add(V(0,-.02,-.6)),P(.3,0),P(.7,0),P(1,0)].map(v=>v.add(V(0,.05,0))),.05,5,'#b97a1c')};
export function makeProps(t,mk,mats,Y,grp,solidGeo){const A={grp},put=(k,g)=>{grp.add(g);g.visible=false;return A[k]=g},G=spots(t);
  if(t>=3){const z=t<5?.62:1;A.ms=caps(t,1).map((p,i)=>{const h=p.y/z,g=mk(B=>{B.cyl(.34,.55,h-.4,8,'#efe8d6',0,-h,0);B.cyl(.24,1.5,.78,11,RED[i],0,-.78,0,{jit:.06});B.cyl(1.5,1.05,.18,11,'#f5e6d8',0,-.95,0);for(let k=0;k<9;k++){const a=k*2.4,r=.26+k*.11;B.ball(.16,'#fff6e0',Math.cos(a)*r,-.09-r*.45,Math.sin(a)*r,{sq:[1,.4,1],layer:'glow',mul:1})}},i+2);g.scale.setScalar(z);grp.add(g);return g})}
  put('vine',mk(B=>{B.cyl(.055,.055,1,6,'#6f9a4c',0,0,0,{rx:PI/2});for(let k=0;k<9;k++)B.box(.2,.03,.05,k%2?'#8fc458':'#5d9144',(k%2?.09:-.09),0,k/9+.05,{rz:k%2?.4:-.4})}));
  if(t>=11){const m=new THREE.InstancedMesh(solidGeo(B=>B.ball(.075,'#ffe88a',0,0,0,{layer:'glow',mul:2.6,d:0})),mats.actor.solid,54);m.frustumCulled=false;m.castShadow=false;m.setColorAt(0,new THREE.Color(1,1,1));for(let i=0;i<54;i++)m.setColorAt(i,new THREE.Color(1,1,1));put('flies',m);m.visible=true;put('leaf',mk(golden))}
  if(t>=17){const f=G.face,r=G.rad(f.y)*.98,s=f.s,g=mk(B=>{for(const q of[-1,1])B.ball(s*.44,'#fff0a0',q*s*.95,s*1.08,r*.9+s*.3,{layer:'glow',mul:5,ry:0,rough:0});B.ball(s*.62,'#ff9a3c',0,-s,r*.95+s*.12,{sq:[1.15,.9,.5],layer:'glow',mul:1.6,ry:0});B.ball(s*.46,'#fff0b0',0,-s,r*.95+s*.3,{sq:[1.1,.85,.4],layer:'glow',mul:2.4,ry:0})});g.position.y=f.y;g.rotation.y=.78;put('face',g)}
  if(t>=20)A.isles=G.isl.map((p,i)=>{const g=mk(B=>floatIsle(B,0,0,0,1.02,25),i+20);g.position.copy(p);grp.add(g);return g});
  return A}
const m4=new THREE.Matrix4(),qt=new THREE.Quaternion(),sc=V(),a0=V();let clock=0;export const setClock=t=>{clock=t};
function wood(A,{t,G,T,P,on,m}){const z=t<5?.62:1,M=caps(t,m),piv=P.piv||cy(.2,G.CR*.6,G.H);
  return(q,p,idle)=>{const off=!!idle,u=off?clock:q;
    if(A.ms)A.ms.forEach((g,i)=>{g.visible=on(2);if(!g.visible)return;const e=off||!P.mt?9:q-P.mt[i],s=e<-.14||e>1.4?1+.02*Math.sin(u*2+i):e<0?1-.45*(1+e/.14):1+.38*Math.exp(-e*4)*Math.sin(e*20-1.2),w=z/Math.sqrt(Math.max(.4,s));g.position.copy(M[i]);g.scale.set(w,z*s,w)});
    {const g=A.vine,w=off||!P.sw?0:ss(P.sw[0]-.42,P.sw[0],q)*(1-ss(P.sw[1]-.02,P.sw[1]+.9,q)),L=G.H*(t<5?.5:.42);g.visible=on(1);a0.copy(piv).add(V(Math.sin(u*1.3)*.35,-L,Math.cos(u*1.1)*.35));if(w)a0.lerp(sc.copy(p).add(V(0,.8,0)),w);g.position.copy(piv);g.scale.set(1.2,1.2,Math.max(.1,piv.distanceTo(a0)));g.lookAt(g.parent.localToWorld(a0.clone()))}
    if(A.flies){const w=off||!P.fly?0:ss(P.fly[0]-.9,P.fly[0]+.2,q)*(1-ss(P.fly[1]-.3,P.fly[1]+.7,q)),n=on(5)?54:18;for(let i=0;i<n;i++){const h=(i*.618)%1,k=(i*.377)%1,a=i*2.4+u*(.25+h*.3),r=G.CR*(1.08+.24*k);a0.copy(cy(a,r,G.H*(.35+.6*h)+Math.sin(u*1.4+i)*.5));if(w){const b=i*2.4+u*(3.4+h*2),c=.7+.95*k;sc.set(p.x+Math.cos(b)*c,p.y+.05+1.35*h+Math.sin(u*5+i)*.12,p.z+Math.sin(b)*c);a0.lerp(sc,clamp(w*1.6-h*.6))}A.flies.setMatrixAt(i,m4.compose(a0,qt.identity(),sc.setScalar((.8+.5*Math.max(0,Math.sin(u*4+i*1.7)))*(1-.42*w))))}A.flies.count=n;A.flies.instanceMatrix.needsUpdate=true}
    if(A.leaf){const L=P.leaf,k=off||!L?-1:q-L[0];A.leaf.visible=k>-.5&&k<L?.[1]-L?.[0]+.6;if(A.leaf.visible){A.leaf.position.copy(p).add(V(0,.98+Math.max(0,-k)*5+Math.max(0,q-L[1])*6,0));A.leaf.rotation.set(.12*Math.sin(u*2.6),Math.atan2(p.x-(A.lx??p.x),p.z-(A.lz??p.z)-.001),.2*Math.sin(u*2),'YXZ');A.lx=lerp(A.lx??p.x,p.x,.2);A.lz=lerp(A.lz??p.z,p.z,.2)}}
    if(A.face){const w=off||P.wake===undefined?0:ss(P.wake,P.wake+.3,q)*(1-ss(P.wake+2.2,P.wake+3,q));A.face.visible=on(7)&&w>.02;if(A.face.visible){const k=1+.03*Math.sin(q*31);A.face.scale.set(k,k*(.55+.45*w),1)}}
    if(A.isles)A.isles.forEach((g,i)=>{g.visible=on(8);const e=off||!P.i?9:q-P.i[i];g.position.copy(G.isl[i]);g.position.y+=e>0&&e<1.6?-.45*Math.exp(-e*2.6)*Math.sin(e*7):0})}}

// Tier 25 and up: the film's route. Until the boss is bought the red dragon only gives a ride, and the hero steps off onto a leaf.
const SEAT=.09;let made=null;const film=()=>{if(!made){Object.assign(CLIPS.tree,CLIPS.tree.build({dragonP:dragonPath(),seat:SEAT}));made=CLIPS.tree}return made};
export function filmClip(th,t){const F=film(),full=th>=9&&t>=30,NAME={duel:'Duel with Umbra'},base=inStyle(F.route,{st:1,crown:1}).map((s,i)=>i===0?{...s,d:.3}:s.id==='end'?{...s,d:.6}:s.id==='cheer'?{...s,d:full?1.3:.4}:NAME[s.id]?{...s,name:NAME[s.id]}:s),flow=(k,T)=>[{t:0,off:[...BEHIND],look:[0,.7,-.6],fov:54},...k.filter(q=>q.t>1.5&&q.t<T-1.2),{t:T-.2,off:[...BEHIND],look:[0,.8,0],fov:54}];
  const body=q=>{const h=F.hA(q),D=F.D,o=[];for(let i=1;i<22;i++){const a=h-D.body*SEAT-i*2.6;if(a>.2&&a<D.len-.2)o.push([D.P(a),1.7,0])}o.push([D.P(h+.8),1.8,0]);return o};
  // on the dragon the camera flies ahead of the hero and looks back past them, well clear of its head
  const eye=c=>{const E=c.byId('eye').t0;return[{t:c.byId('tip').t0+.6,cyl:[8.5,.3,2.6],look:[0,.4,0],fov:60},{t:E+.3,cyl:[9.5,.3,2.4],look:[0,.4,0],fov:62,far:1.15},{t:E+1.6,cyl:[9.5,.5,2.2],look:[0,.6,0],fov:62,far:1.3}]};
  if(full)return{...F,route:base,full:true,slow:c=>{F.fx(c);F.sw=[c.byId('ride').t0+1.2,c.byId('leap').t0+.4];return F.slow(c)},foe:q=>{const o=body(q),A=F.sA(q);if(F.sw&&q>F.sw[0]&&q<F.sw[1])for(let i=0;i<14;i++){const a=A-i*3.2;if(a>.2&&a<F.S.len-.3)o.push([F.S.P(a),2,1])}return o},cam:c=>{const r=c.byId('ride').t0,D=c.byId('duel').t0,l=c.byId('leap').t0,tip=c.byId('tip').t0,at=(k,y=.3)=>t=>c.pos(t).lerp(F.sHead(t),k).add(V(0,y,0)),U={hold:7,fov:74,big:1,far:1.3};
    return flow([...F.cam(c).filter(k=>k.t<tip||k.t>=l&&k.t<1e5).map(k=>k.t>c.byId('nova').t0-.2&&k.t<c.byId('fall').t0?{...k,far:.7}:k),...eye(c),{t:r+1,chase:[-7.5,3.8,6.5],look:[0,.5,0],fov:64,far:1.12},{t:r+2.4,chase:[-8,3.2,5.5],look:[0,.8,0],fov:66,far:1.2},{t:r+3.4,chase:[-8,1.6,4.6],aim:at(.42),...U,hold:10},{t:r+4.6,chase:[-8,1.8,4.2],aim:at(.42),...U,hold:10},{t:r+5.8,chase:[-8,2.6,-4.8],aim:at(.22),...U},{t:D+.3,chase:[-8,3,-4.6],aim:at(.26),...U},{t:l-.4,chase:[-7.5,3.4,-5],aim:at(.24),...U}].sort((a,b)=>a.t-b.t),c.T)}};
  const drop=new Set(['duel','nova','nova2','fall']),route=base.filter(s=>!drop.has(s.id)).map(s=>s.id==='ride'?{...s,d:9.2,fn:(k,p,T)=>T===undefined?F.route.find(q=>q.id==='duel').fn(k,p):s.fn(k,p,T)}:s.id==='leap'?{...s,d:1.2,arc:2,to:F.route.find(q=>q.id==='fall').to}:s),cut=(f,c)=>f.call(F,shim(c)),near=c=>{const r=c.byId('ride'),l=c.byId('leaf').t0;return x=>{const q=x.t??x[0];return(q<r.t0+2.6||q>=l-.05&&q<1e5)&&x[1]!=='thunder'}};
  return{...F,route,solo:true,mood:()=>['storm',0],cards:()=>[],flash:()=>[],bolts:()=>[],actors:o=>F.actors({...o,ch:shim(o.ch),solo:true}),fx:c=>cut(F.fx,c).filter(near(c)),slow:c=>{cut(F.fx,c);return cut(F.slow,c).filter(near(c))},waves:c=>cut(F.waves,c).filter(near(c)),shakes:c=>cut(F.shakes,c).filter(near(c)),sfx:c=>[...cut(F.sfx,c).filter(near(c)),...[3,4,5,6,7,8].map(i=>[c.byId('ride').t0+i*.95,'flap',1])],foe:body,
    cam:c=>flow([...cut(F.cam,c).filter(k=>k.t<c.byId('tip').t0||k.t>=c.byId('leaf').t0&&k.t<1e5),...eye(c),...[[1,-7.5,3.8,6.5],[2.8,-3,5,9],[4.6,-7.5,4.6,-5.5],[6.4,-6,3.4,-7],[7.4,3,4.6,-6.5],[8.5,7.6,4.6,-2.5]].map(([d,x,y,z])=>({t:c.byId('ride').t0+d,chase:[x,y,z],look:[0,.6,0],fov:65,far:1.4})),...[.15,.95].map(d=>({t:c.byId('leap').t0+d,off:[7.5,3.8,-5.5],look:[0,.4,0],fov:62}))].sort((a,b)=>a.t-b.t),c.T)}}
// stands in for a compiled route when parts of it were left out: missing steps are never reached
const far={t0:1e6,t1:1e6+1,d:1,from:V(),end:V()};const shim=c=>({...c,pos:c.pos,byId:id=>c.byId(id)||far});
