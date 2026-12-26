// The trail of one world, in stretches that meet at seams: the shore, the places on the way, the great obstacle, and the treasure at the end.
// Every world has the same shape of land at every seam, so a new place can be slotted in anywhere and the rest moves back.
// Each stretch has its own middle, in world units, and is rebuilt alone when it grows.
import * as THREE from 'three';
import {Builder,V,rng,terrain,noise,hash,ss,lerp,clamp} from '../src/kit.js';
import {C,pine,bush,tuft,flower,cloud} from '../src/nature.js';
import {gorge,gorgeH,gw} from '../src/gorge.js';
import {gob,goblinH,cata,skull} from '../src/goblin.js';
import {elder,dims} from '../src/tree.js';
import {ship,chest,goblin} from '../src/chars.js';
import {sc,BIG,makeEnv,dress,plant,house} from '../src/env.js';
import {filmClear} from '../src/film.js';
import {extras,pieces} from '../src/extras.js';
import {CLIPS} from '../src/clips.js';
import {PLACE,MARK,levelOf} from './worlds.js';
import {soil,grow,litter,PAVE,FARC,FART,SEA,SAND} from './biome.js';
import {sight,vistas} from './sights.js';
import {pieces as bits} from './pieces.js';
import {stages} from './stages.js';
import {growth} from './growth.js';import {cores,port,cot} from './cores.js';import {crown} from '../src/goblin.js';

const step=(t,a)=>{let v=a[0][1];for(const[k,x]of a)if(t>=k)v=x;return v};
const curve=pts=>new THREE.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z)),false,'centripetal');
// Land every piece shares: a function of the distance to the seam, so both sides of it match.
const TURN={shore:-1,mill:1,tower:-1,mine:1,gorge:-1,bones:1,lava:-1,wargs:1,hold:-1,caps:1,moon:-1,webs:1,tree:-1,end:1}; // which side the trail swings to first
const rolling=(x,w)=>noise(x*.045,w*.045)*3.2+2+noise(x*.16,w*.16)*.7+ss(60,115,Math.abs(x))*8;
const farY=(x,w)=>1.2+noise(x*.02,w*.02+3)*3+ss(90,280,Math.hypot(x,w))*12;
const seamY=x=>{const a=Math.abs(x),k=clamp(x,-84,84);return lerp(rolling(k,0)*ss(3.5,9,a),farY(x,0),ss(0,26,a-84))};
export const WOOD=t=>t<5?4:dims(t).R*1.75+(t<10?4:4.5); // half the ground the tree takes up
export const FORT=t=>t<5?5:t<10?8.6:t<15?7.6:t<20?8.2:7.2; // half the width of the camp or fort, in its own units
const grandAt=t=>t>=25,GAP=50; // open country between the gorge and the stronghold

// Where everything is. Used by the builder and by the running game, so it stays cheap and repeatable.
// w: the world. id: which stretch (shore, end, one of the places, or the great obstacle). l: how far grown: the tier for an obstacle, the shore and the end, a level from 1 to 5 for a place.
const NEAR=46; // open country on either side of a place, where the trail wanders
export function layout(w,id,tier=1,g=tier){
  const def=PLACE[id],l=levelOf(id,tier),i=MARK[id]??3,mark=i<3,t=def?g:l,s=mark?sc(t):2.3*BIG,grand=mark&&t>=25,X=grand?142:mark?t>=10?120:110:114,cell=grand?2.4:2,a=TURN[id]||1,Y={w,id,def,i,l,t,g,tier,k:l,s,u:s/BIG,X,cell,grand,T:id==='end',L:0,hw:0,x0:0,x1:0,cx:0,cz:0,trail:[],sights:[]}; // u: the size people are drawn at
  // the trail swings wide round something worth seeing on its way in, and again on its way out
  const come=(x0,z0,zs)=>{Y.sights.push({x:a*9,z:zs-24,r:10.5,k:0,a});return curve([[0,zs],[0,zs-4],[a*13,zs-7],[a*25,zs-16],[a*27,zs-28],[a*16+x0*.4,zs-38],[x0,z0+3],[x0,z0]])},go=(x1,z1,ze)=>{Y.sights.push({x:-a*8,z:ze+24,r:10.5,k:1,a:-a});return curve([[x1,z1],[x1,z1-3],[-a*15+x1*.4,ze+38],[-a*26,ze+28],[-a*24,ze+15],[-a*12,ze+7],[0,ze+4],[0,ze]])};
  const down=(z0,z)=>z0-Math.ceil((z0-z)/cell)*cell;
  if(id==='shore'){const shore=34+step(t,[[1,0],[10,2],[25,3]]);Object.assign(Y,{shore,z0:shore,z1:shore,zs:0,ze:-26,ZT:shore+16,sh:x=>shore+noise(x*.07,2)*3.4,inn:curve([[2.5,shore+10],[2.5,shore-2],[1,shore-8],[-a*6,shore-15]]),out:curve([[-a*6,shore-15],[-a*17,shore-22],[-a*22,shore-32],[-a*12,-14],[0,-21],[0,-26]])});Y.sights.push({x:-a*4,z:shore-30,r:9,k:1,a:-a});Y.ZE=Y.ze}
  else if(id==='end'){const zs=34,cz=zs-62,cx=step(t,[[1,-3],[15,3]]);Object.assign(Y,{zs,cx,cz,z0:0,z1:0,inn:curve([[0,zs],[0,zs-4],[a*13,zs-9],[a*21,zs-20],[a*17,zs-31]]),out:curve([[a*17,zs-31],[a*9,zs-40],[cx+1.5,cz+13],[cx-.6,cz+7],[cx-.4,cz+4.6]])});Y.sights.push({x:a*4,z:zs-20,r:8.5,k:0,a});Y.ze=null;Y.ZT=zs;Y.ZE=down(zs,cz-34)}
  else if(def){const z0=def.z0*s,z1=def.z1*s,zs=z0+NEAR,ze=down(zs,z1-NEAR);Object.assign(Y,{L:def.L,hw:def.L,z0,z1,x0:(def.x0||0)*s,x1:(def.x1||0)*s,zs,ze,ZT:zs,ZE:ze,inn:come((def.x0||0)*s,z0,zs),out:go((def.x1||0)*s,z1,ze),trail:def.trail(l).map(p=>p&&V(p[0]*s,0,p[1]*s))})}
  else if(!i){const hw=gw(t)/2,L=t<5?2.5:t<10?hw+1.1:t<15?hw+1.4:hw+1.6,z0=(t>=20?14.5:L+4.4)*s,z1=-(grand?20.5:t>=20?18.2:L+4.4)*s,x1=grand?s:0,zs=z0+NEAR,ze=down(zs,Math.min(z1,-s*9)-NEAR); // L: half the length of the bridge, in gorge units
    Object.assign(Y,{hw,L,z0,z1,x1,zs,ze,ZT:zs,ZE:ze,inn:come(0,z0,zs),out:go(x1,z1,ze),trail:[V(0,0,z0*.5),V(0,0,0),V(x1*.5,0,z1*.5)]})}
  else{const W=i===2,G=W?WOOD(t):FORT(t),z0=W?grand?13.2*s:(G+(t<5?6:8))*s:grand?13.6*s:(G+(t<5?6:14))*s,x0=grand?(W?-13:-16)*s:0,z1=W?grand?-15.8*s:-(G+(t<5?4:2.5))*s:grand?-20.6*s:-(G+(t<5?4:t<14?5.5:15.5))*s,x1=grand?(W?-6:-3.4)*s:0,zf=z0+(grand?26:23),zs=zf+GAP,zw=zf+GAP*.46,ze=down(zs,z1-NEAR); // zf: where the obstacle's own ground begins, zw: the middle of the open country before it
    const on=[[0,zs],[0,zs-6],[1.4,zw+15],[0,zw+9],[0,zw],[0,zf-3]];Object.assign(Y,{hw:G,L:G,z0,z1,x0,x1,zs,ze,zf,zw,ZT:zs,ZE:ze,inn:curve([...on,...(!grand?[[0,z0]]:W?[[-6*s,17.4*s],[-11*s,16.4*s],[-13.6*s,15*s],[x0,z0]]:[[-9*s,16.2*s],[-19.5*s,15.4*s],[-19*s,13.6*s],[x0,z0]])]),out:go(x1,z1,ze),trail:grand?[V(3*s,0,12.8*s),null]:[]})}
  Y.sh??=()=>1e4;
  const all=[...Y.inn.getSpacedPoints(34),...(mark&&i&&!grand||def?[null]:[]),...Y.trail,...(def?[null]:[]),...Y.out.getSpacedPoints(34)];
  const pd=(x,z)=>{let m=1e9;for(let i=0;i<all.length-1;i++){const a=all[i],b=all[i+1];if(!a||!b)continue;const dx=b.x-a.x,dz=b.z-a.z,k=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz+1e-9)),X=a.x+dx*k-x,Z=a.z+dz*k-z,d=X*X+Z*Z;if(d<m)m=d}return Math.sqrt(m)};
  const e=makeEnv({G:i===0?[0,0]:null,S:i===1?[0,0]:null,E:i===2?[0,0]:null,T:[i===0?t:1,i===1?t:1,i===2?t:1],base:(...q)=>soil(w,...q),w}),{zs,ze}=Y;
  const edge=z=>Math.min(id==='shore'?1e9:Math.abs(z-zs),ze===null?1e9:Math.abs(z-ze));if(i<3)for(const n of['b','g']){const b=e[n];e[n]=(x,z)=>b(x,z)*ss(2,24,edge(z))}
  const flat=def?(x,z)=>1-ss(s*(def.z0+.5),s*(def.z0+7),Math.hypot(x*.78,z)):i===3?()=>0:i===2?grand?(x,z)=>1-ss(s*19,s*26,Math.hypot(x,z)):(x,z)=>1-ss(s*(Y.L+2.6),s*(Y.L+7),Math.hypot(x,z)):i?grand?(x,z)=>1-ss(s*24,s*31,Math.hypot(x,z)):(x,z)=>Math.max(1-ss(s*(Y.L+3.4),s*(Y.L+7.4),Math.max(Math.abs(x),Math.abs(z))),1-ss(6*s,9*s,Math.max(Math.abs(x),z>0?0:9e9))):(x,z)=>1-ss(s*7,s*10,Math.abs(z));
  const calm=(x,z)=>{let m=0;for(const q of Y.sights)m=Math.max(m,1-ss(q.r*.9,q.r*1.5,Math.hypot(x-q.x,z-q.z)));return m};
  const h=(x,z)=>{const p=pd(x,z),f=Math.max(1-ss(3.5,9,p),flat(x,z),calm(x,z),Y.T?1-ss(8,15,Math.hypot(x-Y.cx,z-Y.cz)):0);let y=rolling(x,z-zs)*(1-f)*(1+.8*ss(30,80,Math.abs(x)));
    if(id==='shore'){const q=Y.sh(x);y*=1-ss(q-12,q-3,z);y-=ss(q-6,q+9,z)*3.4}
    y+=e.lift(x,z)*ss(5,12,p);if(def)y+=s*def.h(x/s,z/s,l);else if(!i){if(Math.abs(z)<s*11)y+=s*gorgeH(x/s,z/s,t)}else if(i===1)y+=s*goblinH(x/s,z/s,t);
    return lerp(seamY(x),y,ss(0,12,edge(z)))};Y.edge=edge;
  // the stone floor under the treasure: walkers climb onto it instead of sinking in
  let floor=h;if(Y.T&&t>=5){const cy=h(Y.cx,Y.cz),q=t<15?1.5:2;floor=(x,z)=>{const y=h(x,z),d=Math.hypot(x-Y.cx,z-Y.cz)/q;return Math.max(y,d<6?cy+q*(t<15?.4*clamp((4.75-d)/.4):1.5*clamp((5.95-d)/1.75)):-99)}}
  // the strip of ground the ride camera looks across while a hero walks: from the trail to where the camera hangs
  {const P=[...Y.inn.getSpacedPoints(46),...Y.out.getSpacedPoints(46)],ex=4.9*Y.u,ez=9.2*Y.u,l=ex*ex+ez*ez;Y.seen=(x,z)=>P.some(p=>{const dx=x-p.x,dz=z-p.z,k=clamp((dx*ex+dz*ez)/l);return Math.hypot(dx-ex*k,dz-ez*k)<1.6+1.6*k})}
  const pw=g<5?1.3:g<15?1.9:2.5;return Object.assign(Y,{all,pd,e,h,floor,pw,pwAt:z=>lerp(1.7,pw,ss(0,12,edge(z))),plat:!Y.T?-1:t<5?0:t<15?7.2:12.4})}

