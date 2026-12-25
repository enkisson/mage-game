import * as THREE from 'three';
import {V,lerp,ss,noise,clamp,hash} from './kit.js';
import {C,fall} from './nature.js';
import {hero,TYPES,serpent} from './chars.js';
export const gw=t=>t<4?3:t<5?3.5:t<10?6.4:t<15?8.5:t<20?10:t<25?11:12, gd=t=>t<4?1.8:t<5?2.3:t<10?6.5:t<15?8:t<18?9.5:13;
const mid=x=>noise(x*.12,3)*1.2*ss(2,9,Math.abs(x));
export function gorgeH(x,z,t){const w=gw(t)/2,d=gd(t),q=Math.abs(z-mid(x)),n=noise(x*.5+5,z*.2)*(t>=5?.55:.15)*ss(1.6,4,Math.abs(x));let k=1-ss(w-.55+n,w+.45+n,q);
  if(t>=5){const lip=1-ss(w*.55,w*.78+n*.4,q);k=k*.55+lip*.45}return -d*k}
export function gorge(B,t,o={}){
  const w=gw(t),d=gd(t),hw=w/2,X=o.X||12,yW=-d+(t<5?.35:.9),wd=t<5?hw*.8:hw*.72;
  // water
  const st=2*X/Math.ceil(2*X);for(let x=-X;x<X-.01;x+=st){for(let j=0;j<5;j++){const a=j/5*2-1,b=(j+1)/5*2-1,P=(x,q)=>V(x,yW+noise(x*1.3,q*3+x)*.07,mid(x)+q*wd*(o.edge&&Math.abs(x)>X-1.2?.95:1.25));const c=B.pick(['#3f9fb5','#4bb0c2','#368fa9']),q=B.play?{layer:'water',jit:.015}:{layer:'water'},k=B.play?['#62c6cf','#45aebf','#3596ae','#45aebf','#62c6cf'][j]:c;B.tri(P(x,a),P(x,b),P(x+st,b),k,q);B.tri(P(x,a),P(x+st,b),P(x+st,a),k,q)}
    if(B.R()<.8&&!B.play)B.box(B.r(.5,1.3),.04,.09,'#dff5f8',x,yW+.08,mid(x)+B.r(-wd,wd)*.8,{layer:'water',ry:B.r(-.15,.15)})}
  if(t>=13)for(let i=0;i<X*1.6;i++){const x=B.r(-X+1,X-1);if(Math.abs(x)<2)continue;const z=mid(x)+B.r(-wd,wd)*.7;B.rock(B.r(.4,.9),C.rockD,x,yW+.1,z,{sq:[1,1.4,1]});for(let k=0;k<4;k++)B.ball(.22,'#eefafc',x+B.r(-.9,.9),yW+.08,z+B.r(-.7,.7),{layer:'soft'})}
  if(o.edge){fall(B,X-.05,mid(X),yW+.03,yW-3.2,wd*1.75,[1,0],{nofoam:true})}
  // a lively brook from the first day: boulders with foam round them, reeds and stones on the banks
  if(B.play&&t<5){for(let i=0;i<30;i++){const x=(i-14.5)*1.05+(hash(i,1)-.5);if(Math.abs(x)<1.5)continue;const z=mid(x)+(hash(i,2)-.5)*wd*1.3,r=.28+.34*hash(i,3);if(i%2===0){B.rock(r,'#7f8794',x,yW+.08,z,{sq:[1.1,1,1]});for(let k=0;k<4;k++)B.ball(.17,'#eefafc',x+.35*Math.cos(k*1.6)*(1+r),yW+.06,z+.35*Math.sin(k*1.6)*(1+r),{layer:'soft'})}
    const q=i%2?1:-1,bz=mid(x)+q*(hw+.55+hash(i,4)*.5);if(hash(i,5)<.5)B.rock(.3+.4*hash(i,6),i%3?C.rock:C.rockD,x,.05,bz);else for(let k=0;k<4;k++)B.cone(.07,.7+.4*hash(i,k),3,k%2?'#8dbb55':'#6fa24a',x+(k-1.5)*.16,-.05,bz+.12*(k%2),{rx:(hash(k,i)-.5)*.3,rz:(k-1.5)*.12})}}
  if(t===3)for(let i=0;i<4;i++)B.rock(.32,C.rock,1.6+B.r(-.2,.2),-.45,-.9+i*.6);
  if(t>=7){const fx=t>=20?-7.5:-6;fall(B,fx,-hw+.35+mid(fx),-.05,yW,t>=18?2.6:1.9,[0,1]);if(t>=18)fall(B,7,-hw+.4+mid(7),-.1,yW,1.6,[0,1]);
    if(o.edge)for(let z=-X+.2;z<-hw;z+=.8){const q=(a)=>V(fx+noise(a*.4,1)*.8,.07,a);const a=q(z),b=q(z+.8);B.tri(a.clone().add(V(-.7,0,0)),b.clone().add(V(-.7,0,0)),b.clone().add(V(.7,0,0)),'#4bb0c2',{layer:'water'});B.tri(a.clone().add(V(-.7,0,0)),b.clone().add(V(.7,0,0)),a.clone().add(V(.7,0,0)),'#4bb0c2',{layer:'water'})}}
  const people=(ys,W=.6)=>{for(const[z,y,ty,x=B.r(-W,W)]of ys)hero(B,ty,x,y,z,Math.PI+B.r(-.2,.2),1.12)};
  if(t<4){const log=x=>{B.beam([x,.12,2.6],[x+.15,.2,-2.6],.34,'#7a5233',{n:9,t2:.28});B.cyl(.27,.27,.03,9,'#d9b483',x,.12,2.62,{rx:Math.PI/2});B.beam([x+.1,.3,-1.3],[x+.7,.95,-1.7],.1,'#7a5233',{n:5,t2:.05});B.beam([x,.3,1.5],[x-.55,.8,1.8],.09,'#7a5233',{n:5,t2:.04});B.ball(.3,'#5d9144',x-.1,.38,1.9,{sq:[1,.4,1.6]})};log(0);if(t>=3)log(-.7);
    if(t>=2){for(const z of[-2.4,2.4])B.cyl(.07,.08,1,5,C.woodD,.6,0,z);B.tube([[.6,.95,-2.4],[.6,.72,0],[.6,.95,2.4]],.035,5,'#cdb083')}
    people([[.2,.48,'knight',0],[4.6,0,'ranger',.2]]);return}
  if(t<5){for(let z=-2.2;z<=2.2;z+=.36)B.box(1.7,.12,.32,C.plank,0,.15,z,{ry:B.r(-.05,.05)});for(const q of[-1,1])B.beam([q*.6,.05,2.5],[q*.6,.05,-2.5],.16,C.woodD);people([[.2,.27,'knight',0],[4.6,0,'ranger',.2]]);return}
  if(t<10){const rope=bx=>{const L=hw+1.1,y=z=>.35-1.05*(1-(z/L)**2);for(const z of[-L,L])for(const q of[-1,1]){B.cyl(.16,.2,2.1,6,C.woodD,bx+q*.95,-.1,z);B.cyl(.2,.2,.14,6,'#cdb083',bx+q*.95,1.55,z);if(t>=6)B.lantern(bx+q*.95,2.02,z,1.2)}
      if(!B.play||bx)for(let z=-L;z<=L;z+=.42)if(t>5||hash(z,2)>.12)B.box(1.6,.1,.32,B.pick([C.plank,'#94663e','#b98a58']),bx,y(z),z,{ry:B.r(-.07,.07),rx:-z*.09});
      const th=t>=6?.075:.05;for(const q of[-1,1]){const P=[],D=[];for(let i=0;i<=8;i++){const z=-L+i/8*2*L;P.push([bx+q*.95,y(z)+1.15+.15*(z/L)**2,z]);D.push([bx+q*.8,y(z),z])}B.tube(P,th,5,'#d6bb8c',{seg:16});B.tube(D,th,5,'#c4a878',{seg:16});for(let i=1;i<8;i++)B.beam(P[i],D[i],.05,'#cdb083')}
      return y};
    const y=rope(0);if(t>=8)rope(-3.4);if(t>=9)for(const z of[-hw-2,hw+2])for(const x of[4.4])B.at(x,0,z,{s:.8},()=>{const x=0,z=0;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.cyl(.13,.15,2.6,5,C.woodD,x+a,0,z+b);B.box(2.6,.15,2.6,C.plank,x,2.5,z);B.box(2.6,.1,.1,C.wood,x,3.2,z+1.25);B.box(.1,.1,2.6,C.wood,x+1.25,3.2,z);if(B.play){B.box(.1,.1,2.6,C.wood,x-1.25,3.2,z);B.box(2.6,.1,.1,C.wood,x,3.2,z-1.25);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.cyl(.09,.1,2.0,5,C.woodD,x+a*1.2,2.6,z+b*1.2);for(const q of[-1,1])B.box(3.2,.12,1.75,'#a8453a',x,4.75,z+q*.72,{rx:q*.5});B.box(3.2,.16,.2,C.woodD,x,5.1,z);B.lantern(x,3.7,z,1.7)}hero(B,'ranger',x,2.65,z,.6,1.1)})
    people([[1.4,y(1.4)+.1,'knight',0],[-1.6,y(1.6)+.1,'wizard',0],[hw+2.4,0,'barb',.3],[hw+4,0,'ranger',-.4]]);return}
  if(t<15){const W=3,L=hw+1.4,y=.55;if(!B.play)for(let z=-L;z<=L;z+=.45)B.box(W+.3,.16,.4,B.pick([C.plank,'#9b6d44','#b98a58']),0,y-.16,z,{ry:B.r(-.02,.02)});
    for(const q of[-1,1]){B.box(.28,.35,2*L,C.woodD,q*1.35,y-.5,0);B.box(.14,.14,2*L,C.wood,q*1.5,y+1,0);B.box(.1,.1,2*L,C.wood,q*1.5,y+.5,0);for(let z=-L;z<=L+.01;z+=L/4)B.box(.22,1.3,.22,C.woodD,q*1.5,y-.1,z)}
    for(const z of[-hw*.42,hw*.42]){for(const q of[-1,1])B.beam([q*2.3,-d-.3,z+(z>0?-.2:.2)],[q*1.3,y-.4,z],.34,C.wood);for(let k=0;k<3;k++){const a=k/3,b=(k+1)/3,Y=f=>lerp(-d+.8,y-.6,f),X2=f=>lerp(2.2,1.35,f);B.beam([-X2(a),Y(a),z],[X2(b),Y(b),z],.18,C.woodD);B.beam([X2(a),Y(a),z+.1],[-X2(b),Y(b),z+.1],.18,C.woodD);B.beam([-X2(b),Y(b),z],[X2(b),Y(b),z],.2,C.wood)}
      for(const q of[-1,1])for(const s of[-1,1])B.beam([q*1.45,-2.2,z],[q*1.35,y-.4,z+s*2],.2,C.woodD)}
    if(t>=11)for(const q of[-1,1])for(const z of[-L,0,L])B.torch(q*1.5,y+1.1,z,.7);
    for(const z of[-L,L])for(const q of[-1,1]){B.box(.42,2.9,.42,C.woodD,q*1.7,0,z);if(t>=11)B.banner(q*1.7,2.8,z,'#2f5fb8',1.9);else B.lantern(q*1.7,2.9,z,1.5)}
    if(t>=12)for(let z=-L+.6;z<=L-.5;z+=.8){if(B.play&&Math.abs(z)<L*.62)continue;for(const q of[-1,1])B.box(1.95,.12,.76,B.pick(['#8c4a35','#7d4030','#99543c']),q*.85,3.05,z,{rz:-q*.55})}
    people([[2.2,y,'knight'],[.4,y,'wizard'],[-1.8,y,'barb'],[-3.5,y,'ranger'],[hw+3,0,'knight'],[hw+4.4,0,'wizard'],[-hw-3,0,'ranger']],.8);if(t>=14)serpent(B,[[4.5,yW+3,1.2],[5.2,yW+2.6,.6],[5.9,yW-.4,0],[7,yW+1.2,.3],[8,yW-.6,.5]],.5);return}
  // stone
  const L=hw+1.6,big=t>=20,W=big?4.2:3.4,y=.7,ST=t>=25?'#a9adb8':'#a5a6ab';
  const arches=(y0,y1,n,z0,z1,foot,width,col)=>{const s=new THREE.Shape();s.moveTo(z0,y0<foot?y0:foot);s.lineTo(z0,y1);s.lineTo(z1,y1);s.lineTo(z1,foot);s.lineTo(z0,foot);const S=(z1-z0)/n,p=S*.13;
    for(let i=0;i<n;i++){const a=z0+i*S+p,b=z0+(i+1)*S-p,r=(b-a)/2,top=y1-.55-r,h=new THREE.Path();if(top<foot+.05)continue;h.moveTo(a,foot+.02);h.lineTo(a,top);h.absarc((a+b)/2,top,r,Math.PI,0,true);h.lineTo(b,foot+.02);h.lineTo(a,foot+.02);s.holes.push(h);
      for(let k=0;k<=8;k++){const A=Math.PI*k/8;for(const q of[-1,1])B.box(.14,.5,.42,k===4?'#c9b27a':C.stone,q*width/2,top+Math.sin(A)*(r+.14)-.25,(a+b)/2-Math.cos(A)*(r+.14),{rx:-(Math.PI/2-A)})}}
    B.slab(s,width,col,{jit:.05});for(let i=0;i<(z1-z0)*4;i++){const z=B.r(z0+.3,z1-.3),yy=y1-B.r(.25,.5);for(const q of[-1,1])B.box(.08,.2,.42,B.pick(['#b4b5b8','#92949c','#a9a294']),q*width/2,yy,z)}};
  const parapet=(yy,W,L,cr=true)=>{for(const q of[-1,1]){B.box(.26,.55,2*L,C.stone,q*W/2,yy,0);if(cr)for(let z=-L+.3;z<=L;z+=.8)B.box(.34,.32,.42,'#b9babd',q*W/2,yy+.55,z)}};
  const deck=(yy,W,L)=>{for(let z=-L+.25;z<L;z+=.55)for(let x=-W/2+.4;x<W/2-.2;x+=.62)B.box(.56,.06,.48,B.pick(['#c0b69f','#b1a893','#cbc2ab']),x,yy,z,{ry:B.r(-.05,.05)})};
  if(t<20){arches(-d-.5,y,2,-L,L,-d-.5,W,ST);deck(y,W,L);parapet(y+.02,W,L);
    for(const q of[-1,1])for(const z of t>=16?[-L*.55,0,L*.55]:[-L*.36,L*.36])statue(B,q*(W/2+.15),y+.5,z,q*Math.PI/2,1.05,t>=19);
    if(t>=17)for(const z of[-L,L])gate(B,0,0,z,W,t);else for(const z of[-L,L])for(const q of[-1,1]){const x=q*(W/2+.55),n=Math.sign(z);B.cyl(.86,1.02,4.3,9,'#a9aab0',x,-.2,z,{jit:.07});B.cyl(1.08,.9,.45,9,'#c4c5ca',x,4.1,z);for(let k=0;k<7;k++){const a=k/7*6.283;B.box(.34,.4,.34,'#c4c5ca',x+Math.cos(a)*.86,4.55,z+Math.sin(a)*.86,{ry:-a})}B.cyl(.07,.07,1.5,5,C.woodD,x,4.5,z);B.cone(1.12,1.9,9,t>=16?'#2f5fb8':'#b23b34',x,5.3,z,{jit:.08});B.ball(.15,C.gold,x,7.3,z,{layer:'metal',d:1});B.banner(x,3.9,z+n*1.02,'#2f5fb8',2.3,{w:.8});B.box(.26,.75,.1,'#ffcf6b',x,2.3,z-n*.98,{layer:'glow',mul:1.7});B.flame(q*(W/2+.1),1.5,z+n*1.7,.7);B.cyl(.2,.28,1.5,6,C.stone,q*(W/2+.1),0,z+n*1.7)}
    people([[3,y+.06,'knight'],[1.3,y+.06,'wizard'],[-.6,y+.06,'barb'],[-2.4,y+.06,'ranger'],[-4,y+.06,'knight'],[hw+3.6,0,'wizard'],[hw+4.8,0,'barb']],1);
    serpent(B,[[5,yW+3.4,1.6],[5.8,yW+3.2,.9],[6.6,yW-.3,.2],[7.8,yW+1.8,.2],[9,yW-.6,.6]],.62);return}
  // double decker
  const y2=4.4;if(t<25)arches(-d-.5,y,3,-L,L,-d-.5,W,ST);else arches(-3.2,y,5,-L,L,-3.2,W,ST);deck(y,W,L);
  if(B.film!=='gorge'){arches(y,y2,6,-L,L,y,W-.5,ST);deck(y2,W-.5,L);parapet(y2+.02,W-.4,L)}
  const TH=t>=30?16.5:t>=24?13.5:9.5,zt=(z,q)=>t>=25&&q>0&&z<0?Math.min(z,-5.2):z;for(const z_ of[-L*.5,L*.5])for(const q of[-1,1]){const z=zt(z_,q),x=q*(W/2+.55),yb=t>=25?-3.4:-d;B.cyl(1,1.2,TH-yb-3,8,t>=30?'#efe4cc':ST,x,yb,z,{jit:.07});B.cyl(1.3,1.02,.5,8,t>=30?'#fff6e0':'#bcbdc2',x,TH-3.3,z);for(let k=0;k<8;k++)B.box(.4,.45,.3,'#c4c5ca',x+Math.cos(k*.785)*1.1,TH-2.8,z+Math.sin(k*.785)*1.1,{ry:-k*.785+1.57});
      B.cone(1.05,t>=30?3.9:2.9,8,t>=30?'#f0b02c':'#2c5aa8',x,TH-2.6,z,{jit:.09});B.ball(.18,C.gold,x,TH+(t>=30?1.35:.35),z);B.banner(x,TH+(t>=30?1.3:.3),z,'#e2ae3d',1.3,{w:1});for(let k=0;k<(t>=30?5:3);k++){const Y=2+k*2.2,win=(X,Z,sd,on)=>{const w=sd?.1:.3,d=sd?.3:.1,o=on?{layer:'glow',mul:1.5}:{layer:'metal'};B.box(w,.7,d,on?'#ffc65c':'#26324e',X,Y,Z,o);B.box(sd?.2:.52,.12,sd?.52:.2,'#e2dccb',X,Y-.12,Z);B.box(sd?.17:.46,.14,sd?.46:.17,'#e2dccb',X,Y+.7,Z);for(const e of[-1,1])B.box(sd?.17:.09,.72,sd?.09:.17,'#cfc8b6',X+(sd?0:e*.2),Y,Z+(sd?e*.2:0));if(on)B.box(sd?.13:.3,.05,sd?.3:.13,'#6a5030',X,Y+.34,Z)}; // framed windows, about a third of them dark
        if(k>1)win(x+q*1.02,z,1,hash(k,x+z,3)>.36);for(const s of[-1,1])win(x,z+s*1.02,0,hash(k,x+z*s,5)>.36)}
      B.light(x+q*1.6,4,z,'#ffb545',1,5);B.banner(x+q*1.12,3,z-.4,'#b8323a',2.6,{ry:-Math.PI/2,w:.9,l:2.4})}
  for(const z of[-L,L]){gate(B,0,0,z,W,t);for(const q of[-1,1]){B.cyl(.5,.3,.35,8,C.stoneD,q*(W/2+.55),6.35,z);B.flame(q*(W/2+.55),6.62,z,.7)}}
  if(t>=30){for(const z of[-L*.5,L*.5]){for(const q of[-1,1])((z)=>{const x=q*(W/2+.55);for(const y of[1.6,6,10.4])B.cyl(1.22,1.22,.28,8,C.gold,x,y,z,{layer:'metal'});for(let k=0;k<4;k++){const a=k*1.57+.78;const tx=x+Math.cos(a)*1.25,tz=z+Math.sin(a)*1.25;B.cyl(.27,.27,1.15,6,ST,tx,TH-3.4,tz);B.cyl(.27,.07,.5,6,'#bcbdc2',tx,TH-3.9,tz);B.cone(.33,1.5,6,'#2c5aa8',tx,TH-2.3,tz);B.ball(.09,C.gold,tx,TH-.8,tz,{d:0})}})(zt(z,q));
      const P=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI;P.push([Math.cos(a)*(W/2+.55),10.2+Math.sin(a)*2.6,z])}B.tube(P,.32,6,'#cfd2da',{seg:20});B.ball(.55,'#7fe3ff',0,12.1,z,{layer:'glow',mul:2.6,sq:[.7,1.3,.7],rough:0});B.light(0,12,z,'#7fe3ff',2,8)}
    for(const x of[-19,16,24]){fall(B,x,-hw+.4+mid(x),-.05,yW,3.4,[0,1]);fall(B,x+3,hw-.4+mid(x+3),-.05,yW,2.4,[0,-1])}
    for(let i=0;i<26;i++){const q=B.pick([-1,1]),x=q*B.r(11,32),s=B.pick([-1,1]);B.cone(B.r(.2,.45),B.r(1.2,2.6),5,B.pick(['#7fe3ff','#a9f0ff']),x,B.r(-9,-2),mid(x)+s*(hw-.6),{layer:'glow',mul:.9,rx:-s*B.r(.6,1.1)});if(i%3===0)B.light(x,-5,mid(x)+s*(hw-2),'#7fe3ff',1.2,6)}}
  if(t>=21&&t<25)for(const z of[-hw*.65,0,hw*.65])fall(B,W/2+.05,z,.1,yW,1.3,[1,0]);
  if(t>=22&&B.film!=='gorge')for(let z=-L+1;z<L;z+=1.6)for(const q of[-1,1]){B.box(.2,.05,.5,'#7fe3ff',q*(W/2-.65),y2+.1,z,{layer:'glow',mul:2.4});B.light(q*(W/2-.7),y2+.5,z,'#7fe3ff',.5,2.5)}
  for(let i=0;i<16;i++)hero(B,TYPES[i%4],B.r(-1.3,1.3),y2+.06,-L+1+i*(2*L-2)/15,Math.PI,1.12);for(let i=0;i<9;i++)hero(B,TYPES[(i+1)%4],W/2-.5,y+.06,-L+1.3+i*(2*L-2)/9,Math.PI,1.1);people([[L+2,0,'knight'],[L+3.2,0,'wizard'],[L+3,0,'ranger',-1.2]],.9);
  if(t>=23&&t<25){const P=[];for(let i=0;i<=22;i++){const a=i*.62;P.push([Math.cos(a)*(3.4-.02*i),2.6-i*.75,hw*.33+Math.sin(a)*2.3])}P.unshift([5.2,4.6,3.6],[4.6,3.6,3]);serpent(B,P,.6)}
  if(t>=25){for(const q of[1,-1])o.face?giant(B,q*8.6,y2-14.2*1.36,.6,q*-.12+.12,q,1):giant(B,q*6.1,y2-15.4*1.36,0,q*Math.PI/2,q)}
}
export function deckSeg(B,len,glow=true){B.box(3.7,.8,len,'#686560',0,-.8,0,{jit:.06});for(const q of[-1,1]){B.box(.5,2.6,len*.4,'#9a9ca6',q*1.6,-3.3,0,{jit:.08});B.box(.26,.5,len,C.stone,q*1.9,0,0);B.box(.34,.3,len*.4,'#b9babd',q*1.9,.5,0);if(glow)B.box(.2,.06,.5,'#7fe3ff',q*1.45,.05,0,{layer:'glow',mul:2.4})}for(let z=-len/2+.28;z<len/2;z+=.55)for(let x=-1.4;x<1.5;x+=.62){const c=B.pick(['#a1977f','#968c76','#aca289','#8d8674']),h=B.R();if(h<.07)continue;B.box(.56,.07,.48,h>.965?'#7f8560':c,x,h<.2?-.05:.0,z,{ry:B.r(-.05,.05),rx:h<.2?.07:0,jit:.08})}}
export function statue(B,x,y,z,ry,s,glow){B.at(x,y,z,{ry,s},()=>{const c='#8f939e';B.box(.8,.4,.8,'#b9babd');B.cyl(.26,.42,1.2,6,c,0,.4,0);B.ball(.3,c,0,1.75,0,{rough:.03});B.cone(.34,.5,6,c,0,1.85,0);for(const q of[-1,1])B.ball(.22,c,q*.36,1.45,0);B.beam([0,.4,.42],[0,1.75,.42],.1,'#7d808a',{w:.05});B.box(.5,.09,.09,'#7d808a',0,1.4,.42);if(glow){for(const q of[-1,1])B.box(.08,.07,.05,'#7fe3ff',q*.1,1.75,.29,{layer:'glow',mul:4});B.light(0,1.8,.8,'#7fe3ff',1,3)}})}
function gate(B,x,y,z,W,t){const h=t>=20?6:4.2;for(const q of[-1,1]){B.box(1.5,h,1.7,'#a5a6ab',x+q*(W/2+.55),y,z,{jit:.06});B.box(1.8,.35,2,'#b9babd',x+q*(W/2+.55),y+h,z);for(const a of[-.65,.65])for(const b of[-.7,.7])B.box(.42,.42,.42,'#c4c5ca',x+q*(W/2+.55)+a,y+h+.35,z+b);for(const s of[-1,1])B.box(.25,.7,.1,'#ffcf6b',x+q*(W/2+.55),y+h*.6,z+s*.86,{layer:'glow',mul:1.6})}
  B.box(W,1.1,1.3,'#a5a6ab',x,y+h-1.3,z);for(let i=-1;i<=1;i++)B.box(.42,.42,1.4,'#c4c5ca',x+i*W*.3,y+h-.2,z);for(let i=-2;i<=2;i++)B.cone(.07,.5,4,'#3c3f4a',x+i*W*.17,y+h-1.3,z,{rx:Math.PI});
  B.banner(x-W*.18,y+h-2.8,z+.75,'#2f5fb8',2.4,{w:1.1,l:1.7})}
