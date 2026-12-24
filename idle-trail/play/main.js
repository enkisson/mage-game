// The Gorge Crossing, playable. One loop: adventurers walk in, one crosses at a time, gold comes out, you make it bigger.
import * as THREE from 'three';
import {V,lerp,clamp,ss} from '../src/kit.js';
import {makeMats,skyDome} from '../src/look.js';
import {MOOD,pose} from '../src/film.js';
import {CLIPS} from '../src/clips.js';
import {layout,build,backdrop} from './land.js';
import {pack,packTier,meshes} from './pack.js';
import {maker,makeHero,makeEagle} from './actors.js';
import {basicClip,filmClip,makeProps,deckY,THRILLS,LOOKS,lookOf,BEHIND} from './routes.js';
import {Show,Fx} from './show.js';
import {makeDecor} from './decor.js';
import {makePost} from './post.js';
import {sound} from './sound.js';
import * as E from './economy.js';
import WORKER from 'worker:./worker.js';

const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,TEST=/[?#&]test/.test(location.href);
const KEY='gorge-crossing-1',fresh=()=>({v:2,epoch:0,gold:0,tier:1,lv:0,thrill:0,runs:0,rate:0,at:Date.now(),sound:true,quality:'auto',fps:false,boost:false});
const mend=o=>{if(o){if(!['auto','high','medium','low'].includes(o.quality))o.quality='auto';if(o.tier>=25&&o.thrill<8)o.thrill=8}return o},read=()=>{try{return mend(E.upgradeSave(JSON.parse(localStorage.getItem(KEY)||'null')))}catch(e){return null}},good=o=>o&&Number.isFinite(o.gold)&&o.tier>=1&&o.tier<=E.MAX_TIER&&o.lv>=0&&o.lv<=E.stepsOf(o.tier)&&o.thrill>=0&&o.thrill<=E.MAX_THRILL;
let S=fresh();

// ---------- picture
const QUAL={high:{dpr:1.5,ms:4,bloom:true,fx:1},medium:{dpr:1.25,ms:2,bloom:true,fx:.7},low:{dpr:1,ms:0,bloom:false,fx:.5}},ORDER=['high','medium','low'];
const r=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST});
r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;r.info.autoReset=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.4,1000),mats=makeMats({lite:true,fog:'#c4b6c0',fogR:[330,900],mist:'#c3d6e0',mistP:[-9,.06,.75,0],sky:1,haze:[110,330,.56,0]}),U=mats.U;
const SUN=V(.45,.75,.5).normalize(),sun=new THREE.DirectionalLight('#ffc88c',5.2),amb=new THREE.AmbientLight('#9aa4bc',.24);U.sD.value.copy(SUN);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0012;sun.shadow.normalBias=.16;scene.add(sun,sun.target,amb);
const sky=skyDome(U);scene.add(sky);const post=makePost(r);
let q='high',W=1,H=1,padB=0,resized=true;
// Resizing wipes the canvas to black, so it waits until just before a frame is drawn (see draw).
function size(){resized=false;W=innerWidth||W;H=innerHeight||H;const Q=QUAL[q],d=Math.min(devicePixelRatio||1,Q.dpr);r.setPixelRatio(d);r.setSize(W,H,false);post.size(Math.round(W*d),Math.round(H*d),Q.ms,Q.bloom);cam.aspect=W/H;padB=$('card').offsetHeight||200}
function setQ(n){q=n;if(fx)fx.k=QUAL[n].fx;resized=true}
const mood=(n,w)=>{const a=MOOD.day,b=MOOD[n]||a,L=(u,x,y)=>u.set(lerp(x[0],y[0],w),lerp(x[1],y[1],w),lerp(x[2],y[2],w));sun.intensity=5.2*lerp(1,b.sun,w);amb.intensity=.24*lerp(1,n==='black'?14:b.am,w);U.glK.value=lerp(1,n==='black'?1.7:b.gl,w);U.fogC.value.set(a.f).lerp(mC.set(b.f),w);U.mC.value.set(a.m).lerp(mC.set(b.m),w);L(U.sA.value,a.a,b.a);L(U.sB.value,a.b,b.b);L(U.sC.value,a.s,b.s);U.clK.value=lerp(a.cl,b.cl,w);U.rimK.value=lerp(a.rk,b.rk,w)},mC=new THREE.Color();

// ---------- land: each tier is built off to the side, the next one ahead of time
let wk=null;const jobs=new Map(),ready=new Map();
try{wk=new Worker(URL.createObjectURL(new Blob([WORKER],{type:'text/javascript'})));wk.onmessage=e=>{if(e.data.occ)e.data.l.occ=e.data.occ;jobs.get(e.data.id)?.(e.data.l);jobs.delete(e.data.id)};wk.onerror=()=>{wk=null;for(const[t,f]of jobs)f(here(t));jobs.clear()}}catch(e){wk=null}
const here=t=>t==='far'?pack(backdrop(),{sky:false,chunk:false}):packTier(build(t));
const want=t=>{if(!ready.has(t))ready.set(t,new Promise(f=>{if(wk){jobs.set(t,f);wk.postMessage({id:t,t});setTimeout(()=>{if(jobs.delete(t))f(here(t))},2e4)}else setTimeout(()=>f(here(t)),30)}));return ready.get(t)};