// Returns finished builders; pack.js turns them into compact buffers.
export function build(w,id,tier=1,g=tier){
  const Y=layout(w,id,tier,g),{l,s,h,e,pd,pw,pwAt,sh,cx,cz,X,ZE,ZT,zs,grand,cell,def,i,t}=Y,mark=i<3,sea=id==='shore',out=[],gobs=out.gobs=[],salt=[...id].reduce((n,c)=>n*31+c.charCodeAt(0)|0,7)%9e4;
  const mk=seed=>{const B=new Builder(seed+(mark?0:salt%997));B.lite=B.nh=B.play=true;B.film=i===0?t>=20?'gorge':undefined:grand?i===2?'tree':'goblin':undefined;B.gobs=gobs;B.gs=.72;out.push(B);return B};
  // ground: fine near the trail, coarser towards the edges
  const xs=[0];{const fine=grand?56:48;while(xs.at(-1)<X)xs.push(Math.min(X+cell,xs.at(-1)+cell*(1+Math.max(0,xs.at(-1)-fine)*.022)));for(const x of xs.slice(1,-1))xs.unshift(-x);xs.unshift(-X)}
  const edge=(x,z)=>pwAt(z)+noise(x*.3,z*.3)*.34+noise(x*.9+5,z*.9)*.1,rim=(x,z)=>.7+noise(x*.4+9,z*.4)*.45,cut=(x,z)=>{const d=pd(x,z)-edge(x,z);return[d,d-rim(x,z)]};
  {const B=mk(5),col=(x,y,z,n)=>{if(sea){const q=sh(x);if(z>q-8+noise(x*.3,z*.3)*1.6&&y<1.7&&n>.6)return SAND[w][y<-.55?1:0]}const d=pd(x,z)-edge(x,z),p=()=>d<0?1:d<rim(x,z)?.4:0;if(i===1&&!grand&&t>=5){const m=Math.max(Math.abs(x),Math.abs(z)),S=FORT(t)*s;if(m<S-.5)return d<0?'#e0b27c':['#cf9c68','#c69262','#d6a672'][Math.floor(Math.abs(noise(x*.2,z*.2))*9)%3];if(m<S+7&&d>0)return n>.8?['#b08a6c','#a27c62','#bc9676'][Math.floor(Math.abs(noise(x*.2,z*.2))*9)%3]  :'#7c5444'}return def?.tint?.(x/s,y/s,z/s,n,l,p())||e.ground(x,y,z,n,p)};
    terrain(B,{x0:-X,x1:X+cell,z0:ZE,z1:sea?ZE+Math.ceil((ZT-ZE)/cell+1)*cell:ZT,step:cell,xs,h,col,cut});
    for(const[zs,i]of sea?[[Y.ze,0]]:Y.T?[[Y.zs,1]]:[[Y.zs,1],[Y.ze,0]])for(let n=0;n<xs.length-1;n++){const x=xs[n],x2=xs[n+1],a=V(x,h(x,zs)-.015,zs),b=V(x2,h(x2,zs)-.015,zs),c=col(x,a.y,zs,1);let p=a,q=b;for(const[dy,dz]of[[-.14,.9],[-3,.3]]){const D=V(0,dy,i?dz:-dz),e=p.clone().add(D),f=q.clone().add(D);if(i){B.tri(p,e,q,c);B.tri(q,e,f,c)}else{B.tri(p,q,e,c);B.tri(q,f,e,c)}p=e;q=f}}}
  // the obstacle
  {const B=mk(11);B.drop=true;if(def)B.at(0,0,0,{s},()=>{def.build(B,def.own?tier:l);if(!def.own)pads(B,Y)});else if(i===0){B.at(0,0,0,{s},()=>gorge(B,t,{X:X/s,face:true}));if(grand)CLIPS.gorge.set(B,{G:[0,0],s})}else if(i===2)B.at(0,0,0,{s},()=>elder(B,t));else if(i===1)B.at(0,0,0,{s},()=>{gob(B,t===24?23:t);if(!grand)yard(B,t)})}
  const clear=(x,z)=>grand&&(i===2?filmClear('tree',-24+x/s*2.8,-155+z/s*2.8):i?filmClear('goblin',24+x/s*2.8,-60+z/s*2.8):filmClear('gorge',x/s*2.8,28+z/s*2.8));
  // what this tier has built around it (src/extras.js), kept clear of the way the film route takes
  const skip=p=>grand&&(clear((p.x-p.r)*s,p.z*s)||clear((p.x+p.r)*s,p.z*s)||clear(p.x*s,(p.z-p.r)*s)||clear(p.x*s,(p.z+p.r)*s)||clear(p.x*s,p.z*s))||pd(p.x*s,p.z*s)<p.r*s*.8+pw,spots=mark?pieces(i,t).filter(p=>p.r&&!skip(p)):[];
  let grown=[];if(def){const B=mk(13);B.drop=true;B.at(0,0,0,{s},()=>{const c=cores(B,Y,l);grown=[...c,...growth(B,Y,l,c)];const S=mk(23);S.drop=true;S.at(0,0,0,{s},()=>grown.push(...stages(S,Y,tier)));grown.push(...bits(B,Y,tier,grown))});spots.push(...grown)}
  if(mark){const B=mk(17);B.drop=true;B.at(0,0,0,{s},()=>extras(B,i,t,(x,z)=>h(x*s,z*s)/s,skip))}
  if(Y.zw){spots.push({x:0,z:Y.zw/s,r:(g<10?11:12.5)/s});(i===2?glade:wayside)(mk(19),Y,g)}
  // what the trail winds round, and what stands further off
  {const B=mk(21);B.drop=true;for(const q of Y.sights){spots.push({x:q.x/s,z:q.z/s,r:q.r/s});if(!(sea&&port(B,Y,q)))sight(B,Y,q)}const V=vistas(B,Y,(x,z,r)=>pd(x,z)>r+6&&!grown.some(q=>Math.hypot(x-q.x*s,z-q.z*s)<r+q.r*s)&&!Y.sights.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.r)&&!(def&&Math.hypot(x*.8,z)<s*(def.z0+1)+r)&&!(mark&&(i?Math.hypot(x,z)<s*(Y.L+6)+r:Math.abs(z)<s*(Y.hw+4)+r))&&!clear(x,z));for(const q of V)spots.push({x:q.x/s,z:q.z/s,r:q.r/s})}
  // houses first, so nothing grows through their roofs
  const H=!sea?[]:[[10,-9,-.4],[-10,-9.5,.5],[17,-11,-.5],[-17.5,-10.5,.4],[24.5,-11,-.4],[-25.5,-11.5,.3],[32,-12.5,-.5],[-33,-12,.4]].slice(0,1+Math.floor(g/3.6)).map(([x,d,r])=>[x,Y.shore+d,r]).filter(([x,z])=>pd(x,z)>5.4);
  const ok=(x,z,m=0)=>{if(z<ZE+1||z>ZT-1)return false;if(spots.some(p=>Math.hypot(x-p.x*s,z-p.z*s)<p.r*s+Math.max(0,m)))return false;if(m>-5&&H.some(a=>Math.hypot(x-a[0],z-a[1])<4.4+Math.max(0,m)))return false;if(clear(x,z)||i===0&&t>=20&&!grand&&Math.abs(x)<s*3.8&&z<-s*7&&z>-s*19.5)return false;if(def&&def.keep(x/s,z/s,l))return false;if(m<-5)return true;if(pd(x,z)<=pwAt(z)+1+m||m>.4&&Y.seen(x,z))return false; // no trees between the ride camera and the trail
    if(sea)return z<sh(x)-10;if(i===0)return Math.abs(z)>s*Y.hw+2&&!(Math.abs(x)<s*5&&Math.abs(z)<s*(t>=20?9:Y.L+2.2));if(def)return!(m>.4&&Math.hypot(x*.85,z)<s*(def.z0-2.5));
    if(i===2&&Math.hypot(x,z)<s*(Y.L+(t<5?2:grand?3:3.4)))return false;if(i===1&&!grand&&(Math.max(Math.abs(x),Math.abs(z))<s*(Y.L+2.6)||Math.abs(x)<s*(t<5?2.4:5.4)&&z<s*(Y.L+14)&&z>-s*(Y.L+16)))return false;return!Y.T||Math.hypot(x-cx,z-cz)>10};
  if(mark){const B=mk(23);dress(B,e,h,ok,{half:X,cz:0,xr:i?0:X-4,norain:true,pd})}
  // paving and lamps
  {const B=mk(31),P=[...Y.inn.getSpacedPoints(76),...Y.out.getSpacedPoints(76)];
    P.forEach((p,j)=>{const d=p.z;if(g<10||sea&&p.z>Y.shore-9||Y.T&&Math.hypot(p.x-cx,p.z-cz)<Y.plat)return;const a=P[Math.max(0,j-1)],b=P[Math.min(P.length-1,j+1)],ry=Math.atan2(b.x-a.x,b.z-a.z),nx=Math.cos(ry),nz=-Math.sin(ry);for(let q=-2;q<=2;q++)if(B.R()<.72){const x=p.x+nx*(q*.95+B.r(-.15,.15)),z=d+nz*q*.95;B.box(B.r(.7,1.15),.1,B.r(.5,.85),B.pick(PAVE[w]),x,h(x,z)+.02,z,{ry:ry+B.r(-.4,.4)})}
      if(j%14===7&&!(grand&&!i&&Math.abs(d-Y.z1)<7))for(const q of[-1,1]){const x=p.x+nx*(pw+1.1)*q,z=d+nz*(pw+1.1)*q,y=h(x,z);if(pd(x,z)<pw+.8)continue;B.box(.6,.4,.6,C.stoneD,x,y,z);B.box(.3,2.4,.3,w===1?'#5c4a48':C.stone,x,y,z);B.lantern(x,y+2.4,z,2,w===2?'#8ff0ff':w?'#ff7a3a':undefined)}})}
  // where the film flies low, only small things grow: flowers and grass by the gorge, bones and broken spears by the citadel
  if(grand){const B=mk(43);for(let j=0;j<(i?900:1700);j++){B.R=rng(j*157+11+i*3e5);const x=B.r(-70,70),z=B.r(ZE+4,ZT-1);if(!clear(x,z)||pd(x,z)<=pwAt(z)+1||!i&&Math.abs(z)<s*Y.hw+2||i&&Math.hypot(x/s,z/s+1.8)<11||e.b(x,z)>.5&&!i)continue;litter(B,w,x,h(x,z),z,B.R())}}
  // the edge of a young trail: wheel ruts, pebbles and tufts, until the paving comes
  {const B=mk(37),peb=[['#cdb98f','#a8a294','#8f8a80'],['#d9b48c','#8a6250','#5c4a4c'],['#d8cfe8','#8f88b4','#6a739c']][w],gr=[['#8dbb55','#6fa347','#a9cc62'],['#c98a4c','#a8703e','#d9a868'],['#4fae96','#3a8f86','#74c8b4']][w],rut=['#c09a63','#cfa878','#978bb0'][w];
    for(const C2 of[Y.inn,Y.out])C2.getSpacedPoints(150).forEach((p,j,P)=>{B.R=rng(j*53+19+salt*3+(C2===Y.out?9e3:0));if(j===P.length-1||sea&&p.z>Y.shore-9||Y.T&&Math.hypot(p.x-cx,p.z-cz)<Y.plat)return;const b=P[j+1],a=p,ry=Math.atan2(b.x-a.x,b.z-a.z),nx=Math.cos(ry),nz=-Math.sin(ry),L=Math.hypot(b.x-a.x,b.z-a.z);
      if(g<10&&j%5!==3)for(const q of[-1,1]){const x=(a.x+b.x)/2+nx*q*.62,z=(a.z+b.z)/2+nz*q*.62;B.box(.2,.05,L*.92,rut,x,h(x,z)+.03,z,{ry})}
      for(let k=0;k<(g<10?2:j%2);k++){const q=B.R()<.5?-1:1,o=pw*B.r(.72,1.02)+.5*B.R(),x=p.x+nx*q*o+B.r(-.6,.6),z=p.z+nz*q*o+B.r(-.6,.6);if(pd(x,z)<pwAt(z)*.6)continue;const y=h(x,z);if(B.R()<.45)for(let i=0;i<(g<10?2:1);i++)B.ball(B.r(.13,.32),peb[(j+i+k)%3],x+B.r(-.5,.5),y+.04,z+B.r(-.5,.5),{d:0,sq:[1.2,.6,1]});else for(let i=0;i<3;i++)B.cone(.09,B.r(.35,.75),3,gr[(i+j)%3],x+B.r(-.3,.3),y,z+B.r(-.3,.3),{rx:B.r(-.35,.35),rz:B.r(-.35,.35)})}})}
  // plants keep their places from tier to tier
  {const B=mk(41);B.far=(x,z)=>pd(x,z)>20;const d5=Math.max(t,g),n=(ZT-ZE)*[2.7,1.5,1.9][w]*(X/114)*(d5<15?1:d5<20?[.95,.82,.85][w]:[.85,.62,.66][w]);for(let j=0,c=0;j<7500&&c<n;j++){B.R=rng(j*97+13+salt*7);const x=B.r(-142,142),z=B.r(ZE,ZT);if(Math.abs(x)>X-2||!ok(x,z,mark&&i&&grand?4:1.4)||pd(x,z)>13&&noise(x*.036+3,z*.036-7+salt%50)>(w===1?.05:.2)||i===1&&!grand&&Math.max(Math.abs(x),Math.abs(z))<s*(Y.L+4.6))continue;grow(B,w,e,x,h(x,z)-.15,z,B.r(1.3,2.25)*(pd(x,z)<8?.75:1));c++}
    for(let j=0,m=Math.max(t,g)<15?560:Math.max(t,g)<20?460:330;j<m;j++){B.R=rng(j*131+7+salt*5);const x=B.r(-62,62),z=B.r(ZE+3,sea?Y.shore-9:ZT-1);if(!ok(x,z,0)||e.b(x,z)>.5)continue;litter(B,w,x,h(x,z),z,B.R())}}
  // what goblins leave around their camp: stumps, felled trunks, torches, skull poles, bones and scorched earth, more of it with every tier
  if(i===1&&!grand){const B=mk(47);B.drop=true;const n=34+t*4,R0=s*(Y.L+(t<5?1.5:3));const put=[];for(let j=0,c=0;j<1400&&c<n;j++){B.R=rng(j*173+29);const a=B.r(0,6.283),d=R0*B.r(.8,1.05)+B.R()**1.8*26,x=Math.cos(a)*d,z=Math.sin(a)*d;if(!ok(x,z,.4)||put.some(p=>Math.hypot(p[0]-x,p[1]-z)<6.5))continue;put.push([x,z]);c++;const y=h(x,z),q=B.R(),w=B.r(2.3,3.2);
      if(q<.3){B.cyl(.42*w,.6*w,.7*w,7,'#6b4a30',x,y-.1,z,{jit:.08});B.cyl(.4*w,.4*w,.06,7,'#d9b27c',x,y+.6*w,z);if(B.R()<.4){B.beam([x,y+.75*w,z],[x+.75*w,y+1.35*w,z+.2],.12,C.woodD);B.box(.12,.5*w,.4*w,'#c9cdd6',x+.05,y+.5*w,z,{layer:'metal'})}}
      else if(q<.47){const r=B.r(0,3.14),l=1.15*w;for(let k=0;k<3;k++){const o=k===2?0:k-.5,X=x+Math.cos(r)*o*.9*w,Z=z+Math.sin(r)*o*.9*w,H=y+(k===2?1.05:.36)*w;B.beam([X-Math.sin(r)*l,H,Z+Math.cos(r)*l],[X+Math.sin(r)*l,H,Z-Math.cos(r)*l],.36*w,k%2?'#8a623e':'#7a5434',{n:7});B.beam([X-Math.sin(r)*(l+.05),H,Z+Math.cos(r)*(l+.05)],[X+Math.sin(r)*(l+.05),H,Z-Math.cos(r)*(l+.05)],.27*w,'#dcb883',{n:7})}}
      else if(q<.62){B.beam([x,y-.2,z],[x+.15,y+2.1*w,z],.16*w,C.woodD);B.cyl(.3*w,.18*w,.3*w,6,'#3a3d48',x+.15,y+2.1*w,z);B.flame(x+.15,y+2.3*w,z,.34*w)}
      else if(q<.76){B.beam([x,y-.2,z],[x+.1,y+1.9*w,z+.1],.13*w,C.woodD);B.at(x+.1,y+1.8*w,z+.1,{s:.95*w,ry:Math.atan2(-x,-z)+3.14},()=>skull(B,0,0,0,1));if(B.R()<.5)B.box(.7*w,.9*w,.06,'#a32b30',x+.1,y+.75*w,z+.12,{ry:B.r(-.3,.3)})}
      else if(q<.88)for(let k=0;k<5;k++)B.beam([x+B.r(-1.2,1.2),y+.12,z+B.r(-1.2,1.2)],[x+B.r(-1.2,1.2),y+.3,z+B.r(-1.2,1.2)],.2,'#efe6d0');
      else{for(let k=0;k<3;k++)B.cone(.2*w,B.r(1.4,2.2)*w,5,'#7a5434',x+(k-1)*.7*w,y-.1,z+B.r(-.3,.3),{rx:B.r(-.2,.2),rz:(k-1)*.35})}}}
  if(sea)harbour(mk(53),Y,t,H);if(Y.T)treasure(mk(61),Y,t);
  bury(out);out.far=far(Y,i,t);return out}

