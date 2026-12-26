// The heart of every smaller place grows as well: what stands here changes the outline of the place itself, from a hut to a palace, right in the middle of the picture.
// Each entry: where it would like to stand (in the units of the place), how much room it takes at each level, and what is built. fix: it stands exactly there.
import {V} from '../src/kit.js';
import {C} from '../src/nature.js';
import {skull} from '../src/goblin.js';
import {cap} from './biome.js';
import {keep,win,spire,ring,ST,GOLD,EL,CY,BO,W} from './growth.js';
const PI=Math.PI,TAU=PI*2,RED='#b8483a',BLUE='#3f6a9a',PLUM='#5a62b8',BK=['#33262b','#43303a','#2a2028'],EMB='#ff8a2e';
// a house with a steep roof: x, z, width, depth, height of the walls
const gable=(B,x,z,w,d,h,wall,roof,o={})=>B.at(x,0,z,{ry:o.ry||0},()=>{B.box(w+.4,.7,d+.4,C.stoneD,0,-.5,0);B.box(w,h,d,wall,0,0,0);if(o.wood)for(const a of[-1,0,1])for(const b of[-1,1])B.box(.2,h,.1,C.woodD,a*w*.47,0,b*(d/2+.02));if(o.wood)for(const b of[-1,1])for(let y=1.9;y<h;y+=2)B.box(w,.18,.1,C.woodD,0,y,b*(d/2+.02));
  const H=d*.62;for(const q of[-1,1])B.box(w+.8,.22,Math.hypot(d/2+.35,H),roof,0,h+H*.5-.1,q*(d/4+.1),{rx:q*Math.atan2(H,d/2+.2),jit:.1});B.box(w+.85,.24,.4,o.wood?C.woodD:GOLD,0,h+H-.05,0);for(const q of[-1,1])for(let k=0;k<4;k++)B.box(.14,H/4,d*(1-k*.25)-.3,wall,q*w*.47,h+k*H/4-.03,0);
  for(let y=1;y<h-.6;y+=2)for(let a=-w/2+.8;a<w/2-.3;a+=1.25)win(B,a,y,d/2+.03,o.win,.55,.8)});
