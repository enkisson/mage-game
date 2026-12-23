import * as THREE from 'three';
import {Builder,V,terrain,noise,hash,ss,lerp,clamp} from './kit.js';
import {C,pine,oak,bush,tuft,flower,cloud,fall,groundCol,mushroom} from './nature.js';
import {gorge,gorgeH,gw} from './gorge.js';
import {gob,goblinH} from './goblin.js';
import {elder,treeH} from './tree.js';
import {hero,TYPES,ship,chest,eagle,goblin} from './chars.js';
import {makeMats,shoot} from './render.js';
const K={gorge:{b:gorge,h:gorgeH},goblin:{b:gob,h:goblinH},tree:{b:elder,h:treeH}};
function pathMask(kind,t){return(x,z)=>{const w=t<5?.75:t<15?1.1:1.45;let px=Math.sin(z*.5)*.18;let d=Math.abs(x-px);if(kind==='tree'&&z<1.5)d=9;if(kind==='goblin'&&t>=25&&z<8)d=9;if(kind==='goblin'&&t>=5&&t<20){const r=Math.hypot(x,z);if(r<5.6+noise(x,z)*.8)return .9}return d<w?1:d<w+.45?.4:0}}
function diorama(kind,t){const B=new Builder(100+t*7+kind.length),k=K[kind],pm=pathMask(kind,t),S=12;
  terrain(B,{x0:-S,x1:S,z0:-S,z1:S,step:.75,h:(x,z)=>k.h(x,z,t)+noise(x*.35,z*.35)*.1*ss(1.5,3,Math.abs(x)),col:(x,y,z,n)=>groundCol(x,y,z,n,pm),skirt:true});
  k.b(B,t,{edge:true});
  const ok=(x,z)=>{if(Math.abs(x)<2.2)return false;if(kind==='gorge')return Math.abs(z)>gw(t)/2+(Math.abs(x)<4.5&&t>=8?4:1.9);const r=Math.max(Math.abs(x),Math.abs(z));if(kind==='goblin')return t<5?Math.hypot(x,z)>7:t<10?Math.hypot(x,z)>10.2:t<25?false:r>11;const R=t<5?6.5:t<15?7.5:9.5;return Math.hypot(x,z)>R};
  const n=kind==='goblin'?(t<5?20:14):kind==='tree'?(t<5?22:14):18;for(let i=0,c=0;i<400&&c<n;i++){const x=B.r(-11,11),z=B.r(-11,11);if(!ok(x,z))continue;const back=x+z<(kind==='gorge'?6:2);const s=back?B.r(.75,1.15)*(kind==='tree'&&t<5?.62:1):B.r(.3,.45);if(!back&&B.R()<.5){bush(B,x,0,z,1);c+=.5;continue}(B.R()<.72?pine:oak)(B,x,-.05,z,s);c++}
  for(let i=0;i<60;i++){const x=B.r(-11.5,11.5),z=B.r(-11.5,11.5);if(Math.abs(k.h(x,z,t))>.05||pm(x,z)>0||!(kind==='gorge'||Math.hypot(x,z)>(kind==='tree'?4.5:9)))continue;B.R()<.35?flower(B,x,0,z):B.R()<.85?tuft(B,x,0,z):B.rock(.25,C.rock,x,.05,z)}
  return B}