const mk=maker(mats),grp=new THREE.Group();scene.add(grp);let fx=new Fx(grp,mats,1);const decor=makeDecor(scene,mats);
let occ=null,paths={},Y=null,land=null,shown=0,P=null,filmAct=null,filmTh=-1,actT=null,pop=1;
const drop=o=>{o.traverse(m=>{m.geometry?.dispose();if(m.isInstancedMesh)m.dispose()});o.removeFromParent()};
function place(t,list){if(land)drop(land);occ=list.occ;paths={};land=meshes(list,mats);land.traverse(m=>m.updateMatrix());scene.add(land);shown=t;Y=layout(t);Y.t=t;Y.il=Y.inn.getLength();Y.ol=Y.out.getLength();Y.inn.getLengths(400);Y.out.getLengths(400);grp.scale.setScalar(Y.s);decor.place(Y);decor.set(S.tier,S.lv,E.stepsOf(S.tier),true);
  if(P){drop(P.box);P=null}const box=new THREE.Group();grp.add(box);
  if(t<25){P=makeProps(t,mk,mats,Y,box);P.box=box;if(filmAct){drop(filmAct.box);filmAct=null}}else{box.removeFromParent()}
  const e=Y.X*1.02;Object.assign(sun.shadow.camera,{left:-e,right:e,top:e,bottom:-e,near:1,far:420});sun.shadow.camera.updateProjectionMatrix();sun.target.position.set(0,0,-8);sun.position.copy(sun.target.position).addScaledVector(SUN,200);r.shadowMap.needsUpdate=true}
function newShow(){const t=shown,th=S.thrill,film=t>=25&&th>=8,clip=film?filmClip(th,t):basicClip(t,th,Y),s=new Show(clip,Y);s.film=film;s.th=th;
  if(film){if(filmTh!==th||!filmAct){if(filmAct)drop(filmAct.box);const box=new THREE.Group();grp.add(box);const act=clip.actors({mk,grp:box,ch:s.ch,mats,solo:clip.solo});filmAct={box,act};filmTh=th}s.act=(q,p,h)=>filmAct.act(q,p,h)}else{const f=clip.props(P);s.act=(q,p,h)=>f(q,p,h===true)}
  return s}
const rateOf=s=>E.perRun(S.tier,S.thrill,S.lv)/(s.dur+E.WAIT);
const path=s=>s.path||(s.path=paths[s.th]??=s.flow(occ,Y.s)); // worked out the first time someone rides along

// ---------- adventurers
const TYPES=['knight','wizard','barb'],pool=[],line=[],away=[];let moving=false,era=0,cross=null,cool=0,seq=0,show=null,idleShow=null,uT=0,chain=0;
const birds=[];let trail=0;
const hero=()=>{const ty=TYPES[seq++%3];let h=pool.find(p=>!p.busy&&p.type===ty);if(!h){h=makeHero(ty,mats,scene);pool.push(h)}h.busy=true;h.show(true);scene.add(h.root);return h},
  free=h=>{h.busy=false;h.show(false);h.root.removeFromParent()};
const spot=(c,len,d,o)=>{const k=clamp(d/len,0,1);c.getPointAt(k,o);const a=c.getTangentAt(k);return Math.atan2(a.x,a.z)};
function put(a,c,len,act,dt){const R=a.h.root,ry=spot(c,len,a.d,R.position),y=Y.floor(R.position.x,R.position.z);R.position.y=Math.max(y,R.position.z>Y.shore-4&&Math.abs(R.position.x-2.5)<2.4?1.02:-1);a.y=a.y===undefined?R.position.y:lerp(a.y,R.position.y,Math.min(1,dt*14));R.position.y=a.y;R.rotation.set(0,act==='cheer'?a.d*.7+Math.PI:ry,0);R.scale.setScalar(.74*Y.s*big());pose(a.h,act,uT,0,{},a.ph,uT)}
const big=()=>1+(Y.t>=20?.45:Y.t>=10?.25:0)*(1-rideK); // seen from above, heroes are drawn a little larger so they are easy to follow
const gapOf=()=>1.75*Y.s,speedOf=()=>3.7*Y.s;
function start(near){line.length=away.length=0;for(const h of pool)free(h);for(const b of birds){b.busy=false;b.g.visible=false}cross=null;cool=0;if(near)for(let i=0;i<3;i++)line.push({h:hero(),d:Y.il-.5-i*gapOf()*1.5,ph:i})}
const gain=n=>{if(moving)return 0;const v=n*(S.boost?20:1);S.gold+=v;dirty=true;return v};
function fire(ev,sh,quiet){const[t,k,a,b]=ev,ride=rideK>.5;if(k==='fx')fx.add(a,a.at.isVector3?a.at:a.at(a.t));else if(k==='wave')fx.wave(a);else if(k==='sfx')sound.play(a,Math.min(1.4,b)*(ride?.8:.32));else if(k==='shake'){if(!calm)shake=Math.max(shake,a*(ride?.5:.14))}else if(k==='flash'){if(!calm){flash={a:a[1]*(ride?.8:.12),d:a[3]||.35,t:0,c:new THREE.Color(a[2]||'#fff')}}}else if(k==='card'){if(ride)bossCard(a)}
  else if(k==='moment'){chain=b+1;const g=gain(E.moment(S.tier,Math.min(b,E.moments(S.tier,S.thrill)-1),S.lv));const p=grp.localToWorld(sh.ch.pos(sh.t).add(V(0,2.2,0)));float('+'+E.fmt(g),p,chain);call(a,chain);sound.play('coin',b);fx.add({n:10,kind:'coin',t:0},sh.ch.pos(sh.t).add(V(0,.8,0)))}}