const block=(B,x,y,z,w,h,d,c,trim)=>{B.box(w,h,d,c,x,y,z);B.box(w+.4,.35,d+.4,trim,x,y+h-.1,z)};
const merlon=(B,x,y,z,w,d,c)=>{for(let k=0;k<w/.8;k++)if(k%2===0)for(const q of[-1,1])B.box(.5,.5,.3,c,x-w/2+.4+k*.8,y,z+q*d/2)};
// a slim tower with a tall cap, for the elves and for gold roofs
const slim=(B,x,z,r,h,c,roof,w)=>{B.cyl(r*.86,r,h,9,c,x,-.6,z,{jit:.04});B.cyl(r*1.25,r*.9,r*.5,9,EL[2],x,h-.9,z);B.cone(r*1.2,r*3.4,9,roof,x,h-.5,z);B.ball(r*.22,GOLD,x,h+r*2.9,z,{d:0,layer:'metal'});for(let y=1.6;y<h-1.4;y+=2.2)win(B,x+r*.1,y,z+r*.92,w,.42,.9)};
const jaw=(B,x,y,z,s)=>B.at(x,y,z,{s},()=>skull(B,0,0,0,1));
export const CORE={
  // a mill, a mill house, a merchant's hall, a water castle, a golden water palace
  mill:[{at:[-8.4,6.4],fix:1,r:[0,0,2.6,3.2,3.6,4],f:(B,l)=>{
    if(l===2)gable(B,0,0,3.6,3.8,4.4,'#e8dcc0',RED,{wood:1});
    else if(l===3){gable(B,.4,0,3.8,4,5.6,'#e8dcc0',RED,{wood:1});B.cyl(1.35,1.5,9,9,ST[1],-2.4,-.5,.2,{jit:.05});B.cone(1.9,3,9,RED,-2.4,8.4,.2);win(B,-2.3,6.2,1.62);win(B,-2.3,3.4,1.7)}
    else{const g=l>4,R=g?GOLD:BLUE,k=g?1.38:1;block(B,.2,-.4,0,4.6,5.6*k,4,ST[1],ST[2]);for(let y=.8;y<5*k-.6;y+=1.9)for(const a of[-1.4,0,1.4])win(B,.2+a,y,2.05,'#ffcf6b',.6,.95);merlon(B,.2,5.5*k,0,4.6,4,ST[0]);
      keep(B,-2.7,1.1,1.25,10*k,R);keep(B,2.3,-1.3,1.1,8*k,R);keep(B,-.2,-.6,1.45,12.6*k,R);if(g){B.ball(1.25,GOLD,-.2,20.6,-.6,{layer:'glow',mul:1.1,d:1});B.light(0,18,4,'#ffd98a',4,24);for(const q of[-1,1])B.banner(q*2.6,9.4,1.6,'#2f5fb8',2.6)}else B.banner(-.2,16.6,-.6,'#c2263a',1.8)}}}],
  // a ruined wall, a turret, two towers, a royal castle
  tower:[{at:[-8.2,4.2],r:[0,0,2.4,3,3.8,4.4],f:(B,l)=>{
    if(l===2){keep(B,0,0,1.15,4.6,RED);for(let k=0;k<4;k++)B.box(1.1,2.2-.4*k,.8,ST[k%3],1.7+k*.6,-.4,.4+k*.1)}
    else if(l===3){keep(B,0,0,1.5,8.4,RED);gable(B,2.2,.6,2.6,2.6,2.6,'#e8dcc0',RED,{wood:1});B.torch?.(-1.8,0,1.6,1.4)}
    else{const g=l>4,R=g?GOLD:BLUE,k=g?1.5:1;block(B,0,-.4,0,6,4.2*k,3,ST[1],ST[2]);merlon(B,0,4.1*k,0,6,3,ST[0]);for(const a of[-1.8,0,1.8])win(B,a,1.8*k,1.55,'#ffcf6b',.7,1.3);keep(B,-3,.4,1.25,8.4*k,R);keep(B,3,.4,1.15,7*k,R);keep(B,0,-1,1.6,11.4*k,R);B.banner(-1.2,4.6*k,1.6,'#c2263a',2.4);B.banner(1.2,4.6*k,1.6,'#c2263a',2.4);if(g)B.light(0,14,4,'#ffd98a',4,26)}}}],
  // the dwarves cut their hall into a rock behind the pit
  mine:[{at:[6.6,-14.6],fix:1,r:[0,0,2.6,3.8,4.4,5],f:(B,l)=>{const H=[0,0,5,8,11,16][l],R=[0,0,2.4,3.4,4,4.6][l];B.at(0,0,-1.4,{},()=>{for(const[x,z,k,h]of[[0,0,1,1],[-R*.75,.3,.72,.68],[R*.72,-.2,.7,.76]])B.cone(R*k,H*h*1.25,7,l>4?'#6f7684':C.rockD,x,-1,z,{jit:.12});if(l>3)for(const[x,k,h]of[[0,.36,1],[R*.72,.25,.76]])B.cone(R*k,H*h*.46,7,'#f3f6fa',x,H*h*.86-1,x?-.2:0,{jit:.05})});
    if(l<3){B.box(2,2.6,1,W[1],0,-.4,1.1);B.box(1.3,2,.2,'#1d1a22',0,-.4,1.6);B.lantern(1.2,2,1.6,1.4);return}
    const w=l>4?2.2:1.6,h=l>4?6.2:l>3?4.6:3.6,g=l>4?GOLD:ST[2];for(const q of[-1,1]){block(B,q*w,-.6,1.9,1,h,1.2,ST[0],g);if(l>3)B.flame(q*(w+1.4),.4,2.4,l>4?1.6:1.1)}B.box(w*2+1.6,.9,1.3,ST[1],0,h-.6,1.9);B.box(w*2-1,h-1,.3,'#ffb45a',0,-.5,1.7,{layer:'glow',mul:1.1});B.light(0,2,4,'#ffb45a',2.6,14);
    if(l>3)B.at(0,h+.4,2,{s:l>4?1.5:1},()=>{B.ball(.95,ST[1],0,.8,0,{sq:[1,1.05,.7],d:1});B.cone(.9,1.9,6,ST[2],0,.4,.35,{rx:PI-.12});B.cone(1.05,1.1,8,g,0,1.35,0);for(const q of[-1,1])B.box(.24,.16,.2,CY,q*.36,.85,.62,{layer:'glow',mul:2.4})})}}],
  // skulls on a pole, a bone gate, a shaman's tower, the throne of the dragon's bones
  bones:[{at:[9.6,-9.8],r:[0,0,1.6,2.6,3.2,4.2],f:(B,l)=>{if(l===2){B.cyl(.16,.2,6,6,W[1],0,-.5,0);for(let k=0;k<3;k++)jaw(B,0,1.6+k*1.6,.2,.8-.1*k);return}
    const H=[0,0,0,7.4,10.4,15][l],r=[0,0,0,1.6,2.1,2.8][l];for(let k=0;k<7;k++){const a=k/7*TAU,b=a+.5;B.beam([Math.cos(a)*r*1.5,-.6,Math.sin(a)*r*1.5],[Math.cos(b)*r*.7,H,Math.sin(b)*r*.7],.34+.05*l,BO[k%3],{n:5,t2:.2});if(k%2)jaw(B,Math.cos(a+.25)*r*1.15,H*.45,Math.sin(a+.25)*r*1.15,.5+.1*l)}for(let y=1.4;y<H;y+=1.7){const q=r*(1.5-.8*y/H);for(let k=0;k<8;k++){const a=k/8*TAU,b=(k+1)/8*TAU;B.beam([Math.cos(a)*q,y,Math.sin(a)*q],[Math.cos(b)*q,y,Math.sin(b)*q],.13,BO[2],{n:3})}}
    B.cyl(r*1.1,r*.8,.5,9,W[1],0,H-.2,0);jaw(B,0,H+.3,0,l>4?3.6:l>3?2.2:1.5);B.light(0,H*.5,3,EMB,3,16);B.flame(0,.2,0,1+.3*l);if(l>4)for(const q of[-1,1]){B.beam([q*1.6,H+2,0],[q*5,H+4.6,-.6],.5,BO[1],{n:5,t2:.36});B.beam([q*5,H+4.6,-.6],[q*4.6,H+8,-.4],.36,BO[2],{n:5,t2:.06});B.flame(q*3.4,.2,3,1.6)}}},
    {at:[-9.4,11.6],r:[0,0,0,1.8,2.2,2.6],f:(B,l)=>{const s=.8+.22*l;for(const q of[-1,1])B.tube([[q*1.4*s,-.6,0],[q*2*s,2*s,0],[q*1.5*s,3.6*s,.2],[q*.4*s,4.4*s,.4]],u=>.34*s*(1-u*.75),6,BO[q>0?0:1],{seg:8});jaw(B,0,0,.2,.9*s);if(l>3)B.flame(0,2.4*s,0,1.2)}}],
  // a cooled chimney, a forge, a black fort, the citadel of the fire lord
  lava:[{at:[9.4,10.4],r:[0,0,1.8,2.6,3.4,4],f:(B,l)=>{const H=[0,0,4,6.6,9,13][l];if(l===2){spire(B,0,0,H,1.1,BK[0]);spire(B,1.2,.6,H*.6,.7,BK[1],.2);B.beam([0,H*.5,.9],[.2,-.4,1.8],.2,EMB,{n:4,layer:'glow',mul:2});return}
    const R=l>4?GOLD:'#7a2f2a',w=l>3?4.6:3;block(B,0,-.6,0,w,H*.42,2.8,BK[1],BK[0]);for(let a=-w/2+.8;a<w/2;a+=1.3)win(B,a,H*.12,1.42,EMB,.55,H*.16);const T=(x,z,r,h)=>{B.cyl(r*.8,r*1.1,h,7,BK[0],x,-.6,z,{jit:.08});for(let k=0;k<7;k++){const a=k/7*TAU;B.cone(r*.26,r*1.3,4,k%2?BK[1]:R,x+Math.cos(a)*r*.9,h-.9,z+Math.sin(a)*r*.9)}B.flame(x,h-.4,z,.7*r+.4);win(B,x,h*.6,z+r*.92,EMB,.45,1)};
    T(0,-.4,1.2+.08*l,H);if(l>3){T(-w/2-.3,.4,.95,H*.72);T(w/2+.3,.4,.95,H*.62)}if(l>4)for(const q of[-1,1])B.tube([[q*1.2,H-1,-.4],[q*2.8,H+.6,-.4],[q*2.4,H+3.4,-.2]],u=>.42*(1-u*.85),6,R,{seg:7});B.light(0,H*.5,4,EMB,3.6,18)}}],
  // the head of a wolf over the gate, made of iron and wood, bigger every time
  wargs:[{at:[0,-13],fix:1,r:[0,0,0,3.4,3.9,4.8],f:(B,l)=>{if(l<3)return;const s=[0,0,0,1,1.25,1.7][l],y=6.1+l*.35,c=l>4?'#8a7f94':'#7d8398',d='#5a5f70',g=l>4?GOLD:'#d8c49a';for(const q of[-1,1]){B.box(1.3*s,y+1.4,1.5*s,W[1],q*(2.5+.9*s),-.8,0);B.box(1.7*s,.8,2.3*s,d,q*(2.5+.9*s),-.6,.5);for(let k=0;k<3;k++)B.cone(.2*s,.8*s,4,'#efe6d0',q*(2.5+.9*s)+(k-1)*.5*s,-.2,1.6*s,{rx:PI/2+.3})}
    B.at(0,y,0,{s},()=>{B.box(6.6/s+1.4,1,1.7,W[0],0,0,0);B.ball(2.1,c,0,2.3,0,{sq:[1.15,.95,1],rough:.12,d:1});B.beam([0,2,1.3],[0,1.6,3.6],1.1,c,{n:6,t2:.7});B.beam([0,1.1,1.1],[0,.6,3],.7,d,{n:5,t2:.4});B.ball(.34,'#1d1a22',0,1.95,3.9,{d:0});for(const q of[-1,1]){B.cone(.72,2.4,4,c,q*1.25,3.5,-.4,{rz:-q*.22});B.ball(.46,'#ffb03a',q*.85,2.75,1.6,{layer:'glow',mul:3,d:0});for(let k=0;k<4;k++)B.cone(.15,.62,4,'#fffaf0',q*.55,1.5,1.7+k*.5,{rx:PI});B.tube([[q*1.7,3,-.6],[q*3.2,4,-.8],[q*3,5.8,-.6]],u=>.36*(1-u*.85),6,g,{seg:7})}});B.light(0,y+3,4,'#ff9a3c',3.4,18);if(l>4)for(const q of[-1,1]){B.flame(q*4,y+1.2,.6,1.8);B.banner(q*5.2,y-2.6,.9,'#c2263a',3)}}}],
  // a stack of caps people live in, up to a palace of mushrooms
  caps:[{at:[9.4,7.4],r:[0,0,2,2.6,3.2,3.8],f:(B,l)=>{const H=[0,0,4.6,7,9.4,14][l],n=[0,0,1,2,3,4][l],c=['#ff6fa8','#ffa24a','#c98bff','#4fc8d8'];for(let k=0;k<n;k++){const y=H*(k+1)/n,r=(1.2+.36*l)*(1.15-k*.2);B.cyl(r*.4,r*.5,H/n+.6,8,'#efe6f6',0,y-H/n-.5,0);cap(B,0,y-1.6,0,1.6,r*1.12,c[(k+l)%4]);win(B,0,y-H/n+.9,r*.46,'#ffdf8a',.6,.9)}for(let k=0;k<l;k++){const a=.4+k*1.3,r=1.9+.28*l;cap(B,Math.cos(a)*r,-.4,Math.sin(a)*r,1.6+(k%3)*.9,.9,c[k%4])}B.light(0,H*.6,3,'#ffd9a0',2.6,14);if(l>4){B.ball(.9,GOLD,0,H+1.5,0,{layer:'glow',mul:1.6,d:1});ring(6,2.7,(x,z)=>B.lantern(x,H*.62,z,1.5,'#ffe08a'))}}},
    {at:[-9.6,6.6],r:[0,0,0,0,2,2.6],f:(B,l)=>{slim(B,0,0,1.1,l>4?12:8,EL[0],l>4?GOLD:PLUM,CY);slim(B,1.9,.6,.8,l>4?8:5.4,EL[1],PLUM,CY)}}],
  // stones that float in a ring over the pool, a crescent, and at last the moon itself
  moon:[{at:[0,0],fix:1,r:[0,0,0,0,0,0],f:(B,l)=>{if(l<3)return;const y=l>4?19:15,n=5+l*2;for(let k=0;k<n;k++){const a=k/n*TAU;B.at(Math.cos(a)*(4.6+.4*l),y-3.4+.9*Math.sin(a*2),Math.sin(a)*(3.6+.4*l),{ry:-a,rz:.3},()=>{B.cone(.5,1.4,5,EL[k%3],0,.4,0);B.cone(.5,1.1,5,EL[1],0,.4,0,{rx:PI});if(k%2)B.ball(.24,CY,0,1.9,0,{layer:'glow',mul:2.4,d:0})})}
    if(l===3){B.ball(1.1,CY,0,y-2.6,0,{layer:'glow',mul:1.3,d:1});B.light(0,y-4,0,CY,3,20);return}
    const R=l>4?3.6:2.3;if(l===4)for(let k=0;k<13;k++){const a=-1.35+k/12*2.7,w=.95*Math.cos(a*1.12)+.12;B.box(w*1.5,.8,.7,'#eef6ff',-Math.cos(a)*R,y-1+Math.sin(a)*R,0,{rz:-a,layer:'glow',mul:1.15})}
    else{B.ball(R,'#a9c4ee',0,y,0,{layer:'glow',mul:.74,d:3,jit:.05});for(let k=0;k<17;k++){const a=k*2.4,h=1-2*(k+.5)/17,q=Math.sqrt(1-h*h),n=V(Math.cos(a)*q,h,Math.sin(a)*q),r=.35+.75*((k*7%5)/5);B.ball(r,k%3?'#7f9bd2':'#d8e8ff',n.x*(R-.12*r-.02),y+n.y*(R-.12*r-.02),n.z*(R-.12*r-.02),{layer:'glow',mul:k%3?.62:.95,sq:[1-.75*Math.abs(n.x),1-.75*Math.abs(n.y),1-.75*Math.abs(n.z)],d:1})}for(let k=0;k<36;k++){const a=k/36*TAU,b=(k+1)/36*TAU;B.beam([Math.cos(a)*5.6,y+Math.sin(a)*1.2,Math.sin(a)*5.2],[Math.cos(b)*5.6,y+Math.sin(b)*1.2,Math.sin(b)*5.2],.17,'#ffe28a',{n:4,layer:'glow',mul:1.7})}}B.light(0,y-1,4,'#cfe8ff',5,36)}}],
  // the end wall of the hall rises again: a gate, two towers, a cathedral with a rose window
  webs:[{at:[0,-13.4],fix:1,r:[0,0,3.6,4.2,4.8,5.4],f:(B,l)=>{const H=[0,0,5.6,8.4,11.4,17][l],w=4+.25*l,R=l>4?GOLD:PLUM;for(const q of[-1,1]){slim(B,q*w,0,1.05+.09*l,H,EL[0],R,CY);if(l>3)slim(B,q*(w+2.2),.7,.85,H*.6,EL[1],PLUM,'#c9a4ff')}if(l<3)return;for(let k=0;k<9;k++){const a=PI*(k+.5)/9;B.box(1.3,.9,1.4,EL[k%3],Math.cos(a)*w*.82,H*.42+Math.sin(a)*w*.6,0,{rz:a-PI/2})}
    if(l>3){const y=H*.7;block(B,0,y-.6,-.2,w*2-1.4,H*.3,1.3,EL[1],EL[2]);B.cone(w*1.02,H*.34,4,R,0,y+H*.28,-.2,{ry:PI/4,sq:[1,1,.4]});ring(12,1.35+.1*l,(x,z,a,k)=>B.beam([0,y+H*.12,.62],[x,y+H*.12+z,.62],.2,k%2?'#c9a4ff':CY,{n:4,t2:.44,layer:'glow',mul:1.8}));B.light(0,y,5,'#c9a4ff',4.4,24)}}}],
};
export function cores(B,Y,l){const L=CORE[Y.id];if(l<2||!L)return[];const{s,pd,def}=Y,out=[];for(const q of L){const r=q.r[l];if(!r&&!(q.fix&&l>2))continue;let[x,z]=q.at;if(!q.fix){let m=1e9,b=null;for(let j=0;j<160;j++){const a=j*2.39996,d=.28*Math.sqrt(j)*1.2,X=q.at[0]+Math.cos(a)*d,Z=q.at[1]+Math.sin(a)*d;let t=1e9,c=d*d*.6;for(let i=0;i<9;i++){const u=i/8*TAU,w=i===8?0:r;t=Math.min(t,pd((X+Math.cos(u)*w)*s,(Z+Math.sin(u)*w)*s)-Y.pw-1.4);if(def.keep(X+Math.cos(u)*w*.85,Z+Math.sin(u)*w*.85,l))c+=5}if(t<0)c+=20-t*2;for(const o of Y.sights)if(Math.hypot(X*s-o.x,Z*s-o.z)<r*s+o.r)c+=16;for(const o of out)if(Math.hypot(X-o.x,Z-o.z)<r+o.r)c+=20;if(c<m){m=c;b=[X,Z]}}if(m>14)continue;[x,z]=b}
    if(r)out.push({x,z,r});let y=1e9;if(q.fix&&!r)y=0;else for(let i=0;i<9;i++){const a=i/8*TAU,w=i===8?0:r*.6;y=Math.min(y,Y.h((x+Math.cos(a)*w)*s,(z+Math.sin(a)*w)*s)/s)}B.at(x,Math.max(y,-1.2),z,{},()=>q.f(B,l))}return out}