// where a place throws its heroes into the air, and the rockets that see them off
const pads=(B,{def,w,t})=>{const c=['#c25a3f','#7a3c28','#ff6fa8'][w],d=['#f0b93c','#ff8a2e','#8ff0ff'][w],z=def.z0,x=def.x0||0,z1=def.z1+1.4,x1=def.x1||0;B.cyl(1.05,1.2,.16,12,['#8a5d38','#4b3a40','#c9c4e0'][w],x,-.06,z);B.cyl(.86,.92,.1,12,c,x,.1,z);B.cyl(.5,.5,.05,12,d,x,.2,z,{layer:'glow',mul:1.2});for(let k=0;k<8;k++){const a=k/8*6.283;B.ball(.09,d,x+Math.cos(a)*1.02,.14,z+Math.sin(a)*1.02,{d:0})}
  for(const q of[-1,1])for(let k=0;k<3;k++){const X=x1+q*(1.55+k*.34),Z=z1+(k%2)*.4;B.cyl(.05,.05,.5,4,'#6b4730',X,0,Z);B.cyl(.11,.11,.5,6,[c,'#fff3dc',d][k],X,.42,Z);B.cone(.15,.26,6,d,X,.92,Z)}};
// Throws away what can never be seen: anything wholly under the ground, and undersides that rest on it.
function bury(out){const N=340,O=170,low=new Float32Array(N*N).fill(-1e9),g=out[0].L.solid.p,at=(x,z)=>{const i=Math.floor(x)+O,j=Math.floor(z)+O+20;return i<0||j<0||i>=N||j>=N?-1:j*N+i};
  for(let i=0;i<g.length;i+=9){const y=Math.min(g[i+1],g[i+4],g[i+7]),x0=Math.floor(Math.min(g[i],g[i+3],g[i+6])),x1=Math.floor(Math.max(g[i],g[i+3],g[i+6])),z0=Math.floor(Math.min(g[i+2],g[i+5],g[i+8])),z1=Math.floor(Math.max(g[i+2],g[i+5],g[i+8]));for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=at(x,z);if(k>=0)low[k]=low[k]<-1e8?y:Math.min(low[k],y)}}
  for(const B of out.slice(1))for(const[n,l]of Object.entries(B.L)){if(n==='water'||n==='beam')continue;const p=l.p,P=[],K=[],D=l.d&&[];for(let i=0;i<p.length;i+=9){let up=-1e9;for(let k=0;k<9;k+=3){const c=at(p[i+k],p[i+k+2]);up=Math.max(up,p[i+k+1]-(c<0?-1e9:low[c]))}
      if(up<0)continue;if(up<.3){const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;if(ny<-.7*Math.hypot(nx,ny,nz))continue}
      for(let k=0;k<9;k++){P.push(p[i+k]);K.push(l.c[i+k])}if(D)D.push(l.d[i/9*2],l.d[i/9*2+1])}l.p=P;l.c=K;if(D)l.d=D}}

