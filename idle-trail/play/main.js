// The Gorge Crossing, playable. One loop: adventurers walk in, one crosses at a time, gold comes out, you make it bigger.
import * as THREE from 'three';
import {V,lerp,clamp,ss} from '../src/kit.js';
import {makeMats,skyDome} from '../src/look.js';
import {MOOD,pose} from '../src/film.js';
import {CLIPS} from '../src/clips.js';
import {eagle} from '../src/chars.js';
import {layout,build,backdrop,sea} from './land.js';
import {pack,meshes} from './pack.js';
import {maker,makeHero} from './actors.js';
import {basicClip,filmClip,makeProps,THRILLS,LOOKS,lookOf} from './routes.js';
import {Show,Fx} from './show.js';
import {makePost} from './post.js';
import {sound} from './sound.js';
import * as E from './economy.js';
import plan from './plan.json';
import WORKER from 'worker:./worker.js';

const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,TEST=/[?#&]test/.test(location.href);
const KEY='gorge-crossing-1',fresh=()=>({v:1,epoch:0,gold:0,tier:1,thrill:0,runs:0,rate:0,at:Date.now(),sound:true,quality:'auto',fps:false,boost:false});
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}},good=o=>o&&Number.isFinite(o.gold)&&o.tier>=1&&o.tier<=E.MAX_TIER&&o.thrill>=0&&o.thrill<=E.MAX_THRILL;
let S=fresh();

// ---------- picture
const QUAL={high:{dpr:1.5,ms:4,bloom:true,fx:1},medium:{dpr:1.25,ms:2,bloom:true,fx:.7},low:{dpr:1,ms:0,bloom:false,fx:.5}},ORDER=['high','medium','low'];
const r=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST});
r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;r.info.autoReset=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.4,1000),mats=makeMats({lite:true,fog:'#c4b6c0',fogR:[330,900],mist:'#c3d6e0',mistP:[-9,.06,.75,0],sky:1,haze:[110,330,.56,0]}),U=mats.U;
const SUN=V(.45,.75,.5).normalize(),sun=new THREE.DirectionalLight('#ffc88c',5.2),amb=new THREE.AmbientLight('#9aa4bc',.24);U.sD.value.copy(SUN);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0012;sun.shadow.normalBias=.16;scene.add(sun,sun.target,amb);
const sky=skyDome(U);scene.add(sky);const post=makePost(r);
let q='high',W=1,H=1,padB=0;
function size(){W=innerWidth;H=innerHeight;const Q=QUAL[q],d=Math.min(devicePixelRatio||1,Q.dpr);r.setPixelRatio(d);r.setSize(W,H,false);post.size(Math.round(W*d),Math.round(H*d),Q.ms,Q.bloom);cam.aspect=W/H;padB=$('card').offsetHeight||200}
function setQ(n){q=n;if(fx)fx.k=QUAL[n].fx;size()}
const mood=(n,w)=>{const a=MOOD.day,b=MOOD[n]||a,L=(u,x,y)=>u.set(lerp(x[0],y[0],w),lerp(x[1],y[1],w),lerp(x[2],y[2],w));sun.intensity=5.2*lerp(1,b.sun,w);amb.intensity=.24*lerp(1,n==='black'?14:b.am,w);U.glK.value=lerp(1,b.gl,w);U.fogC.value.set(a.f).lerp(mC.set(b.f),w);U.mC.value.set(a.m).lerp(mC.set(b.m),w);L(U.sA.value,a.a,b.a);L(U.sB.value,a.b,b.b);L(U.sC.value,a.s,b.s);U.clK.value=lerp(a.cl,b.cl,w);U.rimK.value=lerp(a.rk,b.rk,w)},mC=new THREE.Color();

