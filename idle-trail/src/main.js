import * as THREE from 'three';
import {Builder,V,terrain,noise,hash,ss,lerp,clamp} from './kit.js';
import {C,pine,oak,bush,tuft,flower,cloud,fall,groundCol,mushroom} from './nature.js';
import {gorge,gorgeH,gw} from './gorge.js';
import {gob,goblinH} from './goblin.js';
import {elder,treeH} from './tree.js';
import {hero,TYPES,ship,chest,eagle,goblin} from './chars.js';
import {sc,makeEnv,dress,plant,house,smoke} from './env.js';
import {film,filmSet,filmClear} from './film.js';
import {shoot} from './render.js';
import {makeMats,skyDome} from './look.js';
const K={gorge:{b:gorge,h:gorgeH},goblin:{b:gob,h:goblinH},tree:{b:elder,h:treeH}};
function pathMask(kind,t){return(x,z)=>{const w=t<5?.75:t<15?1.1:1.45;let px=Math.sin(z*.5)*.18;let d=Math.abs(x-px);if(kind==='tree'&&z<1.5)d=9;if(kind==='goblin'&&t>=25&&z<8)d=9;if(kind==='goblin'&&t>=5&&t<20){const r=Math.hypot(x,z);if(r<5.6+noise(x,z)*.8)return .9}return d<w?1:d<w+.45?.4:0}}
const half=t=>t<5?15:t<10?20.5:t<15?22.5:t<20?23.5:t<25?25:26.5;
function diorama(kind,t){const B=new Builder(100+t*7+kind.length),k=K[kind],s=sc(t),P=half(t),pm0=pathMask(kind,t),pm=(x,z)=>pm0(x/s,z/s),T=[t,t,t];B.hs=.72;B.gs=.82;
  const e=makeEnv({G:kind==='gorge'?[0,0]:null,S:kind==='goblin'?[0,0]:null,E:kind==='tree'?[0,0]:null,T});
  const h=(x,z)=>s*k.h(x/s,z/s,t)+noise(x*.2,z*.2)*.16*ss(3,6,Math.abs(x))+e.lift(x,z);
  terrain(B,{x0:-P,x1:P,z0:-P,z1:P,step:1.05,h,col:(x,y,z,n)=>e.ground(x,y,z,n,pm),skirt:true});
  B.at(0,0,0,{s},()=>k.b(B,t,{edge:true,X:P/s,hang:true}));
  const w=gw(t)/2*s,ok=(x,z,m=0)=>{if(m<-5)return true;if(Math.abs(x)<(kind==='tree'&&z<0?0:2.6)+m*.6)return false;if(kind==='gorge')return Math.abs(z)>w+(Math.abs(x)<s*4.6&&t>=8?s*3.6:1.8);const r=Math.hypot(x,z);if(kind==='goblin')return t<5?r>s*4.6:t<10?r>s*9.3:t<25?Math.max(Math.abs(x),Math.abs(z))>s*(t<15?10.6:t<20?10:11):r>s*10.4;return r>s*(t<5?2.6:t<15?3.6:6.4)};
  dress(B,e,h,ok,{half:P});
  const n=t<5?26:34;for(let i=0,c=0;i<900&&c<n;i++){const x=B.r(-P+1,P-1),z=B.r(-P+1,P-1);if(!ok(x,z,1))continue;const back=x+z<(kind==='gorge'?P*.5:P*.12),big=back?B.r(1,1.5):B.r(.5,.7);if(kind==='tree'&&t>=15&&x+z>0&&Math.hypot(x,z)<P*.8)continue;plant(B,e,x,h(x,z)-.1,z,big);c++}
  for(let i=0;i<90;i++){const x=B.r(-P+.6,P-.6),z=B.r(-P+.6,P-.6);if(!ok(x,z,0)||pm(x,z)>0)continue;const y=h(x,z);if(e.b(x,z)>.4){if(B.R()<.5)B.rock(B.r(.25,.5),'#4a4a55',x,y,z);continue}B.R()<.3?flower(B,x,y,z):B.R()<.8?tuft(B,x,y,z):B.rock(.35,C.rock,x,y+.05,z)}
  return B}
