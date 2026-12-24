// What an adventurer does at the gorge. Tiers 1-24 use routes made here from the moments you own; tier 25 and up play the film's route.
import * as THREE from 'three';
import {V,lerp,clamp,ss} from '../src/kit.js';
import {C} from '../src/nature.js';
import {gd,gw} from '../src/gorge.js';
import {deckSeg} from '../src/gorge.js';
import {CLIPS,gt,curve} from '../src/clips.js';
import {solidGeo,makeEagle} from './actors.js';

export const THRILLS=[ // tier each one needs
  {at:1,name:'Running leap'},{at:3,name:'Big splash'},{at:5,name:'Outrun the collapse'},{at:8,name:'Eagle lift'},{at:11,name:'Geyser launch'},{at:14,name:'Ride the serpent'},{at:17,name:'Scale the gate'},{at:20,name:'Zip line'},{at:30,name:'Final boss: Old Fathom'}];
export const LOOKS=[[1,'Fallen log'],[4,'Plank bridge'],[5,'Rope bridge'],[8,'Twin rope bridge'],[10,'Timber bridge'],[12,'Covered bridge'],[15,'Stone bridge'],[17,'Gatehouse bridge'],[20,'Castle bridge'],[25,'Bridge of the giants'],[30,'Crown of the gorge']];
export const BEHIND=[4.6,3.2,8.4]; // where the ride camera sits when one crossing ends and the next begins

export const deckY=(t,z,Y)=>Math.abs(z)>Y.L+.25?0:t<4?.5:t<5?.3:t<10?.47-1.05*(1-(z/Y.L)**2):t<15?.57:t<20?.79:4.47;
const UP=V(0,1,0);
// the zip line: from a tower's spire, over the arch of the far gate, to a post beside the trail
const ropeLine=t=>{const RA=t>=24?V(-1.62,9.9,-3.6):V(-2.65,9.6,-3.6),RB=V(1.3,4.2,-14.6);return{RA,RB,zip:k=>RA.clone().lerp(RB,k).add(V(0,-.4*Math.sin(k*3.14),0))}};

