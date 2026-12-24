import * as THREE from 'three';
import {V} from './kit.js';
const SK=['#f0c09a','#c98d62','#8d5a3c','#e3ab80'];
export function hero(B,type,x,y,z,ry=0,s=1){if(B.nh)return;s*=B.hs||1;B.at(x,y,z,{ry,s},()=>{const sk=B.pick(SK);
  const legs=c=>{B.box(.16,.42,.2,c,-.13,0,.08);B.box(.16,.42,.2,c,.13,0,-.08)};
  const head=(h=1.2)=>B.ball(.24,sk,0,h,0,{rough:.02});
  if(type==='knight'){legs('#6d7482');B.cyl(.24,.32,.62,7,'#c3cad6',0,.4,0,{layer:'metal'});B.box(.5,.1,.36,'#8a5a2b',0,.5,0);head();B.cyl(.2,.27,.32,7,'#d3d9e4',0,1.12,0,{layer:'metal'});B.box(.34,.07,.1,'#20242e',0,1.2,.2);B.cone(.09,.42,4,'#d8433b',0,1.42,-.05,{rx:-.4});
    B.box(.56,.85,.06,'#2f5fb8',0,.28,-.3,{rx:.22});B.beam([.4,.65,.1],[.62,1.6,.45],.07,'#eef3fa',{layer:'metal'});B.box(.3,.06,.1,'#e2ae3d',.44,.76,.17);B.cyl(.32,.32,.08,6,'#2f5fb8',-.42,.75,.16,{rx:1.45});B.cyl(.12,.12,.1,6,'#f0b93c',-.42,.75,.2,{rx:1.45})}
  if(type==='wizard'){B.cyl(.17,.44,1,8,'#6440a8');B.cyl(.36,.46,.12,8,'#e2ae3d',0,.02,0);head(1.16);B.cone(.17,.5,5,'#eeeae2',0,1.12,.2,{rx:Math.PI*.97});B.cyl(.46,.5,.05,9,'#54348f',0,1.3,0);B.cone(.29,.75,7,'#6440a8',0,1.33,0,{rx:-.18});
    B.beam([.42,0,.2],[.46,1.7,.25],.06,'#7a5233');B.ball(.14,'#7fe3ff',.46,1.82,.25,{layer:'glow',mul:4,d:1,rough:0});B.light(.46,1.8,.25,'#7fe3ff',.8,3)}
  if(type==='ranger'){legs('#5a4230');B.cyl(.2,.36,.66,7,'#3f7a45',0,.38,0);B.box(.4,.08,.34,'#6b4527',0,.56,0);head();B.cone(.31,.55,6,'#356b3c',0,1.12,-.04,{rx:-.2});B.box(.5,.8,.05,'#2d5c36',0,.3,-.28,{rx:.2});
    B.add(new THREE.TorusGeometry(.5,.04,4,9,Math.PI),'#8a5d38',{p:[.4,.8,.15],r:[0,0,-Math.PI/2]});B.cyl(.09,.08,.5,5,'#7a5233',-.12,.7,-.36,{rz:.3})}
  if(type==='barb'){legs('#6b4527');B.cyl(.34,.26,.62,7,sk,0,.42,0);B.cyl(.4,.36,.2,7,'#8b6a4a',0,.9,0);head(1.24);B.cyl(.16,.27,.2,7,'#8a8f9a',0,1.32,0,{layer:'metal'});for(const q of[-1,1])B.cone(.07,.34,5,'#f0e6cf',q*.24,1.38,0,{rz:-q*.7});B.cone(.16,.36,5,'#c4642c',0,1.16,.18,{rx:3});
    B.beam([.46,.2,.1],[.6,1.75,.2],.08,'#5e3f29');B.box(.5,.42,.06,'#cfd6e0',.7,1.35,.2,{layer:'metal'})}
})}
export const TYPES=['knight','wizard','ranger','barb'];
export function goblin(B,x,y,z,ry=0,s=1,o={}){if(!o.raw)s*=B.gs||1;if(B.gobs){B.at(x,y,z,{ry,s},()=>B.gobs.push([...B.m.elements,o.w==='staff'?2:o.armor?1:0]));return}B.at(x,y,z,{ry,s},()=>{const g=B.pick(['#7fae3c','#6d9c36','#8dbb48']);
  B.box(.13,.26,.16,g,-.13,0,.05);B.box(.13,.26,.16,g,.13,0,-.05);B.cyl(.19,.29,.5,6,o.armor?'#4a4c58':B.pick(['#7a4a2c','#8c5a34','#6a3f3a']),0,.22,0,o.armor?{layer:'metal'}:{});
  B.ball(.31,g,0,.92,.03,{rough:.04,sq:[1.1,.9,1]});for(const q of[-1,1]){B.cone(.11,.52,4,g,q*.28,.94,0,{rz:-q*1.75});B.ball(.065,'#ffe14d',q*.13,.98,.28,{layer:'glow',mul:1.6,d:0,rough:0})}B.cone(.07,.24,4,g,0,.86,.28,{rx:1.6,mul:.85});
  if(o.armor)B.cone(.3,.4,6,'#4a4c58',0,1.05,0,{layer:'metal'});if(o.hood)B.cone(.34,.62,6,'#4b2a5e',0,.98,-.05);
  if(o.w==='staff'){B.beam([.36,0,.16],[.38,1.5,.2],.06,'#4a3324');B.flame(.38,1.5,.2,.42,'#6dff3c','#e2ffb0')}
  else if(o.w==='horn'){B.cone(.16,.6,6,'#efe2c4',.1,.95,.8,{rx:-1.3})}
  else{B.beam([.36,.1,.16],[.42,1.55,.3],.05,'#6b4a30');B.cone(.1,.3,4,'#c3cad6',.42,1.52,.3,{layer:'metal',rx:.12})}})}
