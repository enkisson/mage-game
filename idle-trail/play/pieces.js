// What each tier of a place adds around it. Every tier brings one more, and the ones already there stay where they are.
import {V} from '../src/kit.js';
import {KIT as K} from '../src/extras.js';
import {tent,skull} from '../src/goblin.js';
import {goblin} from '../src/chars.js';
const G='#f0b93c',IR='#3a3038';
const stall=(B,c)=>{for(const q of[-1,1])for(const r of[-1,1])B.cyl(.08,.08,1.7,5,'#6b4730',q*.9,0,r*.6);for(let k=0;k<6;k++)B.box(.34,.07,1.7,k%2?'#fff3dc':c,-.85+k*.34,1.7-Math.abs(k-2.5)*.03,0,{rx:.16});B.box(1.8,.75,.7,'#8a5d38',0,0,.3);for(let k=0;k<5;k++)B.ball(.15,['#d8503c','#f0b93c','#6fa24a'][k%3],-.65+k*.32,.86,.3,{d:0});B.lantern(.9,1.3,.7,.8)};
const statue=(B,c,g)=>{B.box(1.5,.6,1.5,'#8d9098');B.cyl(.34,.46,1.3,7,c,0,.6,0);B.ball(.3,c,0,2.15,0);B.beam([.3,1.7,0],[.9,2.4,.2],.13,c);B.beam([.9,1.9,.2],[.9,3.4,.2],.08,g);B.cone(.18,.5,4,g,.9,3.4,.2)};
const well=B=>{B.cyl(.8,.9,.75,9,'#a5a6ab');B.cyl(.62,.62,.05,9,'#3b7fb4',0,.72,0);for(const q of[-1,1])B.box(.13,1.7,.13,'#6b4730',q*.72,.5,0);B.cone(1.25,.8,4,'#b0523e',0,2.1,0,{ry:.785});B.beam([-.7,1.8,0],[.7,1.8,0],.07,'#8a5d38')};
const totem=(B,n=3)=>{for(let k=0;k<n;k++)B.at(0,k*.95,0,{ry:k*.5},()=>skull(B,0,.1,0,.95));B.beam([0,-.2,-.2],[0,n*.95+.8,-.2],.13,'#5a3f30');B.banner(0,n*.95+.6,-.1,'#a32b30',1.2)};
const bowl=B=>{B.cyl(.7,1,.8,7,'#4b3a40');B.cyl(1.1,.6,.6,8,IR,0,.8,0);B.flame(0,1.3,0,1.7);B.light(0,2,0,'#ff8a3c',1.4,7)};
const guard=(B,o)=>goblin(B,0,0,0,0,1,o);
const arch=(B,c,g)=>{for(const q of[-1,1]){B.cyl(.3,.38,2.6,7,c,q*1.2,0,0);B.box(.8,.2,.8,c,q*1.2,2.55,0)}for(let k=0;k<8;k++){const a=Math.PI*(k+.5)/8;B.box(.52,.42,.55,c,Math.cos(a)*1.2,2.75+Math.sin(a)*1.1,0,{rz:a-Math.PI/2})}B.ball(.24,g,0,4.15,0,{layer:'glow',mul:2,d:1})};
const L=[
  [[1.5,B=>stall(B,'#c25a3f')],[1.3,well],[1.5,B=>K.hut(B,{})],[1.2,B=>K.logs(B,6)],[1,B=>K.lampPost(B,2.4)],[1.5,B=>stall(B,'#3f6a9a')],[1.9,B=>K.crane(B,4.6)],[1.2,B=>statue(B,'#b1b3b8','#dfe6ee')],[1.6,B=>K.hut(B,{roof:'#3f6a9a',stone:1,flag:'#c2263a'})],[1.8,B=>K.fountain(B,1)],[1.5,B=>K.rtower(B,5.4)],[1.7,B=>K.gazebo(B)],[1.2,B=>statue(B,G,'#fff0b0')],[1.6,B=>arch(B,'#cfcabb',G)]],
  [[1.4,B=>tent(B,0,0,0,1,'#8a3a2b')],[1.1,B=>totem(B,2)],[1.4,B=>K.barricade(B,2.6)],[1.2,bowl],[.8,B=>guard(B,{armor:true})],[1.1,B=>K.cage(B,1)],[1.4,B=>tent(B,0,0,.4,1.1,'#5f4668')],[1.8,B=>K.siege(B,.8)],[1.2,B=>totem(B,3)],[1.2,B=>K.tusk(B,1,1)],[1.5,B=>K.crag(B,1,1)],[1.5,B=>K.circle(B,'#ffb03a','#ff7a2c')],[1.2,B=>{bowl(B);B.cyl(1.16,1.16,.16,8,G,0,1.2,0)}],[1.4,B=>{K.obelisk(B,4.6,'#ff8a2e','#4b3a40')}]],
  [[1.3,B=>K.capHut(B,'#ff6fa8',1)],[1.3,B=>K.stones(B,'#8ff0ff')],[1,B=>K.crystals(B,5,.9,'#c98bff')],[1.4,B=>K.gazebo(B,'#5a62a8')],[1.2,B=>K.nest(B,1)],[1.3,B=>K.capHut(B,'#4fc8d8',1.1)],[1.6,B=>arch(B,'#c9c4e0','#8ff0ff')],[1.2,B=>statue(B,'#dcd8ee','#8ff0ff')],[1.1,B=>K.crystals(B,7,1.1,'#7fe3ff')],[1.8,B=>K.fountain(B,1)],[1.3,B=>K.obelisk(B,4.4,'#c9a4ff','#b5b0d2')],[1.5,B=>K.capHut(B,'#ffa24a',1.35)],[1.2,B=>statue(B,G,'#8ff0ff')],[1.6,B=>arch(B,'#dcd8ee',G)]]];
