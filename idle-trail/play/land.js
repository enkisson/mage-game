// The strip of forest around the gorge at a given tier: beach, trail, bridge, chest. World units, gorge at the origin.
import * as THREE from 'three';
import {Builder,V,rng,terrain,noise,hash,ss,lerp,clamp} from '../src/kit.js';
import {C,pine,bush,tuft,flower,cloud} from '../src/nature.js';
import {gorge,gorgeH,gw} from '../src/gorge.js';
import {ship,chest} from '../src/chars.js';
import {sc,makeEnv,dress,plant,house} from '../src/env.js';
import {filmClear} from '../src/film.js';
import {CLIPS} from '../src/clips.js';

const step=(t,a)=>{let v=a[0][1];for(const[k,x]of a)if(t>=k)v=x;return v};
const curve=pts=>new THREE.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z)),false,'centripetal');

// Where everything is. Used by the builder and by the running game, so it stays cheap and repeatable.
export function layout(t){
  const s=sc(t),hw=gw(t)/2,L=t<5?2.5:t<10?hw+1.1:t<15?hw+1.4:hw+1.6; // L: half the length of the bridge, in gorge units
  const z0=(t>=20?14.5:L+4.4)*s,z1=-(t>=25?20.5:t>=20?18.2:L+4.4)*s,x1=t>=25?s:0;
  const shore=z0+step(t,[[1,14],[10,16],[25,17]]),cz=z1-step(t,[[1,13],[10,16],[25,21]]),cx=step(t,[[1,-3],[25,3]]);
  const inn=curve([[2.5,shore+10],[2.5,shore-2],[1,shore-8],[0,z0]]),out=curve([[x1,z1],[x1+1.5,(z1*2+cz)/3],[cx-1,cz+7],[cx-.4,cz+4.6]]);
  const all=[...inn.getSpacedPoints(24),V(0,0,z0*.5),V(0,0,0),V(x1*.5,0,z1*.5),...out.getSpacedPoints(24)];
  const pd=(x,z)=>{let m=1e9;for(let i=0;i<all.length-1;i++){const a=all[i],b=all[i+1],dx=b.x-a.x,dz=b.z-a.z,k=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz+1e-9)),X=a.x+dx*k-x,Z=a.z+dz*k-z,d=X*X+Z*Z;if(d<m)m=d}return Math.sqrt(m)};
  const e=makeEnv({G:[0,0],S:null,E:null,T:[t,1,1]}),sh=x=>shore+noise(x*.07,2)*3.4;
  const h=(x,z)=>{const p=pd(x,z),f=Math.max(1-ss(3.5,9,p),1-ss(s*7,s*10,Math.abs(z)),1-ss(8,15,Math.hypot(x-cx,z-cz)));
    let y=(noise(x*.045,z*.045)*3.2+2+noise(x*.16,z*.16)*.7+ss(34,75,Math.abs(x))*7)*(1-f);const q=sh(x);y*=1-ss(q-12,q-3,z);y-=ss(q-6,q+9,z)*3.4;
    y+=e.lift(x,z)*ss(5,12,p);if(Math.abs(z)<s*11)y+=s*gorgeH(x/s,z/s,t);return y};
  // the stone floor under the treasure: walkers climb onto it instead of sinking in
  const cy=h(cx,cz),floor=(x,z)=>{const y=h(x,z);if(t<5)return y;const k=t<15?1.5:2,d=Math.hypot(x-cx,z-cz)/k;return Math.max(y,d<6?cy+k*(t<15?.4*clamp((4.75-d)/.4):1.5*clamp((5.95-d)/1.75)):-99)};
  return{floor,plat:t<5?0:t<15?7.2:12.4,t,s,hw,L,z0,z1,x1,shore,cx,cz,inn,out,pd,e,h,sh,pw:t<5?1.3:t<15?1.9:2.5,X:t>=25?104:t>=10?74:62,ZE:cz-(t>=25?46:34)};
}

