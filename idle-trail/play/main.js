// The adventurers' forest, playable. Two obstacles on one trail: the gorge, then the goblin stronghold, then the treasure.
import * as THREE from 'three';
import {VIEW,V,lerp,clamp,ss} from '../src/kit.js';
import {makeMats,skyDome} from '../src/look.js';
import {pose} from '../src/film.js';
import {layout,build,backdrop} from './land.js';
import {pack,packTier,meshes} from './pack.js';
import {maker,solidGeo,makeHero,makeEagle,makeDragon,gild,STYLE} from './actors.js';
import {trailOf,gear} from './ways.js';
import * as GORGE from './routes.js';
import * as HOLD from './hold.js';
import {goblin} from '../src/chars.js';
import {Show,Fx,H as HU,HB,PACE} from './show.js';
import {makeDecor} from './decor.js';
import {makePost} from './post.js';
import {makeWeather} from './weather.js';
import {sound} from './sound.js';
import * as E from './economy.js';
import * as Goal from './goals.js';import {crown} from '../src/goblin.js';import {hero as figure} from '../src/chars.js';
import WORKER from 'worker:./worker.js';

const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,TEST=/[?#&]test/.test(location.href),BEHIND=GORGE.BEHIND;
const KEY='gorge-crossing-1',fresh=()=>({v:3,epoch:0,gold:45,o:[{tier:1,lv:0,thrill:0},{tier:0,lv:0,thrill:0}],goal:null,wait:[],goals:0,runs:0,rate:0,at:Date.now(),sound:true,music:true,weather:true,quality:'auto',fps:false,boost:false});
const mend=o=>{if(o){if(!['auto','high','medium','low'].includes(o.quality))o.quality='auto';for(const q of Array.isArray(o.o)?o.o:[])if(q?.tier>=25&&q.thrill<8)q.thrill=8;if(!Goal.okGoal(o.goal))o.goal=null;o.wait=(Array.isArray(o.wait)?o.wait:[]).filter(Goal.okGoal).slice(0,2);if(o.goal&&!['tier','thrill','open','chain'].includes(o.goal.k))o.goal.need=Math.min(o.goal.need,Math.max(3,o.goal.have+1))}return o},read=()=>{try{return mend(E.upgradeSave(JSON.parse(localStorage.getItem(KEY)||'null')))}catch(e){return null}},good=E.good;
let S=fresh();

// ---------- picture
// Auto starts at the top and takes small steps down when a phone can't keep up, so the change is hard to see.
const QUAL={high:{dpr:1.5,ms:4,bloom:true,fx:1},fine:{dpr:1.32,ms:4,bloom:true,fx:.9},medium:{dpr:1.16,ms:4,bloom:true,fx:.75},lean:{dpr:1,ms:2,bloom:true,fx:.6},low:{dpr:.9,ms:0,bloom:false,fx:.5}},ORDER=Object.keys(QUAL);
const r=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,depth:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST});
r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;r.info.autoReset=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.4,1300),mats=makeMats({lite:true,fog:'#c4b6c0',fogR:[430,1050],mist:'#c3d6e0',mistP:[-9,.06,.75,0],sky:1,haze:[110,330,.47,0],cloudShade:.34}),U=mats.U;
const SUN=V(.45,.75,.5).normalize(),sun=new THREE.DirectionalLight('#ffc88c',5.2),amb=new THREE.AmbientLight('#9aa4bc',.24);U.sD.value.copy(SUN);
sun.castShadow=true;sun.shadow.mapSize.set(2560,4096);sun.shadow.camera.up.set(0,0,-1);sun.shadow.bias=-.0012;sun.shadow.normalBias=.16;scene.add(sun,sun.target,amb);
const sky=skyDome(U);scene.add(sky);const post=makePost(r),weather=makeWeather({U,sun,amb,scene});
let q='high',W=1,H=1,padB=0,panel=0,panelT=0,resized=true; // panel: how much of the screen's foot the upgrade card covers completely
// Resizing wipes the canvas to black, so it waits until just before a frame is drawn (see draw).
function size(){resized=false;W=innerWidth||W;H=innerHeight||H;const Q=QUAL[q],d=Math.min(devicePixelRatio||1,Q.dpr);r.setPixelRatio(d);r.setSize(W,H,false);post.size(Math.round(W*d),Math.round(H*d),Q.ms,Q.bloom);cam.aspect=W/H;padB=$('low').offsetHeight-54||250;panel=W<=560?Math.max(0,$('card').offsetHeight-24):0;document.documentElement.style.setProperty('--card',$('card').offsetHeight+'px')}
if(window.ResizeObserver)new ResizeObserver(()=>{panel=W<=560?Math.max(0,$('card').offsetHeight-24):0;document.documentElement.style.setProperty('--card',$('card').offsetHeight+'px')}).observe($('card'));
function setQ(n){q=n;for(const o of sites)o.fx.k=QUAL[n].fx;resized=true}