// the harbour: a camp by the stones at first, then an inn, a guild hall, a castle over the port, each land in its own stone
export const portAt=t=>t<10?0:t<15?1:t<20?2:t<25?3:4;
const PORT=[[ST,[RED,RED,BLUE,GOLD],'#ffcf6b','#e8dcc0'],[BK,['#8a3a2b','#8a3a2b','#a32b30',GOLD],EMB,'#6a4a40'],[EL,[PLUM,PLUM,'#7a5cc0',GOLD],CY,'#d6d2ea']];
export function port(B,Y,q){const n=portAt(Y.t);if(!n)return false;const[st,roofs,w,wall]=PORT[Y.w],R=roofs[n-1];B.at(q.x,Y.h(q.x,q.z)-.2,q.z,{s:q.r/4.6,ry:.2},()=>{B.cyl(4.2,4.6,.8,12,st[1],0,-.5,0);const T=(x,z,r,h,c=R)=>keep(B,x,z,r,h,c,{c:st[0],d:st[2],w});
  if(n===1){gable(B,-.6,0,4,3.2,3.4,wall,R,{wood:1,win:w});T(2.4,-.4,.95,5.6);B.lantern(2.2,1.4,2,1.6);for(let k=0;k<4;k++)B.cyl(.34,.34,.6,8,W[k%3],-2.6+k*.75,.3,2.7)}
  else if(n===2){gable(B,0,.2,5,3.4,4.6,wall,R,{wood:1,win:w});T(-2.9,-.8,1.1,8.4);T(2.8,-.8,1,6.8)}
  else{const g=n>3?1.4:1;block(B,0,0,0,5.6,3.8*g,4,st[1],st[2]);merlon(B,0,3.8*g,0,5.6,4,st[0]);for(const a of[-1.7,1.7])win(B,a,1.5*g,2.05,w,.6,1.3);B.box(1.5,2.4,.3,'#3a2620',0,.2,2.05);T(-2.7,1.6,1.05,6.4*g);T(2.7,1.6,1.05,6.4*g);T(-1.6,-1.2,1.1,9*g);T(1.5,-1.4,1.35,11.8*g);for(const a of[-1,1])B.banner(a*1.3,3*g,2.3,Y.w===1?'#c2263a':Y.w?'#7a5cc0':'#2f5fb8',2);if(n>3){B.ball(1,Y.w===1?EMB:Y.w?CY:'#ffe28a',1.5,20.6,-1.4,{layer:'glow',mul:2,d:1});B.light(0,14,4,w,4,26)}}});return true}