const WP=[[3,64],[1,52],[0,42],[0,33],[0,7],[2.5,0],[7,-6],[8,-13],[8,-37],[5,-43],[-3,-48],[-6,-54],[-6,-62],[-10,-72],[-6,-82],[0,-90]];
function mount(B,x,z,H){const n=11,m=7,W=H*B.r(.62,.85),sd=B.r(0,99),P=(i,j)=>{const u=j/m,a=i/n*6.283,q=1-u,k=q*(1+(hash(i%n,j,sd)-.5)*.5)*(1+.22*Math.sin(a*3+sd));return V(x+Math.cos(a)*W*k,-3+H*(u**1.12)*(1+(j<m?(hash(i%n,j,sd+5)-.5)*.12:0)),z+Math.sin(a)*W*k)};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1);const C=y=>y>H*.52+hash(i,j,sd)*H*.16-3?'#f1f4f9':B.pick(['#5f7288','#6b7d92','#556680']);B.tri(a,c,b,C((a.y+b.y+c.y)/3),{jit:.07});if(j<m-1)B.tri(b,c,d,C((d.y+b.y+c.y)/3),{jit:.07})}}
function world(T){const B=new Builder(5),cv=new THREE.CatmullRomCurve3(WP.map(([x,z])=>V(x,0,z)),false,'centripetal'),pts=cv.getSpacedPoints(420);
  const G=[0,20],S=[8,-25],E=[-6,-62],Cc=[1.5,-92];
  const pd=(x,z)=>{let m=99;for(const p of pts){const d=Math.abs(p.x-x)+Math.abs(p.z-z);if(d<m*1.42){const e=Math.hypot(p.x-x,p.z-z);if(e<m)m=e}}return m};
  const flat=(x,z)=>Math.min(1,Math.max(1-ss(13,18,Math.hypot(x-S[0],z-S[1])),1-ss(12,17,Math.hypot(x-E[0],z-E[1])),1-ss(3,7,pd(x,z)),1-ss(7,12,Math.abs(z-G[1])),1-ss(5,9,Math.hypot(x-Cc[0],z-Cc[1]))));
  const shore=(x)=>57+noise(x*.09,2)*3.5;
  const memo=new Map(),fl=(x,z)=>{const k=x.toFixed(2)+z.toFixed(2);if(!memo.has(k))memo.set(k,flat(x,z));return memo.get(k)};
  const h=(x,z)=>{const f=fl(x,z);let y=(noise(x*.06,z*.06)*2.6+1.6+noise(x*.2,z*.2)*.5+ss(20,48,Math.abs(x))*5)*(1-f);y*=1-ss(shore(x)-9,shore(x)-2,z);y-=ss(shore(x)-5,shore(x)+8,z)*3.2;
    y+=gorgeH(x-G[0],z-G[1],T[0])*(Math.abs(z-G[1])<12?1:0);if(Math.max(Math.abs(x-S[0]),Math.abs(z-S[1]))<12)y+=goblinH(x-S[0],z-S[1],T[1]);return y};
  const pw=T[1]<5?.8:1.3;
  terrain(B,{x0:-54,x1:50,z0:-118,z1:78,step:1,h,col:(x,y,z,n)=>{const s=shore(x);if(z>s-7+noise(x*.4,z*.4)*1.2&&y<1.5&&n>.6)return y<-.55?'#bfa676':'#e6cf9a';const d=pd(x,z);const inS=T[1]>=5&&Math.hypot(x-S[0],z-S[1])<6.2;return groundCol(x,y,z,n,()=>inS?.9:d<pw?1:d<pw+.6?.4:0)}});
  // sea
  for(let x=-54;x<50;x+=1.6)for(let z=52;z<90;z+=1.6){const y=(x,z)=>-.62+noise(x*.5,z*.5)*.14,q=clamp((z-shore(x)-1)/16),c=new THREE.Color('#5cc4c4').lerp(new THREE.Color('#1f6e94'),q);const a=V(x,y(x,z),z),b=V(x+1.6,y(x+1.6,z),z),d=V(x,y(x,z+1.6),z+1.6),e=V(x+1.6,y(x+1.6,z+1.6),z+1.6);B.tri(a,d,e,c,{layer:'water'});B.tri(a,e,b,c,{layer:'water'})}
  for(let x=-50;x<48;x+=.9){let z=shore(x)-3.2;for(let k=0;k<40&&h(x,z)>-.6;k++)z+=.25;B.ball(B.r(.3,.6),'#f2fbfb',x,-.55,z+B.r(-.2,.3),{layer:'soft',sq:[1.6,.3,.8]})}
  B.at(G[0],0,G[1],()=>gorge(B,T[0],{X:50}));B.at(S[0],0,S[1],()=>gob(B,T[1]));B.at(E[0],0,E[1],{ry:-.62},()=>elder(B,T[2]));
  const lo=Math.min(...T),pave=lo>=10;if(pave)for(let i=4;i<pts.length;i++){const p=pts[i];if(Math.abs(p.z-G[1])<gw(T[0])/2+3||Math.hypot(p.x-S[0],p.z-S[1])<(T[1]>=15?11:9)||Math.hypot(p.x-E[0],p.z-E[1])<5||p.z>48)continue;for(let k=-1;k<=1;k++)if(B.R()<.8)B.box(B.r(.5,.8),.08,B.r(.4,.6),B.pick(['#c0b69f','#b1a893','#cbc2ab']),p.x+k*.75+B.r(-.1,.1),h(p.x,p.z)+.02,p.z,{ry:B.r(-.4,.4)})}
  if(pave)for(let i=14;i<pts.length;i+=17){const p=pts[i],q=cv.getTangentAt(i/420),n=V(q.z,0,-q.x);if(Math.abs(p.z-G[1])<9||Math.hypot(p.x-S[0],p.z-S[1])<12||Math.hypot(p.x-E[0],p.z-E[1])<6)continue;for(const s of[-1,1]){const x=p.x+n.x*2.2*s,z=p.z+n.z*2.2*s,y=h(x,z);B.box(.4,.3,.4,C.stoneD,x,y,z);B.box(.2,1.7,.2,C.stone,x,y,z);B.lantern(x,y+1.7,z,1.5)}}
  for(let i=8;i<pts.length;i+=lo<5?46:13){const p=pts[i];if(Math.abs(p.z-G[1])<gw(T[0])/2+6||Math.hypot(p.x-S[0],p.z-S[1])<12||Math.hypot(p.x-E[0],p.z-E[1])<10)continue;const t=cv.getTangentAt(Math.min(1,i/420));hero(B,B.pick(TYPES),p.x+B.r(-.5,.5),h(p.x,p.z)+.05,p.z,Math.atan2(t.x,t.z),1.2)}
  let c=0;for(let i=0;i<9000&&c<950;i++){const x=B.r(-52,48),z=B.r(-116,54);const d=pd(x,z);if(d<3.4||z>shore(x)-9)continue;if(Math.abs(z-G[1])<gw(T[0])/2+2.6)continue;if(Math.hypot(x-S[0],z-S[1])<(T[1]<5?8.5:14))continue;if(Math.hypot(x-E[0],z-E[1])<(T[2]<5?6:T[2]<15?9:12))continue;if(Math.hypot(x-Cc[0],z-Cc[1])<6)continue;const y=h(x,z);(noise(x*.07+9,z*.07)>.25?oak:pine)(B,x,y-.15,z,B.r(.8,1.35)*(d<6?.75:1));c++}
  for(let i=0;i<500;i++){const x=B.r(-30,30),z=B.r(-100,48);if(pd(x,z)<2||Math.abs(z-G[1])<8||Math.hypot(x-S[0],z-S[1])<11||z>shore(x)-7)continue;const y=h(x,z);B.R()<.4?bush(B,x,y,z,B.r(.7,1.2)):B.R()<.6?flower(B,x,y,z):B.rock(B.r(.3,.8),C.rock,x,y,z)}
  for(let i=0;i<14;i++){const x=B.r(-34,34);B.rock(B.r(.6,1.9),C.rock,x+(Math.abs(x)<7?10:0),-.5,shore(x)+B.r(-3,2))}
  // dock, ship
  for(let z=52;z<66;z+=.5)B.box(2.6,.16,.44,B.pick([C.plank,'#94663e','#b98a58']),2.4,.75,z,{ry:B.r(-.04,.04)});for(let z=54;z<66;z+=2.9)for(const q of[-1,1]){B.cyl(.18,.2,4,6,C.woodD,2.4+q*1.25,-2.4,z);if(pave)B.lantern(2.4+q*1.25,1.6,z,1.3)}
  ship(B,lo<5?6.2:8.2,lo<5?-.75:-1.3,lo<5?63:62,lo<5?-.5:-2.75,lo<5?1:1.25,lo<5?1:10);
  // chest shrine
  const cy=h(...Cc);B.at(Cc[0],cy,Cc[1],()=>{if(lo<5){B.box(3,.3,2.4,C.stoneD,0,0,0);chest(B,0,.3,0,.15,1.4,1)}else{B.cyl(4.4,4.8,.5,10,C.stone,0,0,0);B.cyl(3.4,3.7,.5,10,'#b9babd',0,.5,0);for(let k=0;k<8;k++){const a=k*.785+.39;if(Math.sin(a)>.8)continue;const H=k%3===0?2.6:4.6;B.cyl(.32,.4,H,8,'#b9babd',Math.cos(a)*3.7,.5,Math.sin(a)*3.7);if(H>3)B.box(.95,.3,.95,C.stone,Math.cos(a)*3.7,H+.5,Math.sin(a)*3.7)}chest(B,0,1,0,.15,1.9,20);for(let i=0;i<60;i++)B.cyl(.17,.17,.06,6,'#ffc93c',B.r(-2.6,2.6),1.02+B.r(0,.12),B.r(-1.4,2.6),{layer:'glow',mul:1.1})}});
  eagle(B,Cc[0]-5,13,Cc[1]+9,.9,lo<5?1.25:1.7,{carry:'knight',up:.55,rz:.22});if(lo>=10)eagle(B,13,21,-78,.7,1.5,{carry:'wizard',up:-.1,rz:.25});
  for(let i=0;i<14;i++)for(let j=0;j<5;j++){const x=-170+i*24,z=-116-j*24;B.box(24,1,24,B.pick(C.grass),x+12,-1.6,z-12)}for(const s of[-1,1])for(let j=0;j<8;j++)B.box(120,1,24,B.pick(C.grass),s*110,1.5,-116+j*21)
  // distant mountains
  for(let i=0;i<26;i++){mount(B,-115+i*9.2,-150-B.r(0,60),B.r(17,46))}
  for(let i=0;i<240;i++)pine(B,B.r(-80,80),0,B.r(-140,-116),B.r(1.2,1.7));
  return B}