// v: which version of each thrill (0, 1, 2). 1: double flips, a leap over the fish, the eagle drops the hero and catches them. 2: mostly the other way round.
export function basicClip(t,th,Y,v=0){const L=Y.L,m=v===2?-1:1,gm=v===1?-1:1,drop=v===1,over=v===1&&t<14,sp=[1,2,-1][v],hw=Y.hw,up=t>=20,dy=z=>deckY(t,z,Y),d=gd(t),yW=-d+(t<5?.35:.9),z0=Y.z0/Y.s,z1=Y.z1/Y.s,on=n=>th>=n&&t>=THRILLS[n-1].at,route=[],T={},ev={fx:[],sfx:[],shakes:[],slow:[],waves:[],cam:[]};let now=0;
  const add=(id,s)=>{T[id]=now;route.push(s);now+=s.d;return T[id]},run=(z,x=0,sp=4.8)=>{const a=last;add('r'+now,{d:Math.max(.12,Math.abs(a-z)/sp),a:'run',to:[[x,dy(z),z]]});last=z};let last=z0;
  const flipTo=(id,name,z,D,arc,o={})=>{add(id,{d:D,a:'flip',spin:o.spin||1,to:[o.x||0,o.y??dy(z),z],arc,...(name?{name,gold:1,nt:D*.5}:{}),...o.s});last=z};
  // 1. in
  if(up){run(10.2,.3);if(on(7)){add('gate',{d:1.1,a:'hang',to:[.63,5.95,7.7],arc:1.5,ease:'io',face:Math.PI,name:'Scale the gate',gold:1,nt:.9});last=7.7;flipTo('leap',on(1)?'Running leap':'',5.2,.75,1.6,{spin:v===2?-1:1})}else flipTo('leap',on(1)?'Running leap':'',5.2,1.15,4.7,{spin:sp})}
  else if(on(7)){run(L+2.1,.4);add('gate',{d:1.0,a:'hang',to:[.5,4.45,L+.1],arc:1.2,ease:'io',face:Math.PI,name:'Scale the gate',gold:1,nt:.8});last=L;flipTo('leap',on(1)?'Running leap':'',L-2.2,.8,1.2,{spin:v===2?-1:1})}
  else if(on(1)){run(L+1.9);flipTo('leap','Running leap',L-(t<5?1.1:1.9),t<5?.62:.8,(t<5?1.3:2.3)+(v===1?.7:0),{spin:sp})}
  // 2. the collapse, then under whatever jumps out of the water
  const mid=on(3)?-.12*L:.1*L;
  if(on(3)){const a=last;T.col=now;T.col0=a;add('collapse',{d:Math.max(.7,(a-.34*L)/3.6),a:'run',to:[[.35*m,dy(.6*L),lerp(a,.34*L,.4)],[-.3*m,dy(.34*L),.34*L]],name:'Outrun the collapse',gold:1,nt:.4});last=.34*L;ev.shakes.push([T.collapse+.2,.8],[T.collapse+.6,.7]);ev.sfx.push([T.collapse+.1,'crash',1])}
  if(on(2)){if(!on(3))run(t<5?.5:.4*L);const D=t<5?.75:.95;add('splash',{d:D,...(over?{a:'flip',spin:1,arc:2.5}:{a:'slide',ease:'out'}),to:[0,dy(mid-.1*L),mid-.1*L],name:t>=14?'Under the serpent':'Big splash',gold:1,nt:.4});last=mid-.1*L;
    ev.fx.push({t:T.splash-.3,at:V(3*m,yW,mid+.6),n:26,kind:'splash',pw:1+d*.09,sz:1.5},{t:T.splash+.75,at:V(-3*m,yW,mid-.4),n:22,kind:'splash',pw:1+d*.07,sz:1.5});ev.sfx.push([T.splash-.3,'splash',1]);if(t>=14)ev.sfx.push([T.splash-.1,'roar',.8]);ev.shakes.push([T.splash+.1,t>=14?1:.4])}
  // 3. eagle: up, round and back
  if(on(4)){const z=last,zE=last-.12*L,hi=5.2+t*.12,H4=hi+(t>=24?4.6:0),y0=dy(z),y1=dy(zE);last=zE;
    if(drop){const D=3.1,k0=.38,k1=.62,lo=up?Math.max(-2.4,yW+2.1):Math.min(y0-1.5,yW+2.1),f=k=>{const e=Math.sin(k*3.14159),x=6.6*Math.max(0,e)**.75,Z=lerp(z,zE,k);if(k<k0)return V(6.6*Math.sin(k0*3.14159)**.75*ss(0,k0,k)**1.4,y0+H4*ss(0,k0,k),Z);if(k<k1)return V(x,lerp(y0+H4,lo,((k-k0)/(k1-k0))**1.8),Z);const u=(k-k1)/(1-k1);return V(6.6*Math.sin(k1*3.14159)**.75*(1-ss(0,.88,u)),lerp(lo,y1,ss(0,.8,u))+(up?4.4:3.6)*Math.sin(u**1.45*3.14159),Z)};T.eD=D;T.ek=[k0,k1];
      add('eagle',{d:D*k0,a:'hang',free:1,fn:k=>f(k*k0),name:'Eagle lift',gold:1,nt:1.0});add('dropped',{d:D*(k1-k0),a:'skyfall',free:1,fn:k=>f(lerp(k0,k1,k))});add('caught',{d:D*(1-k1),a:'hang',free:1,fn:k=>f(lerp(k1,1,k))});
      ev.sfx.push([T.dropped,'whoosh',1.6],[T.caught-.1,'whoosh',2],[T.caught+.05,'splash',.7]);ev.fx.push({t:T.caught,at:V(6.6,yW,lerp(z,zE,k1)),n:22,kind:'splash',pw:1.2,sz:1.5});ev.slow.push([T.caught-.16,T.caught+.02,.4]);ev.shakes.push([T.caught,.8])}
    else{T.eD=2.5;add('eagle',{d:2.5,a:'hang',free:1,fn:k=>{const a=k*6.283,e=Math.max(0,Math.sin(k*3.14159));if(t>=14)return V(m*6.4*Math.sin(a)*e**1.5,lerp(y0,y1,k)+H4*e**.8,lerp(z,zE,k)-(1-Math.cos(a))*2.6*e);return V(m*6.2*Math.sin(a)*(.4+.6*e),lerp(y0,y1,k)+hi*e**.8,lerp(z,zE,k)+(1-Math.cos(a))*3.1*e)},name:'Eagle lift',gold:1,nt:1.1})}
    ev.sfx.push([T.eagle,'whoosh',2]);ev.fx.push({t:T.eagle+T.eD-.05,at:V(0,y1+.1,zE),n:12,kind:'dust'})}
  // 4. geyser: jump off the side and get blasted back
  if(on(5)){const z=last,zE=last-.16*L,gx=(t>=20?5.2:4)*gm,dn=t>=20?1:.8;add('dive',{d:dn,a:'skyfall',free:1,fn:(k,p)=>V(gx*(1-(1-k)**2.6),lerp(p.y,yW+.8,k**2.1)+2.6*4*k*(1-k),z+(up?1.1*Math.sin(k*3.14159):0))});last=z;T.gx=gx;T.gz=z;add('geyser',{d:1.9,a:'flip',spin:[3,-3,4][v],free:1,fn:k=>{const u=k,v=V(gx,yW+.8,z).lerp(V(0,dy(zE),zE),ss(.25,1,u));v.y=lerp(yW+.8,dy(zE),u)+(d*.55+7.2+t*.1+(t>=24?3.6:0))*4*u*(1-u)*.85;return v},name:'Geyser launch',gold:1,nt:.45});last=zE;
    ev.fx.push(...[0,1,2,3,4].map(i=>({t:T.geyser+i*.12,at:V(gx,yW+1+i*1.6,z),n:20,kind:'splash',pw:1.5,sz:1.8,dir:V(0,7,0)})),{t:T.geyser+.8,at:V(gx*.6,dy(z)+8,z),n:20,kind:'gold',pw:.5});ev.sfx.push([T.geyser,'splash',1.4],[T.geyser,'boom',.6]);ev.shakes.push([T.geyser,1.6]);ev.slow.push([T.geyser+.75,T.geyser+1.0,.45])}
  // 5. a short ride on the serpent, over the top of the bridge
  let SP=null;if(on(6)){const top=(up?9.4:5.6)+(t>=20?0:0),z=last;SP=curve([[-17,-d-9,2],[-14,-d-1,1],[-9.5,top*.45,-.4],[-4.5,top*.98,up?-1:-1.2],[0,top,up?-1.1:-1.6],[4.8,top*.86,up?-1.2:-2.4],[8.6,top*.2,-3.6],[10.6,-d,-4.6],[11,-d-12,-5]].map(([x,y,z])=>[x*m,y,z]));const A0=SP.near(V(-5.5*m,top*.95,-1),4,SP.len),A1=SP.near(V(7.4*m,top*.45,-3.2),A0,SP.len),D=1.7;
    const upv=a=>{const D=SP.D(a);return V(-D.y*m,D.x*m,0).normalize()},ride=k=>{const a=lerp(A0,A1,k*k*.5+k*.5);return SP.P(a).addScaledVector(upv(a),1.0)};
    add('mount',{d:.8,a:'flip',free:1,spin:1,fn:(k,p)=>{const e=ride(0),v=p.clone().lerp(e,k);v.z=lerp(p.z,e.z,up?1-(1-k)**4:k**1.5);v.y+=2.6*4*k*(1-k);return v}});add('ride',{d:D,a:'surf',free:1,fn:k=>ride(k),basis:T0=>{const k=clamp((T0-T.ride)/D),a=lerp(A0,A1,k*k*.5+k*.5);return[SP.D(a),upv(a)]},name:'Ride the serpent',gold:1,nt:.5});
    T.headA=q=>{const k=(q-T.ride)/D;return(k<0?A0+(q-T.ride)*13:k<1?lerp(A0,A1,k*k*.5+k*.5):A1+(q-T.ride-D)*13)+.9};ev.sfx.push([T.mount+.1,'roar',1],[T.ride+1.6,'splash',1.2]);ev.shakes.push([T.ride,1]);ev.fx.push({t:T.mount-.1,at:V(-13*m,yW,1),n:40,kind:'splash',pw:1.6,sz:2},{t:T.ride+D+.35,at:V(10.4*m,yW,-4.4),n:40,kind:'splash',pw:1.7,sz:2});
    if(up&&on(8)){last=-3.4}else{last=-(L+.9);const E=up?V(0,4.47,-5.6):V(0,0,-(L+2.4));add('off',{d:1.05,a:'flip',free:1,spin:2,fn:up?(k,p)=>{const v=p.clone().lerp(E,k);v.y+=2.8*4*k*(1-k);v.z-=.9*Math.sin(k*3.14159);return v}:(k,p)=>V(lerp(p.x,0,ss(.42,1,k)),lerp(p.y,0,k)+3.4*4*k*(1-k),lerp(p.z,E.z,1-(1-k)**1.35))});last=E.z;ev.fx.push({t:now,at:V(0,.15,last),n:18,kind:'dust',pw:1.1});ev.waves.push({t:now,at:V(0,(up?4.5:.1)+.08,last),s:3.4,c:'#ffe6a0'});ev.shakes.push([now,.8])}}
  // 6. zip line off the tower
  const{RA,RB,zip}=ropeLine(t);
  if(up&&on(8)){add('grab',{d:on(6)?.95:.7,a:'flip',free:1,spin:on(6)?-2:1,fn:(k,p)=>{const v=p.clone().lerp(zip(.1).add(V(0,-1.25,0)),k);v.y+=2.4*4*k*(1-k);v.z-=1.7*Math.sin(k*3.14159);return v}});add('zip',{d:1.5,a:'hang',free:1,fn:k=>zip(lerp(.1,.9,k)).add(V(0,-1.25,0)),ease:'in',face:Math.PI-.2,name:'Zip line',gold:1,nt:.7});flipTo('hopoff','',-16.4,.5,1.1);ev.sfx.push([T.zip,'zip',1.5]);ev.fx.push({t:now,at:V(0,.1,-16.4),n:20,kind:'dust',pw:1.2});ev.waves.push({t:now,at:V(0,.1,-16.4),s:4,c:'#ffe6a0'});ev.shakes.push([now,.9])}
  else if(up){if(last>-5.6)run(-5.6);add('down',{d:.8,a:'jump',to:[0,2.2,-9.2],arc:3.8,free:1});add('down2',{d:.45,a:'jump',to:[0,0,-10.6],ease:'in',free:1});last=-10.6}
  else if(last>-L)run(-L-1.2);
  if(last>z1+.05)run(z1);
  // the serpent: which curve it is on and how far along, at any moment
  const F=t>=14?curve([[8,yW-7,1.4],[6.4,yW+1,1.1],[3.4,up?7.6:3.9,.5],[0,up?7.9:4.1,0],[-3.6,up?7:3.2,-.5],[-6.6,yW+1,-1],[-8,yW-9,-1.4]].map(([x,y,z])=>V(x*m,y,z+mid+1.6))):null;
  const beast=q=>SP&&on(6)&&q>T.mount-.9?[SP,T.headA(q)]:F&&on(2)&&q>T.splash-.75&&q<T.splash+2.9?[F,(q-T.splash+.6)*(q<T.splash+.7?17:17+4*(q-T.splash-.7))]:[null,0];
  // cameras for riding along: position is relative to the hero
  const c=ev.cam;c.push({t:0,off:[...BEHIND],look:[0,.7,-.6],fov:54});
  if('gate' in T)c.push({t:T.gate-.2,off:[5,1.6,8],look:[0,1.2,0],fov:56},{t:T.gate+.8,off:[5.6,2.6,7],look:[0,.4,-1],fov:56});
  if(on(1))c.push({t:T.leap+.1,off:[6.4,1.8,4.2],look:[0,.5,-.6],fov:56});
  if(on(3))c.push({t:T.collapse-.02,off:[.7,1.7,-6.2],look:[0,.6,.6],fov:56},{t:T.collapse+.8,off:[-.6,1.5,-5.6],look:[0,.6,.4],fov:58});
  if(on(2))c.push({t:T.splash+(on(3)?.0:-.2),off:[4.2*m,over?1.8:1.2,-4.6],look:[0,over?.3:1.1,0],fov:60});
  if(on(4)&&drop)c.push({t:T.eagle+.05,off:[-6.5,2.2,8],look:[0,.8,0],fov:58},{t:T.dropped-.25,off:[-6.4,3.6,7],look:[0,.4,0],fov:62},{t:T.dropped+.6,off:[-4.6,4.6,7],look:[0,-.4,0],fov:66},{t:T.caught+.6,off:[-5.4,2.4,7.4],look:[0,.6,0],fov:62},{t:T.eagle+T.eD-.1,off:[-5.4,2.4,7],look:[0,.4,0],fov:56});
  else if(on(4))c.push({t:T.eagle+.05,off:[-6.5*m,2.2,8],look:[0,.8,0],fov:58},{t:T.eagle+1.4,off:[-7.4*m,3.4,6.5],look:[0,.4,0],fov:62},{t:T.eagle+2.6,off:[-5.4*m,2.4,7],look:[0,.4,0],fov:56});
  if(on(5))c.push({t:T.dive+.02,off:[6.6*gm,4.6,5.2],look:[0,-.6,0],fov:62},{t:T.geyser+.3,off:[7.4*gm,-1.6,6.4],look:[0,1.0,0],fov:64},{t:T.geyser+1.5,off:[6*gm,2.6,7],look:[0,0,0],fov:58});
  if(on(6))c.push({t:T.mount+.1,off:[2.6*m,2.8,8.6],look:[0,.2,-.4],fov:60},{t:T.ride+.8,off:[-2.6*m,3.0,8.0],look:[.8*m,.2,0],fov:64},{t:T.ride+1.6,off:[-4*m,3.6,7.4],look:[0,.4,0],fov:60});
  if(up&&on(8))c.push({t:T.grab+.1,off:[-5.6,2,4.6],look:[0,.4,-1],fov:58},{t:T.zip+.5,off:[-5.2,1.4,3.4],look:[0,.4,-1.4],fov:66},{t:T.zip+1.6,off:[-4.6,1.4,-5],look:[0,.6,0],fov:58});
  c.push({t:Math.max(now-.3,(c.at(-1)?.t||0)+.4),off:[...BEHIND],look:[0,.8,0],fov:54});
  return{hero:'knight',hs:.74,cz:1,start:[0,0,z0],route,T,basic:true,fx:()=>ev.fx,sfx:()=>ev.sfx,shakes:()=>ev.shakes,slow:()=>ev.slow,waves:()=>ev.waves,cam:()=>c,
    foe:q=>{const[C,h]=beast(q),o=[];if(on(4)&&q>T.eagle-.5&&q<T.eagle+T.eD+.2&&!(drop&&q>T.dropped&&q<T.caught)&&T.pos){const p=T.pos(q),d=T.pos(q+.06).sub(T.pos(q-.06)),l=Math.hypot(d.x,d.z)||1;for(let w=-2;w<=2;w++)o.push([V(p.x-d.z/l*w*1.4,p.y+(w?2.5:2.2),p.z+d.x/l*w*1.4),.55,1])}if(!C)return o;for(let i=-1;i<30;i+=2){const a=h-(i<0?-.6:.8+i*.82);if(a>.1&&a<C.len-.1)o.push([C.P(a),i<0?1.4:1,1])}return o},
    props:P=>basicProps(P,{t,th,Y,T,on,mid,yW,dy,SP,m,over,drop,zip,RB,up,beast})}}