const sg=V();
function sim(dt){uT+=dt;U.tm.value=uT;
  // the queue
  const G=gapOf(),v=speedOf(),N=S.tier<5?3:4;line.forEach((a,i)=>{const goal=Y.il-(i+(cross&&cross.show.t<.8?.7:0))*G,b=i?Math.min(goal,line[i-1].d-G):goal,go=b-a.d>.06;a.go=go;if(go){const s=Math.min(b-a.d,v*dt);a.d+=s;a.ph+=s/Y.s*2.6}put(a,Y.inn,Y.il,go?'run':'idle',dt)});
  if(line.length<N&&(!line.length||line.at(-1).d>G*1.6))line.push({h:hero(),d:0,ph:0});
  // one at a time
  cool-=dt;if(!cross&&!moving&&cool<=0&&!(rideK>.9&&glide.t<glide.d*.72)&&line[0]&&line[0].d>=Y.il-.08){const a=line.shift();show=newShow();cross={a,show};S.rate=rateOf(show);chain=0;grp.add(a.h.root)}
  if(cross){const c=cross.show,h=cross.a.h,on=c.step(dt,fire);c.hero(h,uT);h.root.scale.multiplyScalar(big());const p=h.root.position;if((trail-=dt)<0&&!['idle','freeze'].includes(c.ch.at(c.t).a)){trail=.045;fx.add({n:1,kind:'spark',t:0,sz:rideK>.5?1:2.4},p.clone().add(V(0,.7,0)))}c.act(c.t,p,h);if(!on){S.runs++;const g=gain(E.cross(S.tier,S.lv));float('+'+E.fmt(g),grp.localToWorld(p.clone().add(V(0,2.2,0))),0);cool=E.WAIT;const a=cross.a;a.d=0;a.ph=c.ph;scene.add(h.root);cross=null;idleShow=c;away.push(a);a.y=undefined;c.act(0,c.ch.pos(0),h);if(!c.film)c.act(0,p,true);put(a,Y.out,Y.ol,'run',dt)}}
  // to the treasure and home
  for(let i=away.length-1;i>=0;i--){const a=away[i];if(!a.end){const s=v*1.15*dt;a.d+=s;a.ph+=s/Y.s*2.6;put(a,Y.out,Y.ol,'run',dt);if(a.d>=Y.ol){a.end=.0001;const g=gain(E.chestGold(S.tier,S.lv));sg.set(Y.cx,Y.h(Y.cx,Y.cz)+4*Y.s*.5,Y.cz);float('+'+E.fmt(g),sg.clone().add(V(0,3,0)),20);sound.play('chest',rideK>.5?.2:.6);fx.add({n:46,kind:'coin',t:0,pw:1.2,sz:1.2},sg.clone().divideScalar(Y.s))}}
    else{a.end+=dt;const R=a.h.root;if(a.end<1){put(a,Y.out,Y.ol,'cheer',dt);a.p0=R.position.clone();if(!a.b){a.b=birds.find(b=>!b.busy)||bird();a.b.busy=true}}
      const k=(a.end-1)/2.6,b=a.b.g,e=Math.max(0,k),s=Y.s;b.visible=true;sg.copy(a.p0);if(k<0){const w=-k*2.6;sg.add(V(w*9*s,(2.0+w*w*5)*s,w*6*s))}else sg.add(V(-(e*e)*34,(2.0*s+e*e*46),-e*e*52));b.position.copy(sg);b.rotation.set(k<0?.25:-.25,k<0?Math.atan2(-9,-6):Math.atan2(-34,-52),0);b.scale.setScalar(1.05*s);b.flap(uT*8.5+i,k>1.6?.5:1);
      if(k>=0){R.position.set(b.position.x,b.position.y-1.95*s,b.position.z);R.rotation.set(0,b.rotation.y,0);pose(a.h,'hang',uT,0,{},a.ph,uT)}
      if(k>=1){b.visible=false;a.b.busy=false;free(a.h);away.splice(i,1)}}}
  // soft shadows under feet
  for(const h of pool){if(!h.busy)continue;h.root.updateMatrixWorld(true);const p=sg.setFromMatrixPosition(h.root.matrixWorld);let g=Y.floor(p.x,p.z);if(cross&&cross.a.h===h){const d=h.root.position;g=cross.show.ch.at(cross.show.t).free?-99:Math.max(g,d.y*Y.s-.02*Y.s)}else g=Math.max(g,Math.min(p.y,1.1));const hgt=p.y-g;h.blob.visible=hgt<6&&p.y>-3;if(h.blob.visible){h.blob.position.set(p.x,g+.06,p.z);h.blob.scale.setScalar(.62*Y.s*(1-hgt/9))}}
  if(decor.update(dt))r.shadowMap.needsUpdate=true;fx.update(dt,lc)}
const bird=()=>{const g=makeEagle(mk);g.traverse(m=>{m.castShadow=false});g.visible=false;scene.add(g);const b={g,busy:false};birds.push(b);return b};