const q=new URLSearchParams(location.search),mode=q.get('m'),N=+(q.get('n')||24),W=+q.get('w'),H=+q.get('h');
(async()=>{const scene=new THREE.Scene();let cam,o;
  if(mode==='sheet'){const kind=q.get('k'),cells=JSON.parse(q.get('cells')),vw=+q.get('vw'),vh=vw*H/W; // cells:[tier,x,y] in view units
    const yaw=+(q.get('yaw')||.78),pt=+(q.get('pt')||.5),mats=makeMats({mistP:[-6,.12,kind==='gorge'?.7:0,0],mist:'#b9d3e4'});
    const dir=V(Math.sin(yaw)*Math.cos(pt),Math.sin(pt),Math.cos(yaw)*Math.cos(pt)),right=V(Math.cos(yaw),0,-Math.sin(yaw)),up=dir.clone().cross(right);
    for(const[t,x,y]of cells){const g=diorama(kind,t).build(mats);g.position.copy(right.clone().multiplyScalar(x).addScaledVector(up,y));scene.add(g)}
    cam=new THREE.OrthographicCamera(-vw/2,vw/2,vh/2,-vh/2,1,900);cam.position.copy(dir.clone().multiplyScalar(300));cam.up.set(0,1,0);cam.lookAt(0,0,0);
    const e=Math.max(vw,vh)*.62;o={ext:e,sunDir:[-.35,.8,.75],sunI:3.3,skyI:2.7,amb:.5,ambC:'#a8a8b8',radial:true,bgM:'#33485c',bgB:'#0c1219',sat:1,ex:.78,bloom:.3,vg:.15}}
  else{const T=q.get('t').split(',').map(Number),mats=makeMats({fog:'#c4b6c0',fogR:[150,400],mist:'#c3d6e0',mistP:[-3.5,.1,.7,0]});scene.add(world(T).build(mats));
    const c=(q.get('cam')||'22,98,129,1,0,-12.5,46.5').split(',').map(Number);cam=new THREE.PerspectiveCamera(c[6],W/H,1,600);cam.position.set(c[0],c[1],c[2]);cam.lookAt(c[3],c[4],c[5]);
    const ct=(q.get('ctr')||'0,0,-18').split(',').map(Number);o={ext:+(q.get('ext')||95),ctr:ct,sunDir:[-.85,.62,-.1],sunC:'#ffc98a',sunI:4.4,skyI:2.1,skyC:'#86aee6',horC:'#d9b8b0',amb:.45,ambC:'#8f9ab0',bgT:'#5f86b8',bgM:'#e9bfa0',bgB:'#e9bfa0',ex:.78,bloom:.34,vg:.45,sat:1.02,lens:+(q.get('lens')||.2),focus:+(q.get('focus')||150)}}
  let tris=0;scene.traverse(m=>{if(m.isMesh)tris+=m.geometry.attributes.position.count/3});window.__t=tris;
  await shoot(scene,cam,W,H,{N,...o});window.__done=true})().catch(e=>{window.__err=e.stack});