// Props are shared by every crossing at a tier, so they are made once per rebuild.
export function makeProps(t,mk,mats,Y,grp){const P={deck:null,grp},d=gd(t),L=Y.L,add=(g,o)=>{grp.add(g);P[o]=g;g.visible=false;return g};
  if(t>=5&&t<15||t>=20&&t<25){const up=t>=20,step=up?1.12:t<10?.42:.45,W=t<10?1.6:3.3,n=up?11:Math.floor(2*L/step)+1,g=up?solidGeo(B=>deckSeg(B,1.12),200):solidGeo(B=>B.box(W,t<10?.1:.16,t<10?.32:.4,t<10?C.plank:'#a57848',0,0,0,{jit:.1}));
    const m=new THREE.InstancedMesh(g,mats.actor.solid,n);m.frustumCulled=false;m.receiveShadow=true;m.userData.z=Array.from({length:n},(_,i)=>up?5.4-i*1.12:L-i*step);m.userData.y=z=>up?4.44:t<10?.35-1.05*(1-(z/L)**2):.39;const q=new THREE.Color();for(let i=0;i<n;i++)m.setColorAt(i,q.setScalar(.82+.3*((i*.618)%1)));P.deck=m;grp.add(m)}
  add(mk(B=>{B.ball(.75,'#4f9fc4',0,0,0,{sq:[.62,.8,1.7],ry:0,rough:.05,d:2});B.ball(.6,'#dfeef2',0,-.16,.1,{sq:[.6,.6,1.7],ry:0,rough:.04});for(const q of[-1,1]){B.ball(.13,'#fff',q*.36,.18,.75,{d:1});B.ball(.07,'#1c2230',q*.44,.2,.82,{d:0});B.cone(.3,.9,4,'#3b7fa8',q*.3,-.1,.1,{rz:-q*1.9})}B.cone(.45,1.1,4,'#3b7fa8',0,0,-1.0,{rx:-2.1});B.cone(.45,1.1,4,'#3b7fa8',0,0,-1.0,{rx:-1.05});B.cone(.3,.8,4,'#3b7fa8',0,.45,0,{rx:-.5})}),'fish');
  if(t>=8)add(makeEagle(mk),'eagle');
  if(t>=11)add(mk(B=>{const c=['#ffffff','#e4f7fb','#bfe9f3','#9fdcec'];for(let k=0;k<7;k++){const a=k/7*6.283,r=.52,x=Math.cos(a)*r,z=Math.sin(a)*r;B.cyl(.2,.42,1,5,c[k%4],x*.7,0,z*.7,{jit:.12});B.cyl(.09,.3,.72+.2*(k%3),5,c[(k+1)%4],x*1.35,0,z*1.35,{jit:.12})}B.cyl(.34,.6,1.03,8,'#ffffff',0,0,0,{jit:.05})}),'geyser');
  if(t>=11)add(mk(B=>{for(let k=0;k<26;k++){const a=k*2.4,r=.35+1.5*((k*.618)%1);B.ball(.26+.34*((k*.377)%1),k%3?'#f4fcfe':'#c4ebf4',Math.cos(a)*r,.55-.42*r*r*.5+((k*.27)%1)*.5,Math.sin(a)*r,{d:1,sq:[1,.85,1]})}for(let k=0;k<14;k++){const a=k*1.9,r=1.7+((k*.53)%1)*.9;B.cone(.12,.5,4,'#dff5fa',Math.cos(a)*r,-.4-((k*.31)%1)*.9,Math.sin(a)*r,{rx:Math.PI})}},5),'spray');
  if(t>=14&&t<25){const N=30,R=i=>1.0*(i<4?.8+i*.05:1-.8*Math.max(0,i/N-.3)/.7);P.seg=[];for(let i=0;i<N;i++){const r=R(i),g=mk(B=>{B.cyl(r,r,1.05,8,i%4<2?'#2a8f9c':'#1f7484',0,0,-.52,{rx:1.57,jit:.07});B.box(r*1.2,.2,1.05,'#e2e8b0',0,-r*.98,0);if(i%2===0&&i>2)B.cone(r*.34,r*1.3,4,'#ffb93a',0,r*.8,0,{rx:-.5})},i+60);g.visible=false;P.seg.push(g);grp.add(g)}
    add(mk(B=>{const c='#2a8f9c';B.ball(1,c,0,.05,.4,{sq:[1,.72,1.35],ry:0,rough:.05,d:2});B.box(.95,.3,1.35,c,0,-.22,1.1,{rx:.06});B.box(.9,.2,1.4,'#e2e8b0',0,-.66,.9,{rx:.3});B.box(.75,.08,1.2,'#a02c40',0,-.36,.95,{rx:.2});for(const q of[-1,1]){B.ball(.2,'#ffd23d',q*.66,.38,.98,{layer:'glow',mul:3,d:1});B.tube([[q*.5,.45,0],[q*.95,.95,-.8],[q*.8,1.45,-1.8]],u=>.19*(1-u*.85),5,'#ffdf9a');B.cone(.45,1.6,4,'#ffb93a',q*.82,0,-.1,{rx:-1.3,rz:-q*.9});for(let k=0;k<3;k++)B.cone(.09,.36,4,'#fff',q*.38,-.2,.9+k*.3,{rx:Math.PI})}}),'sh')}
  if(t>=20&&t<25)add(mk(B=>{const{RA:A,RB:E,zip}=ropeLine(t),p=[];for(let i=0;i<=10;i++)p.push(zip(i/10));B.tube(p,.055,5,'#e8d3a2',{seg:20});B.cyl(.18,.28,E.y+.6,6,C.woodD,E.x,-.3,E.z);B.ball(.24,'#e8d3a2',E.x,E.y,E.z,{d:1});B.ball(.2,'#e8d3a2',A.x,A.y,A.z,{d:1})}),'rope');
  return P}