// ---------- land: each tier is built off to the side, the next one ahead of time
let wk=null;const jobs=new Map(),ready=new Map();
try{wk=new Worker(URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'})));wk.onmessage=e=>{if(e.data.occ)e.data.l.occ=e.data.occ;jobs.get(e.data.id)?.(e.data.l);jobs.delete(e.data.id)};wk.onerror=()=>{wk=null;for(const[t,f]of jobs)f(here(t));jobs.clear()}}catch(e){wk=null}
const here=t=>t==='far'?pack(backdrop(),{sky:false,chunk:false}):t==='sea'?pack(sea(),{sky:false,chunk:false}):pack(build(t));
const want=t=>{if(!ready.has(t))ready.set(t,new Promise(f=>{if(wk){jobs.set(t,f);wk.postMessage({id:t,t})}else setTimeout(()=>f(here(t)),30)}));return ready.get(t)};

const mk=maker(mats),grp=new THREE.Group();scene.add(grp);let fx=new Fx(grp,mats,1);
let occ=null,plans={},Y=null,land=null,shown=0,P=null,filmAct=null,filmTh=-1,actT=null,pop=1;
const drop=o=>{o.traverse(m=>{m.geometry?.dispose();if(m.isInstancedMesh)m.dispose()});o.removeFromParent()};
function place(t,list){if(land)drop(land);occ=list.occ;plans={};land=meshes(list,mats);land.traverse(m=>m.updateMatrix());scene.add(land);shown=t;Y=layout(t);Y.t=t;Y.il=Y.inn.getLength();Y.ol=Y.out.getLength();Y.inn.getLengths(400);Y.out.getLengths(400);grp.scale.setScalar(Y.s);
  if(P){drop(P.box);P=null}const box=new THREE.Group();grp.add(box);
  if(t<25){P=makeProps(t,mk,mats,Y,box);P.box=box;if(filmAct){drop(filmAct.box);filmAct=null}}else{box.removeFromParent()}
  const e=Y.X*1.02;Object.assign(sun.shadow.camera,{left:-e,right:e,top:e,bottom:-e,near:1,far:420});sun.shadow.camera.updateProjectionMatrix();sun.target.position.set(0,0,-8);sun.position.copy(sun.target.position).addScaledVector(SUN,200);r.shadowMap.needsUpdate=true}
function newShow(){const t=shown,th=S.thrill,film=t>=25&&th>=8,clip=film?filmClip(th,t):basicClip(t,th,Y),s=new Show(clip,Y,film?plan:null);s.film=film;if(!film&&occ)s.plan=plans[th]??=s.clear(occ,Y.s);
  if(film){if(filmTh!==th||!filmAct){if(filmAct)drop(filmAct.box);const box=new THREE.Group();grp.add(box);const act=clip.actors({mk,grp:box,ch:s.ch,mats});filmAct={box,act};filmTh=th}s.act=(q,p,h)=>filmAct.act(clip.cap?Math.min(q,clip.cap):q,p,h)}else{const f=clip.props(P);s.act=(q,p,h)=>f(q,p,h===true)}
  return s}
const rateOf=s=>E.perRun(S.tier,S.thrill)/(s.dur+E.WAIT);

// ---------- adventurers
const TYPES=['knight','wizard','barb'],pool=[],line=[],away=[];let cross=null,cool=0,seq=0,show=null,idleShow=null,uT=0,chain=0;
const birds=[];let trail=0;
const hero=()=>{const ty=TYPES[seq++%3];let h=pool.find(p=>!p.busy&&p.type===ty);if(!h){h=makeHero(ty,mats,scene);pool.push(h)}h.busy=true;h.show(true);scene.add(h.root);return h},
  free=h=>{h.busy=false;h.show(false);h.root.removeFromParent()};
const spot=(c,len,d,o)=>{const k=clamp(d/len,0,1);c.getPointAt(k,o);const a=c.getTangentAt(k);return Math.atan2(a.x,a.z)};
function put(a,c,len,act,dt){const R=a.h.root,ry=spot(c,len,a.d,R.position),y=Y.h(R.position.x,R.position.z);R.position.y=Math.max(y,R.position.z>Y.shore-4&&Math.abs(R.position.x-2.5)<2.4?1.02:-1);a.y=a.y===undefined?R.position.y:lerp(a.y,R.position.y,Math.min(1,dt*14));R.position.y=a.y;R.rotation.set(0,act==='cheer'?a.d*.7+Math.PI:ry,0);R.scale.setScalar(.74*Y.s*big());pose(a.h,act,uT,0,{},a.ph,uT)}
const big=()=>1+(Y.t>=20?.45:Y.t>=10?.25:0)*(1-rideK); // seen from above, heroes are drawn a little larger so they are easy to follow
const gapOf=()=>1.75*Y.s,speedOf=()=>3.7*Y.s;
function start(near){line.length=away.length=0;for(const h of pool)free(h);cross=null;if(near)for(let i=0;i<3;i++)line.push({h:hero(),d:Y.il-.5-i*gapOf()*1.5,ph:i})}
const gain=n=>{const v=n*(S.boost?20:1);S.gold+=v;dirty=true;return v};
function fire(ev,sh,quiet){const[t,k,a,b]=ev,ride=rideK>.5;if(k==='fx')fx.add(a,a.at.isVector3?a.at:a.at(a.t));else if(k==='wave')fx.wave(a);else if(k==='sfx')sound.play(a,Math.min(1.4,b)*(ride?.8:.32));else if(k==='shake'){if(!calm)shake=Math.max(shake,a*(ride?.5:.14))}else if(k==='flash'){if(!calm){flash={a:a[1]*(ride?.8:.12),d:a[3]||.35,t:0,c:new THREE.Color(a[2]||'#fff')}}}else if(k==='card'){if(ride)bossCard(a)}
  else if(k==='moment'){chain=b+1;const g=gain(E.moment(S.tier,Math.min(b,E.moments(S.tier,S.thrill)-1)));const p=grp.localToWorld(sh.ch.pos(sh.t).add(V(0,2.2,0)));float('+'+E.fmt(g),p,chain);call(a,chain);sound.play('coin',b);fx.add({n:10,kind:'coin',t:0},sh.ch.pos(sh.t).add(V(0,.8,0)))}}
const sg=V();
function sim(dt){uT+=dt;U.tm.value=uT;
  // the queue
  const G=gapOf(),v=speedOf(),N=S.tier<5?3:4;line.forEach((a,i)=>{const goal=Y.il-(i+(cross&&cross.show.t<.8?.7:0))*G,b=i?Math.min(goal,line[i-1].d-G):goal,go=b-a.d>.06;a.go=go;if(go){const s=Math.min(b-a.d,v*dt);a.d+=s;a.ph+=s/Y.s*2.6}put(a,Y.inn,Y.il,go?'run':'idle',dt)});
  if(line.length<N&&(!line.length||line.at(-1).d>G*1.6))line.push({h:hero(),d:0,ph:0});
  // one at a time
  cool-=dt;if(!cross&&cool<=0&&line[0]&&line[0].d>=Y.il-.08){const a=line.shift();show=newShow();cross={a,show};S.rate=rateOf(show);chain=0;grp.add(a.h.root)}
  if(cross){const c=cross.show,h=cross.a.h,on=c.step(dt,fire);c.hero(h,uT);h.root.scale.multiplyScalar(big());const p=h.root.position;if((trail-=dt)<0&&!['idle','freeze'].includes(c.ch.at(c.t).a)){trail=.045;fx.add({n:1,kind:'spark',t:0,sz:rideK>.5?1:2.4},p.clone().add(V(0,.7,0)))}c.act(c.t,p,h);if(!on){S.runs++;const g=gain(E.cross(S.tier));float('+'+E.fmt(g),grp.localToWorld(p.clone().add(V(0,2.2,0))),0);cool=E.WAIT;const a=cross.a;a.d=0;a.ph=c.ph;scene.add(h.root);cross=null;idleShow=c;away.push(a);a.y=undefined;c.act(0,c.ch.pos(0),h);if(!c.film)c.act(0,p,true);put(a,Y.out,Y.ol,'run',dt)}}
  // to the treasure and home
  for(let i=away.length-1;i>=0;i--){const a=away[i];if(!a.end){const s=v*1.15*dt;a.d+=s;a.ph+=s/Y.s*2.6;put(a,Y.out,Y.ol,'run',dt);if(a.d>=Y.ol){a.end=.0001;const g=gain(E.chestGold(S.tier));sg.set(Y.cx,Y.h(Y.cx,Y.cz)+4*Y.s*.5,Y.cz);float('+'+E.fmt(g),sg.clone().add(V(0,3,0)),20);sound.play('chest',rideK>.5?.2:.6);fx.add({n:46,kind:'coin',t:0,pw:1.2,sz:1.2},sg.clone().divideScalar(Y.s))}}
    else{a.end+=dt;const R=a.h.root;if(a.end<1){put(a,Y.out,Y.ol,'cheer',dt);a.p0=R.position.clone();if(!a.b){a.b=birds.find(b=>!b.busy)||bird();a.b.busy=true}}
      const k=(a.end-1)/2.6,b=a.b.g,e=Math.max(0,k),s=Y.s;b.visible=true;sg.copy(a.p0);if(k<0){const w=-k*2.6;sg.add(V(w*9*s,(2.0+w*w*5)*s,w*6*s))}else sg.add(V(-(e*e)*34,(2.0*s+e*e*46),-e*e*52));b.position.copy(sg);b.rotation.set(k<0?.25:-.25,k<0?Math.atan2(-9,-6):Math.atan2(-34,-52),0);b.scale.set(1.05*s,1.05*s*(1+.4*Math.sin(uT*11)),1.05*s);
      if(k>=0){R.position.set(b.position.x,b.position.y-1.95*s,b.position.z);R.rotation.set(0,b.rotation.y,0);pose(a.h,'hang',uT,0,{},a.ph,uT)}
      if(k>=1){b.visible=false;a.b.busy=false;free(a.h);away.splice(i,1)}}}
  // soft shadows under feet
  for(const h of pool){if(!h.busy)continue;h.root.updateMatrixWorld(true);const p=sg.setFromMatrixPosition(h.root.matrixWorld);let g=Y.h(p.x,p.z);if(cross&&cross.a.h===h){const d=h.root.position;g=cross.show.ch.at(cross.show.t).free?-99:Math.max(g,d.y*Y.s-.02*Y.s)}else g=Math.max(g,Math.min(p.y,1.1));const hgt=p.y-g;h.blob.visible=hgt<6&&p.y>-3;if(h.blob.visible){h.blob.position.set(p.x,g+.06,p.z);h.blob.scale.setScalar(.62*Y.s*(1-hgt/9))}}
  fx.update(dt,lc)}
const bird=()=>{const g=mk(B=>eagle(B,0,0,0,0,1,{up:.1}));g.traverse(m=>{m.castShadow=false});g.visible=false;scene.add(g);const b={g,busy:false};birds.push(b);return b};

// ---------- camera
const view={yaw:.42,pit:.72,zoom:1,x:0,z:0,tx:0,tz:0,tzoom:1,ty:.42},lc=V(),cp=V(),cl=V(),rp=V(),rl=V(),lastR={P:V(0,10,40),L:V()};let ride=false,rideK=0,shake=0,flash=null,shot=-1;
const baseDist=()=>(Y.t>=25?2.35:Y.t>=10?2.0:1.75)*(Y.shore-Y.cz)*Math.max(1,.62/(W/H)*.78);
function camera(dt){const e=1-Math.exp(-dt*9);view.x=lerp(view.x,view.tx,e);view.z=lerp(view.z,view.tz,e);view.zoom=lerp(view.zoom,view.tzoom,e);view.yaw=lerp(view.yaw,view.ty,e);
  const D=baseDist()*view.zoom*(1+.06*(1-pop)),mid=(Y.shore+Y.cz)/2*.62;cl.set(view.x,Y.t>=20?5:1,mid+view.z);cp.set(Math.sin(view.yaw)*Math.cos(view.pit)*D,Math.sin(view.pit)*D,Math.cos(view.yaw)*Math.cos(view.pit)*D).add(cl);let fov=34,roll=0;
  rideK=clamp(rideK+(ride?1:-1)*dt*(calm?99:1.6));const k=ss(0,1,rideK);let mn='day',mw=0;
  if(k>0){if(cross){const c=cross.show,o=c.camera(rp,rl);grp.localToWorld(rp);grp.localToWorld(rl);if(!c.ch.at(c.t).zone)rp.y=Math.max(rp.y,Y.h(rp.x,rp.z)+1.1);lastR.P.copy(rp);lastR.L.copy(rl);lastR.f=o.fov;lastR.r=o.roll;if(c.clip.mood){[mn,mw]=c.clip.mood(c.t)}}
    else if(line[0]){const h=line[0].h.root.position;rl.copy(h).add(V(0,1.6*Y.s*.5,0));rp.copy(h).add(V(1.1*Y.s,2.5*Y.s,5.6*Y.s));const w=1-Math.exp(-dt*3);lastR.P.lerp(rp,w);lastR.L.lerp(rl,w);lastR.f=lerp(lastR.f||54,54,w);lastR.r=0}
    cp.lerp(lastR.P,k);cl.lerp(lastR.L,k);fov=lerp(fov,Math.min(96,(lastR.f||54)*(W/H<.7?1.0:.8)),k);roll=(lastR.r||0)*k}
  mood(mn,mw*k);U.haze.value.x=lerp(D*1.15,45,k);U.haze.value.y=lerp(420,330,k);
  shake*=Math.exp(-dt*5);if(shake>.01){const a=shake*.35*(k>.5?1:D*.012);cp.x+=Math.sin(uT*61)*a;cp.y+=Math.sin(uT*73+1)*a}
  cam.position.copy(cp);cam.fov=fov;cam.up.set(0,1,0);cam.lookAt(cl);if(roll)cam.rotateZ(roll);const off=(padB-60)/2*(1-k)+(ride?30:0)*k;cam.setViewOffset(W,H,0,off,W,H);cam.updateMatrixWorld();lc.copy(cp);grp.worldToLocal(lc);sky.position.copy(cp)}
function draw(){post.F.fl.value.w=0;if(flash){flash.t+=1/60;const e=flash.t/flash.d;if(e>=1)flash=null;else post.F.fl.value.set(flash.c.r,flash.c.g,flash.c.b,flash.a*(1-e)**1.6)}
  r.info.reset();r.setRenderTarget(post.target);r.setClearColor(0,1);r.clear();r.render(scene,cam);post.run()}

// ---------- words and buttons
const floats=[],pv=V();let lastFloat=0;
function float(txt,p,big){if(document.hidden)return;let f=floats.find(o=>!o.on);if(!f){if(floats.length>10)return;const el=document.createElement('div');el.className='fl';$('fx').append(el);floats.push(f={el})}Object.assign(f,{on:true,p,t:0});f.el.textContent=txt;f.el.style.fontSize=(big>=20?26:17+Math.min(10,big*1.1))+'px';f.el.style.display='block'}
function floaty(dt){for(const f of floats){if(!f.on)continue;f.t+=dt;if(f.t>1.3){f.on=false;f.el.style.display='none';continue}pv.copy(f.p).project(cam);const x=clamp((pv.x*.5+.5)*W,40,W-40),y=clamp((-pv.y*.5+.5)*H,110,H-padB-20)-ss(0,1.3,f.t)*46;f.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(1+.5*Math.max(0,1-f.t*7)).toFixed(2)})`;f.el.style.opacity=pv.z>1?0:Math.min(1,(1.3-f.t)*3)}}
let callT=0;function call(n,c){$('call').hidden=false;$('cn').textContent=n;$('cx').textContent=c>1?'x'+c:'';$('call').className=c>6?'hot':c>3?'warm':'';$('call').style.animation='none';void $('call').offsetWidth;$('call').style.animation='';callT=1.7}
let banT=0;function banner(a,b){$('ban').hidden=false;$('b1').textContent=a;$('b2').textContent=b;$('ban').style.animation='none';void $('ban').offsetWidth;$('ban').style.animation='';banT=2.6}
let cardT=0;function bossCard(c){$('boss').hidden=false;$('s1').textContent=c[2];$('s2').textContent=c[3];cardT=c[1]}
let shownGold=0,uiT=0;const set=(el,k,v)=>{if(el['_'+k]!==v){el['_'+k]=v;k==='text'?el.textContent=v:k==='w'?el.style.width=v:k==='cls'?el.className=v:k==='hid'?el.hidden=v:0}};
function ui(dt){shownGold+=(S.gold-shownGold)*Math.min(1,dt*9);if(Math.abs(S.gold-shownGold)<1)shownGold=S.gold;set($('gold'),'text',E.fmt(shownGold));
  for(const[n,el]of[['callT','call'],['banT','ban'],['cardT','boss']]){if(n==='callT'&&callT>0){callT-=dt;if(callT<=0)$('call').hidden=true}if(n==='banT'&&banT>0){banT-=dt;if(banT<=0)$('ban').hidden=true}if(n==='cardT'&&cardT>0){cardT-=dt;if(cardT<=0)$('boss').hidden=true}}
  uiT-=dt;if(uiT>0)return;uiT=.12;set($('rate'),'text',E.fmt(S.rate*(S.boost?20:1))+' per second');set($('name'),'text',lookOf(S.tier));set($('tier'),'text','Tier '+S.tier+' of '+E.MAX_TIER);
  const nx=LOOKS.find(l=>l[0]>S.tier),pr=LOOKS.filter(l=>l[0]<=S.tier).pop();set($('bar'),'w',nx?((S.tier-pr[0])/(nx[0]-pr[0])*100).toFixed(0)+'%':'100%');set($('next'),'text',nx?'Next look: '+nx[1]+' at tier '+nx[0]:'Every look unlocked');
  const btn=(b,ok,cost,t1,t2)=>{const buy=ok&&S.gold>=cost&&!busy;set(b,'cls','up'+(ok?buy?' buy':' save':' lock'));set(b.children[1],'text',t1);set(b.children[2],'text',t2);set(b.querySelector('i'),'w',ok?Math.min(100,S.gold/cost*100).toFixed(0)+'%':'0%');b.setAttribute('aria-disabled',!buy)};
  const g=E.canGrade(S);btn($('grade'),g,E.gradeCost(S.tier),S.tier>=30?'Fully grown':g?'Gold per run x'+(E.perRun(S.tier+1,S.thrill)/E.perRun(S.tier,S.thrill)).toFixed(1):'Bridge of the giants',S.tier>=30?'Tier 30':g?E.fmt(E.gradeCost(S.tier)):'Needs all 8 thrills');
  const T=THRILLS[S.thrill],c=E.canThrill(S);btn($('thrill'),c,E.thrillCost(S.thrill),T?T.name:'Every thrill added',T?c?E.fmt(E.thrillCost(S.thrill)):'Needs tier '+T.at:'9 of 9');
  if(S.fps){const n=r.info.render;set($('fps'),'text',`${(1000/avg).toFixed(0)} fps · ${avg.toFixed(1)} ms · ${q} · ${n.calls} draws · ${(n.triangles/1000).toFixed(0)}k`)}set($('fps'),'hid',!S.fps)}
let busy=false,dirty=false;
function shudder(b){sound.play('no');if(!calm)b.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:180})}
async function grade(){const c=E.gradeCost(S.tier);if(busy||!E.canGrade(S)||S.gold<c)return shudder($('grade'));busy=true;S.gold-=c;S.tier++;dirty=true;uiT=0;const t=S.tier;
  if(!ready.has(t))$('name').textContent='Building…';const l=await want(t);ready.delete(t);swap(t,l);const big=LOOKS.find(x=>x[0]===t);sound.play(big?'big':'build');if(big)banner(big[1],'Tier '+t);busy=false;save(true);uiT=0;if(t<E.MAX_TIER)want(t+1)}
function swap(t,l){const c=cross&&cross.show,g=c&&c.ch.at(c.t),k=c&&(c.t-g.t0)/g.d,f0=c&&c.t/c.ch.T,fIn=line.map(a=>(Y.il-a.d)/Y.s),fOut=away.map(a=>a.d/Y.ol);place(t,l);line.forEach((a,i)=>{a.d=Math.max(0,Y.il-fIn[i]*Y.s);a.y=undefined});away.forEach((a,i)=>{if(!a.end)a.d=fOut[i]*Y.ol;a.y=undefined});
  if(c){const n=newShow(),m=g.name&&n.ch.segs.find(s=>s.name===g.name);n.seek(m?m.t0+m.d*k:f0*n.ch.T);n.ph=c.ph;cross.show=show=n;S.rate=rateOf(n)}else{const n=newShow();S.rate=rateOf(n);n.act(0,n.ch.pos(0),n.film?{root:new THREE.Object3D()}:true)}
  idleT=0;pop=0;if(!calm)shake=Math.max(shake,1);const d=Y.hw+2;for(let i=0;i<10;i++){const a=i/10*6.283;fx.add({n:9,kind:'dust',t:0,pw:1.7,sz:2.4},V(Math.cos(a)*5,.6,Math.sin(a)*d*1.3))}fx.wave({at:V(0,.9,0),s:d*2.4,c:'#ffe6a0',d:.7})}
function thrill(){const c=E.thrillCost(S.thrill);if(!E.canThrill(S)||S.gold<c)return shudder($('thrill'));S.gold-=c;const T=THRILLS[S.thrill++];dirty=true;uiT=0;sound.play('big');banner(T.name,'New thrill for the next adventurer');save(true)}
let idleT=0;
function rideOn(v){ride=v;document.body.classList.toggle('ride',v);$('ride').setAttribute('aria-pressed',v);$('ridet').textContent=v?'Overview':'Ride along';sound.play('tap')}

// ---------- saving
let db=null,ref=null,wrote=0,writing=false;const pack1=()=>({...S,gold:Math.floor(S.gold),at:Date.now()}),ahead=(a,b)=>(a.epoch||0)-(b.epoch||0)||(a.tier+a.thrill)-(b.tier+b.thrill)||a.gold-b.gold;
function save(now){S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(pack1()))}catch(e){}if(ref&&!writing&&(now||Date.now()-wrote>45e3)){writing=true;wrote=Date.now();ref.set(pack1()).catch(()=>{}).finally(()=>writing=false)}}
async function cloud(){try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;const id=await u.id();if(!id)return;const f=d.doc('data/users/'+id+'/save'),s=await f.get();if(s.metadata?.fromCache)return;if(s.exists){const o={...s.data()};if(good(o)&&ahead(o,S)>0){const t=S.tier;S={...fresh(),...o};syncSet();if(S.tier!==t){const l=await want(S.tier);ready.delete(S.tier);swap(S.tier,l);if(S.tier<E.MAX_TIER)want(S.tier+1)}away2(o.at)}}ref=f;db=d;save(true)}catch(e){}}
function away2(at){const s=(Date.now()-at)/1000,g=E.offline(S,s);if(g>0){S.gold+=g*(S.boost?20:1);dirty=true;$('wg').textContent='+'+E.fmt(g*(S.boost?20:1));const m=Math.min(s,E.OFF_CAP)/60;$('wt').textContent=`Your adventurers kept crossing for ${m<60?Math.round(m)+' minutes':(m/60).toFixed(1)+' hours'}${s>E.OFF_CAP?' (the most that counts)':''}, at a tenth of the speed.`;$('welcome').showModal()}else if(s>3&&S.rate)S.gold+=Math.floor(s*S.rate*E.OFF_RATE)}
let hid=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=Date.now();save(true)}else{last=0;if(hid)away2(hid);hid=0}});addEventListener('pagehide',()=>save(true));

// ---------- touch
const pts=new Map();let moved=0,pin=null;const cv=$('c');
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);pin=null;sound.start()});
const lift=e=>{pts.delete(e.pointerId);pin=null};cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||!Y)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(ride)return;
  if(pts.size===1){const k=baseDist()*view.zoom*.62/H*1.15,c=Math.cos(view.yaw),s=Math.sin(view.yaw),a=-dx*k,b=-dy*k*1.35;view.tx=clamp(view.tx+a*c+b*s,-Y.X*.45,Y.X*.45);view.tz=clamp(view.tz-a*s+b*c,Y.cz*.75,Y.shore*.75)}
  else{const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.atan2(a[1]-b[1],a[0]-b[0]);if(pin){view.tzoom=clamp(view.tzoom*pin.d/d,.32,1.25);let t=n-pin.n;if(t>3)t-=6.283;if(t<-3)t+=6.283;view.ty=clamp(view.ty+t*.5,-.9,1.3)}pin={d,n}}});
cv.addEventListener('wheel',e=>{e.preventDefault();view.tzoom=clamp(view.tzoom*Math.exp(e.deltaY*.0012),.32,1.25)},{passive:false});
for(const n of['gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault());
document.addEventListener('pointerdown',()=>sound.start(),true);document.addEventListener('pointerup',()=>sound.start(),true);
$('grade').onclick=grade;$('thrill').onclick=thrill;$('ride').onclick=()=>rideOn(!ride);$('gear').onclick=()=>{sound.play('tap');$('set').showModal()};$('wok').onclick=()=>{$('welcome').close();sound.play('chest')};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()});$('done').onclick=()=>$('set').close();
function syncSet(){$('osound').checked=sound.on=S.sound;$('ofps').checked=S.fps;$('oboost').checked=S.boost;for(const b of $('oq').children)b.setAttribute('aria-pressed',b.value===S.quality)}
$('osound').onchange=e=>{S.sound=sound.on=e.target.checked;save()};$('ofps').onchange=e=>{S.fps=e.target.checked;save()};$('oboost').onchange=e=>{S.boost=e.target.checked;save()};
$('oq').onclick=e=>{const v=e.target.value;if(!v)return;S.quality=v;setQ(v==='auto'?'high':v);slow=0;syncSet();save()};
let sure=0;$('reset').onclick=async()=>{if(Date.now()-sure>4000){sure=Date.now();$('reset').textContent='Tap again to erase everything';setTimeout(()=>$('reset').textContent='Start over',4000);return}sure=0;$('reset').textContent='Start over';S={...fresh(),epoch:(S.epoch||0)+1,sound:S.sound,quality:S.quality,fps:S.fps,boost:S.boost};shownGold=0;$('set').close();save(true);busy=true;const l=await want(1);ready.delete(1);cross=null;place(1,l);start(true);busy=false;want(2)};
addEventListener('resize',size);

// ---------- loop
let last=0,avg=16.7,slow=0,fr=0,winT=0,stop=false,saveT=0;
function tick(dt){pop=Math.min(1,pop+dt*3);if(land)land.scale.y=calm?1:1-.07*(1-pop)*Math.cos(pop*7);sim(dt);camera(dt);floaty(dt);ui(dt)}
function loop(t){if(stop)return;requestAnimationFrame(loop);if(document.hidden){last=0;return}const raw=last?t-last:16.7;last=t;const dt=Math.min(.05,raw/1000);tick(dt);draw();
  if(raw<400){avg=lerp(avg,raw,.05);fr++;winT+=raw;if(winT>2500){const m=winT/fr;fr=winT=0;if(S.quality==='auto'&&pop>=1){slow=m>21?slow+1:0;if(slow>=2&&q!=='low'){slow=0;setQ(ORDER[ORDER.indexOf(q)+1])}}}}
  saveT+=dt;if(saveT>5&&dirty){saveT=0;dirty=false;save()}}
async function boot(d){const had=read(),hot=d?.S;S={...fresh(),...(good(hot)?hot:good(had)?had:{})};syncSet();shownGold=S.gold;setQ(S.quality==='auto'?'high':S.quality);
  const step=(n,s)=>{$('lb').style.width=n+'%';if(s)$('lt').textContent=s};step(15);
  const[l,far,se]=await Promise.all([want(S.tier).then(x=>(step(55),x)),want('far').then(x=>(step(70),x)),want('sea')]);ready.clear();const F=meshes([...far,...se],mats);F.traverse(m=>{m.castShadow=false;m.receiveShadow=false;m.updateMatrix()});scene.add(F);
  place(S.tier,l);start(true);step(85,'Waking the adventurers');await new Promise(f=>setTimeout(f,20));
  // draw one of everything once, so nothing has to be prepared during play
  const warm=new THREE.Group(),g=l.find(o=>o.G)&&meshes([l.find(o=>o.G)],mats).children[0].geometry;for(const n of['solid','leaf','stone','metal','water','cloud','glow','beam']){for(const rs of[true,false]){const m=new THREE.Mesh(g,mats[n]);m.receiveShadow=rs;m.frustumCulled=false;warm.add(m)}}for(const f of[7,9,11,15,20]){const w=new THREE.Group();makeProps(f,mk,mats,layout(f),w);w.traverse(m=>{m.visible=true;m.frustumCulled=false});if(f===20||f===11)warm.add(w)}bird();bird();for(let i=0;i<3;i++)free(hero());
  scene.add(warm);tick(.016);const hidden=[];scene.traverse(o=>{if(!o.visible){hidden.push(o);o.visible=true}});for(const m of fx.m)m.count=1;r.shadowMap.needsUpdate=true;draw();for(const o of hidden)o.visible=false;for(const m of fx.m)m.count=0;drop2(warm);r.shadowMap.needsUpdate=true;
  if(had&&good(had)&&!hot)away2(had.at);S.rate=S.rate||0;step(100);padB=$('card').offsetHeight;$('load').classList.add('gone');setTimeout(()=>$('load').remove(),700);if(S.tier<E.MAX_TIER)want(S.tier+1);cloud();if(!TEST)requestAnimationFrame(loop)}
const drop2=g=>{g.removeFromParent();g.traverse(m=>m.isMesh&&!m.isInstancedMesh&&m.geometry.dispose())};
window.claude?.hot?.snapshot?.(()=>({S:pack1()}));
const go=d=>boot(d).catch(e=>{console.error(e);$('lt').textContent='Something went wrong while loading. Please reload the page.'});
window.claude?.hot?.ready?window.claude.hot.ready(go):go(window.claude?.hot?.data);
if(TEST)window.__g={U,get S(){return S},set gold(v){S.gold=v},E,r,view,tick,draw,grade,thrill,rideOn,want,cloudState:()=>({ref:!!ref}),get cross(){return cross},get q(){return q},get Y(){return Y},setQ,get line(){return line},get away(){return away},get busy(){return busy},scene,cam,save,away2,jump:async(t,th)=>{S.tier=t;S.thrill=th;const l=await want(t);ready.delete(t);swap(t,l)}};