// Returns finished builders; pack.js turns them into compact buffers.
export function build(t){
  const Y=layout(t),{s,h,e,pd,pw,shore,sh,cx,cz,X,ZE}=Y,grand=t>=25,out=[];
  const mk=seed=>{const B=new Builder(seed);B.lite=B.nh=B.play=true;B.film=t>=20?'gorge':undefined;out.push(B);return B};
  // ground
  {const B=mk(5);terrain(B,{x0:-X,x1:X+(grand?2.3:1.75),z0:ZE,z1:shore+16+(grand?2.3:1.75),step:grand?2.3:1.75,h,col:(x,y,z,n)=>{const q=sh(x);if(z>q-8+noise(x*.3,z*.3)*1.6&&y<1.7&&n>.6)return y<-.55?'#bfa676':'#e6cf9a';const d=pd(x,z);return e.ground(x,y,z,n,()=>d<pw?1:d<pw+.9?.4:0)}})}
  // the obstacle
  {const B=mk(11);B.at(0,0,0,{s},()=>gorge(B,t,{X:X/s,face:true}));if(grand)CLIPS.gorge.set(B,{G:[0,0],s})}
  const clear=(x,z)=>grand&&filmClear('gorge',x/s*2.8,28+z/s*2.8);
  // houses first, so nothing grows through their roofs
  const H=[[10,-9,-.4],[-10,-9.5,.5],[17,-11,-.5],[-17.5,-10.5,.4],[24.5,-11,-.4],[-25.5,-11.5,.3],[32,-12.5,-.5],[-33,-12,.4]].slice(0,t<5?0:t<10?3:t<20?6:8).map(([x,d,r])=>[x,shore+d,r]).filter(([x,z])=>!(z<s*Y.hw+5||grand&&x>5&&x<20));
  const ok=(x,z,m=0)=>{if(m>-5&&H.some(a=>Math.hypot(x-a[0],z-a[1])<4.4+Math.max(0,m)))return false;if(clear(x,z)||t>=20&&!grand&&Math.abs(x)<s*7&&z<-s*7&&z>-s*19.5)return false;if(m<-5)return true;return pd(x,z)>pw+1+m&&z<sh(x)-10&&Math.abs(z)>s*Y.hw+2&&!(Math.abs(x)<s*5&&Math.abs(z)<s*(t>=20?9:Y.L+2.2))&&Math.hypot(x-cx,z-cz)>10};
  {const B=mk(23);dress(B,e,h,ok,{half:X,cz:0,xr:X-4,norain:true})}
  // paving and lamps
  {const B=mk(31),P=[...Y.inn.getSpacedPoints(60),...Y.out.getSpacedPoints(60)];
    P.forEach((p,i)=>{const d=p.z;if(t<10||p.z>shore-9||Math.hypot(p.x-cx,p.z-cz)<Y.plat)return;for(let k=-2;k<=2;k++)if(B.R()<.72)B.box(B.r(.7,1.15),.1,B.r(.5,.85),B.pick(['#c0b69f','#b1a893','#cbc2ab']),p.x+k*.95+B.r(-.15,.15),h(p.x,p.z)+.02,d,{ry:B.r(-.4,.4)});
      if(i%14===7&&!(grand&&Math.abs(d-Y.z1)<7))for(const q of[-1,1]){const x=p.x+(pw+1.1)*q,y=h(x,d);B.box(.6,.4,.6,C.stoneD,x,y,d);B.box(.3,2.4,.3,C.stone,x,y,d);B.lantern(x,y+2.4,d,2)}})}
  // plants keep their places from tier to tier
  {const B=mk(41),n=grand?760:t>=10?620:470;for(let i=0,c=0;i<4200&&c<n;i++){B.R=rng(i*97+13);const x=B.r(-104,104),z=B.r(-128,62);if(Math.abs(x)>X-2||z<ZE+2||!ok(x,z,1.4))continue;if(t>=10&&Math.abs(z)<s*6.5&&B.R()<.6)continue;plant(B,e,x,h(x,z)-.15,z,B.r(1.15,1.95)*(pd(x,z)<8?.75:1));c++}
    for(let i=0;i<430;i++){B.R=rng(i*131+7);const x=B.r(-44,44),z=B.r(ZE+8,shore-9);if(!ok(x,z,0))continue;const y=h(x,z),r=B.R();if(r<.3)bush(B,x,y,z,B.r(1,1.7));else if(r<.45)B.rock(B.r(.4,1.1),C.rock,x,y,z);else if(r<.75)B.at(x,y,z,{s:2},()=>tuft(B,0,0,0));else B.at(x,y,z,{s:2},()=>flower(B,0,0,0))}}
  // shore and harbour
  {const B=mk(53);{ // foam where the sea meets the sand, and a thinner broken line further out
      const E=[];for(let x=-X+1;x<X;x+=1.15){let z=sh(x)-6;for(let k=0;k<80&&h(x,z)>-.6;k++)z+=.2;const n=noise(x*.42,7)*.55+noise(x*1.1,3)*.35,w=noise(x*.16,11);const y=(z,d)=>Math.max(d,h(x,z)+.05);E.push([V(x,y(z-.5+n*.5,-.5),z-.5+n*.5),V(x,-.5,z+.55+n*.8),V(x,-.49,z+2.5+n),V(x,-.49,z+2.5+n+Math.max(0,w)*.75)])}
      for(let i=0;i<E.length-1;i++)for(const k of[0,2]){const[a,c]=[E[i][k],E[i][k+1]],[b,d]=[E[i+1][k],E[i+1][k+1]];if(c.z-a.z+d.z-b.z<.12)continue;B.tri(a,c,d,'#e6f5f2',{layer:'soft',jit:.02});B.tri(a,d,b,'#e6f5f2',{layer:'soft',jit:.02})}}
    for(let i=0;i<16;i++){const x=B.r(-44,44);if(Math.abs(x-4)<13)continue;B.rock(B.r(.9,2.6),C.rock,x,-.5,sh(x)+B.r(-3,4))}
    const dk=(x,a,b,w)=>{for(let z=a;z<b;z+=.62)B.box(w,.2,.55,B.pick([C.plank,'#94663e','#b98a58']),x,.85,z,{ry:B.r(-.03,.03)});for(let z=a+2;z<b+.1;z+=3.6)for(const q of[-1,1]){B.cyl(.24,.27,4.6,6,C.woodD,x+q*w/2,-2.8,z);if(t>=10)B.lantern(x+q*w/2,1.8,z,1.8)}};
    dk(2.5,shore-4,shore+(t<5?12:18),t<5?3:4.4);if(t<5)ship(B,6.6,-1.35,shore+9,-.5,1.9,1);else ship(B,9.4,-2.6,shore+12.5,-2.85,2,10);if(t>=20){dk(-16,shore-3,shore+14,3.6);ship(B,-22,-2.4,shore+9,2.95,1.7,10)}
    for(const[x,z,r]of H){house(B,x,Math.max(.1,h(x,z)),z,r,1.55)}
    if(t>=15)B.at(41,h(41,shore-4)-.3,shore-4,{s:1.7},()=>{B.cyl(2.2,2.6,1,8,C.stoneD);B.cyl(1,1.6,8,9,'#eee8dc',0,1,0);for(const y of[2.6,5.4])B.cyl(1.36-y*.05,1.46-y*.05,1.1,9,'#b8433a',0,y,0);B.cyl(1.4,1.2,.3,9,C.stoneD,0,9,0);B.cyl(.7,.7,1.2,8,'#ffe28a',0,9.3,0,{layer:'glow',mul:4});B.cone(1.2,1.3,8,'#b8433a',0,10.5,0);B.light(0,10,0,'#ffd98a',4,16)})}
  // treasure
  {const B=mk(61),cy=h(cx,cz);B.at(cx,cy,cz,{s:t<5?1.7:t<15?1.5:2},()=>{if(t<5){B.box(3,.3,2.4,C.stoneD,0,0,0);chest(B,0,.3,0,.15,1.4,1);return}
    const big=t>=15,b=big?1.1:0;if(big){B.cyl(5.4,5.9,.7,12,C.stoneD,0,-.2,0);B.cyl(4.7,5.1,.6,12,C.stone,0,.5,0);for(let k=0;k<4;k++)B.box(3.0+k*.2,.28*(k+1),.45,'#cfcabb',0,0,5.6-k*.42)}
    B.at(0,b,0,()=>{B.cyl(4.2,4.6,.4,10,C.stone);const N=big?10:8;for(let k=0;k<N;k++){const a=k/N*6.283+.31;if(Math.sin(a)>.8)continue;const H=big?5.6:k%3===0?2.6:4.4;B.cyl(.34,.44,H,7,big?'#efe6cc':'#b9babd',Math.cos(a)*3.8,.3,Math.sin(a)*3.8);if(H>3){B.box(1,.3,1,big?C.gold:C.stone,Math.cos(a)*3.8,H+.3,Math.sin(a)*3.8);if(big)B.flame(Math.cos(a)*3.8,H+.6,Math.sin(a)*3.8,.8)}}
      chest(B,0,.4,0,.15,big?2.1:1.8,20);for(let i=0;i<(big?70:36);i++)B.cyl(.17,.17,.06,5,'#ffc93c',B.r(-2.6,2.6),.42+B.r(0,.2),B.r(-1.4,2.8),{layer:'glow',mul:1.1});
      for(const[r,m]of[[2.2,.05],[1.4,.07],[.8,.1]])B.cyl(r,r*.8,big?46:24,10,'#ffd27a',0,1.2,0,{layer:'beam',mul:m*(big?1:.6),jit:0})})})}
  // everything past the detailed land, and the sea, which starts at this tier's shore and never runs under the land
  {const B=new Builder(9);B.lite=B.nh=true;const D=14,ZS=shore+16,top=(x,z)=>{const cx=clamp(x,-X+.5,X-.5),cz=Math.max(z,ZE+.5),d=Math.hypot(x-cx,z-cz),q=sh(x);let y=farY(x,z);y*=1-ss(q-22,q-3,z);y-=ss(q-6,q+9,z)*3.4;return lerp(h(cx,cz),y,ss(0,Math.abs(cz)<s*Y.hw+3?9:26,d))-(d>1?.12:0)};
    const under=(x,z)=>Math.abs(x)<X+27.5&&z>ZE-23.5?.7:0,strip=(x0,x1,z0,z1)=>{const n=Math.max(1,Math.round((x1-x0)/D)),m=Math.max(1,Math.round((z1-z0)/D));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const P=(i,j)=>{const x=lerp(x0,x1,i/n),z=lerp(z0,z1,j/m);return V(x,top(x,z)-under(x,z),z)},a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1);B.tri(a,c,d,farC(c.x,c.z),{jit:.05});B.tri(a,d,b,farC(b.x,b.z),{jit:.05})}};
    const fine=(x0,x1,z0,z1,N,M)=>{for(let i=0;i<N;i++)for(let j=0;j<M;j++){const P=(i,j)=>{const x=lerp(x0,x1,i/N),z=lerp(z0,z1,j/M);return V(x,top(x,z),z)},a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1),k=Math.min(a.y,b.y,c.y,d.y)<-1.5&&Math.abs(a.z)<s*8?'#6c6f7a':farC(a.x,a.z);B.tri(a,c,d,k,{jit:.06});B.tri(a,d,b,k,{jit:.06})}};
    strip(-280,280,-330,ZE-24);strip(-X-28,X+28,ZE-24,ZE-12);fine(-X-28,X+28,ZE-24,ZE+.6,26,5);for(const q of[-1,1]){const a=q*X-q*.6,b=q*(X+28);fine(Math.min(a,b),Math.max(a,b),ZE+.6,ZS,5,Math.round((ZS-ZE)/3.2))}for(const q of[-1,1]){strip(q<0?-280:X+28,q<0?-X-28:280,ZE-24,ZS);strip(q<0?-X-28:X+14,q<0?-X-14:X+28,ZE-24,ZS)}
    for(let i=0,n=0;i<4000&&n<1150;i++){B.R=rng(i*71+3);const x=B.r(-235,235),z=B.r(-275,shore-20);if(Math.abs(x)<X+2&&z>ZE-1||Math.hypot(x,z+40)>250||Math.abs(z)<s*Y.hw+4&&Math.abs(x)<X+26)continue;const y=top(x,z);if(y<-.4)continue;farTree(B,x,y,z,B.r(1.8,3));n++}
    const q0=(x,z)=>-.62+noise(x*.3,z*.3)*.1,cw=(x,z)=>new THREE.Color('#58c2c2').lerp(new THREE.Color('#1c6488'),clamp((z-sh(x)-2)/26));for(let x=-280;x<280;x+=8)for(let j=0;j<22;j++){const zz=(x,j)=>sh(x)-7.5+(j<10?j*3.2:32+(j-10)*20),P=(x,j)=>V(x,q0(x,zz(x,j)),zz(x,j)),a=P(x,j),b=P(x+8,j),c=P(x,j+1),d=P(x+8,j+1);B.tri(a,c,d,cw(c.x,(a.z+d.z)/2),{layer:'water',jit:.01});B.tri(a,d,b,cw(b.x,(a.z+d.z)/2),{layer:'water',jit:.01})}
    out.far=B}
  return out}