export function troll(B,x,y,z,ry=0,s=1,o={}){B.at(x,y,z,{ry,s},()=>{const g=o.col||'#8bb08e';
  for(const q of[-1,1]){B.cyl(.32,.4,.9,6,g,q*.45,0,0);B.tube([[q*.85,2.1,0],[q*1.35,1.5,.25],[q*1.25,.75,.55]],t=>.36-.08*t,6,g,{seg:5});B.ball(.34,g,q*1.25,.65,.6)}
  B.ball(1.05,g,0,1.65,0,{sq:[1,.95,.8],rough:.08});B.ball(.55,g,0,2.6,.38,{rough:.06,sq:[1,.85,1]});B.box(.7,.2,.3,g,0,2.36,.72,{mul:.85});for(const q of[-1,1]){B.cone(.09,.35,4,'#f0e6cf',q*.24,2.45,.88);B.ball(.11,'#ffcf3d',q*.2,2.7,.86,{layer:'glow',mul:2.4,d:0});B.cone(.17,.6,4,g,q*.68,2.65,.2,{rz:-q*1.5});B.cone(.13,.6,5,'#f4e6c4',q*.3,2.32,.95,{rx:-.25});B.box(.12,.34,.06,'#d8432f',q*.34,2.5,.9)}
  for(let i=0;i<5;i++)B.cone(.15,.62-.05*Math.abs(i-1.5),4,i%2?'#e2532f':'#c2263a',0,3.0-.13*i*i*.35,.5-.26*i,{rx:-.28*i}); // a red crest, so nobody takes a troll for a boulder
  B.box(.75,.75,.1,'#b8321f',0,.75,.82,{rx:-.1});
  B.cyl(.85,.9,.45,7,'#6b4527',0,.85,0);if(o.armor){B.cyl(.75,1.05,.9,7,'#474a57',0,1.6,0,{layer:'metal'});B.cyl(.5,.56,.2,8,'#d9a63a',0,2.86,.28,{layer:'metal'});for(const q of[-1,1]){B.ball(.5,'#5a6072',q*.9,2.25,0,{layer:'metal'});B.cyl(.5,.53,.12,8,'#d9a63a',q*.95,2.1,0,{layer:'metal'});B.cone(.14,.5,4,'#c9cdd6',q*1,2.6,0,{layer:'metal',rz:-q*.4})}}
  B.beam([1.3,.5,.7],[1.75,2.9,1.5],.16,'#5e3f29',{n:6,t2:.42});B.ball(.5,'#6b4a30',1.8,3.05,1.55);for(let i=0;i<5;i++)B.cone(.09,.36,4,'#cfd3da',1.8+B.r(-.4,.4),3.2,1.55+B.r(-.4,.4),{rx:B.r(-1,1),rz:B.r(-1,1)})})}
export function wolf(B,x,y,z,ry=0,s=1,rider){B.at(x,y,z,{ry,s},()=>{const c='#5b5e6b';for(const[a,b]of[[-.18,.5],[.18,.5],[-.18,-.45],[.18,-.45]])B.cyl(.08,.06,.6,5,c,a,0,b);
  B.ball(.42,c,0,.85,.25,{sq:[.8,.85,1.2]});B.ball(.34,c,0,.8,-.35,{sq:[.8,.85,1.2]});B.ball(.27,c,0,1.15,.75,{});B.cone(.15,.45,5,'#73788a',0,1.08,.85,{rx:1.6});for(const q of[-1,1]){B.cone(.08,.26,4,c,q*.13,1.3,.68);B.ball(.045,'#ffcf3d',q*.1,1.2,.98,{layer:'glow',mul:2,d:0})}B.cone(.12,.7,5,c,0,.95,-.65,{rx:-2.1});if(rider)goblin(B,0,.95,-.05,0,.8)})}