// ---------- camera
const view={yaw:.42,pit:.72,zoom:1,x:0,z:0,tx:0,tz:0,tzoom:1,ty:.42},lc=V(),cp=V(),cl=V(),rp=V(),rl=V(),lastR={P:V(0,10,40),L:V()};let ride=false,rideK=0,shake=0,flash=null,shot=-1;
const baseDist=()=>(Y.t>=25?2.35:Y.t>=10?2.0:1.75)*(Y.shore-Y.cz)*Math.max(1,.62/(W/H)*.78);
const glide={src:null,show:null,raw:false,c:1,cP:V(),cL:V(),rP:V(),rL:V(),P:V(),L:V(),f:0,t:1,d:1,arc:null},arcs=[];for(const y of[3,7,12,18])for(const x of[0,5,-5,10,-10])arcs.push(V(x,y,0));
// the way back to the next adventurer: the lowest swing that misses the bridge, its towers and the trees
const solidAt=(x,y,z)=>{const o=occ;if(!o)return 0;const i=Math.floor(x)-o.X0,j=Math.floor(y)-o.Y0,q=Math.floor(z)-o.Z0;return i<0||j<0||q<0||i>=o.NX||j>=o.NY||q>=o.NZ?0:o.d[(j*o.NZ+q)*o.NX+i]};
function arc(A,B){let best=null,m=1e9;const p=V();arcs.forEach((a,n)=>{let c=n*.12+Math.abs(a.x)*.05;const v=a.clone().multiplyScalar(Y.s);for(let i=1;i<48;i++){const u=i/48,w=u*u*u*(u*(6*u-15)+10);p.lerpVectors(A,B,w).addScaledVector(v,Math.sin(u*Math.PI)**2);for(const[x,y,z,w]of[[0,0,0,2],[1.5,0,0,.7],[-1.5,0,0,.7],[0,-1.5,0,.7],[4,0,0,.4],[-4,0,0,.4],[4,0,-4,.4],[-4,0,-4,.4],[0,0,-5,.6]])if(solidAt(p.x+x,p.y+y,p.z+z))c+=w}if(c<m){m=c;best=v}});return best}
function camera(dt){const e=1-Math.exp(-dt*9);view.tx=clamp(view.tx,-Y.X*.45,Y.X*.45);view.tz=clamp(view.tz,Y.cz*.75,Y.shore*.75);view.x=lerp(view.x,view.tx,e);view.z=lerp(view.z,view.tz,e);view.zoom=lerp(view.zoom,view.tzoom,e);view.yaw=lerp(view.yaw,view.ty,e);
  const D=baseDist()*view.zoom*(1+.06*(1-pop)),mid=(Y.shore+Y.cz)/2*.62;cl.set(view.x,Y.t>=20?5:1,mid+view.z);cp.set(Math.sin(view.yaw)*Math.cos(view.pit)*D,Math.sin(view.pit)*D,Math.cos(view.yaw)*Math.cos(view.pit)*D).add(cl);let fov=34;
  if(cross&&cross.show.ch.at(cross.show.t).zone&&rideK!==+ride){rideK=+ride;glide.src=null;lastR.on=false;flash={a:1,d:.45,t:0,c:new THREE.Color('#1a0a12')}}else rideK=clamp(rideK+(ride?1:-1)*dt*(calm?99:1.6));const k=ss(0,1,rideK);let mn='day',mw=0;
  if(k>0){const h=cross?cross.a:line[0];if(h){const who=h.h;let f=54;
      if(cross){const c=cross.show;path(c);f=c.camera(rp,rl).fov;grp.localToWorld(rp);grp.localToWorld(rl);if(!c.ch.at(c.t).zone)rp.y=Math.max(rp.y,Y.h(rp.x,rp.z)+1.1);if(c.clip.mood){[mn,mw]=c.clip.mood(c.t)}}
      else{const p=who.root.position,s=Y.s;rl.set(p.x,p.y+.6*s,p.z);rp.set(p.x+BEHIND[0]*s,p.y+(BEHIND[1]+.1)*s,p.z+BEHIND[2]*s);rp.y=Math.max(rp.y,Y.h(rp.x,rp.z)+1.1)}
      // the crossing begins: ease from the waiting shot into the route's own camera
      if(cross&&glide.show!==cross.show){if(glide.src===who&&glide.raw){glide.cP.copy(glide.rP).sub(rp);glide.cL.copy(glide.rL).sub(rl);glide.c=0}glide.show=cross.show}
      if(glide.c<1){glide.c=Math.min(1,glide.c+dt/1.1);const w=1-ss(0,1,glide.c);rp.addScaledVector(glide.cP,w);rl.addScaledVector(glide.cL,w)}glide.rP.copy(rp);glide.rL.copy(rl);glide.raw=true;
      // Someone new to follow, or the scene changed under us: glide over instead of cutting.
      const src=who;if(src!==glide.src){glide.src=src;glide.c=1;if(lastR.on){glide.P.copy(lastR.P).sub(rp);glide.L.copy(lastR.L).sub(rl);glide.f=lastR.f-f;const d=glide.P.length();glide.t=0;glide.d=clamp(.9+d/46,.9,2.5);glide.arc=d>14?arc(lastR.P,rp):null}else glide.t=glide.d=1}
      if(glide.t<glide.d){glide.t+=dt;const u=clamp(glide.t/glide.d),w=1-u*u*u*(u*(6*u-15)+10);rp.addScaledVector(glide.P,w);const lu=clamp(u*1.5);rl.addScaledVector(glide.L,1-lu*lu*(3-2*lu));f+=glide.f*w;if(glide.arc)rp.addScaledVector(glide.arc,Math.sin(u*Math.PI)**2);rp.y=Math.max(rp.y,Y.h(rp.x,rp.z)+1.1)}
      lastR.P.copy(rp);lastR.L.copy(rl);lastR.f=f;lastR.on=true}
    cp.lerp(lastR.P,k);cl.lerp(lastR.L,k);fov=lerp(fov,Math.min(96,(lastR.f||54)*(W/H<.7?1.0:.8)),k);}else{lastR.on=false;glide.src=null}
  mood(mn,mw*k);U.haze.value.x=lerp(D*1.15,45,k);U.haze.value.y=lerp(420,330,k);
  shake*=Math.exp(-dt*5);if(shake>.01){const a=shake*.35*(k>.5?1:D*.012);cp.x+=Math.sin(uT*61)*a;cp.y+=Math.sin(uT*73+1)*a}
  cam.position.copy(cp);cam.fov=fov;cam.up.set(0,1,0);cam.lookAt(cl);const off=(padB-60)/2*(1-k)+(ride?30:0)*k;cam.setViewOffset(W,H,0,off,W,H);cam.updateMatrixWorld();lc.copy(cp);grp.worldToLocal(lc);sky.position.copy(cp)}