// Extra pieces for the playable stronghold: walkways to run along, a catapult frame base, and roofs and doors that let the runner through
function yard(B,t){const S=FORT(t);if(t>=10&&t<20){const y=t<15?2.1:2.9;for(let z=-S+1.2;z<S-1.4;z+=.5)B.box(1.3,.14,.44,B.pick([C.plank,'#94663e','#b98a58']),S-1.05,y,z,{ry:B.r(-.03,.03)});for(let z=-S+1.6;z<S-1.2;z+=2.2)for(const q of[-1,1])B.cyl(.12,.15,y,5,C.woodD,S-1.05+q*.5,0,z)}}

// The country between the obstacles: a travellers' camp at first; from tier 10 the bones of a dragon lie across the trail, and the way runs in at its jaw and out between its ribs.
function wayside(B,{h,zw,u},t){const g=(x,z)=>h(x,zw+z),q=t<10?1:t<20?1.12:1.3,W=['#8a5d38','#79502f','#97683f'],bone=['#efe6d0','#e4d9bf','#f5eedd'];
  const tent=(x,z,ry,c)=>B.at(x,g(x,z),z+zw,{ry,s:1.9},()=>{for(const a of[-1,1]){B.tri(V(a*1.15,0,1.3),V(0,1.75,1.3),V(a*1.15,0,-1.3),c);B.tri(V(0,1.75,1.3),V(0,1.75,-1.3),V(a*1.15,0,-1.3),c);B.tri(V(a*1.15,0,1.3),V(a*1.15,0,-1.3),V(0,1.75,1.3),c,{mul:.7});B.tri(V(0,1.75,1.3),V(a*1.15,0,-1.3),V(0,1.75,-1.3),c,{mul:.7})}B.tri(V(-1.15,0,-1.3),V(0,1.75,-1.3),V(1.15,0,-1.3),c);B.tri(V(-1.15,0,-1.3),V(1.15,0,-1.3),V(0,1.75,-1.3),c);B.beam([0,0,1.4],[0,2,1.4],.09,C.woodD)});
  const fire=(x,z)=>{const y=g(x,z);for(let k=0;k<7;k++){const a=k/7*6.283;B.rock(.34,C.rock,x+Math.cos(a)*1.05,y+.05,z+zw+Math.sin(a)*1.05)}for(let k=0;k<3;k++)B.beam([x+Math.cos(k*2.1)*.8,y+.05,z+zw+Math.sin(k*2.1)*.8],[x-Math.cos(k*2.1)*.3,y+.7,z+zw-Math.sin(k*2.1)*.3],.16,C.woodD);B.flame(x,y+.15,z+zw,1.5);B.light(x,y+1.4,z+zw,'#ff9a3c',2.2,12);for(let k=0;k<3;k++){const a=k*2.1+.6;B.beam([x+Math.cos(a)*2.5-.8*Math.sin(a),y+.3,z+zw+Math.sin(a)*2.5+.8*Math.cos(a)],[x+Math.cos(a)*2.5+.8*Math.sin(a),y+.3,z+zw+Math.sin(a)*2.5-.8*Math.cos(a)],.5,'#6b4a31',{n:6})}};
  const wagon=(x,z,ry)=>B.at(x,g(x,z),z+zw,{ry,s:1.55},()=>{B.box(1.9,.18,3.4,W[0],0,.75,0);for(const a of[-1,1]){B.box(.12,.6,3.4,W[1],a*.95,.9,0);for(const b of[-1.15,1.15])B.cyl(.62,.62,.16,10,C.woodD,a*1.12,.62,b,{rz:Math.PI/2})}for(let k=0;k<4;k++){const a0=k/4*Math.PI,a1=(k+1)/4*Math.PI,P=(a,z)=>V(Math.cos(a)*1.02,1.4+Math.sin(a)*1.05,z);B.tri(P(a0,1.6),P(a1,1.6),P(a0,-1.6),'#ece2c8');B.tri(P(a1,1.6),P(a1,-1.6),P(a0,-1.6),'#ece2c8')}B.beam([0,.7,1.7],[0,.35,3.5],.12,W[2])});
  {const x=3.1,z=17.5,y=g(x,z);B.beam([x,y,z+zw],[x,y+3.4,z+zw],.24,C.woodD);for(const[k,r,c]of[[2.75,.35,'#c79a5a'],[2.1,-.5,'#b98a58']])B.at(x,y+k,z+zw,{ry:r},()=>{B.box(1.9,.46,.12,c,.35,0,.14);B.cone(.33,.5,4,c,1.3,.23,.14,{rz:-Math.PI/2})});B.lantern(x,y+3.4,z+zw,1.5)}
  tent(9.5,3,-1.2,t<10?'#c0563f':'#3f6a9a');tent(9.2,-4.6,-1.9,t<10?'#d7a441':'#c0563f');fire(6.2,-1);wagon(-9.2,t<10?1:8,.5);
  for(const[x,z,k]of[[4.6,5.5,1],[5.7,6.2,.8],[-7,-3,1],[-6.4,-4.6,.75]].slice(0,t<5?2:4)){B.box(1.1*k,1*k,1.1*k,B.pick(W),x,g(x,z),z+zw,{ry:x});B.box(1.18*k,.12*k,1.18*k,C.woodD,x,g(x,z)+.45*k,z+zw,{ry:x})}
  if(t<10){if(t>=5)tent(-8.6,-7,1.3,'#4f8a78');return}
  // the dragon: ribs over the trail, a skull at the near end, a tail trailing off into the trees
  const H=8.4*q,N=t>=20?9:7,z0=9.5*q,z1=-10*q,y0=g(0,0),top=z=>{const k=(z-z1)/(z0-z1);return y0+H*(.62+.38*Math.sin(clamp(k*.9+.1)*Math.PI))};
  for(let k=0;k<N;k++){const f=k/(N-1),z=lerp(z0-3.4*q,z1,f),T=top(z)-y0,w=(4.1+1.7*Math.sin((f*.85+.12)*Math.PI))*q;for(const a of[-1,1]){if(k===N-2&&a<0&&t<20)continue;const P=[[.35,1],[.78,.86],[1.02,.55],[.96,.2],[.74,-.06]].map(([x,y])=>V(a*x*w,y0+T*y,zw+z+(1-y)*1.5*q));const c=B.pick(bone);for(let j=0;j<4;j++)B.beam(P[j],P[j+1],(.46-j*.07)*q,c,{n:5,t2:(.39-j*.07)*q,open:j<3})}}
  for(let k=0;k<15;k++){const f=k/14,z=lerp(z0-1,z1-.5,f);B.at(0,top(z)-.12*q,zw+z,{s:q},()=>{B.box(1.0,.7,1.15,B.pick(bone),0,-.3,0);B.cone(.26,1.25-.5*Math.abs(f-.4),4,bone[1],0,.3,0,{rx:-.35})})}
  for(let k=0;k<9;k++){const f=k/8,x=-Math.sin(f*1.5)*11*q,z=z1-1.4*q-f*9*q,k0=1.05-f*.8,y=lerp(top(z1),g(x,z)+.2,ss(0,.55,f));B.box(1.1*k0*q,.75*k0*q,1.5*k0*q,B.pick(bone),x,y,zw+z,{ry:f*1.1});B.cone(.26*k0*q,1*k0*q,4,bone[1],x,y+.6*k0*q,zw+z)}
  B.at(0,y0,zw+z0+.6*q,{s:q},()=>{const c=bone[0],d=bone[1],E='#2a1c1a',loft=(R,col)=>{const P=R.map(([z,w,b,t])=>[[-.8,b],[-1,lerp(b,t,.45)],[-.5,t-.08],[0,t],[.5,t-.08],[1,lerp(b,t,.45)],[.8,b]].map(([x,y])=>V(x*w,y,z)));for(let i=0;i<P.length-1;i++)for(let k=0;k<7;k++){const q=(k+1)%7,[e,f,g,h]=[P[i][k],P[i][q],P[i+1][k],P[i+1][q]];B.tri(e,g,f,col);B.tri(f,g,h,col)}for(const[p,r]of[[P[0],1],[P.at(-1),0]])for(let k=1;k<6;k++)r?B.tri(p[0],p[k],p[k+1],col):B.tri(p[0],p[k+1],p[k],col)}; // the way in is through the open mouth
    B.at(0,6.5,0,{rx:.13},()=>{loft([[-2.5,1.3,.5,1.7],[-1.4,2.3,.1,2.5],[.2,2.5,0,2.75],[1.5,2.15,0,2.35],[2.3,1.75,0,1.6],[4.3,1.5,0,1.25],[5.6,1.35,0,1.3],[6.5,.85,.1,.85]],c);for(const a of[-1,1])B.beam([a*1.0,2.5,-.4],[a*2.25,1.95,2.0],.42,d,{n:5,t2:.2});for(let k=0;k<4;k++)B.cone(.2-.03*k,.8-.14*k,4,d,0,1.2-.05*k+(k===0?.5:0),2.2+k*.95,{rx:-.3});for(const a of[-1,1]){B.ball(.62,E,a*2.12,1.45,1.0,{d:0});if(t>=20)B.ball(.34,'#7fe8ff',a*2.35,1.5,1.2,{d:0,layer:'glow',mul:4});B.ball(.24,E,a*.7,1.0,6.0,{d:0});B.beam([a*1.7,1.8,-1.2],[a*3.0,3.6,-3.6],.62,'#8a7a63',{n:5,t2:.42});B.beam([a*3.0,3.6,-3.6],[a*3.1,5.6,-5.2],.42,'#8a7a63',{n:5,t2:.05});B.beam([a*2.2,.9,-1.4],[a*4.0,1.5,-3.4],.36,'#8a7a63',{n:4,t2:.05});for(let k=0;k<5;k++)B.cone(.24-.02*(k%2),k===4?1.5:1-.12*(k%3),4,'#fffaf0',a*(1.55-k*.09),.12,1.4+k*1.05,{rx:Math.PI})}});
    for(const a of[-1,1]){B.beam([a*3.1,5.6,-1.2],[a*3.5,.3,.6],.62,d,{n:5});B.beam([a*3.5,.3,.6],[a*2.6,.25,6.6],.62,c,{n:5,t2:.4});for(let k=0;k<5;k++)B.cone(.22,.95-.1*(k%3),4,'#fffaf0',a*(3.35-k*.17),.55,1.6+k*1.05)}});
  if(t>=20){B.light(0,y0+6,zw+z0+4,'#7fe8ff',1.6,16);for(let k=0;k<12;k++){const a=k*2.39,r=(6.6+(k%4)*1.1)*q,x=(k%2?1:-1)*r*(.72+.28*Math.abs(Math.cos(a))),z=lerp(-11,9,(k*.618)%1)*q;if(x>5&&Math.abs(z)<9)continue;B.cone(.34+.2*(k%3),1.6+(k%3)*.9,5,k%3?'#7fe8ff':'#b7a4ff',x,g(x,z)-.1,zw+z,{rz:(k%5-2)*.14,layer:'glow',mul:1.6});if(k%4===0)B.light(x,g(x,z)+1,zw+z,'#7fe8ff',1.1,8)}}
  B.at(-4.4*q,g(-4.4*q,2),zw+2,{rz:.25,rx:-.1},()=>{B.box(.16,2.6,.5,'#c9cfdb',0,.4,0);B.box(.22,.16,1.4,C.gold,0,2.9,0);B.beam([0,3,0],[0,3.7,0],.16,'#6b2f2a')})}