const WP=[[4,106],[2,94],[0,80],[0,66],[0,0],[4,-3],[13,-5],[18,-9],[18,-54],[14,-62],[-2,-68],[-15,-74],[-18,-82],[-18,-116],[-14,-126],[2,-134],[18,-142],[25,-152]];
function mount(B,x,z,H){const n=11,m=7,W=H*B.r(.62,.85),sd=B.r(0,99),P=(i,j)=>{const u=j/m,a=i/n*6.283,q=1-u,k=q*(1+(hash(i%n,j,sd)-.5)*.5)*(1+.22*Math.sin(a*3+sd));return V(x+Math.cos(a)*W*k,-3+H*(u**1.12)*(1+(j<m?(hash(i%n,j,sd+5)-.5)*.12:0)),z+Math.sin(a)*W*k)};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1);const C=y=>y>H*.52+hash(i,j,sd)*H*.16-3?'#f1f4f9':B.pick(['#5f7288','#6b7d92','#556680']);B.tri(a,c,b,C((a.y+b.y+c.y)/3),{jit:.07});if(j<m-1)B.tri(b,c,d,C((d.y+b.y+c.y)/3),{jit:.07})}}
const WP3=[[4,106],[2,94],[0,84],[0,74],[0,-12],[4,-16],[13,-22],[24,-30],[24,-92],[18,-102],[-4,-110],[-20,-118],[-24,-129],[-24,-178],[-18,-190],[4,-200],[22,-210],[31,-222]];
function world(T){if(q.get('film'))T=[30,30,30];const M=Math.min(...T)>=30,ZE=M?-262:-190,dz=ZE+190,B=new Builder(5),cv=new THREE.CatmullRomCurve3((M?WP3:WP).map(([x,z])=>V(x,0,z)),false,'centripetal'),NP=600,pts=cv.getSpacedPoints(NP);B.hs=.8;B.gs=.9;B.film=q.get('film');
  if(B.film){const o={gorge:[0,28],goblin:[24,-60],tree:[-24,-155]}[B.film];B.far=(x,z)=>Math.hypot(x-o[0],z-o[1])>62} // trees far from the route use simpler crowns
  const G=M?[0,28]:[0,33],S=M?[24,-60]:[18,-30],E=M?[-24,-155]:[-18,-99],Cc=M?[33,-229]:[27,-158],s0=sc(T[0]),s1=sc(T[1]),s2=sc(T[2]),lo=Math.min(...T),e=makeEnv({G,S,E,T});
  const pd=(x,z)=>{let m=99;for(const p of pts){const a=p.x-x,b=p.z-z,d=a*a+b*b;if(d<m*m)m=Math.sqrt(d)}return m};
  const flat=(x,z)=>Math.max(1-ss(s1*11.5,s1*14.5,Math.hypot(x-S[0],z-S[1])),1-ss(s2*8,s2*13,Math.hypot(x-E[0],z-E[1])),1-ss(4,9,pd(x,z)),1-ss(s0*7,s0*10,Math.abs(z-G[1])),1-ss(12,18,Math.hypot(x-Cc[0],z-Cc[1])));
  const shore=x=>82+noise(x*.07,2)*4.5,memo=new Map(),fl=(x,z)=>{const k=Math.round(x*50)*1e5+Math.round(z*50);let v=memo.get(k);if(v===undefined)memo.set(k,v=flat(x,z));return v};
  const h=(x,z)=>{let f=fl(x,z),fc=0;if(B.film==='goblin'){fc=Math.max(1-ss(19,28,Math.hypot(x-14,z+118)),1-ss(14,22,Math.hypot(x+8,z+24)));f=Math.max(f,fc)}let y=(noise(x*.045,z*.045)*3.6+2.2+noise(x*.16,z*.16)*.7+ss(34,75,Math.abs(x))*8)*(1-f);y*=1-ss(shore(x)-12,shore(x)-3,z);y-=ss(shore(x)-6,shore(x)+9,z)*3.4;
    y+=e.lift(x,z)*(1-fc)*ss(5,12,Math.abs(x-pts[Math.round(clamp((106-z)/(M?328:258))*NP)].x));if(Math.abs(z-G[1])<s0*11)y+=s0*gorgeH((x-G[0])/s0,(z-G[1])/s0,T[0]);const a=(x-S[0])/s1,b=(z-S[1])/s1;if(Math.max(Math.abs(a),Math.abs(b))<12)y+=s1*goblinH(a,b,T[1]);return y};
  const pw=lo<5?1.3:lo<15?1.9:2.5,X0=M?-112:-92,X1=M?108:88;
  terrain(B,{x0:X0,x1:X1,z0:ZE,z1:112,step:M?1.7:1.45,h,col:(x,y,z,n)=>{const sh=shore(x);if(z>sh-9+noise(x*.3,z*.3)*1.6&&y<1.7&&n>.6)return y<-.55?'#bfa676':'#e6cf9a';const d=pd(x,z),inS=T[1]>=5&&Math.hypot(x-S[0],z-S[1])<s1*6.2;return e.ground(x,y,z,n,()=>inS?.9:d<pw?1:d<pw+.9?.4:0)}});
  for(let x=X0;x<X1;x+=2.2)for(let z=74;z<132;z+=2.2){const y=(x,z)=>-.62+noise(x*.4,z*.4)*.18,q=clamp((z-shore(x)-1)/24),c=new THREE.Color('#5cc4c4').lerp(new THREE.Color('#1c6488'),q),a=V(x,y(x,z),z),b=V(x+2.2,y(x+2.2,z),z),d=V(x,y(x,z+2.2),z+2.2),g=V(x+2.2,y(x+2.2,z+2.2),z+2.2);B.tri(a,d,g,c,{layer:'water'});B.tri(a,g,b,c,{layer:'water'})}
  for(let x=X0;x<X1;x+=1){let z=shore(x)-4;for(let k=0;k<60&&h(x,z)>-.6;k++)z+=.25;B.ball(B.r(.4,.8),'#f2fbfb',x,-.55,z+B.r(-.2,.4),{layer:'soft',sq:[1.8,.3,.8]})}
  B.nh=!!q.get('nh')||!!B.film;B.at(G[0],0,G[1],{s:s0},()=>gorge(B,T[0],{X:(M?108:90)/s0,face:!q.get('side')}));B.at(S[0],0,S[1],{s:s1},()=>gob(B,T[1],{kry:+(q.get('kry')||.3)}));B.at(E[0],0,E[1],{s:s2,ry:+(q.get('ty')||-.6)},()=>elder(B,T[2]));B.nh=false;if(q.get('solo'))B.at(G[0],0,G[1],{s:s0},()=>hero(B,'knight',.2,+q.get('solo'),-.4,Math.PI+.2,1.12));if(B.film)filmSet(B,B.film,{G,S,E,s:s0,ry:+(q.get('ty')||-.6),h});
  const clear=(x,z)=>Math.abs(z-G[1])<s0*(gw(T[0])/2+(T[0]>=17?3:1.6))||Math.max(Math.abs(x-S[0]),Math.abs(z-S[1]))<s1*(T[1]<5?1.5:T[1]<20?9:11)||Math.hypot(x-E[0],z-E[1])<s2*(T[2]<5?1.4:4)||Math.hypot(x-Cc[0],z-Cc[1])<8;
  const ok=(x,z,m=0)=>{if(B.film&&filmClear(B.film,x,z))return false;if(m<-5)return Math.abs(z-G[1])>s0*7&&h(x,z)>-1;return pd(x,z)>pw+1+m&&z<shore(x)-12&&Math.abs(z-G[1])>s0*gw(T[0])/2+2&&!(Math.abs(x)<s0*5&&Math.abs(z-G[1])<s0*9)&&Math.max(Math.abs(x-S[0]),Math.abs(z-S[1]))>s1*(T[1]<5?4.5:T[1]<10?9.4:11)&&Math.hypot(x-E[0],z-E[1])>s2*(T[2]<5?2.6:T[2]<15?4:6)&&Math.hypot(x-Cc[0],z-Cc[1])>12};
  const pave=lo>=10;pts.forEach((p,i)=>{if(!pave||i<20||clear(p.x,p.z)||p.z>72)return;const b=e.b(p.x,p.z),g=e.g(p.x,p.z),cs=b>.5?['#5a5552','#6a625a','#4b484a']:g>.4&&T[2]>=15?['#f0e6cc','#e4d6b4','#fbf3df']:['#c0b69f','#b1a893','#cbc2ab'];for(let k=-2;k<=2;k++)if(B.R()<.72&&Math.abs(k)<=pw)B.box(B.r(.7,1.15),.1,B.r(.5,.85),B.pick(cs),p.x+k*.95+B.r(-.15,.15),h(p.x,p.z)+.02,p.z,{ry:B.r(-.4,.4)})});
  if(pave)for(let i=24;i<NP;i+=15){const p=pts[i],q=cv.getTangentAt(i/NP),n=V(q.z,0,-q.x);if(clear(p.x,p.z)||p.z>74)continue;for(const s of[-1,1]){const x=p.x+n.x*(pw+1.1)*s,z=p.z+n.z*(pw+1.1)*s,y=h(x,z),b=e.b(x,z);if(b>.5&&T[1]>=15){B.cyl(.12,.2,2.6,5,'#2f2a2c',x,y,z);B.flame(x,y+2.5,z,.9,'#5dff2c','#dcffa0')}else{B.box(.6,.4,.6,C.stoneD,x,y,z);B.box(.3,2.4,.3,C.stone,x,y,z);B.lantern(x,y+2.4,z,2)}}}
  if(!B.film)for(let i=12;i<NP;i+=lo<5?46:lo<15?15:9){const p=pts[i];if(clear(p.x,p.z))continue;const t=cv.getTangentAt(i/NP);hero(B,B.pick(TYPES),p.x+B.r(-.6,.6)*pw,h(p.x,p.z)+.05,p.z,Math.atan2(t.x,t.z),1.9)}
  dress(B,e,h,ok,{half:M?122:88,cz:M?-88:-60,xr:M?106:86,nosmoke:!!q.get('ns')||B.film==='goblin'});
  let c=0;for(let i=0;i<(M?20000:14000)&&c<(M?2100:1500);i++){const x=B.r(X0+2,X1-2),z=B.r(ZE+2,76);if(!ok(x,z,1.4))continue;if(lo<5&&(Math.hypot(x-S[0]-2,z-S[1]-4)<15||Math.hypot(x-E[0]-2,z-E[1]-5)<16||(Math.abs(x)<17&&z>36&&z<60)))continue;if(T[0]>=10&&Math.abs(z-G[1])<s0*6.5&&B.R()<.6)continue;if(T[2]>=15&&Math.hypot(x-E[0]-6,z-E[1]-22)<17&&B.R()<.8)continue;plant(B,e,x,h(x,z)-.15,z,B.r(1.15,1.95)*(pd(x,z)<8?.75:1));c++}
  for(let i=0;i<700;i++){const x=B.r(-50,50),z=B.r(ZE+20,74);if(!ok(x,z,0))continue;const y=h(x,z);if(e.b(x,z)>.4){B.rock(B.r(.4,1),'#4a4a55',x,y,z);continue}B.R()<.45?bush(B,x,y,z,B.r(1,1.7)):B.rock(B.r(.4,1.1),C.rock,x,y,z)}
  for(let i=0;i<20;i++){const x=B.r(-60,60);if(Math.abs(x-4)<14)continue;B.rock(B.r(.9,2.8),C.rock,x,-.5,shore(x)+B.r(-3,4))}
  // harbour
  const dk=(x,z0,z1,w)=>{for(let z=z0;z<z1;z+=.62)B.box(w,.2,.55,B.pick([C.plank,'#94663e','#b98a58']),x,.85,z,{ry:B.r(-.03,.03)});for(let z=z0+2;z<z1+.1;z+=3.6)for(const q of[-1,1]){B.cyl(.24,.27,4.6,6,C.woodD,x+q*w/2,-2.8,z);if(pave)B.lantern(x+q*w/2,1.8,z,1.8)}};
  dk(2.5,78,lo<5?96:104,lo<5?3:4.4);const L=lo>=20?3:lo>=10?2:1;if(lo<5)ship(B,6.6,-1.35,93,-.5,1.9,1);else{ship(B,9.2,-2.6,95.5,-2.85,2,10);if(L>1){dk(-15,79,98,3.6);ship(B,-20.5,-2.4,92,2.95,1.7,10)}if(L>2){dk(24,80,99,3.6);ship(B,30,-2.3,94,-2.9,1.65,10);ship(B,-34,-2,108,2.2,1.4,10)}}
  if(lo>=5){const n=lo<10?3:lo<20?6:11,H=[[9,72.5,-.4],[-9,73,.5],[16,70.5,-.5],[-16.5,71,.4],[10,64,-1.2],[-10,64.5,1.2],[24,70.5,-.4],[-25,70.5,.3],[32,69,-.5],[-33,69.5,.4],[18,63,-.7]];for(let i=0;i<n;i++){const[x,z,r]=H[i];if(z-G[1]<s0*7.5&&Math.abs(x)<14)continue;if(B.film==='gorge'&&x>5)continue;house(B,x,Math.max(.1,h(x,z)),z,r,1.55)}
    if(lo>=15)B.at(41,h(41,76)-.3,76,{s:1.7},()=>{B.cyl(2.2,2.6,1,8,C.stoneD);B.cyl(1,1.6,8,9,'#eee8dc',0,1,0);for(const y of[2.6,5.4])B.cyl(1.36-y*.05,1.46-y*.05,1.1,9,'#b8433a',0,y,0);B.cyl(1.4,1.2,.3,9,C.stoneD,0,9,0);B.cyl(.7,.7,1.2,8,'#ffe28a',0,9.3,0,{layer:'glow',mul:4});B.cone(1.2,1.3,8,'#b8433a',0,10.5,0);B.light(0,10,0,'#ffd98a',4,16)})}
  // treasure
  const cy=h(...Cc);B.at(Cc[0],cy,Cc[1],{s:lo<5?1.7:lo<15?1.5:2.1},()=>{if(lo<5){B.box(3,.3,2.4,C.stoneD,0,0,0);chest(B,0,.3,0,.15,1.4,1)}else{const big=lo>=15,b=big?1.6:0;if(big){B.cyl(6.4,6.9,.8,12,C.stoneD,0,-.2,0);B.cyl(5.3,5.7,.9,12,C.stone,0,.5,0);for(let k=0;k<5;k++)B.box(3.6-k*.2,.35*(5-k),.5,'#cfcabb',0,0,6.9-k*.5)}B.at(0,b,0,()=>{B.cyl(4.4,4.8,.5,10,C.stone);B.cyl(3.4,3.7,.5,10,'#d8d2c0',0,.5,0);const N=big?10:8;for(let k=0;k<N;k++){const a=k/N*6.283+.31;if(Math.sin(a)>.8)continue;const H=big?6.4:k%3===0?2.6:4.6;B.cyl(.34,.44,H,8,big?'#efe6cc':'#b9babd',Math.cos(a)*3.8,.5,Math.sin(a)*3.8);if(H>3){B.box(1,.3,1,big?C.gold:C.stone,Math.cos(a)*3.8,H+.5,Math.sin(a)*3.8);if(big)B.flame(Math.cos(a)*3.8,H+.8,Math.sin(a)*3.8,.8)}}chest(B,0,1,0,.15,big?2.3:1.9,20);for(let i=0;i<(big?150:60);i++)B.cyl(.17,.17,.06,6,'#ffc93c',B.r(-2.8,2.8),1.02+B.r(0,.2),B.r(-1.4,3),{layer:'glow',mul:1.1});
      for(const[r,m]of[[2.4,.05],[1.6,.07],[.9,.1]])B.cyl(r*(big?1.25:.9),r*.8,big?(Math.min(...T)>=30?170:60):26,10,'#ffd27a',0,1.5,0,{layer:'beam',mul:m*(big?1:.6),jit:0})})}});
  const eg=(x,y,z,s,ty,o)=>eagle(B,x,y,z,o.ry,s,{carry:ty,...o});eg(M?20:16,20,M?-206:-140,lo<5?2:2.9,'knight',{ry:.9,up:.55,rz:.22});if(lo>=10)eg(40,34,-128+dz,2.6,'wizard',{ry:.7,up:-.1,rz:.25});if(lo>=20){eg(M?70:46,58,-104+dz,2.9,'barb',{ry:2.2,up:.5,rz:-.2});eg(M?-70:-44,60,-60,2.6,'ranger',{ry:-1,up:.2,rz:.3})}
  for(let i=0;i<20;i++)for(let j=0;j<7;j++)B.box(24,1,24,B.pick(C.grass),-240+i*24+12,-1.6,ZE-j*24-12);for(const s of[-1,1])for(let j=0;j<(M?16:12);j++)B.box(150,1,24,B.pick(C.grass),s*(M?184:164),3.5,ZE+12+j*21);
  for(let i=0;i<30;i++)mount(B,-190+i*13,dz-245-B.r(0,90),B.r(28,78));for(let i=0;i<420;i++){const x=B.r(-170,170);pine(B,x,-.5,dz+B.r(-232,-188),B.r(1.7,2.7))}for(const s of[-1,1])for(let i=0;i<260;i++)pine(B,s*B.r(M?112:90,M?172:150),4.4,B.r(ZE,70),B.r(1.6,2.6));
  for(let i=0;i<9;i++)cloud(B,-130+i*33,B.r(34,60),dz-238+B.r(-12,16),B.r(4,7.5));
  return B}