export function giant(B,x,y,z,ry,q,face,asleep){ // stone titan carrying the bridge on its shoulders; faces +z local
  B.at(x,y,z,{ry,s:1.36},()=>{const c=B.play?'#a89c76':'#8b92a0',c2=B.play?'#7d7254':'#6c7280',m='#5f8d4a',o={rough:.16,jit:.1};
    for(const s of[-1,1]){B.beam([s*2,2.2,.4],[s*1.5,4.6,0],1.25,c2,{n:7,t2:1.1,jit:.1});B.ball(1.25,c,s*1.8,3,.5,o)}
    B.ball(2.2,c2,0,5.6,0,{...o,sq:[1.15,.8,.85]});B.ball(3,c,0,9,.1,{...o,sq:[1.15,1,.82],d:2});B.ball(1.5,c,-1.25,10,1.35,{...o,sq:[1,.8,.7]});B.ball(1.5,c,1.25,10,1.35,{...o,sq:[1,.8,.7]});for(let i=0;i<3;i++)for(const s of[-1,1])B.ball(.75,c,s*.75,8.1-i*1,1.9-i*.12,{...o,sq:[1,.75,.6]});
    for(const s of[-1,1]){B.ball(1.7,c,s*3.5,11,-.2,o);if(B.film&&q>0&&s>0)continue;if(face&&s===q){B.beam([s*3.7,10.8,0],[s*5.6,8.2,1],1.15,c2,{n:7,t2:1,jit:.1});B.beam([s*5.6,8.2,1],[s*6.2,10,3.6],1,c,{n:7,t2:.85,jit:.1});B.ball(1.15,c2,s*5.6,8.2,1,o);B.ball(1.2,c,s*6.2,10.3,3.9,{...o,sq:[1.1,.7,1.2]});B.ball(.9,m,s*3.5,12.4,-.2,{sq:[1.5,.4,1.2]});if(B.play)for(const[x,y,z,r]of[[4.5,10.6,.3,.7],[5.5,9.2,1.2,.6],[6.1,10.2,2.6,.75],[6.3,11,3.9,.8]]){B.ball(r,B.pick([m,'#6fa24a','#527f42']),s*x,y,z,{sq:[1.2,.45,1.1],rough:.2});B.box(.1,.7,.1,'#7fe3ff',s*(x+.72),y-.9,z,{layer:'glow',mul:1.8,rz:.5*s})}continue}B.beam([s*3.7,10.8,-.1],[s*5.2,12.2,-.6],1.15,c2,{n:7,t2:1,jit:.1});B.beam([s*5.2,12,-.6],[s*4.8,15.2,-2],1,c,{n:7,t2:.8,jit:.1});B.ball(1.15,c2,s*5.25,12.1,-.5,o);B.ball(1.1,c,s*4.8,15.4,-2.2,{...o,sq:[1,.7,1.2]});for(let k=0;k<4;k++)B.box(.42,1.1,.5,c,s*4.8+(k-1.5)*.5,15.1,-1.25,{rx:-.25});
      B.ball(.9,m,s*3.5,12.4,-.2,{sq:[1.5,.4,1.2]})}
    // head
    B.cyl(1,1.3,1.4,7,c2,0,11.4,.5);B.ball(1.75,c,0,14,1.1,{...o,sq:[.95,1.1,.95],d:2,rough:.07});B.box(2.5,.6,.8,c2,0,14.4,2.15);B.box(.5,1.1,.7,c,0,13.5,2.5,{rx:-.15});for(const s of[-1,1]){if(asleep){B.box(.66,.16,.3,'#4a505e',s*.65,14.1,2.42);continue}B.box(.62,.3,.3,'#7fe3ff',s*.65,14.12,2.42,{layer:'glow',mul:3.4});B.light(s*.65,14.1,3.4,'#7fe3ff',.35,3)}
    for(let i=0;i<13;i++){const a=(i/12-.5)*2.4;B.cone(.45,B.r(1.6,2.7),5,i%3?c2:m,Math.sin(a)*1.4,13.1,1.1+Math.cos(a)*1.5,{rx:Math.PI-.1})}B.ball(1.5,m,0,15.35,.7,{sq:[1,.35,1]});
    if(asleep){for(let i=0;i<9;i++)B.ball(B.r(.5,1),B.pick([m,'#6fa24a','#4f8440']),B.r(-3.6,3.6),B.r(11.6,12.6),B.r(-.6,1),{layer:'leaf',sq:[1.3,.5,1.2]});return}
    B.box(2.9,.35,2.8,'#d1a94a',0,15,.95,{layer:'metal'});for(let i=0;i<5;i++)B.cone(.25,.9,4,'#d1a94a',(i-2)*.6,15.3,2.1,{layer:'metal'});
    for(let i=0;i<6;i++){const a=V(B.r(-2,2),B.r(8,10.5),2.55);B.box(.12,B.r(.6,1.2),.1,'#7fe3ff',a.x*.9,a.y,a.z-.05*Math.abs(a.x),{layer:'glow',mul:2.5,rz:B.r(-.6,.6)})}})}