// a toadstool the size of a house: a bent stem, a spotted cap, a lit underside
export function shroom(B,x,y,z,h,r,c,lean=0){const e=V(x+lean,y+h,z);B.tube([[x,y-.4,z],[x+lean*.15,y+h*.45,z],[e.x,e.y-r*.12,e.z]],u=>r*(.3-.12*u),7,'#efe8d6',{seg:7});B.cyl(r*.34,r,r*.5,11,c,e.x,e.y,e.z,{jit:.06});B.cyl(r*.08,r*.34,r*.2,11,c,e.x,e.y+r*.5,e.z,{jit:.05});B.cyl(r,r*.72,r*.13,11,'#ffe9d2',e.x,e.y-r*.13,e.z,{layer:'glow',mul:.62});
  for(let k=0;k<9;k++){const a=k*2.4,q=(.34+k*.066)*r;B.ball(r*.1,'#fff6e0',e.x+Math.cos(a)*q,e.y+r*.52*(1.5-q/r*1.42),e.z+Math.sin(a)*q,{sq:[1,.5,1],d:1})}B.light(e.x,e.y-r*.9,e.z,c,1.6,r*3.4)}
// The country before the tree: an avenue of giant toadstools that lean over the trail, and from tier 10 old stones with runes in them
function glade(B,{h,zw,u},t){const g=(x,z)=>h(x,zw+z),q=t<10?1:t<20?1.35:1.75,C=['#ff6fa8','#4fc8d8','#c98bff','#ffa24a','#7fb4ff'],n=t<5?4:t<10?6:8;
  for(let k=0;k<n;k++){const s=k%2?1:-1,z=lerp(11,-13,k/(n-1)),r=(2.1+.8*((k*.618)%1))*q,x=s*(r*.72+3.3+.5*q);shroom(B,x,g(x,z),zw+z,(3.6+2.4*((k*.377)%1))*q,r,C[k%5],-s*.8*q)}
  for(let k=0;k<22+t;k++){const s=k%2?1:-1,x=s*(4.2+((k*.618)%1)*9),z=lerp(16,-16,(k*.377)%1),c=C[(k*2)%5],e=.5+((k*.27)%1)*.9;B.cyl(.12*e,.2*e,.9*e,5,'#efe8d6',x,g(x,z)-.1,zw+z);B.cyl(.1*e,.6*e,.4*e,7,c,x,g(x,z)+.7*e,zw+z,{layer:k%3?'solid':'glow',mul:k%3?1:1.2})}
  if(t>=10)for(let k=0;k<8;k++){const s=k%2?1:-1,z=lerp(18,-19,k/7),x=s*4.6,y=g(x,z),H=(2.6+(k%3)*.7)*Math.min(1.5,q);B.at(x,y-.3,zw+z,{ry:s*.2,rz:-s*.05},()=>{B.box(1.25,H,.7,B.pick(['#9aa39a','#87918c','#aab3a4']),0,0,0,{jit:.08});B.box(1.05,.35,.6,'#aab3a4',0,H,0);B.ball(.42,'#5f8d4a',.3,H+.25,0,{sq:[1,.4,1],layer:'leaf'});for(let j=0;j<3;j++)B.box(.2,.42,.08,t>=20?'#7ff0ff':'#ffe28a',0,H*(.25+j*.24),.36,{rz:j*.8,layer:'glow',mul:2.2})});B.light(x-s,y+1.4,zw+z+1,t>=20?'#7ff0ff':'#ffd98a',1.2,6)}
  if(t>=20)for(const z of[21,-22]){const R=5.4,y=g(0,z);B.tube(Array.from({length:13},(_,i)=>{const a=i/12*Math.PI;return[Math.cos(a)*R,y-.4+Math.sin(a)*R*1.35,zw+z]}),i=>.62,7,'#e6e2d6',{seg:22,rough:.05});for(let i=1;i<12;i++){const a=i/12*Math.PI;B.box(.5,.5,.2,i%2?'#7ff0ff':'#ffe28a',Math.cos(a)*R,y-.65+Math.sin(a)*R*1.35,zw+z+.62,{rz:a,layer:'glow',mul:2})}B.light(0,y+5,zw+z+1.5,'#7ff0ff',2,10)}}