const farY=(x,z)=>1.2+noise(x*.02,z*.02)*3+ss(90,280,Math.hypot(x,z+40))*12;
const farC=(x,z)=>new THREE.Color('#4f8a3e').lerp(new THREE.Color('#6f9c45'),clamp(noise(x*.05,z*.05)*.9+.5));
const farTree=(B,x,y,z,S)=>{const c=B.pick(['#2c6350','#34705a','#25594c','#3f7d58']);for(let k=0;k<2;k++)B.add(new THREE.CylinderGeometry(.001,(1.45-k*.55)*S,(2.9-k*.3)*S,5,1,true).translate(0,1.5*S,0),c,{p:[x,y+k*1.7*S-.3,z],r:[0,B.r(0,6),0],mul:.85+k*.25,layer:'leaf'})};
// Mountains and clouds. Built once.
export function backdrop(){const B=new Builder(9);B.lite=B.nh=true;
  const mount=(x,z,H)=>{const n=9,m=6,W=H*B.r(.62,.85),sd=B.r(0,99),P=(i,j)=>{const u=j/m,a=i/n*6.283,k=(1-u)*(1+(hash(i%n,j,sd)-.5)*.5)*(1+.22*Math.sin(a*3+sd));return V(x+Math.cos(a)*W*k,-3+H*(u**1.12)*(1+(j<m?(hash(i%n,j,sd+5)-.5)*.12:0)),z+Math.sin(a)*W*k)};
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1),K=y=>y>H*.52+hash(i,j,sd)*H*.16-3?'#f1f4f9':B.pick(['#5f7288','#6b7d92','#556680']);B.tri(a,c,b,K((a.y+b.y+c.y)/3),{jit:.07});if(j<m-1)B.tri(b,c,d,K((d.y+b.y+c.y)/3),{jit:.07})}};
  for(let i=0;i<40;i++){const a=Math.PI+.12+i/39*(Math.PI-.24),r=B.r(290,370);mount(Math.cos(a)*r,-40+Math.sin(a)*r,B.r(34,84))}
  for(let i=0;i<13;i++){const a=Math.PI+.2+i/12*(Math.PI-.4);cloud(B,Math.cos(a)*260,B.r(42,72),-40+Math.sin(a)*260,B.r(5,9))}
  return[B]}