const m4=new THREE.Matrix4(),qt=new THREE.Quaternion(),eu=new THREE.Euler(),one=V(1,1,1),v3=V(0,0,0);
function basicProps(P,{t,Y,T,on,mid,yW,SP,beast,m,over,drop}){const L=Y.L,aim=(g,p,f,u=UP)=>{const x=u.clone().cross(f).normalize();g.position.copy(p);g.quaternion.setFromRotationMatrix(m4.makeBasis(x,f.clone().cross(x),f))};
  const fallT=z=>on(3)&&z<T.col0+1.6&&z>.3*L+.4?T.collapse+Math.max(0,(T.col0-z)/3.6)+.3:1e9;
  const W=SP;
  return(q,p,idle)=>{const off=!!idle;
    if(P.deck){const Z=P.deck.userData.z;for(let i=0;i<Z.length;i++){const z=Z[i],d=off?-9:q-fallT(z),back=off?1:0;let y=P.deck.userData.y(z),x=0,a=0,b=0;const rise=q>fallT(z)+3.4;if(d>0&&!rise){y-=9*d*d;x=Math.sin(z*7)*d*1.3;a=d*(1.2+Math.sin(z*3));b=d*Math.sin(z*5)*2}else if(d>-.2&&d<=0)y+=Math.sin(q*60)*.04;else if(rise){const u=clamp((d-3.4)/.5);y-=(1-u)**2*2.5;v3.setScalar(u)}m4.compose(V(x,y,z),qt.setFromEuler(eu.set(a,Math.sin(z*9)*.03,b)),rise&&d<3.9?one.clone().multiplyScalar(Math.max(.01,clamp((d-3.4)/.4))):one);P.deck.setMatrixAt(i,m4)}P.deck.instanceMatrix.needsUpdate=true}
    const inS=!off&&on(2),fk=inS?(q-T.splash+(over?.05:.28))/1.05:-1;P.fish.visible=t<14&&fk>0&&fk<1;if(P.fish.visible){const x=lerp(3.1,-3.1,fk)*m,dyd=deckY(t,mid,Y),H=dyd+(over?.75:2.1)-yW,y=yW+H*4*fk*(1-fk)*1.02;const f=V(-6.2*m,H*4*(1-2*fk),-.6).normalize();aim(P.fish,V(x,y,mid+.35-.6*fk),f);P.fish.scale.setScalar(t<5?.75:1.05)}
    const[cv,h]=off?[null,0]:beast(q);
    if(P.sh){const pl=(g,a)=>{g.visible=!!cv&&a>.1&&a<cv.len-.1;if(!g.visible)return;const d=cv.D(a),u=cv===W?V(-d.y*m,d.x*m,0):UP;aim(g,cv.P(a),d,u.lengthSq()<.01?UP:u)};pl(P.sh,h);P.seg.forEach((g,i)=>pl(g,h-.8-i*.82))}
    if(P.eagle){const e=!off&&on(4),D=T.eD,k=e?(q-T.eagle)/D:-1,g=P.eagle;g.visible=e&&k>-.35&&k<1.35;if(g.visible){const a=k<0?-k/.35:k>1?(k-1)/.35:0,s=k<0?1:-1,u=clamp(k),o=.03,pp=T.pos(T.eagle+u*(D-.01)),nx=T.pos(T.eagle+clamp(u+o)*(D-.01)).sub(T.pos(T.eagle+clamp(u-o)*(D-.01)));nx.y*=.4;if(nx.lengthSq()<1e-4)nx.set(0,0,-1);let fall=0;if(drop&&k>T.ek[0]&&k<T.ek[1]){const w=(k-T.ek[0])/(T.ek[1]-T.ek[0]);fall=Math.sin(w*3.14159);pp.add(V(2.6*fall,4.2*fall,-2.4*fall));nx.y=-2.2*ss(.2,.7,w)*(1-ss(.85,1,w))*nx.length()}aim(g,pp.add(t>=14&&k<0?V(-5*a*a,2.0+11*a,2*a):V(s*-7*a*a,2.0+8*a,(k<0?7:-9)*a)),nx.normalize());g.scale.setScalar(1.15);g.flap(q*(k<0||k>1?9:7.5),k<0?.55:1-.75*fall)}}
    if(P.geyser){const k=!off&&on(5)?q-T.geyser:-1,g=P.geyser;g.visible=k>-.05&&k<1.5;if(g.visible){const H=(gd(t)*.6+5)*Math.max(0,Math.sin(clamp((k+.05)/1.5)*3.14159))**.6;g.position.set(T.gx,yW-.2,T.gz);g.scale.set(1.25+.15*Math.sin(q*31),Math.max(.05,H),1.25+.15*Math.cos(q*27));g.rotation.y=q*2.2;const w=P.spray;w.visible=true;const z=clamp(H/5)*(1+.1*Math.sin(q*23));w.position.set(T.gx,yW-.2+H,T.gz);w.scale.set(z,z*(.85+.1*Math.sin(q*19)),z);w.rotation.y=-q*3}else P.spray.visible=false}
    if(P.rope)P.rope.visible=!!on(8)}}