function harbour(B,Y,t,H){const{h,sh,shore,X}=Y;
  { // foam where the sea meets the sand, and a thinner broken line further out
    const E=[];for(let x=-X+1;x<X;x+=1.15){let z=sh(x)-6;for(let k=0;k<80&&h(x,z)>-.6;k++)z+=.2;const n=noise(x*.42,7)*.55+noise(x*1.1,3)*.35,w=noise(x*.16,11);const y=(z,d)=>Math.max(d,h(x,z)+.05);E.push([V(x,y(z-.5+n*.5,-.5),z-.5+n*.5),V(x,-.5,z+.55+n*.8),V(x,-.49,z+2.5+n),V(x,-.49,z+2.5+n+Math.max(0,w)*.75)])}
    for(let i=0;i<E.length-1;i++)for(const k of[0,2]){const[a,c]=[E[i][k],E[i][k+1]],[b,d]=[E[i+1][k],E[i+1][k+1]];if(c.z-a.z+d.z-b.z<.12)continue;B.tri(a,c,d,'#e6f5f2',{layer:'soft',jit:.02});B.tri(a,d,b,'#e6f5f2',{layer:'soft',jit:.02})}}
  for(let i=0;i<24;i++){const x=B.r(-70,70);if(Math.abs(x-4)<13)continue;B.rock(B.r(.9,2.6),C.rock,x,-.5,sh(x)+B.r(-3,4))}
  const dk=(x,a,b,w)=>{for(let z=a;z<b;z+=.62)B.box(w,.2,.55,B.pick([C.plank,'#94663e','#b98a58']),x,.85,z,{ry:B.r(-.03,.03)});for(let z=a+2;z<b+.1;z+=3.6)for(const q of[-1,1]){B.cyl(.24,.27,4.6,6,C.woodD,x+q*w/2,-2.8,z);if(t>=10)B.lantern(x+q*w/2,1.8,z,1.8)}};
  dk(2.5,shore-4,shore+(t<5?12:18),t<5?3:4.4);if(t<5)ship(B,6.6,-1.35,shore+9,-.5,1.9,1);else ship(B,9.4,-2.6,shore+12.5,-2.85,2,10);if(t>=20){dk(-16,shore-3,shore+14,3.6);ship(B,-22,-2.4,shore+9,2.95,1.7,10)}
  H.forEach(([x,z,r],i)=>Y.w?cot(B,Y.w,x,Math.max(.1,h(x,z)),z,r,1.55,i):house(B,x,Math.max(.1,h(x,z)),z,r,1.55));
  if(t>=15)B.at(41,h(41,shore-4)-.3,shore-4,{s:1.7},()=>{B.cyl(2.2,2.6,1,8,C.stoneD);B.cyl(1,1.6,8,9,'#eee8dc',0,1,0);for(const y of[2.6,5.4])B.cyl(1.36-y*.05,1.46-y*.05,1.1,9,'#b8433a',0,y,0);B.cyl(1.4,1.2,.3,9,C.stoneD,0,9,0);B.cyl(.7,.7,1.2,8,'#ffe28a',0,9.3,0,{layer:'glow',mul:4});B.cone(1.2,1.3,8,'#b8433a',0,10.5,0);B.light(0,10,0,'#ffd98a',4,16)})}