// the camera follows a few steps behind and to the side of each hero: nothing broad may stand in that lane
const BX=5,BZ=9.2;export const lane=(x,z,r,pd)=>{for(const k of[.4,.7,1])if(pd(x-BX*k,z-BZ*k)<r*.75+.6)return true;return false};
export function pieces(B,Y,tier,taken){const{s,pd,def,w,id}=Y,salt=[...id].reduce((n,c)=>n*7+c.charCodeAt(0)|0,3)%97,out=[],lv=Y.l;
  for(let i=0;i<tier-1;i++){const[r0,f]=L[w][(i*5+salt)%14],big=1.15+.35*(i%3)*(i>9?1:.5),r=r0*big;for(let j=0;j<90;j++){const a=(i*137.5+j*61.8+salt*13)*.01745,q=8.4+((i*3+j)%13)*.95,x=Math.cos(a)*q*1.05,z=Math.sin(a)*q*1.1;
      if(z>def.z0+3||z<def.z1-3)continue;let bad=false;for(let n=0;n<9&&!bad;n++){const b=n/8*6.283,k=n===8?0:r,X=x+Math.cos(b)*k,Z=z+Math.sin(b)*k;bad=pd(X*s,Z*s)<Y.pw+1.2||n===8&&r0>1.25&&lane(X*s,Z*s,r*s,pd)||def.keep(X,Z,lv)}
      if(bad||Y.sights.some(o=>Math.hypot(x*s-o.x,z*s-o.z)<r*s+o.r)||[...taken,...out].some(o=>Math.hypot(x-o.x,z-o.z)<r+o.r+.25)||z*s>Y.ZT-r*s-2||z*s<Y.ZE+r*s+2)continue;
      let y=1e9;for(let n=0;n<5;n++)y=Math.min(y,Y.h((x+(n%2?r*.5:-r*.5)*(n<4?1:0))*s,(z+(n>1?r*.5:-r*.5)*(n<4?1:0))*s)/s);out.push({x,z,r});B.at(x,y-.04,z,{s:big,ry:-x*.05+((i*7)%5-2)*.16},()=>f(B));break}}return out}