export function eagle(B,x,y,z,ry=0,s=1,o={}){B.at(x,y,z,{ry,s,rz:o.rz||0,rx:o.rx||0},()=>{const c='#7a4e2c',d='#5a3820',w='#f6f0e2';
  B.ball(.6,c,0,0,0,{sq:[.8,.75,1.7],ry:0});B.ball(.38,w,0,.28,1,{});B.cone(.14,.45,5,'#f2b02e',0,.25,1.25,{rx:1.8});for(const q of[-1,1])B.ball(.06,'#20242e',q*.2,.38,1.25,{d:0});
  for(let i=-2;i<=2;i++)B.box(.3,.06,1.1,w,i*.22,-.02,-1.35,{ry:i*.16});
  const up=o.up??.35;for(const q of[-1,1]){const P=(u,v,l=0)=>V(q*u,.15+up*u*.6-(u>1.8?(u-1.8)*.25:0)+l,v);
    const F=(a,b,c1,col)=>{for(const f of[0,1]){const t=[a,b,c1].map(p=>p.clone().add(V(0,-.05*f,0)));if((q>0)!==!!f)t.reverse();B.tri(...t,col)}};
    F(P(.3,.55),P(1.8,.8),P(.3,-.6),c);F(P(1.8,.8),P(1.8,-.5),P(.3,-.6),c);F(P(1.8,.8),P(3,.35),P(1.8,-.5),c);
    for(let i=0;i<8;i++){const u=.5+i*.36;F(P(u,-.35,-.02),P(u+.4,-.3,-.02),P(u+.35+i*.04,-1.15+i*.03,-.06),i%2?d:'#6a4326')}
    for(let i=0;i<4;i++){F(P(2.7+i*.08,.35-i*.22),P(2.7+i*.08,.1-i*.22),P(3.9-i*.12,.25-i*.38,.02),d)}
    B.beam([q*.22,-.4,.1],[q*.25,-.9,.25],.08,'#f2b02e');for(let k=-1;k<=1;k++)B.beam([q*.25,-.9,.25],[q*.25+k*.12,-1.1,.42],.05,'#f2b02e')}
  if(o.carry)hero(B,o.carry,0,-2.35,.3,0,1)})}
export function serpent(B,pts,r,col='#2f8f8c',o={}){const cv=B.tube(pts,t=>r*(t<.08?.75+t*3:1-.75*Math.max(0,t-.35)/.65),8,(t,j)=>(j>.55&&j<.95)?'#cfe3b0':col,{seg:pts.length*6,jit:.1});
  for(let i=1;i<18;i++){const p=cv.getPoint(i/22),R=r*(1-.6*i/22);B.cone(R*.35,R*1.1,4,'#e2a23a',p.x,p.y+R*.7,p.z)}
  const h=cv.getPoint(0),d=cv.getTangent(0).negate(),ry=Math.atan2(d.x,d.z);B.at(h.x,h.y,h.z,{ry,s:r},()=>{B.ball(1.25,col,0,.2,.6,{sq:[.95,.75,1.4],ry:0,rough:.05});B.box(1.1,.3,1.3,'#cfe3b0',0,-.75,1,{rx:.25});for(const q of[-1,1]){B.ball(.24,'#ffd23d',q*.75,.65,1.2,{layer:'glow',mul:2.4,d:0});B.cone(.3,1.6,5,'#e2a23a',q*.7,.8,-.1,{rx:-1,rz:-q*.4});for(let k=0;k<3;k++)B.cone(.1,.35,4,'#fff',q*.4,-.15,1.1+k*.3,{rx:Math.PI})}})}