// every land keeps its treasure in its own way: a king's crown over the gold, a dragon's hoard between its claws, a fallen star held by roots
const KEEPS=[(B,t)=>{if(t<10)return;B.at(0,t>=15?6.6:5,0,{s:t>=20?.95:.7,ry:.3},()=>crown(B));B.light(0,6,2,'#ffd34d',3,14)},
  (B,t)=>{const n=t<5?10:t<15?26:44,R=t<5?2.2:3.4,bone=['#efe6d0','#e4d9bf','#f5eedd'];for(let i=0;i<n;i++){const a=i*2.4,r=R*Math.sqrt((i+.5)/n)*1.1;if(Math.sin(a)*r>1.6)continue;B.ball(B.r(.35,.75),i%3?'#ffc93c':'#e2a42c',Math.cos(a)*r,.25+(1-r/R/1.2)*.5,Math.sin(a)*r,{sq:[1.2,.55,1.2],d:1,layer:'metal'})}
    const m=t<10?3:t<20?5:7,H=t<10?4:t<20?6.4:8.4;for(let k=0;k<m;k++){const a=Math.PI*(1.02+.96*k/(m-1)),P=[[4.6,-.4],[5.4,H*.4],[4.2,H*.8],[2,H]].map(([r,y])=>V(Math.cos(a)*r,y,Math.sin(a)*r));for(let j=0;j<3;j++)B.beam(P[j],P[j+1],.42-.1*j,bone[(k+j)%3],{n:5,t2:.32-.12*j})}
    if(t>=5)B.at(0,H*.28,-4.4,{s:t<15?1.9:2.7},()=>skull(B,0,0,0,1));for(const q of[-1,1])B.flame(q*4.4,.6,1.6,t<10?.8:1.4)},
  (B,t)=>{const m=t<10?4:t<20?6:8,H=t<10?4.4:t<20?6.6:8.6,c=['#7a72b0','#6a64a0','#8a82c0'];for(let k=0;k<m;k++){const a=Math.PI*(.98+1.04*k/(m-1)),b=a+.5,P=[[5.6,-.5,a],[4.9,H*.35,a],[3.2,H*.72,b],[1.1,H*.98,b+.5]].map(([r,y,g])=>V(Math.cos(g)*r,y,Math.sin(g)*r));for(let j=0;j<3;j++)B.beam(P[j],P[j+1],.6-.14*j,c[(k+j)%3],{n:6,t2:.46-.14*j});B.ball(.22,k%2?'#8ff0ff':'#ffd0f4',P[2].x,P[2].y+.5,P[2].z,{layer:'glow',mul:2.4,d:0})}
    const y=H*.8,s=t<10?1.1:t<20?1.7:2.3;for(let i=0;i<5;i++){const a=i*1.2566,p=(r,q)=>V(Math.sin(a+q)*r*s,y+Math.cos(a+q)*r*s,0),T=p(1,0),l=p(.42,-.628),r=p(.42,.628);for(const z of[.3*s,-.3*s]){const c=V(0,y,z),o={layer:'glow',mul:1.7,jit:.03};for(const[u,v,k]of[[l,T,'#fff0a8'],[T,r,'#ffd24a']]){B.tri(c,u,v,k,o);B.tri(c,v,u,k,o)}}}B.light(0,y,2,'#ffe9a0',5,20)}];
function treasure(B,Y,t){const{h,cx,cz}=Y;B.at(cx,h(cx,cz),cz,{s:t<5?1.7:t<15?1.5:2},()=>KEEPS[Y.w](B,t));B.at(cx,h(cx,cz),cz,{s:t<5?1.7:t<15?1.5:2},()=>{if(t<5){B.box(3,.3,2.4,C.stoneD,0,0,0);chest(B,0,.3,0,.15,1.4,1);return}
  const big=t>=15,b=big?1.1:0;if(big){B.cyl(5.4,5.9,.7,12,C.stoneD,0,-.2,0);B.cyl(4.7,5.1,.6,12,C.stone,0,.5,0);for(let k=0;k<4;k++)B.box(3.0+k*.2,.28*(k+1),.45,'#cfcabb',0,0,5.6-k*.42)}
  B.at(0,b,0,()=>{B.cyl(4.2,4.6,.4,10,C.stone);const N=Y.w?0:big?10:8;for(let k=0;k<N;k++){const a=k/N*6.283+.31;if(Math.sin(a)>.8)continue;const H=big?5.6:k%3===0?2.6:4.4;B.cyl(.34,.44,H,7,big?'#efe6cc':'#b9babd',Math.cos(a)*3.8,.3,Math.sin(a)*3.8);if(H>3){B.box(1,.3,1,big?C.gold:C.stone,Math.cos(a)*3.8,H+.3,Math.sin(a)*3.8);if(big)B.flame(Math.cos(a)*3.8,H+.6,Math.sin(a)*3.8,.8)}}
    chest(B,0,.4,0,.15,big?2.1:1.8,20);for(let i=0;i<(big?70:36);i++)B.cyl(.17,.17,.06,5,'#ffc93c',B.r(-2.6,2.6),.42+B.r(0,.2),B.r(-1.4,2.8),{layer:'glow',mul:1.1});
    for(const[r,m]of[[2.2,.05],[1.4,.07],[.8,.1]])B.cyl(r,r*.8,big?46:24,10,'#ffd27a',0,1.2,0,{layer:'beam',mul:m*(big?1:.6),jit:0})})})}