const q=new URLSearchParams(location.search),mode=q.get('m'),N=+(q.get('n')||24),W=+q.get('w'),H=+q.get('h');
export {world};if(mode==='film')film(q,world).catch(e=>{window.__err=e.stack});else (async()=>{const scene=new THREE.Scene();let cam,o;
  if(mode==='sheet'){const kind=q.get('k'),cells=JSON.parse(q.get('cells')),vw=+q.get('vw'),vh=vw*H/W; // cells:[tier,x,y] in view units
    const yaw=+(q.get('yaw')||.78),pt=+(q.get('pt')||.5),mats=makeMats({mistP:[-11,.055,kind==='gorge'?.72:0,0],mist:'#b9d3e4'});
    const dir=V(Math.sin(yaw)*Math.cos(pt),Math.sin(pt),Math.cos(yaw)*Math.cos(pt)),right=V(Math.cos(yaw),0,-Math.sin(yaw)),up=dir.clone().cross(right);
    for(const[t,x,y]of cells){const g=diorama(kind,t).build(mats);g.position.copy(right.clone().multiplyScalar(x).addScaledVector(up,y));scene.add(g)}
    cam=new THREE.OrthographicCamera(-vw/2,vw/2,vh/2,-vh/2,1,900);cam.position.copy(dir.clone().multiplyScalar(300));cam.up.set(0,1,0);cam.lookAt(0,0,0);
    const e=Math.max(vw,vh)*.62;o={ext:e,sunDir:[-.35,.8,.75],sunI:3.3,skyI:2.7,amb:.5,ambC:'#a8a8b8',radial:true,bgM:'#33485c',bgB:'#0c1219',sat:1,ex:.78,bloom:.3,vg:.15}}
  else{const T=q.get('t').split(',').map(Number),mats=makeMats({fog:'#c4b6c0',fogR:[230,640],mist:'#c3d6e0',mistP:[-9,.06,.75,0],sky:1,brick:420,haze:[210,300,.72,0]});mats.U.sA.value.set(.62,.5,.56);mats.U.sB.value.set(-.12,.17,.85);mats.U.sC.value.set(1,.6,.3);scene.add(world(T).build(mats));
    const c=(q.get('cam')||(q.get('t')==='1,1,1'?'26,116,184,4,0,-2,43':'36,166,222,4,4,-30,43')).split(',').map(Number);cam=new THREE.PerspectiveCamera(c[6],W/H,2,1000);cam.position.set(c[0],c[1],c[2]);cam.lookAt(c[3],c[4],c[5]);{const d=skyDome(mats.U);d.position.copy(cam.position);scene.add(d);mats.U.sD.value.set(...(q.get('sun')||'-.85,.62,-.1').split(',').map(Number)).normalize()}
    const ct=(q.get('ctr')||'0,0,-45').split(',').map(Number);o={ext:+(q.get('ext')||155),ctr:ct,sunDir:(q.get('sun')||'-.85,.62,-.1').split(',').map(Number),sunC:'#ffc07a',sunI:6.2,skyI:1.7,skyC:'#86aee6',horC:'#d9b8b0',amb:.45,ambC:'#8f9ab0',bgT:'#5f86b8',bgM:'#e9bfa0',bgB:'#e9bfa0',ex:.78,bloom:.34,vg:.45,sat:1.14,lens:+(q.get('lens')||.2),focus:+(q.get('focus')||240)}}
  let tris=0;scene.traverse(m=>{if(m.isMesh)tris+=m.geometry.attributes.position.count/3});window.__t=tris;
  await shoot(scene,cam,W,H,{N,...o});window.__done=true})().catch(e=>{window.__err=e.stack});