export function ship(B,x,y,z,ry,s,t){B.at(x,y,z,{ry,s},()=>{ // hull points along +z
  const L=t<5?2.1:5,W=t<5?.8:1.75,H=t<5?.7:1.9,N=10,sec=i=>{const u=i/N*2-1,k=u>0?Math.sqrt(Math.max(0,1-u**2.6)):lerpp(1,.72,u*u),sh=H*(1+.45*u*u*(u>0?1.1:.9));return[V(-W*k,sh,u*L),V(-W*k*.85,sh*.45,u*L*.97),V(0,0,u*L*.88),V(W*k*.85,sh*.45,u*L*.97),V(W*k,sh,u*L)]};
  function lerpp(a,b,t){return a+(b-a)*t}
  const col=['#7a4b2b','#6a3f26','#6a3f26','#7a4b2b'];for(let i=0;i<N;i++){const a=sec(i),b=sec(i+1);for(let j=0;j<4;j++){B.tri(a[j],a[j+1],b[j+1],col[j]);B.tri(a[j],b[j+1],b[j],col[j]);B.tri(a[j],b[j+1],a[j+1],'#8d5f3a');B.tri(a[j],b[j],b[j+1],'#8d5f3a')}
    if(t>=5){const y=.8*H;B.tri(V(a[0].x,y,a[0].z),V(b[4].x,y,b[4].z),V(a[4].x,y,a[4].z),'#b9875a');B.tri(V(a[0].x,y,a[0].z),V(b[0].x,y,b[0].z),V(b[4].x,y,b[4].z),'#b9875a')}for(const j of[0,4])B.beam(a[j],b[j],.14,'#e2ae3d')}
  const sail=(z,y0,y1,w,c)=>{for(let k=0;k<3;k++){const ya=lerpp(y0,y1,k/3),yb=lerpp(y0,y1,(k+1)/3),bz=v=>.55*Math.sin(Math.PI*(v-y0)/(y1-y0))*w/2;for(let j=0;j<4;j++){const xa=(j/4-.5)*w,xb=((j+1)/4-.5)*w,bx=q=>1-(q/w*2)**2*.5;const P=(q,v)=>V(q*(1-.1*(v-y0)/(y1-y0)),v,z+bz(v)*bx(q)+.15);const cc=(j===1||j===2)&&c||'#f3ead6';const a=P(xa,ya),b=P(xb,ya),d=P(xb,yb),e=P(xa,yb);B.tri(a,b,d,cc);B.tri(a,d,e,cc);B.tri(a,d,b,cc);B.tri(a,e,d,cc)}}B.beam([-w/2-.2,y1,z+.1],[w/2+.2,y1,z+.1],.12,'#5e3f29');B.beam([-w/2-.1,y0,z+.1],[w/2+.1,y0,z+.1],.1,'#5e3f29')};
  if(t<5){B.box(1.4,.08,.4,'#a9774a',0,.45,.3);B.box(1.2,.08,.4,'#a9774a',0,.45,-.7);for(const q of[-1,1])B.beam([q*.6,.7,0],[q*2,.05,-.4],.07,'#a9774a')}
  else{for(const[z,h,w]of[[1.6,6.6,3.6],[-1.3,8,4.4]]){B.cyl(.1,.17,h,6,'#5e3f29',0,1,z);sail(z,2.6,h*.68,w,'#b8323a');sail(z,h*.72,h*.98,w*.7);B.banner(0,h+.6,z,'#b8323a',.9,{w:1})}
    B.beam([0,2.2,4.4],[0,3.4,7],.14,'#5e3f29');B.box(2.7,1.1,1.6,'#7a4b2b',0,1.5,-4);B.box(2.9,.14,1.8,'#e2ae3d',0,2.6,-4);B.lantern(.9,2.8,-4.7,1.6);B.lantern(-.9,2.8,-4.7,1.6)}})}
export function chest(B,x,y,z,ry,s,t){B.at(x,y,z,{ry,s},()=>{const c=t<10?'#8a5430':'#a3622f',g='#f3bd3f',M={layer:'metal'};
  B.box(1.7,.85,1.1,c);for(const q of[-.8,0,.8])B.box(.16,.92,1.18,g,q,0,0,M);B.box(1.78,.14,1.18,g,0,.76,0,M);
  B.at(0,.9,-.5,{rx:-1.05},()=>{B.add(new THREE.CylinderGeometry(.55,.55,1.7,8,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2),c,{p:[0,0,.55],r:[0,0,0]});for(const q of[-.8,0,.8])B.add(new THREE.CylinderGeometry(.6,.6,.16,8,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2),g,{p:[q,0,.55],...M})});
  for(let i=0;i<34;i++)B.cyl(.14,.14,.05,6,'#ffc93c',B.r(-.7,.7),.85+B.r(0,.28),B.r(-.4,.42),{rx:B.r(-.8,.8),rz:B.r(-.8,.8),layer:'glow',mul:1.25});for(let i=0;i<5;i++)B.ball(.13,B.pick(['#ff4d6a','#4dc3ff','#6dff9c']),B.r(-.6,.6),1.12,B.r(-.3,.3),{layer:'glow',mul:1.8,d:0});B.light(0,1.6,.3,'#ffc24a',3,8)})}