function draw(){post.F.fl.value.w=0;if(flash){const e=flash.t/flash.d;if(e>=1)flash=null;else post.F.fl.value.set(flash.c.r,flash.c.g,flash.c.b,flash.a*(1-e)**1.6)}
  r.info.reset();r.setRenderTarget(post.target);r.setClearColor(0,1);r.clear();r.render(scene,cam);post.run()}

// ---------- words and buttons
const floats=[],pv=V();let lastFloat=0;
function float(txt,p,big){if(document.hidden)return;let f=floats.find(o=>!o.on);if(!f){if(floats.length>10)return;const el=document.createElement('div');el.className='fl';$('fx').append(el);floats.push(f={el})}Object.assign(f,{on:true,p,t:0});f.el.textContent=txt;f.el.style.fontSize=(big>=20?26:17+Math.min(10,big*1.1))+'px';f.el.style.display='block'}
function floaty(dt){for(const f of floats){if(!f.on)continue;f.t+=dt;if(f.t>1.3){f.on=false;f.el.style.display='none';continue}pv.copy(f.p).project(cam);const x=clamp((pv.x*.5+.5)*W,40,W-40),y=clamp((-pv.y*.5+.5)*H,110,H-padB-20)-ss(0,1.3,f.t)*46;f.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(1+.5*Math.max(0,1-f.t*7)).toFixed(2)})`;f.el.style.opacity=pv.z>1||banT>0&&y<250?0:Math.min(1,(1.3-f.t)*3)}}
let callT=0;function call(n,c){$('call').hidden=false;$('cn').textContent=n;$('cx').textContent=c>1?'x'+c:'';$('call').className=c>6?'hot':c>3?'warm':'';$('call').style.animation='none';void $('call').offsetWidth;$('call').style.animation='';callT=1.7}
let banT=0;function banner(a,b){$('ban').hidden=false;$('b1').textContent=a;$('b2').textContent=b;$('ban').style.animation='none';void $('ban').offsetWidth;$('ban').style.animation='';banT=2.6}
let cardT=0;function bossCard(c){$('boss').hidden=false;$('s1').textContent=c[2];$('s2').textContent=c[3];cardT=c[1]}
let shownGold=0,uiT=0;const set=(el,k,v)=>{if(el['_'+k]!==v){el['_'+k]=v;k==='text'?el.textContent=v:k==='w'?el.style.width=v:k==='cls'?el.className=v:k==='hid'?el.hidden=v:0}};
function ui(dt){shownGold+=(S.gold-shownGold)*Math.min(1,dt*9);if(Math.abs(S.gold-shownGold)<1)shownGold=S.gold;set($('gold'),'text',E.fmt(shownGold));
  for(const[n,el]of[['callT','call'],['banT','ban'],['cardT','boss']]){if(n==='callT'&&callT>0){callT-=dt;if(callT<=0)$('call').hidden=true}if(n==='banT'&&banT>0){banT-=dt;if(banT<=0)$('ban').hidden=true}if(n==='cardT'&&cardT>0){cardT-=dt;if(cardT<=0)$('boss').hidden=true}}
  uiT-=dt;if(uiT>0)return;uiT=.12;set($('rate'),'text',E.fmt(S.rate*(S.boost?20:1))+' per second');set($('name'),'text',lookOf(S.tier));set($('tier'),'text','Tier '+S.tier+' of '+E.MAX_TIER);
  const nx=LOOKS.find(l=>l[0]>S.tier),N=E.stepsOf(S.tier);set($('bar'),'w',N?(S.lv/N*100).toFixed(1)+'%':'100%');set($('next'),'text',N?S.lv+' of '+N+' to tier '+(S.tier+1):'Fully grown');set($('look'),'text',nx?nx[1]+' at tier '+nx[0]:'Every look unlocked');
  const btn=(b,ok,cost,t1,t2)=>{const buy=ok&&S.gold>=cost&&!busy;set(b,'cls','up'+(ok?buy?' buy':' save':' lock'));set(b.children[1],'text',t1);set(b.children[2],'text',t2);set(b.querySelector('i'),'w',ok?Math.min(100,S.gold/cost*100).toFixed(0)+'%':'0%');b.setAttribute('aria-disabled',!buy)};
  const g=E.canGrade(S),top=S.tier>=30,c1=top?1:E.stepCost(S.tier,S.lv),last=S.lv===N-1;btn($('grade'),g,c1,top?'Fully grown':g?last?'Builds tier '+(S.tier+1)+'!':'+'+E.fmt(E.perRun(S.tier,S.thrill,S.lv+1)-E.perRun(S.tier,S.thrill,S.lv))+' gold per run':'Bridge of the giants',top?'Tier 30':g?E.fmt(c1):'Needs all 8 thrills');
  const T=THRILLS[S.thrill],c=E.canThrill(S);btn($('thrill'),c,E.thrillCost(S.thrill),T?T.name:'Every thrill added',T?c?E.fmt(E.thrillCost(S.thrill)):'Needs tier '+T.at:'9 of 9');
  if(S.fps){const n=r.info.render;set($('fps'),'text',`${(1000/avg).toFixed(0)} fps · ${avg.toFixed(1)} ms · ${q} · ${n.calls} draws · ${(n.triangles/1000).toFixed(0)}k`)}set($('fps'),'hid',!S.fps)}
let busy=false,dirty=false;
function shudder(b){sound.play('no');if(!calm)b.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:180})}
// Grandeur: buys up to n small upgrades. The last one in a tier builds the next tier.
let glint=0;
function grade(n=1){let got=0;while(got<n&&!busy&&E.canGrade(S)&&S.gold>=E.stepCost(S.tier,S.lv)){S.gold-=E.stepCost(S.tier,S.lv);S.lv++;got++;if(S.lv>=E.stepsOf(S.tier)){tierUp();break}}
  if(!got)return 0;dirty=true;uiT=0;const s=show||idleShow;if(s)S.rate=rateOf(s);if(!busy){for(const p of decor.set(S.tier,S.lv,E.stepsOf(S.tier))){fx.add({n:14,kind:'gold',t:0,pw:.7,sz:1.4},p.clone().divideScalar(Y.s).add(V(0,.6,0)));sound.play('chime',.8)}sound.play('coin',Math.floor(S.lv/E.stepsOf(S.tier)*12));if(uT-glint>.09){glint=uT;const a=Math.random()*6.283;fx.add({n:5,kind:'gold',t:0,pw:.6,sz:1.3},V(Math.cos(a)*2.6,deckY(S.tier,0,Y)+.5,Math.sin(a)*Y.L));if(!calm)$('grade').animate([{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:110})}}return got}
async function tierUp(){busy=true;S.tier++;S.lv=0;const t=S.tier,e=era;uiT=0;if(!ready.has(t))$('name').textContent='Building…';const l=await want(t);if(e!==era)return;ready.delete(t);swap(t,l);const big=LOOKS.find(x=>x[0]===t);sound.play(big?'big':'build');banner(big?big[1]:'Tier '+t,big?'Tier '+t:'The bridge grows');busy=false;save(true);uiT=0;if(t<E.MAX_TIER)want(t+1)}
// Hold the button to keep buying, faster and faster. It lets go when a new tier is built.
let held=null;const letGo=()=>{held=null};
function hold(dt){if(!held)return;if(S.tier!==held.tier||busy)return letGo();held.t+=dt;if(held.t<.32)return;held.n+=dt*Math.min(12*1.9**(held.t-.32),Math.max(12,E.stepsOf(S.tier)/2.5));const n=Math.floor(held.n);if(n){held.n-=n;grade(n)}}
function swap(t,l){const c=cross&&cross.show,g=c&&c.ch.at(c.t),k=c&&(c.t-g.t0)/g.d,f0=c&&c.t/c.ch.T,fIn=line.map(a=>(Y.il-a.d)/Y.s),fOut=away.map(a=>a.d/Y.ol);place(t,l);line.forEach((a,i)=>{a.d=Math.max(0,Y.il-fIn[i]*Y.s);a.y=undefined});away.forEach((a,i)=>{if(!a.end)a.d=fOut[i]*Y.ol;a.y=undefined});
  if(c){glide.src=null;glide.raw=false;const n=newShow(),m=g.name&&n.ch.segs.find(s=>s.name===g.name);n.seek(m?m.t0+m.d*k:f0*n.ch.T);n.ph=c.ph;cross.show=show=n;S.rate=rateOf(n)}else{const n=newShow();S.rate=rateOf(n);n.act(0,n.ch.pos(0),n.film?{root:new THREE.Object3D()}:true)}
  pop=0;if(!calm)shake=Math.max(shake,1);const d=Y.hw+2;for(let i=0;i<10;i++){const a=i/10*6.283;fx.add({n:9,kind:'dust',t:0,pw:1.7,sz:2.4},V(Math.cos(a)*5,.6,Math.sin(a)*d*1.3))}fx.wave({at:V(0,.9,0),s:d*2.4,c:'#ffe6a0',d:.7})}
function thrill(){const c=E.thrillCost(S.thrill);if(!E.canThrill(S)||S.gold<c)return shudder($('thrill'));S.gold-=c;const T=THRILLS[S.thrill++];dirty=true;uiT=0;sound.play('big');banner(T.name,'New thrill for the next adventurer');save(true)}
function rideOn(v){ride=v;document.body.classList.toggle('ride',v);$('ride').setAttribute('aria-pressed',v);$('ridet').textContent=v?'Overview':'Ride along';sound.play('tap')}

// ---------- saving
let db=null,ref=null,wrote=0,writing=false;const pack1=()=>({...S,gold:Math.floor(S.gold),at:Date.now()}),ahead=(a,b)=>(a.epoch||0)-(b.epoch||0)||(a.tier+a.thrill)-(b.tier+b.thrill)||a.lv-b.lv||a.gold-b.gold;
const further=(a,b)=>(a.epoch||0)-(b.epoch||0)||(a.tier+a.thrill)-(b.tier+b.thrill)||a.lv-b.lv;
let owed=false,pulling=false;
function save(now){S.at=Date.now();if(!moving){const o=read();if(good(o)&&further(o,S)>0)return}try{localStorage.setItem(KEY,JSON.stringify(pack1()))}catch(e){}
  if(!ref||!(now||Date.now()-wrote>45e3))return;if(writing||pulling){owed=true;return}writing=true;owed=false;wrote=Date.now();ref.set(pack1()).catch(()=>{}).finally(()=>{writing=false;if(owed){owed=false;save(true)}})}
// Takes over a game that is further along than this one.
async function adopt(o){while(busy)await new Promise(f=>setTimeout(f,50));if(ahead(o,S)<=0)return;const t=S.tier;S={...fresh(),...o};syncSet();setQ(S.quality==='auto'?'high':S.quality);uiT=0;if(S.tier!==t){era++;busy=true;const l=await want(S.tier);ready.delete(S.tier);swap(S.tier,l);busy=false;if(S.tier<E.MAX_TIER)want(S.tier+1)}else decor.set(S.tier,S.lv,E.stepsOf(S.tier),true);const c=show||idleShow;if(c)S.rate=rateOf(c);away2(o.at)}
async function pull(f){pulling=true;try{const s=await f.get();if(s.metadata?.fromCache)return false;if(s.exists){const o=mend(E.upgradeSave({...s.data()}));if(good(o)&&further(o,S)>0)await adopt(o)}return true}finally{pulling=false;if(owed){owed=false;save(true)}}}
async function cloud(){try{const c=window.claude;if(!c?.use)return;const[d,u]=await Promise.all([c.use('db'),c.use('user')]);if(!d||!u)return;const id=await u.id();if(!id)return;const f=d.doc('data/users/'+id+'/save');if(!await pull(f))return;ref=f;db=d;save(true)}catch(e){}}
async function awake(at){const o=read();if(good(o)&&further(o,S)>0)await adopt(o);else away2(at);if(ref&&Date.now()-at>2e4)await pull(ref).catch(()=>{})}
function away2(at){const s=(Date.now()-at)/1000,g=E.offline(S,s);if(g>0){S.gold+=g*(S.boost?20:1);dirty=true;$('wg').textContent='+'+E.fmt(g*(S.boost?20:1));const m=Math.min(s,E.OFF_CAP)/60;$('wt').textContent=`Your adventurers kept crossing for ${m<60?Math.round(m)+' minutes':(m/60).toFixed(1)+' hours'}${s>E.OFF_CAP?' (the most that counts)':''}, at a tenth of the speed.`;if(!$('welcome').open)$('welcome').showModal()}else if(s>3&&S.rate)S.gold+=Math.floor(s*S.rate*E.OFF_RATE)}
let hid=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=Date.now();letGo();save(true)}else{last=0;if(hid)awake(hid);hid=0}});addEventListener('pagehide',()=>save(true));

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
$('grade').addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();if(held)return;const t=S.tier;if(grade()){if(S.tier===t)held={t:0,n:0,tier:t,id:e.pointerId}}else if(!busy)shudder($('grade'))});for(const n of['pointerup','pointercancel','pointerleave'])$('grade').addEventListener(n,e=>{if(held&&e.pointerId===held.id)letGo()});
$('grade').addEventListener('pointermove',e=>{if(!held||e.pointerId!==held.id)return;const b=$('grade').getBoundingClientRect();if(e.clientX<b.left-24||e.clientX>b.right+24||e.clientY<b.top-24||e.clientY>b.bottom+24)letGo()});addEventListener('blur',letGo);
$('grade').onclick=e=>{if(!e.detail&&!grade())shudder($('grade'))}; // keyboard and screen readers
$('grade').oncontextmenu=e=>e.preventDefault();$('thrill').onclick=thrill;$('ride').onclick=()=>rideOn(!ride);$('gear').onclick=()=>{sound.play('tap');$('set').showModal()};$('wok').onclick=()=>{$('welcome').close();sound.play('chest')};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()});$('done').onclick=()=>$('set').close();
function syncSet(){$('osound').checked=sound.on=S.sound;$('ofps').checked=S.fps;$('oboost').checked=S.boost;for(const b of $('oq').children)b.setAttribute('aria-pressed',b.value===S.quality)}
$('osound').onchange=e=>{S.sound=sound.on=e.target.checked;save()};$('ofps').onchange=e=>{S.fps=e.target.checked;save()};$('oboost').onchange=e=>{S.boost=e.target.checked;save()};
$('oq').onclick=e=>{const v=e.target.value;if(!v)return;S.quality=v;setQ(v==='auto'?'high':v);slow=0;syncSet();save()};
let sure=0;$('reset').onclick=async()=>{if(Date.now()-sure>4000){sure=Date.now();$('reset').textContent='Tap again to erase everything';setTimeout(()=>$('reset').textContent='Start over',4000);return}sure=0;$('reset').textContent='Start over';S={...fresh(),epoch:(S.epoch||0)+1,sound:S.sound,quality:S.quality,fps:S.fps,boost:S.boost};shownGold=0;$('set').close();era++;moving=busy=true;letGo();save(true);const l=await want(1);ready.delete(1);cross=null;place(1,l);start(true);Object.assign(view,{x:0,z:0,tx:0,tz:0,zoom:1,tzoom:1});glide.src=null;lastR.on=false;S.rate=0;moving=busy=false;uiT=0;want(2)};
addEventListener('resize',()=>{resized=true});
$('c').addEventListener('webglcontextrestored',()=>{r.shadowMap.needsUpdate=true;resized=true});

// ---------- loop
let held30=false,was=0,calmT=0,tries=0,last=0,avg=16.7,slow=0,fr=0,winT=0,stop=false,saveT=0;
function tick(dt){if(resized)size();pop=Math.min(1,pop+dt*3);if(land)land.scale.y=calm?1:1-.07*(1-pop)*Math.cos(pop*7);sim(dt);camera(dt);floaty(dt);hold(dt);ui(dt);if(flash)flash.t+=dt}
function loop(t){if(stop)return;requestAnimationFrame(loop);if(document.hidden){last=0;return}const raw=last?t-last:16.7;last=t;const dt=Math.min(.05,raw/1000);tick(dt);draw();
  if(raw<400){avg=lerp(avg,raw,.05);fr++;winT+=raw;if(winT>2500){const m=winT/fr;fr=winT=0;if(S.quality==='auto'&&pop>=1){const lim=held30?38:21;slow=m>lim?slow+1:0;calmT=m<18.5?calmT+1:0;if(slow>=2&&q!=='low'){slow=0;if(q==='high')was=m;setQ(ORDER[ORDER.indexOf(q)+1])}else if(slow>=3&&q==='low'&&!held30&&m>31&&m<36&&Math.abs(m-was)<2){slow=0;held30=true;setQ('high')}else if(calmT>=24&&q!=='high'&&tries<2){calmT=0;tries++;setQ(ORDER[ORDER.indexOf(q)-1])}}}}
  saveT+=dt;if(saveT>5&&dirty){saveT=0;dirty=false;save()}}
async function boot(d){const had=read(),hot=E.upgradeSave(d?.S);S={...fresh(),...(good(hot)?hot:good(had)?had:{})};syncSet();shownGold=S.gold;setQ(S.quality==='auto'?'high':S.quality);size();
  const step=(n,s)=>{$('lb').style.width=n+'%';if(s)$('lt').textContent=s};step(15);
  const[l,far]=await Promise.all([want(S.tier).then(x=>(step(55),x)),want('far').then(x=>(step(70),x))]);ready.clear();const F=meshes(far,mats);F.traverse(m=>{m.castShadow=false;m.receiveShadow=false;m.updateMatrix()});scene.add(F);
  place(S.tier,l);start(true);step(85,'Waking the adventurers');await new Promise(f=>setTimeout(f,20));
  // draw one of everything once, so nothing has to be prepared during play
  const warm=new THREE.Group(),g=l.find(o=>o.G)&&meshes([l.find(o=>o.G)],mats).children[0].geometry;for(const n of['solid','leaf','stone','metal','water','cloud','glow','beam']){for(const rs of[true,false]){const m=new THREE.Mesh(g,mats[n]);m.receiveShadow=rs;m.frustumCulled=false;warm.add(m)}}for(const f of[7,9,11,15,20]){const w=new THREE.Group();makeProps(f,mk,mats,layout(f),w);w.traverse(m=>{m.visible=true;m.frustumCulled=false});if(f===20||f===11)warm.add(w)}bird();bird();for(let i=0;i<3;i++)free(hero());
  scene.add(warm);tick(.016);const hidden=[];scene.traverse(o=>{if(!o.visible){hidden.push(o);o.visible=true}});for(const m of[...fx.m,...decor.meshes])m.count=1;r.shadowMap.needsUpdate=true;draw();for(const o of hidden)o.visible=false;for(const m of fx.m)m.count=0;decor.set(S.tier,S.lv,E.stepsOf(S.tier),true);drop2(warm);r.shadowMap.needsUpdate=true;
  if(had&&good(had)&&!hot)away2(had.at);S.rate=S.rate||0;step(100);padB=$('card').offsetHeight;$('load').classList.add('gone');setTimeout(()=>$('load').remove(),700);if(S.tier<E.MAX_TIER)want(S.tier+1);cloud();if(!TEST||/test-live/.test(location.href))requestAnimationFrame(loop)}
const drop2=g=>{g.removeFromParent();g.traverse(m=>m.isMesh&&!m.isInstancedMesh&&m.geometry.dispose())};
window.claude?.hot?.snapshot?.(()=>({S:pack1()}));
const go=d=>boot(d).catch(e=>{console.error(e);$('lt').textContent='Something went wrong while loading. Please reload the page.'});
window.claude?.hot?.ready?window.claude.hot.ready(go):go(window.claude?.hot?.data);
if(TEST)window.__g={U,birds,get S(){return S},set gold(v){S.gold=v},E,r,view,tick,draw,grade,thrill,rideOn,want,cloudState:()=>({ref:!!ref}),get cross(){return cross},get q(){return q},get Y(){return Y},setQ,get line(){return line},get away(){return away},get busy(){return busy},scene,cam,save,away2,get lastR(){return lastR},get solidAt(){return solidAt},get glide(){return glide},decor,paths:()=>paths,jump:async(t,th,lv=0)=>{S.tier=t;S.thrill=th;S.lv=lv;const l=await want(t);ready.delete(t);swap(t,l)}};