// ---------- land: each piece is built off to the side, the next one ahead of time
let wk=null;const jobs=new Map(),ready=new Map(),spec=new Map();
try{wk=new Worker(URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'})));wk.onmessage=({data:d})=>{if(d.occ)d.l.occ=d.occ;d.l.gobs=d.gobs;jobs.get(d.id)?.(d.l);jobs.delete(d.id)};wk.onerror=()=>{wk=null;for(const[id,f]of jobs)f(here(spec.get(id)));jobs.clear()}}catch(e){wk=null}
const here=a=>a==='far'?pack(backdrop(),{sky:false,chunk:false}):packTier(build(...a),a[0]?-1:1);
const rich=t=>t>=15?15:t>=5?5:1,keyOf=(i,t,k)=>i==='far'?'far':`${i}:${t}:${i?k:1}`; // how rich the treasure looks follows the gorge
const want=(i,t,k=rich(S.o[0].tier))=>{const id=keyOf(i,t,k);if(!ready.has(id)){const a=i==='far'?'far':[i,t,i?k:1];spec.set(id,a);ready.set(id,new Promise(f=>{if(wk){jobs.set(id,f);wk.postMessage({id,a});setTimeout(()=>{if(jobs.delete(id))f(here(a))},3e4)}else setTimeout(()=>f(here(a)),30)}))}return ready.get(id)};
const take=async(i,t,k=rich(S.o[0].tier))=>{const l=await want(i,t,k);ready.delete(keyOf(i,t,k));return l};
// what the player could build next, prepared early; anything else waiting is thrown away
function ahead1(){const[a,b]=S.o,k=rich(a.tier),L=[];if(a.tier<E.MAX_TIER){L.push([0,a.tier+1,1]);if(rich(a.tier+1)!==k)L.push([1,b.tier,rich(a.tier+1)])}if(b.tier?b.tier<E.MAX_TIER:a.tier>=E.OPEN.tier-1)L.push([1,b.tier+1,k]);const keep=new Set(L.map(a=>keyOf(...a)));for(const id of ready.keys())if(!keep.has(id)&&!jobs.has(id))ready.delete(id);L.forEach(a=>want(...a))}

const mk=maker(mats),drop=o=>{o.traverse(m=>{m.geometry?.dispose();if(m.isInstancedMesh)m.dispose()});o.removeFromParent()};
// One obstacle and its stretch of trail. The two stretches meet at z = 0 in the world; each keeps its own coordinates, shifted by oz.
const sites=[GORGE,HOLD].map((def,i)=>{const root=new THREE.Group(),grp=new THREE.Group();root.add(grp);scene.add(root);return{i,def,root,grp,gold:E.SITE[i],fx:new Fx(grp,mats,1),decor:makeDecor(root,mats),Y:null,oz:0,occ:null,paths:{},land:null,P:null,filmAct:null,filmTh:'',gobs:null,line:[],away:[],pass:[],cross:null,cool:0,show:null,idle:null,rate:0,get s(){return S.o[i]}}});
const[A,B]=sites,open=()=>S.o[1].tier>0,siteAt=z=>z>0?A:B;
const ground=(x,z)=>{const o=siteAt(z);return o.Y.h(x,z-o.oz)},floorAt=(x,z)=>{const o=siteAt(z);return o.Y.floor(x,z-o.oz)};
const cellAt=(o,x,y,z)=>{const c=o.occ;if(!c)return 0;const i=Math.floor(x)-c.X0,j=Math.floor(y)-c.Y0,q=Math.floor(z-o.oz)-c.Z0;return i<0||j<0||q<0||i>=c.NX||j>=c.NY||q>=c.NZ?0:c.d[(j*c.NZ+q)*c.NX+i]},solidAt=(x,y,z)=>cellAt(siteAt(z),x,y,z);

// the goblins that stand around the stronghold: they bounce, look at whoever runs past and jump out of the way
const GOB=[{},{armor:true},{w:'staff',hood:1}].map((o,i)=>solidGeo(G=>goblin(G,0,0,0,0,1,{raw:1,...o}),i+40)),gm=new THREE.Matrix4(),gq=new THREE.Quaternion(),gs=V(),gp=V(),gv=V();
function placeGobs(o,list){if(o.gobs)for(const m of o.gobs.mesh){m.dispose();m.removeFromParent()}o.gobs=null;if(!list?.length)return;const mesh=GOB.map((g,k)=>{const n=list.filter(a=>a[16]===k).length;if(!n)return null;const m=new THREE.InstancedMesh(g,mats.actor.solid,n);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.setColorAt(0,new THREE.Color(1,1,1));for(let i=0;i<n;i++)m.setColorAt(i,new THREE.Color(1,1,1));o.root.add(m);return m});
  const c=[0,0,0],all=list.map((a,i)=>{gm.fromArray(a).decompose(gp,gq,gs);return{m:mesh[a[16]],n:c[a[16]]++,p:gp.clone(),ry:Math.atan2(2*(gq.w*gq.y+gq.x*gq.z),1-2*(gq.y*gq.y+gq.z*gq.z)),r0:null,s:gs.x,ph:i*2.4,x:0,z:0,j:0}});for(const g of all)g.r0=g.ry;o.gobs={mesh:mesh.filter(Boolean),all};gobSim(o,0)}
function gobSim(o,dt){const G=o.gobs;if(!G)return;const h=o.cross&&o.cross.a.h.root;if(h)gv.copy(h.position).multiplyScalar(o.Y.s);for(const g of G.all){let want=g.r0,jump=0;if(h){const dx=gv.x-g.p.x,dz=gv.z-g.p.z,d=Math.hypot(dx,dz),s=o.Y.u;if(d<14*s){want=Math.atan2(dx,dz);jump=1-d/(14*s)}if(d<1.6*s&&Math.abs(gv.y-g.p.y)<2*s){const k=(1.6*s-d)/(d+.01);g.x=lerp(g.x,-dx*k,Math.min(1,dt*9));g.z=lerp(g.z,-dz*k,Math.min(1,dt*9))}}
    g.x*=1-dt*.5;g.z*=1-dt*.5;g.ry+=Math.atan2(Math.sin(want-g.ry),Math.cos(want-g.ry))*Math.min(1,dt*6);const y=Math.max(0,Math.sin(uT*(3+jump*8)+g.ph))*(.05+jump*.32)*g.s;gm.compose(gp.set(g.p.x+g.x,g.p.y+y,g.p.z+g.z),gq.setFromAxisAngle(UP,g.ry),gs.setScalar(g.s));g.m.setMatrixAt(g.n,gm)}for(const m of G.mesh)m.instanceMatrix.needsUpdate=true}
const UP=V(0,1,0);

function place(o,t,list){if(o.land)drop(o.land);o.occ=list.occ;o.wf=null;o.paths={};o.land=meshes(list,mats);o.land.traverse(m=>m.updateMatrix());o.root.add(o.land);const Y=o.Y=layout(o.i,t,rich(S.o[0].tier));Y.il=Y.inn.getLength();Y.ol=Y.out.getLength();Y.inn.getLengths(400);Y.out.getLengths(400);o.oz=-Y.zs;o.root.position.z=o.oz;o.grp.scale.setScalar(Y.s);o.root.updateMatrixWorld(true);
  o.decor.place(Y);o.decor.set(Math.max(1,o.s.tier),o.s.lv,E.stepsOf(o.s.tier),true);placeGobs(o,list.gobs);
  if(o.P){drop(o.P.box);o.P=null}const box=new THREE.Group();if(t<25){o.grp.add(box);o.P=o.def.makeProps(t,mk,mats,Y,box,solidGeo);o.P.box=box;if(o.filmAct){drop(o.filmAct.box);o.filmAct=null;o.filmTh=''}}if(A.Y&&B.Y)shadows()}
// one still shadow picture covers both stretches
const sp=V(),sx=V(),sy=V();
function shadows(){const X=Math.max(A.Y.X,B.Y.X)*.92,z0=B.oz+B.Y.ZE+4,z1=A.oz+A.Y.shore+8,c=sun.shadow.camera;sun.target.position.set(0,0,(z0+z1)/2);sun.position.copy(sun.target.position).addScaledVector(SUN,260);sx.set(0,0,-1).cross(SUN).normalize();sy.copy(SUN).cross(sx).normalize();let a=0,b=0;for(const x of[-X,X])for(const z of[z0,z1])for(const y of[-6,34]){sp.set(x,y,z).sub(sun.target.position);a=Math.max(a,Math.abs(sp.dot(sx)));b=Math.max(b,Math.abs(sp.dot(sy)))}Object.assign(c,{left:-a,right:a,top:b,bottom:-b,near:1,far:560});c.updateProjectionMatrix();r.shadowMap.needsUpdate=true}
const keyFor=(o,v,type)=>o.s.thrill+':'+(o.s.tier>=25&&o.s.thrill>=8?0:v)+type;
function bare(o,v,type){const{tier:t,thrill:th}=o.s,Y=o.Y,film=t>=25&&th>=8,clip=film?o.def.filmClip(th,t):o.def.basicClip(t,th,Y,v),s=new Show(clip,Y,type);s.film=film;s.key=keyFor(o,v,type);return s}
function newShow(o,v=Math.floor(Math.random()*3),type=o.cross?.a.h.type||'knight'){const s=bare(o,v,type),{film,clip}=s,{tier:t,thrill:th}=o.s;
  if(film){const k=th>=9&&t>=30?'full':'part';if(o.filmTh!==k||!o.filmAct){if(o.filmAct)drop(o.filmAct.box);const box=new THREE.Group();o.grp.add(box);o.filmAct={box,act:clip.actors({mk,grp:box,ch:s.ch,mats,solo:clip.solo,game:true})};o.filmTh=k}s.act=(q,p,h)=>o.filmAct.act(q,p,h)}else{const f=clip.props(o.P);s.act=(q,p,h)=>f(q,p,h===true)}return s}
const rateOf=(o,s)=>o.gold.perRun(o.s.tier,o.s.thrill,o.s.lv)/(s.dur+E.WAIT),rates=()=>{for(const o of sites){const s=o.show||o.idle;o.rate=o.s.tier&&s?rateOf(o,s):0}S.rate=A.rate+B.rate};
// solid things around an obstacle: its land, and the lamps and statues along the trail
const wall=o=>{const M=new Map();for(const{p,s}of o.decor.spots)for(const a of[-.55,.55])for(const b of[-.55,.55])M.set(Math.floor(p.x+a)*4096+Math.floor(p.z+b),p.y+2.9*s);return(x,y,z)=>solidAt(x,y,z+o.oz)||((M.get(Math.floor(x)*4096+Math.floor(z))??-99)>y?.5:0)},path=(o,s)=>s.path||(s.path=o.paths[s.key]??=s.flow(wall(o),o.Y.s));
// the camera's move for whoever is next in line is worked out while they wait, a couple of thousandths of a second at a time, so a ride never starts with a stutter
function plan(){const t0=performance.now();for(const o of sites){if(!o.s.tier||!o.Y)continue;const a=o.line.find(q=>!(q.drop>0));let c=o.cross?.show;if(c&&(o.paths[c.key]||c.path))c=null;if(!c&&!a)continue;const v=c?0:(o.nv??=Math.floor(Math.random()*3)),key=c?c.key:keyFor(o,v,a.h.type);if(o.paths[key]){o.job=null;continue}
    if(!o.job||o.job.key!==key||o.job.at!==o.paths){const s=c?bare(o,+key.split(':')[1][0],c.type):bare(o,v,a.h.type);o.job={key,at:o.paths,s,g:s.flowing(wall(o),o.Y.s)}}
    while(performance.now()-t0<(ride?1.6:.8))if(o.job.g.next().done){o.paths[key]=o.job.s.path;o.job=null;break}}}

// ---------- adventurers
// what was taken from the goblin king is carried to the treasure and up into the sky
const HAT={dwarf:.4,barb:.42,knight:.44,rider:.44,elf:.42,wizard:.46},trophy=mk(b=>b.at(0,0,0,{s:.17},()=>crown(b))),pennant=mk(b=>b.banner(.05,-.2,-.35,'#c2263a',2.2,{w:1.4}));trophy.visible=pennant.visible=false;
const TYPES=['knight','wizard','barb','elf','dwarf','rider'],pool=[],birds=[],lifts=[];let moving=false,era=0,seq=0,uT=0,chain=0,trail=0,star=null,goldIn=50,goldOne=null;
const hero=(gold=false)=>{const ty=TYPES[seq++%TYPES.length];let h=pool.find(p=>!p.busy&&p.type===ty&&p.gold===gold);if(!h){h=makeHero(ty,mats,scene,gold,mk);pool.push(h)}h.busy=true;h.show(true);scene.add(h.root);return h},
  free=h=>{if(pennant.parent===h.root){trophy.removeFromParent();pennant.removeFromParent();trophy.visible=pennant.visible=false}h.busy=false;gear(h,0,0,0);h.show(false);h.root.removeFromParent()},
  bird=()=>{const g=makeEagle(mk);g.traverse(m=>{m.castShadow=false});g.visible=false;scene.add(g);const b={g,busy:false};birds.push(b);return b},callBird=()=>{const b=birds.find(b=>!b.busy)||bird();b.busy=true;return b},freeBird=b=>{b.busy=false;b.g.visible=false};
const person=(d,ph=0,gold=false)=>({h:hero(gold),d,ph,gold,cheer:0});
function*folk(){for(const o of sites){yield*o.line;if(o.cross)yield o.cross.a;yield*o.away;yield*o.pass}yield*lifts}
const spot=(c,len,d,o)=>{const k=clamp(d/len,0,1);c.getPointAt(k,o);const a=c.getTangentAt(k);return Math.atan2(a.x,a.z)};
const big=o=>1+(o.Y.t>=25?1.1:o.Y.t>=20?.85:o.Y.t>=10?.55:.4)*(1-rideK); // seen from above, heroes are drawn a little larger so they are easy to follow
function put(o,a,c,len,act,dt){a.way=[o,c,len];const R=a.h.root,Y=o.Y,ry=spot(c,len,a.d,R.position),y=Y.floor(R.position.x,R.position.z);R.position.y=Math.max(y,!o.i&&R.position.z>Y.shore-4&&Math.abs(R.position.x-2.5)<2.4?1.02:-1);a.y=a.y===undefined?R.position.y:lerp(a.y,R.position.y,Math.min(1,dt*14));R.position.y=a.y;R.position.z+=o.oz;const s=.74*HB*Y.u*big(o);a.sc=a.sc===undefined?s:lerp(a.sc,s,Math.min(1,dt*2.6));
  if(a.hop!==undefined){const q=(uT-a.hop)/.5;if(q<1){R.position.y+=Math.sin(q*Math.PI)*1.5*Y.u;act='jump'}else a.hop=undefined}a.ry=act==='cheer'?a.d*.7+Math.PI:ry;R.rotation.set(0,a.ry,0);R.scale.setScalar(a.sc);pose(a.h,act,uT,0,{},a.ph,uT)}
const gapOf=o=>2.1*o.Y.u,speedOf=(o,a)=>4*o.Y.u*(o.i&&o.Y.t?1+(o.Y.t>=25?1.15:.55)*(1-ss(38,58,a.d)):1)*(a.cheer>0?1.6:1)*(star===a&&ride?1.35+.45*ss(17,28,o.Y.t)+.45*(1-ss(6,12,o.Y.t)):1);
const walk=(o,a,v,dt)=>{const s=v*dt;a.d+=s;a.ph+=s/o.Y.u*2.6};
function clearAll(){for(const o of sites){o.line.length=o.away.length=o.pass.length=0;o.cross=null;o.nv=undefined;o.cool=0}lifts.length=0;star=goldOne=null;for(const h of pool)free(h);for(const b of birds)freeBird(b)}
function start(){clearAll();for(let i=0;i<3;i++)A.line.push(person(A.Y.il-.5-i*gapOf(A)*1.5,i));if(open())for(let i=0;i<2;i++)B.line.push(person(B.Y.il-.5-i*gapOf(B)*1.5,i))}
const gain=n=>{if(moving)return 0;const v=n*(S.boost?20:1);S.gold+=v;dirty=true;return v};
const mine=o=>ride?!!star&&(o.cross?.a===star):fo===o.i; // is this the obstacle being watched?
// riding along pays half as much again; riding a golden adventurer pays triple
const extra=a=>ride&&star===a&&rideK>.5?(a.gold?3:1.5):1;
function fire(o){return(ev,sh)=>{const[t,k,a,b]=ev;if(raise?.o===o&&raise.t<raise.d*.75&&(k==='fx'||k==='wave'))return;const ridden=rideK>.5&&star&&o.cross?.a===star,loud=ridden?.8:mine(o)?.32:.07,who=o.cross?.a;if(k==='fx')o.fx.add(a,a.at.isVector3?a.at:a.at(a.t));else if(k==='wave')o.fx.wave(a);else if(k==='sfx')sound.play(a,Math.min(1.4,b)*loud);else if(k==='shake'){if(!calm&&mine(o))shake=Math.max(shake,a*(ridden?.5:.14))}else if(k==='flash'){if(!calm&&mine(o))flash={a:a[1]*(ridden?.8:.12),d:a[3]||.35,t:0,c:new THREE.Color(a[2]||'#fff')}}else if(k==='card'){if(ridden)bossCard(a)}
  else if(k==='moment'){const n=b+1,g=gain(o.gold.moment(o.s.tier,Math.min(b,o.gold.moments(o.s.tier,o.s.thrill)-1),o.s.lv)*extra(who)),p=sh.ch.pos(sh.t);if(ridden){if(tale?.a!==who||tale.o!==o)tale={a:who,o,n:0,p:0,k:0,g:0};tale.n++;tale.g+=g;lastM={t:uT,g:g,p:p.clone(),o,used:false};if(early!==null){const d=early;early=null;land(d)}}if(mine(o)){chain=n;if(cardT<=0&&(ridden||banT<=0))call(a,n);sound.play('coin',b);if(n>=6)sound.play('crowd',ridden?.7:.3)}Goal.hit(S,'chain',{n});float('+'+E.fmt(g),o.grp.localToWorld(p.clone().add(V(0,1.5,0))),n);o.fx.add({n:10,kind:'coin',t:0},p.clone().add(V(0,.8,0)))}}}
// Riding along, a tap right on the stunt doubles its gold
// how the crossing you rode went: one star for riding, more for well-timed taps, and a little gold for each extra star
let tale=null,three=0;const starsOf=t=>{const v=t.p+t.k*.5;return 1+(v>=Math.max(1,t.n*.5))+(v>=Math.max(2,t.n*.8))};
function result(o,a){const t=tale;tale=null;if(!t||t.a!==a||t.o!==o||t.n<2)return;const s=starsOf(t),g=t.g+gain(Math.round(t.g*[0,0,.2,.5][s]));banner('','+'+E.fmt(g)+' gold, '+t.p+' of '+t.n+' perfect');for(let i=0;i<3;i++){const e=document.createElement('span');e.className=i<s?'st':'st no';e.style.animationDelay=.15*i+'s';e.textContent='\u2605';$('b1').append(e)}banT=3.2;three=s>2?three+1:0;if(three>2){three=0;if(goldIn>1)goldIn=1}sound.play(s>2?'crowd':'chime',.8)}
let lastM=null,early=null,missT=-9,streak=0; // a tap that lands on nothing spoils the next .7 s, so drumming on the glass earns no perfects
const SHARP=.14,CLOSE=.3; // seconds either side of a stunt for a perfect and for a good tap
// between the obstacles: a little arc of coins hangs over the trail every few seconds, and a well-timed tap jumps for it
let beat=null,beatIn=1;const arcG=mk(B=>{for(let i=0;i<5;i++){const a=(i-2)*.5;B.cyl(.3,.3,.1,10,'#ffd24a',0,1.7+Math.cos(a)*1.1,Math.sin(a)*1.9,{rx:Math.PI/2,ry:0,layer:'glow',mul:1.25});}});arcG.visible=false;scene.add(arcG);
function beatSim(dt){const a=ride&&rideK>.9&&glide.t>=glide.d&&!mist.up&&mist.down<.2?star:null,w=a?.way,go=w&&!siteOf(a)&&!lifts.includes(a)&&!(a.drop>0)&&a.d<w[2]-.2&&a.d!==a.d0;if(a)a.d0=a.d;
  if(!go){if(beat&&!beat.done){beat=null;arcG.visible=false}beatIn=Math.max(beatIn,.7)}
  if(beat){if(!beat.done&&uT>=beat.t){beat.done=true;const o=beat.o,p=o.grp.worldToLocal(a.h.root.getWorldPosition(V()));lastM={t:uT,g:beat.g,p,o,used:false,walk:a};if(early!==null){const d=early;early=null;land(d)}}if(beat.done&&(lastM?.used||uT>beat.t+.4)){if(lastM?.used)a&&(a.hop=uT-.12);arcG.visible=false;beat=null;beatIn=1.3+Math.random()*1.3}return}
  if(!go||(beatIn-=dt)>0)return;const[o,c,len]=w,v=speedOf(o,a)*(o.line.includes(a)?1:1.15),d=a.d+v*1.05;if(d>len-v*.5){beatIn=.5;return}
  beat={t:uT+1.05,o,done:false,g:Math.round(o.gold.moment(Math.max(1,o.s.tier||A.s.tier),0,o.s.lv)*.4)};const ry=spot(c,len,d,wp);arcG.position.set(wp.x,o.Y.floor(wp.x,wp.z),wp.z+o.oz);arcG.rotation.y=ry;arcG.scale.setScalar(o.Y.u*.62);arcG.visible=true}
const nextIn=()=>{if(beat&&!beat.done)return beat.t-uT;const c=ride&&rideK>.9&&star&&siteOf(star)?.cross?.show,e=c&&c.ev.slice(c.i).find(e=>e[1]==='moment');if(!e||e[0]-c.t>1.2)return 9;let s=0;for(let t=c.t;t<e[0];t+=.03)s+=Math.min(.03,e[0]-t)/(PACE*c.rate(t));return s} /* real seconds, slow motion included, so the ring never jumps */;
function land(d){if(d<=SHARP)return perfect();const m=lastM;if(!m||m.used)return;m.used=true;const g=gain(Math.round(m.g*.35));if(tale){tale.k++;tale.g+=g}float('Good',m.o.grp.localToWorld(m.p.clone().add(V(0,2.3,0))),8);sound.play('coin',6)}
function perfect(){const m=lastM;if(!m||m.used)return false;m.used=true;streak++;const w=gain(Math.round(m.g*Math.min(2,.8+.2*streak)));if(tale){tale.p++;tale.g+=w}const P=m.o.grp.localToWorld(m.p.clone().add(V(0,2.3,0)));float(streak>1?'Perfect x'+streak+'!':'Perfect!',P,20);sound.play('chime',.9);m.o.fx.add({n:26,kind:'gold',t:0,pw:1.1,sz:1.1},m.p.clone().add(V(0,.7,0)));m.o.fx.wave({at:m.p.clone().add(V(0,.5,0)),s:3.4,c:'#ffe28a',up:1});Goal.hit(S,'perfect');return true}
function rideTap(){if(star?.gold&&!star.caught)return catchGold(star);const clean=uT-missT>.7,n=nextIn();if(!clean){missT=uT;return}if(early!==null)return;if(lastM&&uT-lastM.t<=CLOSE&&!lastM.used)return land(uT-lastM.t);if(n<=CLOSE){early=n;return}if(n<.9&&cardT<=0){missT=uT;streak=0;early=null;star.h.root.getWorldPosition(wp);float('Early',wp.clone().add(V(0,2*siteOf(star).Y.u,0)),4);sound.play('tap');return}if(star)cheer(star)}
// the ring that closes in on the hero as a stunt comes up
function ringUi(){const el=$('ring'),c=ride&&rideK>.9&&star&&siteOf(star)?.cross?.show;let k=(c||beat)&&cardT<=0&&mist.down<=.35?nextIn()/.9:-1;const on=k>=0&&k<1;if(on){star.h.root.getWorldPosition(pv);pv.y+=.5*siteAt(pv.z).Y.s*.6;pv.project(cam);el.style.transform=`translate(${((pv.x*.5+.5)*W).toFixed(1)}px,${((-pv.y*.5+.5)*H).toFixed(1)}px) scale(${(.8+1.7*k).toFixed(3)})`;el.style.opacity=pv.z>1?0:Math.min(1,(1-k)*3).toFixed(2)}set(el,'hid',!on);set($('ring2'),'hid',!on);if(on){$('ring2').style.transform=el.style.transform.replace(/scale.*/,'scale(.8)');$('ring2').style.opacity=el.style.opacity}if(lastM&&!lastM.used&&uT-lastM.t>.35&&streak){streak=0}}
const siteOf=a=>sites.find(o=>o.cross?.a===a);
const sg=V(),wp=V();
// An eagle carries someone off. wait: seconds spent cheering first.
const lift=(o,a,wait,look=null)=>{a.up=-wait;a.o=o;a.p0=a.h.root.position.clone();a.b=null;a.face=look;lifts.push(a)};
// how long until the followed hero needs this obstacle to be free
const starBusy=o=>{if(!ride||!star)return 1e9;if(!open())return A.away.includes(star)||B.pass.includes(star)||B.line.includes(star)||B.away.includes(star)||lifts.some(l=>l===star||l.a===star)?0:1e9;const left=q=>{const c=q.cross?.a===star&&q.cross.show;return c?(c.ch.T-c.t)*(c.dur/c.ch.T):null},a=left(A),b=left(B);if(o===B)return a!==null?a+4:A.away.includes(star)?0:B.line.includes(star)?-1:1e9;return b!==null?b+4:B.away.includes(star)?0:lifts.includes(star)?0:1e9};
function simSite(o,dt){const G=gapOf(o),Y=o.Y,N=o.i?3:o.s.tier<5?3:4,L=o.line;
  L.forEach((a,i)=>{const goal=Y.il-(i+(o.cross&&o.cross.show.t<.8?.7:0))*G,b=i?Math.min(goal,L[i-1].d-G):goal;if(a.drop>0)return dropIn(o,a,dt);const go=b-a.d>.06;if(go){const s=Math.min(b-a.d,speedOf(o,a)*dt);a.d+=s;a.ph+=s/Y.u*2.6}put(o,a,Y.inn,Y.il,go?'run':a.cheer>0?'cheer':'idle',dt);if(!go&&a.cheer>0)a.h.root.rotation.y=spot(Y.inn,Y.il,a.d,wp)});
  if(!o.i){if(L.length<N&&(!L.length||L.at(-1).d>G*1.6)){goldIn-=0;const g=goldIn<=0&&!goldOne;const a=person(0,0,g);if(g){goldOne=a;goldIn=65+Math.random()*30}L.push(a)}}
  // an eagle brings extra adventurers when the trail from the gorge is not enough
  else if(o.s.tier&&L.length+A.away.length<2&&starBusy(o)>6){const d=Math.min(Y.il*.45,L.length?L.at(-1).d-G:1e9);if(d>=0){const a=person(d);a.drop=2.4;a.b=callBird();L.push(a);dropIn(o,a,0)}}
  // one at a time
  o.cool-=dt;const next=L[0],gliding=rideK>.9&&star===next&&glide.t<glide.d*.72,held=star!==next&&starBusy(o)<(o.show||o.idle||{dur:9}).dur+1;
  if(o.s.tier&&!o.cross&&!moving&&o.cool<=0&&!gliding&&!held&&next&&!(next.drop>0)&&next.d>=Y.il-.08){L.shift();o.show=newShow(o,o.nv,next.h.type);o.nv=undefined;o.cross={a:next,show:o.show,sparks:null};rates();if(mine(o)||star===next)chain=0;o.grp.add(next.h.root);next.y=undefined}
  if(o.cross){const c=o.cross.show,a=o.cross.a,h=a.h,on=c.step(dt*(a.cheer>0?1.4:1),fire(o));c.hero(h,uT);h.root.scale.multiplyScalar(big(o));const p=h.root.position,seg=c.ch.at(c.t);STYLE[h.type].flair(o.fx,h,seg,c,o.cross);{const w=c.way(c.t);if(w.e>.05&&w.k<1&&(seg.a==='way'||seg.a==='charge'))trailOf(h.type,o.fx,p,w.k,o.cross.w??={},dt);else o.cross.w=null}
    if((o.trail=(o.trail||0)-dt)<0&&!['idle','freeze'].includes(seg.a)){o.trail=.045;o.fx.add({n:1,kind:a.gold?'gold':STYLE[h.type].trail,t:0,pw:a.gold?.12:STYLE[h.type].pw,sz:rideK>.5?(a.gold?.4:STYLE[h.type].sz):2.4*(a.gold?.55:STYLE[h.type].sz)},p.clone().add(V(0,.7,0)))}
    c.act(c.t,p,h);if(!on)finish(o,c,a,p)}
  // past the obstacle: the seam or the treasure
  for(let i=o.away.length-1;i>=0;i--){const a=o.away[i];walk(o,a,speedOf(o,a)*1.15,dt);put(o,a,Y.out,Y.ol,'run',dt);if(a.d<Y.ol)continue;o.away.splice(i,1);if(!o.i)seam(a);else chest(a)}
  for(let i=o.pass.length-1;i>=0;i--){const a=o.pass[i];walk(o,a,speedOf(o,a)*1.15,dt);put(o,a,Y.inn,Y.il,'run',dt);if(a.d>=Y.il){o.pass.splice(i,1);a.d=0;o.away.push(a)}}
  gobSim(o,dt)}
function finish(o,c,a,p){if(o.i&&c.clip.full&&B.s.tier>=30){a.h.head.add(trophy);trophy.position.set(0,HAT[a.h.type]??.44,-.02);a.h.root.add(pennant);trophy.visible=pennant.visible=true}S.runs++;const g=gain((o.gold.cross(o.s.tier,o.s.lv)+(!o.i&&open()?o.gold.chestGold(o.s.tier,o.s.lv):0))*extra(a));float('+'+E.fmt(g),o.grp.localToWorld(p.clone().add(V(0,1.5,0))),0);Goal.hit(S,'do',{i:o.i});if(ride&&star===a){Goal.hit(S,'ride');if(twice){S.gold+=twice;tale=null;banner('Doubled!','+'+E.fmt(twice)+' gold');sound.play('chest',.9);twice=0}else result(o,a)}o.cool=E.WAIT;a.d=0;a.ph=c.ph;a.y=undefined;scene.add(a.h.root);o.cross=null;gear(a.h,0,0,0);o.idle=c;o.away.push(a);c.act(0,c.ch.pos(0),a.h);if(!c.film)c.act(0,p,true);a.sc=undefined;put(o,a,o.Y.out,o.Y.ol,'run',0);}
function seam(a){a.d=0;if(!open()){B.pass.push(a);return}
  if(star===a&&ride){for(const q of B.line){if(q.b&&q.drop>0)freeBird(q.b);q.drop=0;lift(B,q,.2)}B.line.length=0;B.line.push(a);return}
  if(B.line.length<3&&starBusy(B)>1e8)B.line.push(a);else lift(A,a,.7)}
function chest(a){const Y=B.Y,o=open()?B:A,g=gain(o.gold.chestGold(o.s.tier,o.s.lv)*(open()?extra(a):1));Goal.hit(S,'chest');sg.set(Y.cx,Y.h(Y.cx,Y.cz)+2*Y.u,Y.cz);B.fx.add({n:46,kind:'coin',t:0,pw:1.2,sz:1.2},sg.clone().divideScalar(Y.s));float('+'+E.fmt(g),sg.clone().add(V(0,3,B.oz)),20);sound.play('chest',star===a&&ride?.8:fo===1||!open()?.5:.15);if(star===a&&ride)sound.play('crowd',.8);a.y=undefined;put(B,a,Y.out,Y.ol,'cheer',0);lift(B,a,1)}
function liftSim(dt){for(let i=lifts.length-1;i>=0;i--){const a=lifts[i],R=a.h.root,s=a.o.Y.u*1.25;a.up+=dt;if(a.up<0){R.position.copy(a.p0);R.rotation.set(0,a.up*-3+(a.ry||0),0);pose(a.h,'cheer',uT,0,{},a.ph,uT)}if(a.up>-1&&!a.b)a.b=callBird();if(!a.b)continue;
    const k=a.up/2.6,b=a.b.g,e=Math.max(0,k);b.visible=true;sg.copy(a.p0);if(k<0){const w=-k*2.6;sg.add(V(w*11*s,(2.0+w*w*5)*s,-w*6*s))}else sg.add(V(-(e*e)*34,(2.0*s+e*e*46),-e*e*52));b.position.copy(sg);b.rotation.set(k<0?.25:-.25,k<0?Math.atan2(-11,6):Math.atan2(-34,-52),0);b.scale.setScalar(1.05*s);b.flap(uT*8.5+i,k>1.6?.5:1);
    if(k>=0){R.position.set(b.position.x,b.position.y-1.95*s,b.position.z);R.rotation.set(0,b.rotation.y,0);pose(a.h,'hang',uT,0,{},a.ph,uT)}if(star===a){if(!ride)star=null;else{mist.up=ss(.66,.8,k);if(k>.8){star=null;mist.up=0;mist.down=1}}}if(k>=1){freeBird(a.b);free(a.h);if(goldOne===a)goldOne=null;lifts.splice(i,1)}}}
function dropIn(o,a,dt){a.drop-=dt;const s=o.Y.u*1.25,R=a.h.root,b=a.b?.g,k=clamp(1-a.drop/2.4);put(o,a,o.Y.inn,o.Y.il,'idle',0);const p=wp.copy(R.position),f=clamp((k-.8)/.2);
  if(b){const u=k/.8,e=u<1?1-u:(u-1)*2.4;b.visible=true;b.position.copy(p).add(V((u<1?30:-26)*e*e*1.2,2*s+3+(u<1?34:44)*e*e,(u<1?26:-30)*e*e*1.2));b.rotation.set(.12,Math.atan2(-30,-26),0);b.scale.setScalar(1.05*s);b.flap(uT*8.5,1);if(k<.8){R.position.copy(b.position);R.position.y-=1.95*s;R.rotation.set(0,b.rotation.y,0);pose(a.h,'hang',uT,0,{},a.ph,uT)}else{R.position.y=p.y+(3+.05*s)*(1-f*f);pose(a.h,'jump',uT,f,{},a.ph,uT)}}
  if(a.drop<=0){if(a.b)a.leave=a.b;a.b=null;o.fx.add({n:12,kind:'dust',t:0},V(p.x,p.y+.2,p.z-o.oz).divideScalar(o.Y.s));if(a.leave){flyOff.push({b:a.leave,t:0,p:b.position.clone(),s});a.leave=null}}}
const flyOff=[];function flySim(dt){for(let i=flyOff.length-1;i>=0;i--){const f=flyOff[i];f.t+=dt;const e=f.t/1.8,g=f.b.g;g.visible=true;g.position.copy(f.p).add(V(-26*e-14*e*e,16*e+26*e*e,-30*e-10*e*e));g.rotation.set(-.2,Math.atan2(-30,-26),0);g.flap(uT*8.5,1);if(e>=1){freeBird(f.b);flyOff.splice(i,1)}}}
function sim(dt){uT+=dt;U.tm.value=uT;HOLD.setClock(uT);goldIn-=dt;for(const a of folk())if(a.cheer>0)a.cheer-=dt;
  for(const o of sites)simSite(o,dt);liftSim(dt);flySim(dt);
  // soft shadows under feet
  for(const h of pool){if(!h.busy)continue;h.root.updateMatrixWorld(true);const p=sg.setFromMatrixPosition(h.root.matrixWorld);let g=floorAt(p.x,p.z);const o=sites.find(o=>o.cross&&o.cross.a.h===h);if(o){const d=h.root.position,c=o.cross.show;g=c.ch.at(c.t).free?-99:Math.max(g,d.y*o.Y.s-.02*o.Y.s)}else g=Math.max(g,Math.min(p.y,1.1));const hgt=p.y-g;h.blob.visible=hgt<6&&p.y>-3;if(h.blob.visible){h.blob.position.set(p.x,g+.06,p.z);h.blob.scale.setScalar(0.66*(1+.4*(1-rideK))*siteAt(p.z).Y.u*(h.type==='rider'?1.35:1)*(1-hgt/9))}}
  for(const o of sites){if(o.decor.update(dt)){r.shadowMap.needsUpdate=true;o.wf=null}lv.copy(lc);o.grp.worldToLocal(lv);o.fx.update(dt,lv)}
  if(goldOne&&!goldOne.caught&&Math.random()<dt*7){const p=goldOne.h.root.getWorldPosition(wp),o=siteAt(p.z);o.grp.worldToLocal(p);o.fx.add({n:1,kind:'gold',t:0,pw:.25,sz:.8},p.clone().add(V(Math.random()-.5,1.2,Math.random()-.5)))}}

// ---------- the build: pieces drop into place while the camera swings round
let raise=null;function rise(o,d,look){raise={o,t:0,d,look};U.bS.value=o.i?-1:1;U.bT.value=0}
function riseSim(dt){if(!raise)return;raise.t+=dt;const u=raise.t/raise.d;U.bT.value=u<1?u:9;if(!calm&&u<1&&Math.random()<dt*13){const Y=raise.o.Y,a=Math.random()*6.283,m=Y.L*.8;raise.o.fx.add({n:3,kind:'dust',t:0,pw:1.1,sz:1.5},V(Math.cos(a)*(raise.o.i?m:3),.5+u*3,Math.sin(a)*m));if(Math.random()<.35){sound.play('knock',mine(raise.o)||fo===raise.o.i?.8:.1)}}if(u>=1){U.bS.value=0;raise=null}}
const swing={t:9,d:1,k:0,s:1};

// ---------- camera
const view={yaw:.42,pit:.72,zoom:1,x:0,z:0,tx:0,tz:0,tzoom:1,ty:.42},lc=V(),lv=V(),cp=V(),cl=V(),rp=V(),rl=V(),lastR={P:V(0,10,40),L:V()};let ride=false,rideK=0,shake=0,flash=null,fo=0;
const chestZ=()=>B.oz+B.Y.cz,shoreZ=()=>A.oz+A.Y.shore,wide=()=>Math.max(1,.62/(W/H)*.78),mul=(t,i)=>i?t>=30?2.5:t>=25?2.35:t>=20?1.95:t>=15?1.9:t>=10?1.85:t>=5?1.7:1.45:t>=30?2.4:t>=25?2.25:t>=20?1.85:t>=15?1.65:t>=10?1.55:t>=5?1.5:1.4;
const homeZ=i=>i?B.oz+(B.Y.zf+B.Y.cz)/2*.3:open()?A.oz+(A.Y.shore+A.Y.zs)/2*.3+4:A.oz+(A.Y.shore+chestZ()-A.oz)/2*.3+4;
const distOf=i=>(i?mul(Math.max(1,B.Y.t),1)*((B.Y.zf-B.Y.cz)+12):mul(A.Y.t)*(open()?A.Y.shore-A.Y.zs+10:shoreZ()-chestZ()))*wide();
// Seen from above, the camera steps back while the goblin king is on his feet
let kingK=0;const kingUp=dt=>{const c=B.cross?.show,up=c?.clip.full&&B.s.tier>=30&&c.t>c.ch.byId('climb').t0&&c.t<c.ch.byId('glide').t0+.6;return ss(0,1,kingK=clamp(kingK+(up?1:-1)*dt/1.1))};
const baseDist=()=>open()?lerp(distOf(0),distOf(1),ss(14,-14,view.z)):distOf(0);
let honK=0; // step back a little once there is something above the towers
let turn=0; // from tier 25 the gorge is seen more from the side: that shows the drop, and who is holding the bridge
const lookAt=(i,now)=>{view.tx=0;view.tz=homeZ(i);if(now)Object.assign(view,{x:0,z:view.tz,zoom:1,tzoom:1,yaw:.42,ty:.42})},keep=()=>{view.tx=clamp(view.tx,-A.Y.X*.45,A.Y.X*.45);view.tz=clamp(view.tz,chestZ()*.95,shoreZ()*.9)};
const glide={src:null,show:null,raw:false,c:1,cP:V(),cL:V(),rP:V(),rL:V(),P:V(),L:V(),f:0,t:1,d:1,arc:null,near:1},arcs=[];for(const y of[12,18,26,38,54])for(const x of[0,5,-5,10,-10])arcs.push(V(x,y,0));
// the way back to the next adventurer: the lowest swing that misses the obstacle, its towers and the trees
function arc(P,Q){let best=null,m=1e9;const p=V(),s=siteAt(Q.z).Y.u*1.3,n0=Math.max(48,P.distanceTo(Q)/1.5|0);arcs.forEach((a,n)=>{let c=n*.12+Math.abs(a.x)*.05;const v=a.clone().multiplyScalar(s);for(let i=1;i<n0;i++){const u=i/n0,w=u*u*u*(u*(6*u-15)+10);p.lerpVectors(P,Q,w).addScaledVector(v,Math.sin(u*Math.PI)**2);for(const[x,y,z,w]of[[0,0,0,2],[1.5,0,0,.7],[-1.5,0,0,.7],[0,-1.5,0,.7],[4,0,0,.4],[-4,0,0,.4],[4,0,-4,.4],[-4,0,-4,.4],[0,0,-5,.6],[0,-4,0,.7],[0,-7,0,.5]])if(solidAt(p.x+x,p.y+y,p.z+z))c+=w}if(c<m){m=c;best=v}});return best}
const pickStar=()=>{const o=open()&&fo===1&&!glide.src?B:A,L=o.line.find(a=>!(a.drop>0));return o.cross&&(!glide.src||o.cross.show.t<1)?o.cross.a:L||o.cross?.a||null};
const ap=V(),cq=V(),mist={up:0,down:0},aside=z=>B.Y.t<10?1:.12+.88*ss(19,40,Math.abs(z-B.oz-B.Y.zw));
const TC=[];for(const x of[1,.35,-.5,-1.1])for(const l of[0,1.5,3.2])for(const q of[1,.74,.5])TC.push([x,l,q,(1-q)*1.5+Math.abs(x-1)*.45+l*.3]);
const tw=(x,y,z)=>{const o=siteAt(z);return(o.wf??=wall(o))(x,y,z-o.oz)},tcam={x:1,l:0,q:1,to:TC[0],n:0},tp=V(),tq=V();
const trailAt=(o,p,s,c)=>o.set(p.x+BEHIND[0]*s*c.q*c.x*aside(p.z),p.y+(BEHIND[1]*(.45+.55*c.q)*(.7+.3*aside(p.z))+.1+c.l)*s,p.z+BEHIND[2]*s*c.q);
function trailPick(p,s,ry,v,snap){let m=1e9,best=TC[0];const c={};for(const t of TC){let k=t[3]+(t===tcam.to?-.5:0);if(k>m)continue;[c.x,c.l,c.q]=t;for(const f of[0,.45,.9]){tq.set(p.x+Math.sin(ry)*v*f,p.y+.8*s,p.z+Math.cos(ry)*v*f);trailAt(tp,ap.copy(tq).setY(p.y),s,c);const d=tp.distanceTo(tq),n=Math.ceil(d/.7);tp.sub(tq).divideScalar(n);let h=0;for(let i=2;i<=n+1;i++){if(tw(tq.x+tp.x*i,tq.y+tp.y*i,tq.z+tp.z*i))h++}if(h)k+=(f?1.6:2.4)+h*.3;const X=tq.x+tp.x*n,Y=tq.y+tp.y*n,Z=tq.z+tp.z*n;for(const[a,b]of[[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]])if(tw(X+a,Y,Z+b))k+=.8}if(k<m){m=k;best=t}}tcam.to=best;if(snap){[tcam.x,tcam.l,tcam.q]=best}}
function camera(dt){panelT=ride?0:panelT+dt;const e=1-Math.exp(-dt*(view.slow>0?3:9));view.slow=Math.max(0,(view.slow||0)-dt);keep();view.x=lerp(view.x,view.tx,e);view.z=lerp(view.z,view.tz,e);view.zoom=lerp(view.zoom,view.tzoom,e);view.yaw=lerp(view.yaw,view.ty,e);if(!ride)fo=view.tz<(open()?0:homeZ(1)+4)?1:0;
  swing.t+=dt;const su=clamp(swing.t/swing.d),sw=calm?0:Math.sin(su*Math.PI)*(1-su*.35)*swing.k,wB=open()?ss(14,-14,view.z):0,yaw=view.yaw+(turn=lerp(turn,.42*ss(24,25,A.Y.t),1-Math.exp(-dt*2.2)))*(1-wB)+sw*1.15*swing.s,pit=view.pit-lerp(.12*ss(20,26,A.Y.t),.14*ss(20,26,B.Y.t),wB)-sw*.3,tl=lerp(A.Y.t,B.Y.t,wB),D=baseDist()*view.zoom*(1-.3*sw)*(1+.24*kingUp(dt)*wB)*(1+(honK=lerp(honK,sites[wB>.5?1:0].hon?.17:0,1-Math.exp(-dt*2)))*(1-sw));cl.set(view.x,lerp(A.Y.t>=25?13:A.Y.t>=20?7:2,B.Y.t>=28?29:B.Y.t>=25?26:B.Y.t>=24?13:B.Y.t>=20?8:2,wB),view.z);{const m=turn/.42*(1-wB)*(1-sw)*24;cl.x-=Math.cos(yaw)*m;cl.z+=Math.sin(yaw)*m} // and far enough over that the landing, where golden adventurers arrive, stays in the picture
  if(sw>0)cl.lerp(wp.set(0,tl>=20?5:2,sites[wB>.5?1:0].oz),sw*.6);cp.set(Math.sin(yaw)*Math.cos(pit)*D,Math.sin(pit)*D,Math.cos(yaw)*Math.cos(pit)*D).add(cl);let fov=34;
  if(ride&&(!star||!star.h.busy))star=pickStar();const so=star&&sites.find(o=>o.cross?.a===star),show=so&&so.cross.show,zone=show&&show.ch.at(show.t).zone;if(ride&&star)fo=so?so.i:open()&&star.h.root.getWorldPosition(wp).z<0?1:0;
  if(zone&&rideK!==+ride){rideK=+ride;glide.src=null;lastR.on=false;flash={a:1,d:.45,t:0,c:new THREE.Color('#1a0a12')}}else rideK=clamp(rideK+(ride?1:-1)*dt*(calm?99:1.6));const k=ss(0,1,rideK);let mn='day',mw=0;
  if(k>0){if(star){let f=54;
      if(show){path(so,show);f=show.camera(rp,rl).fov;so.grp.localToWorld(rp);so.grp.localToWorld(rl);if(!zone)rp.y=Math.max(rp.y,ground(rp.x,rp.z)+1.1);if(show.clip.mood)[mn,mw]=show.clip.mood(show.t)}
      else{const up=star.up>0?ss(0,.9,star.up/2.6):0,p=up?cq.copy(star.h.root.position).sub(star.p0).multiplyScalar(up*.72).add(star.p0):star.h.root.position,s=(star.sc||A.Y.u*.74)/.74/(1+(big(siteAt(p.z))-1));rl.set(p.x,p.y+.6*s,p.z);if(up)rl.lerp(cq.copy(star.h.root.position).add(V(0,1.2*s,0)),Math.min(1,up*3));{const new1=glide.src!==star||glide.show!=='trail';if(star.up>0)tcam.to=TC[0];else if(new1||(tcam.n-=dt)<=0){tcam.n=.12;trailPick(p,s,star.ry||0,star.way&&star.d!==star.d1?speedOf(star.way[0],star):0,new1);star.d1=star.d}const e=1-Math.exp(-dt*3.4);tcam.x+=(tcam.to[0]-tcam.x)*e;tcam.l+=(tcam.to[1]-tcam.l)*e;tcam.q+=(tcam.to[2]-tcam.q)*e;trailAt(rp,p,s,tcam)}rp.y=Math.max(rp.y,ground(rp.x,rp.z)+1.1)}
      // same hero, new kind of shot (trail to route, or back): ease from one into the other
      const mode=show||'trail';if(glide.show!==mode){if(glide.src===star&&glide.raw){glide.cP.copy(glide.rP).sub(rp);glide.cL.copy(glide.rL).sub(rl);glide.c=0}glide.show=mode}
      if(glide.c<1){glide.c=Math.min(1,glide.c+dt/1.1);const w=1-ss(0,1,glide.c);rp.addScaledVector(glide.cP,w);rl.addScaledVector(glide.cL,w)}glide.rP.copy(rp);glide.rL.copy(rl);glide.raw=true;
      // Someone new to follow, or the scene changed under us: glide over instead of cutting.
      if(star!==glide.src){glide.src=star;glide.c=1;if(mist.down===1){lastR.on=true;lastR.P.copy(rp).add(V(6,30,16));lastR.L.copy(rl);lastR.f=f+8;mist.down=.999}if(lastR.on){glide.P.copy(lastR.P).sub(rp);glide.L.copy(lastR.L).sub(rl);glide.f=lastR.f-f;const d=glide.P.length();glide.t=0;glide.d=clamp(.9+d/46,.9,d>190?5.4:d>90?4.2:2.5);glide.arc=d>14&&!mist.down?arc(lastR.P,rp):null}else glide.t=glide.d=1}
      if(glide.t<glide.d){glide.t+=dt;const u=clamp(glide.t/glide.d),w=1-u*u*u*(u*(6*u-15)+10);rp.addScaledVector(glide.P,w);const lu=clamp(u*1.5);rl.addScaledVector(glide.L,1-lu*lu*(3-2*lu));f+=glide.f*w;if(glide.arc){const a=Math.sin(u*Math.PI)**2;rp.addScaledVector(glide.arc,a);rl.y+=a*Math.min(7,glide.arc.y*.22)}rp.y=Math.max(rp.y,ground(rp.x,rp.z)+1.1)}
      lastR.P.copy(rp);lastR.L.copy(rl);lastR.f=f;lastR.on=true}
    cp.lerp(lastR.P,k);cl.lerp(lastR.L,k);fov=lerp(fov,Math.min(96,(lastR.f||54)*(W/H<.7?1.0:.8)),k)}else{lastR.on=false;glide.src=null;glide.show=null;if(!ride)star=null}
  U.fogR.value.set(lerp(Math.max(430,D*1.9),430,k),lerp(Math.max(1050,D*1.9+620),1050,k));U.haze.value.x=lerp(D*1.65,45,k);U.haze.value.y=lerp(820,330,k);U.haze.value.z=lerp(.47-.27*ss(12,26,Math.max(A.s.tier,B.s.tier)),.47,k); // late tiers fill the distance, so less of it is veiled
  
  shake*=Math.exp(-dt*5);if(shake>.01){const a=shake*.35*(k>.5?1:D*.012);cp.x+=Math.sin(uT*61)*a;cp.y+=Math.sin(uT*73+1)*a}
  VIEW.k=k;weather.update(S.weather?dt:0,{camPos:cp,look:cl,ride:mn,rideW:mw*k,calm,near:k>.5,target:()=>{const o=sites[open()&&Math.random()<.65?1:0];return V((Math.random()-.5)*12,(o.i?10:5)*Math.max(2,o.Y.s)*.8,o.oz-6)},thunder:()=>setTimeout(()=>sound.play('thunder',.8),250+Math.random()*500)});if(!S.weather&&weather.clock!==20){weather.clock=20;weather.force=0}
  cam.position.copy(cp);cam.fov=fov;cam.up.set(0,1,0);cam.lookAt(cl);const off=(padB-60)/2*(1-k)+(ride?30:0)*k;cam.setViewOffset(W,H,0,off,W,H);cam.updateMatrixWorld();lc.copy(cp);sky.position.copy(cp)}
function draw(){{const m=Math.max(mist.up,mist.down>0?ss(0,.8,mist.down):0),n=weather.night;post.F.mi.value.set(lerp(.95,.42,n),lerp(.96,.47,n),lerp(.99,.66,n),m)}post.F.fl.value.w=0;if(flash){const e=flash.t/flash.d;if(e>=1)flash=null;else post.F.fl.value.set(flash.c.r,flash.c.g,flash.c.b,flash.a*(1-e)**1.6)}
  const d=r.getPixelRatio(),hide=panelT>.5?panel:0;post.cut(Math.floor(hide*d));r.setScissorTest(hide>0);if(hide)r.setScissor(0,Math.floor(hide*d)/d,W,H);
  r.info.reset();r.setRenderTarget(post.target);r.setClearColor(0,1);r.clear();r.render(scene,cam);post.run()}

// ---------- words and buttons
const floats=[],pv=V();
function float(txt,p,size){if(document.hidden)return;let f=floats.find(o=>!o.on);if(!f){if(floats.length>10)return;const el=document.createElement('div');el.className='fl';$('fx').append(el);floats.push(f={el})}Object.assign(f,{on:true,p,t:0});f.el.textContent=txt;f.el.style.fontSize=(size>=20?26:17+Math.min(10,size*1.1))+'px';f.el.style.display='block'}
function floaty(dt){for(const f of floats){if(!f.on)continue;f.t+=dt;if(f.t>1.3){f.on=false;f.el.style.display='none';continue}pv.copy(f.p).project(cam);const x=clamp((pv.x*.5+.5)*W,40,W-40),y=clamp((-pv.y*.5+.5)*H,150,H-padB-20)-ss(0,1.3,f.t)*46;f.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(1+.5*Math.max(0,1-f.t*7)).toFixed(2)})`;f.el.style.opacity=pv.z>1||Math.abs(pv.x)>1.06||Math.abs(pv.y)>1.06||banT>0&&y<270?0:Math.min(1,(1.3-f.t)*3)}
  // the tag over a golden adventurer
  const t=$('tag'),g=goldOne;let on=false;if(g&&!g.caught&&g.h.busy&&rideK<.3){g.h.root.getWorldPosition(pv);pv.y+=2.1*siteAt(pv.z).Y.u*1.6;pv.project(cam);on=pv.z<1&&Math.abs(pv.x)<1&&Math.abs(pv.y)<1;if(on)t.style.transform=`translate(${((pv.x*.5+.5)*W).toFixed(1)}px,${(clamp((-pv.y*.5+.5)*H,130,H)).toFixed(1)}px) translate(-50%,-100%) translateY(${(Math.sin(uT*5)*4).toFixed(1)}px)`}set(t,'hid',!on)}
let callT=0;function call(n,c){$('call').hidden=false;$('cn').textContent=n;$('cx').textContent=c>1?'x'+c:'';$('call').className=c>6?'hot':c>3?'warm':'';$('call').style.animation='none';void $('call').offsetWidth;$('call').style.animation='';callT=1.25}
let banT=0;function banner(a,b){$('ban').hidden=false;$('b1').textContent=a;$('b2').textContent=b;$('ban').style.animation='none';void $('ban').offsetWidth;$('ban').style.animation='';banT=2}
let cardT=0;function bossCard(c){$('call').hidden=true;callT=0;$('boss').hidden=false;$('s1').textContent=c[2];$('s2').textContent=c[3];cardT=c[1]}
let shownGold=0,uiT=0;const set=(el,k,v)=>{if(el['_'+k]!==v){el['_'+k]=v;k==='text'?el.textContent=v:k==='w'?el.style.width=v:k==='cls'?el.className=v:k==='hid'?el.hidden=v:0}};
const lookOf=o=>o.def.LOOKS.filter(l=>l[0]<=o.s.tier).pop()?.[1]||'Goblin Stronghold',TITLE=['Gorge','Stronghold'];
function ui(dt){if(!$('welcome').open)shownGold+=(S.gold-shownGold)*Math.min(1,dt*9);if(Math.abs(S.gold-shownGold)<1)shownGold=S.gold;set($('gold'),'text',E.fmt(shownGold));
  if(callT>0&&(callT-=dt)<=0){$('call').hidden=true;chain=0}if(banT>0&&(banT-=dt)<=0)$('ban').hidden=true;if(cardT>0&&(cardT-=dt)<=0)$('boss').hidden=true;
  uiT-=dt;if(uiT>0)return;uiT=.12;set($('rate'),'text',E.fmt(S.rate*(S.boost?20:1))+' per second');
  const o=sites[fo],s=o.s,R=o.gold,lock=!s.tier;for(const i of[0,1]){const t=$('tab'+i),z=S.o[i];if(t._on!==(fo===i)){t._on=fo===i;t.setAttribute('aria-pressed',fo===i)}set(t.children[1],'text',z.tier?'Tier '+z.tier:S.o[0].tier>=E.OPEN.tier?'Ready to open':'Locked');const go=z.tier?E.canGrade(z)&&S.gold>=E.SITE[i].stepCost(z.tier,z.lv)||E.canThrill(z)&&S.gold>=E.SITE[i].thrillCost(z.thrill):S.o[0].tier>=E.OPEN.tier&&S.gold>=E.OPEN.cost;set(t,'cls',go&&fo!==i?'go':'')}
  set($('name'),'text',busy&&!raise?'Building…':lookOf(o));set($('tier'),'text',lock?'':'Tier '+s.tier+' of '+E.MAX_TIER);set($('ups'),'cls',lock?'one':'');
  const btn=(b,ok,cost,t0,t1,t2)=>{const buy=ok&&S.gold>=cost&&!busy;set(b.children[0],'text',t0);set(b,'cls','up'+(ok?buy?' buy':' save':' lock'));set(b.children[1],'text',t1);set(b.children[2],'text',t2);set(b.querySelector('i'),'w',ok?Math.min(100,S.gold/cost*100).toFixed(0)+'%':'0%');b.setAttribute('aria-disabled',!buy)};
  if(lock){const ok=A.s.tier>=E.OPEN.tier;set($('bar'),'w',Math.min(100,A.s.tier/E.OPEN.tier*100)+'%');set($('next'),'text',ok?'The way is clear':`Grow the gorge to tier ${E.OPEN.tier}`);set($('look'),'text','Nine new thrills');btn($('grade'),ok,E.OPEN.cost,'Open the stronghold','The treasure moves behind the goblins',ok?E.fmt(E.OPEN.cost):'Needs gorge tier '+E.OPEN.tier)}
  else{const nx=o.def.LOOKS.find(l=>l[0]>s.tier),N=E.stepsOf(s.tier);set($('bar'),'w',(N?s.lv/N*100:s.lv%E.CREST/E.CREST*100).toFixed(1)+'%');set($('next'),'text',N?s.lv+' of '+N+' to tier '+(s.tier+1):'Legend level '+s.lv);set($('look'),'text',nx?nx[1]+' at tier '+nx[0]:(E.HONOR[Math.floor(s.lv/E.CREST)]||'Party')+' at level '+(Math.floor(s.lv/E.CREST)+1)*E.CREST);
    const g=E.canGrade(s),top=s.tier>=30,c1=R.stepCost(s.tier,s.lv),last=s.lv===N-1;btn($('grade'),g,c1,top?'Legend':'Grandeur',g?last?'Builds tier '+(s.tier+1)+'!':'+'+E.fmt(R.perRun(s.tier,s.thrill,s.lv+1)-R.perRun(s.tier,s.thrill,s.lv))+' gold per run':o.def.LOOKS.find(l=>l[0]===25)[1],g?E.fmt(c1):'Needs all 8 thrills');
    const T=o.def.THRILLS[s.thrill],c=E.canThrill(s);btn($('thrill'),c,R.thrillCost(s.thrill),'Thrills',T?T.name:'Every thrill added',T?c?E.fmt(R.thrillCost(s.thrill)):'Needs tier '+T.at:'9 of 9')}
  $('grade').classList.toggle('hint',S.runs<4&&S.o[0].tier===1&&S.o[0].lv<3&&S.gold>=E.SITE[0].stepCost(1,S.o[0].lv));
  {const o=sites[fo],s=o.s,R=o.gold,th=E.canThrill(s)&&S.gold>=R.thrillCost(s.thrill),up=!th&&E.canGrade(s)&&S.gold>=R.stepCost(s.tier,s.lv),on=ride&&s.tier>0&&!busy&&!raise&&(th||up);set($('rb'),'hid',!on);if(on){set($('rb'),'cls',th?'th':'');set($('rb1'),'text',th?'New thrill':s.tier===E.MAX_TIER?'Legend':'Grandeur');set($('rb2'),'text',th?o.def.THRILLS[s.thrill].name:s.tier===E.MAX_TIER?'Level '+(s.lv+1):s.lv+' of '+E.stepsOf(s.tier))}}
  // the goal
  Goal.fill(S);if(S.goal.k==='gold'&&goldIn>8)goldIn=8;const g=S.goal,ok=Goal.done(S,g);if(ok&&ride&&(g.auto=(g.auto||0)+1)>8)return collect();const n=Math.min(g.need,Goal.have(S,g));if(ok&&!g.told){g.told=true;g.at=uT;sound.play('chime',.8)}const small=ok&&!ride&&uT-(g.at??0)>4;set($('goal'),'cls',ok?small?'done small':'done':'');set($('gt'),'text',ok?small?'\u2713':'Goal done! Tap to collect':Goal.text(g));set($('gn'),'text',ok?'+'+E.fmt(Goal.reward(S.rate,g)*(S.boost?20:1)):g.need>1?n+'/'+g.need:'');set($('gb'),'w',(n/g.need*100).toFixed(0)+'%');
  if(S.fps){const n=r.info.render;set($('fps'),'text',`${(1000/avg).toFixed(0)} fps · ${avg.toFixed(1)} ms · ${q} · ${n.calls} draws · ${(n.triangles/1000).toFixed(0)}k`)}set($('fps'),'hid',!S.fps)}
// a finished goal pays out; tapping an unfinished one shows the next
function collect(){const g=S.goal;if(!g)return;if(!Goal.done(S,g)){Goal.turn(S);sound.play('tap');uiT=0;return}const n=gain(Goal.reward(S.rate,g));sound.play('chest',.9);sound.play('crowd',.5);const b=$('goal').getBoundingClientRect(),el=$('gain');el.textContent='+'+E.fmt(n);el.style.left=b.left+60+'px';el.style.top=b.bottom+'px';el.hidden=ride;el.style.animation='none';void el.offsetWidth;el.style.animation='';setTimeout(()=>el.hidden=true,1300);S.goals=(S.goals||0)+1;S.goal=S.wait.shift()||null;S.wait.push(Goal.next(S,S.goals+1+S.wait.length,g));uiT=0;dirty=true}
let busy=false,dirty=false;
function shudder(b){sound.play('no');if(!calm)b.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:180})}
// Grandeur: buys up to n small upgrades. The last one in a tier builds the next tier.
let glint=0;
function grade(n=1,o=sites[fo]){const s=o.s,R=o.gold;if(!s.tier)return n===1?+unlock():0;let got=0;while(got<n&&!busy&&E.canGrade(s)&&S.gold>=R.stepCost(s.tier,s.lv)){S.gold-=R.stepCost(s.tier,s.lv);s.lv++;got++;if(s.tier===E.MAX_TIER){if(s.lv%E.CREST===0){party(o,2);banner(E.HONOR[s.lv/E.CREST-1]||'Legend level '+s.lv,'Legend level '+s.lv);sound.play('crowd',.8)}}else if(s.lv>=E.stepsOf(s.tier)){tierUp(o);break}}
  if(!got)return 0;dirty=true;uiT=0;rates();if(!busy){for(const p of o.decor.set(s.tier,s.lv,E.stepsOf(s.tier))){o.fx.add({n:14,kind:'gold',t:0,pw:.7,sz:1.4},p.clone().divideScalar(o.Y.s).add(V(0,.6,0)));sound.play('chime',.8)}sound.play('coin',s.tier===E.MAX_TIER?s.lv%12:Math.floor(s.lv/E.stepsOf(s.tier)*12));if(uT-glint>.09){glint=uT;const a=Math.random()*6.283;o.fx.add({n:5,kind:'gold',t:0,pw:.6,sz:1.3},V(Math.cos(a)*(o.i?o.Y.L*.7:2.6),(o.i?1.5:GORGE.deckY(s.tier,0,o.Y))+.5,Math.sin(a)*o.Y.L));if(!calm)pop($('grade'),held)}bought($('grade'),'+'+E.fmt(R.perRun(s.tier,s.thrill,s.lv+1)-R.perRun(s.tier,s.thrill,s.lv)))}return got}
// what a press feels like: the button dips and springs back, the gain jumps out of it, the purse nods
const pop=(b,quick)=>{b.animate(quick?[{transform:'scale(.965)'},{transform:'scale(1)'}]:[{transform:'scale(.92)',filter:'brightness(1.5)'},{transform:'scale(1.045)',filter:'brightness(1.12)',offset:.5},{transform:'scale(1)',filter:'none'}],{duration:quick?90:240,easing:'ease-out'});$('purse').animate([{transform:'scale(1.06)'},{transform:'scale(1)'}],{duration:140})};
let boughtT=0;function bought(b,t){if(uT-boughtT<.12)return;boughtT=uT;const el=document.createElement('i');el.className='plus';el.textContent=t;b.append(el);setTimeout(()=>el.remove(),700)}
async function tierUp(o){busy=true;const s=o.s,k0=rich(S.o[0].tier);s.tier++;s.lv=0;const t=s.tier,e=era,k=rich(S.o[0].tier),also=!o.i&&k!==k0;uiT=0;if(!ready.has(keyOf(o.i,t,k)))$('name').textContent='Building…';const[l,l2]=await Promise.all([take(o.i,t),also?take(1,S.o[1].tier):null]);if(e!==era)return;swap(o,t,l,true);if(l2)swap(B,S.o[1].tier,l2);const nw=o.def.LOOKS.find(x=>x[0]===t);sound.play(nw?'big':'build');if(nw)sound.play('crowd',.5);banner(nw?nw[1]:'Tier '+t,nw?'Tier '+t:o.i?'The stronghold grows':'The bridge grows');busy=false;save(true);uiT=0;ahead1();if(t===E.MAX_TIER){party(o,6);swing.d=6;banT=4}else if(o.i&&t===1){sound.play('horn');party(o,1.5)}}
let fire1=null;const party=(o,t)=>{if(!calm)fire1={o,t,n:0};for(const a of folk())a.cheer=Math.max(a.cheer||0,t)};
// fireworks over the place, and everybody cheers
function partySim(dt){const f=fire1;if(!f)return;f.t-=dt;if((f.n-=dt)<=0){f.n=.22+Math.random()*.25;const Y=f.o.Y,L=Math.max(5,Y.L),at=V((Math.random()-.5)*L*2.2,(Y.t>=25?9:7)+Math.random()*10,(Math.random()-.5)*L*1.6),k=['gold','blue','green','ember','shard'][Math.random()*5|0];f.o.fx.add({n:34,kind:k,t:0,pw:1.5,sz:k==='shard'?1:2.6},at);f.o.fx.add({n:12,kind:'gold',t:0,pw:.9,sz:1.6},at);sound.play('boom',.25)}if(f.t<=0)fire1=null}
function unlock(){const s=B.s;if(s.tier||A.s.tier<E.OPEN.tier||S.gold<E.OPEN.cost||busy)return false;S.gold-=E.OPEN.cost;for(const a of B.pass.splice(0))lift(B,a,.3);tierUp(B);return true}
// Hold the button to keep buying, faster and faster. It lets go when a new tier is built.
let held=null;const letGo=()=>{held=null};
function hold(dt){if(!held)return;const s=held.o.s;if(s.tier!==held.tier||busy||sites[fo]!==held.o)return letGo();held.t+=dt;if(held.t<.32)return;held.n+=dt*Math.min(12*1.9**(held.t-.32),Math.max(s.tier===E.MAX_TIER?6:12,E.stepsOf(s.tier)/2.5));const n=Math.floor(held.n);if(n){held.n-=n;grade(n,held.o)}}
function swap(o,t,l,show){const c=o.cross&&o.cross.show,g=c&&c.ch.at(c.t),k=c&&(c.t-g.t0)/g.d,f0=c&&c.t/c.ch.T,Y0=o.Y,fIn=o.line.map(a=>(Y0.il-a.d)/Y0.s),fOut=o.away.map(a=>a.d/Y0.ol),fP=o.pass.map(a=>a.d/Y0.il),h0=homeZ(fo),z0=o.oz;place(o,t,l);const dz=homeZ(fo)-h0;view.z+=dz;view.tz+=dz;
  o.line.forEach((a,i)=>{a.d=Math.max(0,o.Y.il-fIn[i]*o.Y.s);a.y=undefined});o.away.forEach((a,i)=>{a.d=fOut[i]*o.Y.ol;a.y=undefined});o.pass.forEach((a,i)=>{a.d=fP[i]*o.Y.il;a.y=undefined});for(const a of lifts)if(a.o===o){a.p0.z+=o.oz-z0;if(a.up<0)a.p0.y=o.Y.floor(a.p0.x,a.p0.z-o.oz)}
  if(c){if(star===o.cross.a){glide.src=null;glide.raw=false}const n=newShow(o),m=g.name&&n.ch.segs.find(s=>s.name===g.name);n.seek(m?m.t0+m.d*k:f0*n.ch.T);n.ph=c.ph;o.cross.show=o.show=n}else if(o.s.tier){const n=newShow(o);o.show=null;o.idle=n;n.act(0,n.ch.pos(0),n.film?{root:new THREE.Object3D()}:true)}rates();
  if(!show)return;const nw=o.def.LOOKS.some(x=>x[0]===t);if(!calm)rise(o,nw?2.3:1.35,nw);if(fo===o.i&&!ride){swing.t=0;swing.d=nw?3.6:2.1;swing.k=nw?1:.3;swing.s*=-1}
  if(!calm)shake=Math.max(shake,.8);const d=o.Y.L+2;for(let i=0;i<10;i++){const a=i/10*6.283;o.fx.add({n:5,kind:'dust',t:0,pw:1.7,sz:1.8},V(Math.cos(a)*(o.i?d:5),.6,Math.sin(a)*d*(o.i?1:1.3)))}o.fx.wave({at:V(0,.9,0),s:d*(o.i?1.7:2.4),c:'#ffe6a0',d:.7})}
function thrill(){const o=sites[fo],s=o.s,c=o.gold.thrillCost(s.thrill);if(!E.canThrill(s)||S.gold<c)return shudder($('thrill'));S.gold-=c;const T=o.def.THRILLS[s.thrill++];dirty=true;uiT=0;if(!calm)pop($('thrill'));sound.play('big');sound.play('crowd',.5);banner(T.name,'New thrill for the next adventurer');save(true);if(!E.canGrade(s))return;ahead1()}
function rideOn(v){ride=v;if(v){star=null;glide.src=null;fo=view.tz<0&&open()?1:0}else lookAt(open()?fo:0);document.body.classList.toggle('ride',v);$('ride').setAttribute('aria-pressed',v);$('ridet').textContent=v?'Overview':'Ride along';$('rx').hidden=v;streak=0;lastM=tale=early=null;sound.play('tap')}
function tab(i){if(ride)rideOn(false);sound.play('tap');lookAt(i);view.tzoom=1;view.slow=1.6;fo=i;uiT=0}

// ---------- tapping people
function cheer(a){if(a.cheer>1.5)return;a.cheer=2.4;let tip=0;if(!a.tip){a.tip=true;tip=gain(Math.max(5,Math.round(S.rate*2)))}Goal.hit(S,'cheer');sound.play('cheer',.7);const p=a.h.root.getWorldPosition(wp.clone()),o=siteAt(p.z);float(tip?'+'+E.fmt(tip):'Go!',p.clone().add(V(0,2*o.Y.u,0)),6);o.grp.worldToLocal(p);o.fx.add({n:9,kind:'leaf',t:0,pw:.9,sz:.9},p.add(V(0,1,0)))}
function catchGold(a){a.caught=true;const n=gain(Math.max(150,Math.round(S.rate*45))),p=a.h.root.getWorldPosition(wp.clone()),o=siteAt(p.z);Goal.hit(S,'gold');sound.play('chest',1);sound.play('crowd',.7);banner('Golden adventurer!','+'+E.fmt(n)+' gold');o.grp.worldToLocal(p);o.fx.add({n:50,kind:'coin',t:0,pw:1.4,sz:1.4},p.clone().add(V(0,1,0)));o.fx.wave({at:p.add(V(0,.1,0)),s:6,c:'#ffe28a'});cheer(a);uiT=0}
// ---------- what legend levels bring: a crown over the towers, a dragon on guard, lanterns in the air, a golden champion
const AT=[{y:84,r:46,fly:52,lan:34},{y:148,r:48,fly:118,lan:70}];
function honors(o,dt){const n=o.s.tier===E.MAX_TIER?Math.min(4,Math.floor(o.s.lv/E.CREST)):0,h=o.hon;if(n!==(h?h.n:0)){if(h)h.g.traverse(m=>m.geometry?.dispose()),scene.remove(h.g);o.hon=null;if(n){const g=new THREE.Group(),q={g,n},T=AT[o.i];
      g.add(q.crown=mk(b=>b.at(0,0,0,{s:4},()=>{crown(b);b.ball(1.1,'#fff2b0',0,1.2,0,{layer:'glow',mul:2.2})})));
      if(n>1){q.dr=makeDragon(mk);q.dr.scale.setScalar(4.4);g.add(q.dr)}
      if(n>2)g.add(q.lan=mk(b=>{for(let i=0;i<22;i++){const a=i/22*Math.PI*2,r=T.r*(1+.12*Math.sin(i*2.4)),y=Math.sin(i*1.7)*4,c=['#ffcf6b','#ff9e5a','#ffe9a8'][i%3];b.ball(1.9,c,Math.cos(a)*r,y,Math.sin(a)*r,{layer:'glow',mul:1.7,sq:[1,1.25,1],d:0});b.cone(1.6,1.3,6,'#7d1f2b',Math.cos(a)*r,y+2,Math.sin(a)*r)}}));
      if(n>3){const st=mk(b=>figure(b,'knight',0,0,0,0,9)),base=mk(b=>{b.cyl(6,6.8,1.6,8,'#c9c2b4',0,0,0);b.cyl(5,5.4,1.4,8,'#b7ae9e',0,1.6,0);b.cyl(5.1,5.1,.3,8,'#ffc93c',0,3,0)});st.traverse(m=>{if(m.geometry)gild(m.geometry)});st.position.y=3.2;const c=new THREE.Group();c.add(st,base);const x=o.i?-30:34,z=o.i?30:o.Y.shore-22;c.position.set(x,o.Y.h(x,z)-.5,z);c.rotation.y=o.i?.5:.75;g.add(c)}
      g.position.z=o.oz;scene.add(g);o.hon=q}}
  const q=o.hon;if(!q)return;const T=AT[o.i],hide=o.i&&kingK>0;q.crown.visible=!hide;q.crown.position.set(0,T.y+Math.sin(uT*.9)*.8,0);q.crown.rotation.y=uT*.35;if(q.lan){q.lan.position.y=T.lan;q.lan.rotation.y=-uT*.07}
  if(q.dr){const a=uT*.32,r=T.r+5;q.dr.visible=!hide;q.dr.position.set(Math.cos(a)*r,T.fly+Math.sin(uT*.5)*3,Math.sin(a)*r);q.dr.rotation.set(0,-a,-.4,'YXZ');q.dr.flap(uT*4,.55+.45*Math.sin(uT*.6))}}
// ---------- a dragon passes over now and then; tap it from above and it drops some of its gold
let dragon=null,dragonIn=22;
function dragonSim(dt){if(!dragon){if((dragonIn-=dt)>0||busy||raise)return;const g=makeDragon(mk);g.scale.setScalar(2.1);scene.add(g);dragon={g,t:-1}}
  const d=dragon;if(d.t<0){if((dragonIn-=dt)>0||raise)return;const z=ride&&star?star.h.root.getWorldPosition(wp).z:view.z,y=siteAt(z).Y.t,h=y>=25?(z<0?70:46):y>=20?30:y>=15?22:15,near=y>=25?-72:y>=20?-46:y>=15?-22:0,yw=view.yaw+turn*(z>0?1:0),r=V(Math.cos(yw),0,-Math.sin(yw)),f=V(-Math.sin(yw),0,-Math.cos(yw)),q=Math.random()<.5?-1:1,c=V(ride?0:view.x,h,z),P=(a,b,u)=>c.clone().addScaledVector(r,a*q).addScaledVector(f,ride?b:near+b*(near?.5:1)).add(V(0,u,0));
    d.c=new THREE.CatmullRomCurve3([P(-62,-34,16),P(-26,-6,3),P(-2,6,0),P(22,26,5),P(74,64,30)]);d.t=0;d.hit=false;d.g.scale.setScalar(y>=25?4.4:y>=20?3.4:y>=10?2.7:2.1);d.g.visible=true;sound.play('roar',ride?.35:.5)}
  d.t+=dt;const k=d.t/8.5;if(k>=1){d.t=-1;d.g.visible=false;dragonIn=55+Math.random()*50;return}
  d.c.getPointAt(k,d.g.position);d.c.getTangentAt(k,wp);const a=d.c.getTangentAt(Math.min(1,k+.05),sg),y=Math.atan2(wp.x,wp.z),b=Math.atan2(a.x,a.z)-y;d.g.rotation.set(-wp.y*.8,y,-Math.atan2(Math.sin(b),Math.cos(b))*3.2,'YXZ');d.g.flap(uT*(d.hit?9:4.6),k>.3&&k<.55&&!d.hit?.25:1)}
function tapDragon(){const d=dragon;if(d.hit)return;d.hit=true;const n=gain(Math.max(60,Math.round(S.rate*30))),p=d.g.position.clone(),o=siteAt(p.z);float('+'+E.fmt(n),p.clone(),20);banner('Dragon gold!','+'+E.fmt(n)+' gold');sound.play('roar',.8);sound.play('chest',.9);o.grp.worldToLocal(p);p.divideScalar(o.Y.s);for(let i=0;i<5;i++)o.fx.add({n:16,kind:'coin',t:0,pw:.9,sz:2.2,spread:.5},p);uiT=0}
function tapAt(x,y){if(ride)return rideTap();if(dragon?.t>=0&&!dragon.hit){pv.copy(dragon.g.position).project(cam);if(Math.hypot((pv.x*.5+.5)*W-x,(-pv.y*.5+.5)*H-y)<Math.max(60,W*.17))return tapDragon()}let best=null,m=46;for(const a of folk()){if(!a.h.busy)continue;a.h.root.getWorldPosition(pv);pv.y+=.8*siteAt(pv.z).Y.u;pv.project(cam);if(pv.z>1)continue;const d=Math.hypot((pv.x*.5+.5)*W-x,(-pv.y*.5+.5)*H-y)*(a.gold&&!a.caught?.55:1);if(d<m){m=d;best=a}}if(best)(best.gold&&!best.caught?catchGold:cheer)(best)}

// ---------- saving
let db=null,ref=null,wrote=0,writing=false;const pack1=()=>({...S,gold:Math.floor(S.gold),at:Date.now()}),further=(a,b)=>(a.epoch||0)-(b.epoch||0)||E.progress(a)-E.progress(b),ahead=(a,b)=>further(a,b)||a.gold-b.gold;
let owed=false,pulling=false;
function save(now){S.at=Date.now();if(!moving){const o=read();if(good(o)&&further(o,S)>0)return}try{localStorage.setItem(KEY,JSON.stringify(pack1()))}catch(e){}
  if(!ref||!(now||Date.now()-wrote>45e3))return;if(writing||pulling){owed=true;return}writing=true;owed=false;wrote=Date.now();ref.set(JSON.parse(JSON.stringify(pack1()))).catch(()=>{}).finally(()=>{writing=false;if(owed){owed=false;save(true)}})}
// Takes over a game that is further along than this one.
async function adopt(o){while(busy)await new Promise(f=>setTimeout(f,50));if(ahead(o,S)<=0)return;const was=sites.map((q,i)=>keyOf(i,S.o[i].tier,rich(S.o[0].tier)));S={...fresh(),...o};syncSet();setQ(S.quality==='auto'?'high':S.quality);uiT=0;const e=++era;busy=true;for(const q of sites){const t=q.s.tier;if(keyOf(q.i,t,rich(S.o[0].tier))!==was[q.i]){const l=await take(q.i,t);if(e!==era)return;if(q.i&&t)for(const a of B.pass.splice(0))lift(B,a,.3);swap(q,t,l)}else q.decor.set(Math.max(1,t),q.s.lv,E.stepsOf(t),true)}busy=false;ahead1();rates();away2(o.at)}
async function pull(f){pulling=true;try{const s=await f.get();if(s.metadata?.fromCache)return false;if(s.exists){const o=mend(E.upgradeSave(JSON.parse(JSON.stringify(s.data()))));if(good(o)&&further(o,S)>0)await adopt(o)}return true}finally{pulling=false;if(owed){owed=false;save(true)}}}
async function cloud(){try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;const id=await u.id();if(!id)return;const f=d.doc('data/users/'+id+'/save');if(!await pull(f))return;ref=f;db=d;save(true)}catch(e){}}
async function awake(at){const o=read();if(good(o)&&further(o,S)>0)await adopt(o);else away2(at);if(ref&&Date.now()-at>2e4)await pull(ref).catch(()=>{})}
let twice=0; // gold from time away that a finished ride will pay again
function coins(from){if(calm)return;const a=from.getBoundingClientRect(),b=$('purse').getBoundingClientRect();for(let i=0;i<14;i++){const e=document.createElement('i');e.className='fly';document.body.append(e);const x=a.left+a.width*Math.random(),y=a.top+a.height*Math.random(),X=b.left+26,Y=b.top+26;e.animate([{transform:`translate(${x}px,${y}px) scale(.6)`},{transform:`translate(${(x+X)/2+(Math.random()-.5)*160}px,${(y+Y)/2+60}px) scale(1.25)`,offset:.45},{transform:`translate(${X}px,${Y}px) scale(.7)`}],{duration:620+i*35,easing:'cubic-bezier(.5,0,.6,1)'}).onfinish=()=>{e.remove();if(i%4===0)sound.play('coin',i)}}}
function away2(at){const s=(Date.now()-at)/1000,g=E.offline(S,s);if(g>0){S.gold+=g*(S.boost?20:1);dirty=true;$('wg').textContent='+'+E.fmt(g*(S.boost?20:1));twice=g*(S.boost?20:1);const m=Math.min(s,E.OFF_CAP)/60;$('wt').textContent=`Your adventurers kept crossing for ${m<60?Math.round(m)+' minutes':+(m/60).toFixed(1)+' hours'}${s>E.OFF_CAP?' (the most they do alone)':''}.`;if(!$('welcome').open)$('welcome').showModal()}else if(s>3&&S.rate)S.gold+=Math.floor(s*S.rate*E.OFF_RATE)}
let hid=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=Date.now();letGo();sound.hush();save(true)}else{last=0;sound.start();if(hid)awake(hid);hid=0}});addEventListener('pagehide',()=>save(true));

// ---------- touch
const pts=new Map();let moved=0,pin=null,tapT=0;const cv=$('c');
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(x){}pts.set(e.pointerId,[e.clientX,e.clientY]);pin=null;moved=pts.size>1?99:0;tapT=e.timeStamp;sound.start()});
const lifted=e=>{if(pts.delete(e.pointerId)&&e.type==='pointerup'&&moved<10&&e.timeStamp-tapT<450)tapAt(e.clientX,e.clientY);pin=null};cv.addEventListener('pointerup',lifted);cv.addEventListener('pointercancel',lifted);
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||!A.Y)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.hypot(dx,dy);if(ride||moved<4)return;view.slow=0;
  if(pts.size===1){const k=baseDist()*view.zoom*.62/H*1.15,yw=view.yaw+turn*(open()?1-ss(14,-14,view.z):1),c=Math.cos(yw),s=Math.sin(yw),a=-dx*k,b=-dy*k*1.35;view.tx+=a*c+b*s;view.tz+=-a*s+b*c;keep()}
  else{const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.atan2(a[1]-b[1],a[0]-b[0]);if(pin){view.tzoom=clamp(view.tzoom*pin.d/d,.3,2);let t=n-pin.n;if(t>3)t-=6.283;if(t<-3)t+=6.283;view.ty=clamp(view.ty+t*.5,-.9,1.3)}pin={d,n}}});
cv.addEventListener('wheel',e=>{e.preventDefault();view.tzoom=clamp(view.tzoom*Math.exp(e.deltaY*.0012),.3,2)},{passive:false});
for(const n of['gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault());
document.addEventListener('pointerdown',()=>sound.start(),true);document.addEventListener('pointerup',()=>sound.start(),true);
$('grade').addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();if(held)return;const o=sites[fo],t=o.s.tier;if(grade()){if(o.s.tier===t)held={o,t:0,n:0,tier:t,id:e.pointerId}}else if(!busy)shudder($('grade'))});for(const n of['pointerup','pointercancel','pointerleave'])$('grade').addEventListener(n,e=>{if(held&&e.pointerId===held.id)letGo()});
$('grade').addEventListener('pointermove',e=>{if(!held||e.pointerId!==held.id)return;const b=$('grade').getBoundingClientRect();if(e.clientX<b.left-24||e.clientX>b.right+24||e.clientY<b.top-24||e.clientY>b.bottom+24)letGo()});addEventListener('blur',letGo);
$('grade').onclick=e=>{if(!e.detail&&!grade())shudder($('grade'))}; // keyboard and screen readers
$('grade').oncontextmenu=e=>e.preventDefault();$('thrill').onclick=thrill;$('rb').onclick=()=>{const o=sites[fo];if(E.canThrill(o.s)&&S.gold>=o.gold.thrillCost(o.s.thrill))thrill();else grade(Math.max(1,Math.ceil(E.stepsOf(o.s.tier)/12)),o)};$('goal').onclick=collect;$('tab0').onclick=()=>tab(0);$('tab1').onclick=()=>tab(1);$('ride').onclick=()=>rideOn(!ride);$('gear').onclick=()=>{sound.play('tap');$('set').showModal()};$('wok').onclick=()=>{twice=0;coins($('wok'));$('welcome').close();sound.play('chest')};$('w2').onclick=()=>{coins($('w2'));$('welcome').close();sound.play('chest');rideOn(true)};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()});$('done').onclick=()=>$('set').close();
function syncSet(){$('osound').checked=sound.on=S.sound;$('omusic').checked=sound.tune=S.music;$('oweather').checked=S.weather;$('ofps').checked=S.fps;$('oboost').checked=S.boost;for(const b of $('oq').children)b.setAttribute('aria-pressed',b.value===S.quality)}
for(const[id,k]of[['osound','sound'],['omusic','music'],['oweather','weather'],['ofps','fps'],['oboost','boost']])$(id).onchange=e=>{S[k]=e.target.checked;syncSet();save()};
$('oq').onclick=e=>{const v=e.target.value;if(!v)return;S.quality=v;setQ(v==='auto'?'high':v);slow=0;syncSet();save()};
let sure=0;$('reset').onclick=async()=>{if(Date.now()-sure>4000){sure=Date.now();$('reset').textContent='Tap again to erase everything';setTimeout(()=>$('reset').textContent='Start over',4000);return}sure=0;$('reset').textContent='Start over';const{sound:a,music,weather:w,quality,fps,boost,epoch}=S;S={...fresh(),epoch:(epoch||0)+1,sound:a,music,weather:w,quality,fps,boost};shownGold=0;$('set').close();const e=++era;moving=busy=true;letGo();save(true);const[l,m]=await Promise.all([take(0,1),take(1,0)]);if(e!==era)return;clearAll();for(const o of sites)o.show=o.idle=null;place(A,1,l);place(B,0,m);if(ride)rideOn(false);start();lookAt(0,true);glide.src=null;lastR.on=false;S.rate=0;moving=busy=false;uiT=0;ahead1()};
addEventListener('resize',()=>{resized=true});
$('c').addEventListener('webglcontextrestored',()=>{r.shadowMap.needsUpdate=true;resized=true});

// ---------- loop
let held30=false,was=0,calmT=0,tries=0,last=0,avg=16.7,slow=0,fr=0,winT=0,stop=false,saveT=0;
function tick(dt){if(resized)size();riseSim(dt);partySim(dt);beatSim(dt);honors(A,dt);honors(B,dt);dragonSim(dt);sim(dt);plan();camera(dt);floaty(dt);ringUi();hold(dt);ui(dt);sound.update(dt,{chain,max:8,ride:rideK>.5,night:weather.night,storm:weather.storm,site:fo});if(flash)flash.t+=dt;if(mist.down>0&&mist.down<1)mist.down=Math.max(0,mist.down-dt/.5);if(!ride)mist.up=mist.down=0}
function loop(t){if(stop)return;requestAnimationFrame(loop);if(document.hidden){last=0;return}const raw=last?t-last:16.7;last=t;const beat=Math.round(raw/(1000/60)),dt=Math.min(.05,(beat&&Math.abs(raw-beat*1000/60)<2.6?beat/60:raw/1000));tick(dt);draw(); // the clock is read to the nearest millisecond; the screen is steadier than that
  if(raw<400){avg=lerp(avg,raw,.05);fr++;winT+=raw;if(winT>1500){const m=winT/fr;fr=winT=0;if(S.quality==='auto'&&!raise&&!busy){const lim=held30?38:18.2,i=ORDER.indexOf(q);slow=m>lim?slow+1:0;calmT=m<17.4?calmT+1:0;if(slow>=2&&q!=='low'){slow=0;if(!i)was=m;else if(tries)tries=9;setQ(ORDER[i+(m>24&&i<3?2:1)])}else if(slow>=3&&q==='low'&&!held30&&Math.abs(m-was)<2){slow=0;held30=true;setQ('fine')}else if(calmT>=30&&i&&tries<2){calmT=0;tries++;setQ(ORDER[i-1])}}}}
  saveT+=dt;if(saveT>5&&dirty){saveT=0;dirty=false;save()}}
async function boot(d){const had=read(),hot=mend(E.upgradeSave(d?.S));S={...fresh(),...(good(hot)?hot:good(had)?had:{})};syncSet();shownGold=S.gold;setQ(S.quality==='auto'?'high':S.quality);size();
  const step=(n,s)=>{$('lb').style.width=n+'%';if(s)$('lt').textContent=s};step(12);let got=0;const part=p=>p.then(x=>(step(12+ ++got*20),x));
  const[l,m,far]=await Promise.all([part(take(0,S.o[0].tier)),part(take(1,S.o[1].tier)),part(want('far'))]);ready.clear();const F=meshes(far,mats);F.traverse(m=>{m.castShadow=false;m.receiveShadow=false;m.updateMatrix()});B.root.add(F);
  place(A,S.o[0].tier,l);place(B,S.o[1].tier,m);start();lookAt(0,true);step(85,'Waking the adventurers');await new Promise(f=>setTimeout(f,20));
  // draw one of everything once, so nothing has to be prepared during play
  const warm=new THREE.Group(),lit=l.find(o=>o.G),g=lit&&meshes([lit],mats).children[0].geometry;for(const n of['solid','leaf','stone','metal','water','cloud','glow','beam']){for(const rs of[true,false]){const m=new THREE.Mesh(g,mats[n]);m.receiveShadow=rs;m.frustumCulled=false;warm.add(m)}}for(const[D,i,f]of[[GORGE,0,11],[GORGE,0,20],[HOLD,1,24]]){const w=new THREE.Group();D.makeProps(f,mk,mats,layout(i,f),w,solidGeo);w.traverse(m=>{m.visible=true;m.frustumCulled=false});warm.add(w)}bird();bird();for(let i=0;i<6;i++)free(hero());free(hero(true));seq=0;
  scene.add(warm);tick(.016);const hidden=[];scene.traverse(o=>{if(!o.visible){hidden.push(o);o.visible=true}});const ins=sites.flatMap(o=>[...o.fx.m,...o.decor.meshes]);for(const m of ins)m.count=1;r.shadowMap.needsUpdate=true;draw();for(const o of hidden)o.visible=false;for(const o of sites){for(const m of o.fx.m)m.count=0;o.decor.set(Math.max(1,o.s.tier),o.s.lv,E.stepsOf(o.s.tier),true)}drop2(warm);r.shadowMap.needsUpdate=true;
  for(const o of sites)if(o.s.tier&&!o.show&&!o.idle)o.idle=newShow(o);rates();if(had&&good(had)&&!hot)away2(had.at);step(100);padB=$('low').offsetHeight-54;$('load').classList.add('gone');setTimeout(()=>$('load').remove(),700);ahead1();cloud();if(!TEST||/test-live/.test(location.href))requestAnimationFrame(loop)}
const drop2=g=>{g.removeFromParent();g.traverse(m=>m.isMesh&&!m.isInstancedMesh&&m.geometry.dispose())};
window.claude?.hot?.snapshot?.(()=>({S:pack1()}));
const go=d=>boot(d).catch(e=>{console.error(e);$('lt').textContent='Something went wrong while loading. Please reload the page.'});
window.claude?.hot?.ready?window.claude.hot.ready(go):go(window.claude?.hot?.data);
if(TEST){let ti=0;const T=()=>sites[ti];window.__g={U,THREE,show:(i,v,ty)=>newShow(sites[i],v,ty),birds,sites,weather,Goal,view,tick,draw,E,r,scene,cam,grade,thrill,rideOn,tab,want,save,away2,setQ,lifts,tapAt,cheer,glide,lastR,get S(){return S},set gold(v){S.gold=v},get star(){return star},set star(v){star=v},get dragon(){return dragon},set dragonIn(v){dragonIn=v},get goldOne(){return goldOne},set goldIn(v){goldIn=v},get fo(){return fo},get cross(){return T().cross},get line(){return T().line},get away(){return T().away},get Y(){return T().Y},get oz(){return T().oz},get q(){return q},get busy(){return busy},get raise(){return raise},get rideK(){return rideK},solidAt,ground,floorAt,
  // jump(tier, thrills, small upgrades, obstacle): 0 gorge, 1 stronghold (the gorge is grown to match if needed)
  jump:async(t,th,lv=0,i=0)=>{ti=i;const s=S.o[i],k0=rich(S.o[0].tier);if(i&&S.o[0].tier<10){Object.assign(S.o[0],{tier:10,thrill:4,lv:0});swap(A,10,await take(0,10))}for(const a of i&&!s.tier?B.pass.splice(0):[])lift(B,a,.1);Object.assign(s,{tier:t,thrill:th,lv});swap(sites[i],t,await take(i,t));if(!i&&rich(t)!==k0||i&&k0!==rich(S.o[0].tier))if(!i)swap(B,S.o[1].tier,await take(1,S.o[1].tier));if(!ride)lookAt(i,true)}}}