export function filmClip(th,t){const F=CLIPS.gorge;const flow=(k,T)=>[{t:0,off:[...BEHIND],look:[0,.7,-.6],fov:54},...k.filter(q=>q.t>gt.a+.2&&q.t<T-1.2),{t:T-.2,off:[...BEHIND],look:[0,.8,0],fov:54}];
  if(th>=9&&t>=30)return{...F,full:true,cam:c=>flow(F.cam(c),c.T)};
  const i=F.route.findIndex(s=>s.id==='stare'),route=[...F.route.slice(0,i),{d:1.1,a:'cheer',face:Math.PI/2+.45},{d:.45,a:'run',to:[[1,0,-20.5]]}],cut=gt.stare,K=a=>a.filter(e=>e.t<cut&&!(e.t>=gt.roll+.3&&e.at?.z<-8.5&&e.at.z>-13&&e.at.x<0)&&!(e.t>=gt.roll+.4&&e.sz===3));
  return{...F,route,mood:q=>q>=gt.belly&&q<gt.burst-.001?['black',1]:['dusk',0],fx:c=>K(F.fx(c)),waves:c=>K(F.waves(c)),flash:()=>F.flash().filter(f=>f[0]<cut),cards:()=>[],shakes:()=>F.shakes().filter(f=>f[0]<cut),slow:()=>F.slow().filter(f=>f[0]<cut),sfx:()=>F.sfx().filter(f=>f[0]<cut),
    cam:c=>flow(F.cam(c).filter(k=>k.t<cut),c.T),solo:true,foe:q=>F.foe(q,true)}}