const farC=(w,x,z)=>new THREE.Color(FARC[w][0]).lerp(new THREE.Color(FARC[w][1]),clamp(noise(x*.05,z*.05)*.9+.5));
const farTree=(B,w,x,y,z,S)=>{const c=B.pick(FART[w]);if(w===1)S*=.8;for(let k=0;k<2;k++)B.add(new THREE.CylinderGeometry(.001,(1.45-k*.55)*S,(2.9-k*.3)*S,5,1,true).translate(0,1.5*S,0),c,{p:[x,y+k*1.7*S-.3,z],r:[0,B.r(0,6),0],mul:.85+k*.25,layer:'leaf'})};
// everything past the detailed land; the shore brings the sea, the end the country that runs up to the mountains
function far(Y,i,t){const{s,h,sh,X,ZE,ZT,zs,w}=Y,sea1=Y.id==='shore',cut0=i===0,B=new Builder(9);B.lite=B.nh=true;const D=14,ZS=ZT,sea=(x,z,y)=>{if(!sea1)return y;const q=sh(x);y*=1-ss(q-22,q-3,z);return y-ss(q-6,q+9,z)*3.4};
  const top=(x,z)=>{const cx=clamp(x,-X+.5,X-.5),cz=clamp(z,ZE+.5,sea1?1e4:ZT),d=Math.hypot(x-cx,z-cz),y=lerp(h(cx,cz),sea(x,z,farY(x,Y.edge(z))),ss(0,cut0&&Math.abs(cz)<s*Y.hw+3?9:26,d));return lerp(seamY(x),y,ss(0,12,Y.edge(z)))-(d>1?.12:0)};
  const under=(x,z)=>Math.abs(x)<X+27.5&&z>ZE-23.5?.7:0,strip=(x0,x1,z0,z1)=>{const n=Math.max(1,Math.round((x1-x0)/D)),m=Math.max(1,Math.round((z1-z0)/D));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const P=(i,j)=>{const x=lerp(x0,x1,i/n),z=lerp(z0,z1,j/m);return V(x,top(x,z)-under(x,z),z)},a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1);B.tri(a,c,d,farC(w,c.x,c.z-zs),{jit:.05});B.tri(a,d,b,farC(w,b.x,b.z-zs),{jit:.05})}};
  const fine=(x0,x1,z0,z1,N,M)=>{for(let i=0;i<N;i++)for(let j=0;j<M;j++){const P=(i,j)=>{const x=lerp(x0,x1,i/N),z=lerp(z0,z1,j/M);return V(x,top(x,z),z)},a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1),k=cut0&&Math.min(a.y,b.y,c.y,d.y)<-1.5&&Math.abs(a.z)<s*8?'#6c6f7a':farC(w,a.x,a.z-zs);B.tri(a,c,d,k,{jit:.06});B.tri(a,d,b,k,{jit:.06})}};
  const end=Y.T,N0=end?ZE-24:ZE;if(end){strip(-280,280,Math.min(-300,ZE-90),ZE-24);strip(-X-28,X+28,ZE-24,ZE-12);fine(-X-28,X+28,ZE-24,ZE+.6,26,5)}
  for(const q of[-1,1]){const a=q*X-q*.6,b=q*(X+28);fine(Math.min(a,b),Math.max(a,b),end?ZE+.6:ZE,ZS,5,Math.round((ZS-ZE)/3.2));strip(q<0?-280:X+28,q<0?-X-28:280,N0,ZS);strip(q<0?-X-28:X+14,q<0?-X-14:X+28,N0,ZS)}
  for(let j=0,n=0;j<5200&&n<(end?700:sea1?240:420);j++){B.R=rng(j*71+3+i*3e5);const x=B.r(-235,235),z=B.r(end?-250:ZE,sea1?Y.shore-20:ZT);if(Math.abs(x)<X+2&&z>ZE-1||z<ZE&&!end||Math.hypot(x,z+20)>250||cut0&&Math.abs(z)<s*Y.hw+4&&Math.abs(x)<X+26)continue;const y=top(x,z);if(y<-.4)continue;farTree(B,w,x,y,z,B.r(1.8,3));n++}
  if(sea1){const q0=(x,z)=>-.62+noise(x*.3,z*.3)*.1,cw=(x,z)=>new THREE.Color(SEA[w][0]).lerp(new THREE.Color(SEA[w][1]),clamp((z-sh(x)-2)/26));for(let x=-280;x<280;x+=8)for(let j=0;j<22;j++){const zz=(x,j)=>sh(x)-7.5+(j<10?j*3.2:32+(j-10)*20),P=(x,j)=>V(x,q0(x,zz(x,j)),zz(x,j)),a=P(x,j),b=P(x+8,j),c=P(x,j+1),d=P(x+8,j+1);B.tri(a,c,d,cw(c.x,(a.z+d.z)/2),{layer:'water',jit:.01});B.tri(a,d,b,cw(b.x,(a.z+d.z)/2),{layer:'water',jit:.01})}}
  // the valley's own hills, left and right
  if(!end)for(const q of[-1,1])for(let k=0;k<3;k++){B.R=rng(k*53+q*7+Math.abs(ZE|0));mount(B,w,q*B.r(205,265),lerp(ZE,sea1?0:ZT,(k+.5)/3)+B.r(-10,10),B.r(26,58))}
  return B}
// Mountains and clouds beyond the end of the trail
const PEAK=[[['#5f7288','#6b7d92','#556680'],'#f1f4f9'],[['#6b3a34','#7c443a','#54303a'],'#c8683a'],[['#3a4a78','#465a8c','#33406c'],'#a9c4f0']];
function mount(B,w,x,z,H){const[cs,top]=PEAK[w],n=9,m=6,W=H*B.r(.62,.85),sd=B.r(0,99),P=(i,j)=>{const u=j/m,a=i/n*6.283,k=(1-u)*(1+(hash(i%n,j,sd)-.5)*.5)*(1+.22*Math.sin(a*3+sd));return V(x+Math.cos(a)*W*k,-3+H*(u**1.12)*(1+(j<m?(hash(i%n,j,sd+5)-.5)*.12:0)),z+Math.sin(a)*W*k)};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1),K=y=>y>H*(w===1?.72:.52)+hash(i,j,sd)*H*.16-3?top:B.pick(cs);B.tri(a,c,b,K((a.y+b.y+c.y)/3),{jit:.07});if(j<m-1)B.tri(b,c,d,K((d.y+b.y+c.y)/3),{jit:.07})}}
export function backdrop(w=0){const B=new Builder(9);B.lite=B.nh=true;
  for(let i=0;i<40;i++){const a=Math.PI+.12+i/39*(Math.PI-.24),r=B.r(290,370);mount(B,w,Math.cos(a)*r,-40+Math.sin(a)*r,B.r(34,84))}
  if(w===1){ // the volcano, with rivers of fire down its side
    const X=-70,Z=-300,H=128,R=112,P=(a,u)=>V(X+Math.cos(a)*R*(1-u*.84)*(1+.1*Math.sin(a*5)),-4+H*u**1.35,Z+Math.sin(a)*R*(1-u*.84)*(1+.1*Math.sin(a*5))),n=22,m=8;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=P(i/n*6.283,j/m),b=P((i+1)/n*6.283,j/m),c=P(i/n*6.283,(j+1)/m),d=P((i+1)/n*6.283,(j+1)/m),k=B.pick(['#4d2c30','#5c3432','#43282f']);B.tri(a,c,b,k,{jit:.06});B.tri(b,c,d,k,{jit:.06})}
    B.cyl(R*.17,R*.17,1,12,'#ff8a2a',X,H-6.5,Z,{layer:'glow',mul:2.6});for(const a0 of[1.05,1.62,2.1])for(let j=0;j<16;j++){const p=k=>P(a0+.13*Math.sin(k*2.4+a0*5),1-k/19).add(V(Math.cos(a0)*1.6,.9,Math.sin(a0)*1.6)),w=1.6+j*.13;B.beam(p(j),p(j+1),w,j<9?'#ffb03a':'#ff6a20',{n:4,layer:'glow',mul:2.4-j*.08})}
    for(let k=0;k<16;k++){const u=k/15;B.ball(16+u*40,['#6e5a58','#8a746c','#a48c80'][Math.min(2,Math.floor(u*3))],X+u*u*130+B.r(-9,9),H+8+u*92+B.r(-6,6),Z-u*20+B.r(-8,8),{layer:'cloud',d:1,rough:.14,mul:.55+.35*u})}}
  if(w===2){ // more great trees, a long way off
    for(let k=0;k<7;k++){const a=Math.PI+.42+k/6*(Math.PI-.84),r=B.r(235,280),x=Math.cos(a)*r,z=-40+Math.sin(a)*r,H=B.r(62,100);B.beam([x,-4,z],[x+3,H*.7,z],H*.055,'#5a5a92',{n:7,t2:H*.03});for(let q=0;q<6;q++)B.ball(H*B.r(.2,.32),B.pick(['#3a6aa0','#4a58a0','#357f98']),x+B.r(-.3,.3)*H,H*B.r(.62,.95),z+B.r(-.2,.2)*H,{sq:[1.2,.6,1.2],d:1,jit:.08});for(let q=0;q<14;q++)B.ball(.9,'#a8f0ff',x+B.r(-.4,.4)*H,H*B.r(.5,.95),z+H*.3,{layer:'glow',mul:3,d:0})}}
  for(let i=0;i<13;i++){const a=Math.PI+.2+i/12*(Math.PI-.4);cloud(B,Math.cos(a)*260,B.r(42,72)*(w===1?1.5:1),-40+Math.sin(a)*260,B.r(5,9),w===1?'#8a6660':w?'#8e94cc':undefined)}
  return[B]}
