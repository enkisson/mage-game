// Heroes and moving props. Each one is a single draw: parts are merged and moved with bones.
import * as THREE from 'three';
import {Builder,V} from '../src/kit.js';
import {rig} from '../src/film.js';
import {MOVE,LAND,makeGear} from './ways.js';
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// merge a builder's layers into one lit geometry; glowing parts light themselves
function flat(B,M,bone,out){const a=V(),b=V(),c=V(),n=V(),d=V(),nm=new THREE.Matrix3().getNormalMatrix(M);
  for(const[k,l]of Object.entries(B.L)){if(k==='beam')continue;const gw=k==='glow',m=gw?.62:k==='metal'?1.12:1;for(let i=0;i<l.p.length;i+=9){a.set(l.p[i],l.p[i+1],l.p[i+2]);b.set(l.p[i+3],l.p[i+4],l.p[i+5]);c.set(l.p[i+6],l.p[i+7],l.p[i+8]);n.copy(b).sub(a).cross(d.copy(c).sub(a)).normalize().applyMatrix3(nm).normalize();
    const q=n.y*.5+.5,s=k==='metal'?.24+.4*q:.16+.3*q;for(const[j,v]of[[0,a],[3,b],[6,c]]){v.applyMatrix4(M);out.p.push(v.x,v.y,v.z);out.n.push(n.x,n.y,n.z);out.c.push(l.c[i+j]*m,l.c[i+j+1]*m,l.c[i+j+2]*m);gw?out.g.push(1.3,1.3,1.3):out.g.push(s*.78,s*.9,s*1.25);if(bone>=0){out.i.push(bone,0,0,0);out.w.push(1,0,0,0)}}}}}
const buf=()=>({p:[],n:[],c:[],g:[],i:[],w:[]}),geo=o=>{const g=new THREE.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));f('position',o.p,3);f('normal',o.n,3);f('color',o.c,3);f('gl',o.g,3);if(o.i.length){g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(o.i,4));f('skinWeight',o.w,4)}return g};
const I=new THREE.Matrix4();
export const solidGeo=(fn,seed=7)=>{const B=new Builder(seed);fn(B);const o=buf();flat(B,I,-1,o);return geo(o)};
// drop-in replacement for the film's mesh maker
export const maker=mats=>(fn,seed=7)=>{const g=new THREE.Group(),m=new THREE.Mesh(solidGeo(fn,seed),mats.actor.solid);m.receiveShadow=true;g.add(m);return g};
const KIT={};
function kit(type){if(KIT[type])return KIT[type];const raw=fn=>{const o=new THREE.Object3D(),B=new Builder(7);fn(B);o.userData.B=B;return o},r=rig(type,raw);r.root.updateMatrixWorld(true);const bones=[],o=buf();r.root.traverse(g=>{if(g.isGroup)bones.push(g)});r.root.traverse(q=>{if(q.userData.B){let p=q.parent;flat(q.userData.B,q.matrixWorld,bones.indexOf(p),o)}});
  return KIT[type]={g:geo(o),inv:bones.map(b=>b.matrixWorld.clone().invert())}}
// golden adventurers share the shape and only change colour
export const gild=(g,k=1)=>{const c=g.attributes.color;for(let i=0;i<c.count;i++){const l=.3*c.getX(i)+.59*c.getY(i)+.11*c.getZ(i),b=.34+1.15*Math.min(1,l);c.setXYZ(i,1.35*b*k,.86*b*k*(k<1?.94:1),.2*b*k)}const e=g.attributes.gl;for(let i=0;i<e.count;i++)e.setXYZ(i,e.getX(i)*(k<1?1:1.7),e.getY(i)*(k<1?.9:1.5),e.getZ(i)*(k<1?.6:1.1));return g},gilded=k=>k.gold??=gild(k.g.clone());
// How each kind of adventurer does things: a trail, a landing, and their own way of tumbling
const air=a=>a==='jump'||a==='flip'||a==='skyfall'||a==='way',fl=u=>Math.sin(u*17)*.13+Math.sin(u*29)*.05,T2=Math.PI*2;
const style=(trail,pw,sz,land,pose,during)=>({trail,pw,sz,pose,flair(fx,h,seg,c,x){const p=h.root.position,L=x.seg;x.seg=seg;if(L&&L!==seg&&air(L.a)&&!air(seg.a)&&seg.a!=='surf'&&seg.a!=='hang'&&!seg.free)(L.a==='way'?LAND[h.type]:land)(fx,p.clone().add(V(0,.1,0)));if(during&&air(seg.a)&&Math.random()<.35)during(fx,p.clone().add(V(0,.8,0)))}});
export const STYLE={
  knight:style('spark',1,1,(f,p)=>f.wave({at:p,s:1.2,c:'#cfe0ff',d:.45}),undefined),
  // floats and twirls instead of tumbling
  wizard:style('blue',.1,.5,(f,p)=>f.add({n:14,kind:'blue',t:0,pw:.45,sz:.8},p),(r,a,t,k,seg)=>{if(a!=='flip')return;const e=ss(seg.late||.04,.95,k);r.mid.rotation.set(.35*Math.sin(k*Math.PI),(seg.spin||1)*T2*2*e,0);r.armL.rotation.set(-2.5,0,-.9);r.armR.rotation.set(-2.5,0,.9);r.legL.rotation.set(-.35,0,-.1);r.legR.rotation.set(.3,0,.1);r.shinL.rotation.x=.9;r.shinR.rotation.x=.7;r.torso.rotation.x=0;r.cape.rotation.x=1.25},(f,p)=>f.add({n:1,kind:'blue',t:0,pw:.25,sz:.8},p)),
  // whirls the axe round on the way over
  barb:style('ember',.1,.9,(f,p)=>f.add({n:16,kind:'ember',t:0,pw:.5,sz:1.1},p),(r,a,t,k,seg)=>{if(a!=='flip')return;const e=ss(seg.late||.1,.9,k);r.torso.rotation.y=T2*2*e;r.armR.rotation.set(-1.5,0,1.35);r.armL.rotation.set(-1.3,0,-1.3);r.foreR.rotation.x=-.1}),
  // light on their feet: a twisting layout, arms out
  elf:style('leaf',.16,.45,(f,p)=>f.add({n:9,kind:'leaf',t:0,pw:.8,sz:.8},p),(r,a,t,k,seg,ph,u)=>{if(a==='flip'){const e=ss(seg.late||.05,.93,k);r.mid.rotation.y=T2*e;const o=Math.sin(k*Math.PI);r.legL.rotation.x=-1.7+1.5*o;r.legR.rotation.x=-1.6+1.6*o;r.shinL.rotation.x=.25+(1-o)*.8;r.shinR.rotation.x=.2+(1-o)*.7;r.torso.rotation.x=.1;r.armL.rotation.set(-.4,0,-1.45);r.armR.rotation.set(-.4,0,1.45)}else if(a==='run')r.torso.rotation.x=.34}),
  // a cannonball that spins twice as fast and lands like a hammer
  dwarf:style('dust',.06,.22,(f,p)=>{f.wave({at:p,s:1.9,c:'#ffb45a',d:.5});f.add({n:7,kind:'rock',t:0,pw:.55,sz:.55},p);f.add({n:7,kind:'dust',t:0,pw:.8,sz:1},p)},(r,a,t,k,seg)=>{if(a==='land'||a==='slide')r.mid.position.y+=.05;if(a!=='flip')return;r.mid.rotation.x=(seg.spin||1)*T2*2*ss(seg.late||.03,.95,k);r.legL.rotation.x=r.legR.rotation.x=-2;r.shinL.rotation.x=r.shinR.rotation.x=2.2;r.torso.rotation.x=.7}),
  // the horse does everything the knight does
  rider:style('dust',.1,.35,(f,p)=>f.add({n:12,kind:'dust',t:0,pw:1,sz:1},p),(r,a,t,k,seg,ph,u)=>{const h=r.horse,L=h.legs,go=a==='run'||a==='tip'||a==='walk'||a==='way',S=(i,x,y)=>{L[i][0].rotation.x=x;L[i][1].rotation.x=y},w=ph*.62;for(const[l,q]of[[r.legL,-1],[r.legR,1]])l.rotation.set(-.75,0,q*.55);r.shinL.rotation.x=r.shinR.rotation.x=.85;h.trunk.rotation.set(0,0,0);h.neck.rotation.set(0,0,0);h.tail.rotation.set(.2+fl(u)*2,0,0);
    if(go){const s=Math.sin(w),c=Math.cos(w);S(0,-s*.95-.1,.5+.6*Math.max(0,c));S(1,-Math.sin(w+.5)*.95-.1,.5+.6*Math.max(0,Math.cos(w+.5)));S(2,Math.sin(w+.3)*.9,.4+.5*Math.max(0,-c));S(3,Math.sin(w+.8)*.9,.4+.5*Math.max(0,-Math.cos(w+.8)));r.mid.position.y=.74+.12*Math.abs(c);r.mid.rotation.x=.09*s;h.neck.rotation.x=.16*c+.1;h.tail.rotation.x=.9+fl(u)*2;r.torso.rotation.set(.3,0,0);r.armL.rotation.set(-.9,0,-.15);r.armR.rotation.set(-1.9+.15*s,0,.3)}
    else if(air(a)||a==='nova'||a==='glide'||a==='slash'){const o=Math.sin(Math.min(1,k)*Math.PI);S(0,-1.35*o-.2,1.5*o+.1);S(1,-1.1*o-.2,1.3*o+.1);S(2,.95*o,.5);S(3,1.15*o,.4);h.tail.rotation.x=1.1;h.neck.rotation.x=-.2*o;if(a==='skyfall'){r.mid.rotation.set(.45+.08*Math.sin(u*3),0,0);S(0,-1.1,.5);S(1,-.95,.4);S(2,.9,.3);S(3,1.0,.3);r.torso.rotation.set(.35,0,0);r.armL.rotation.set(-.9,0,-.2);r.armR.rotation.set(-2.5,0,.3);r.head.rotation.x=-.3}}
    else if(a==='hang'){r.mid.position.y=.72-.55;const q=Math.sin(u*7);S(0,-.5+q*.6,.9);S(1,-.5-q*.6,.9);S(2,.2-q*.6,.7);S(3,.2+q*.6,.7);h.neck.rotation.x=-.25;r.armR.rotation.set(-.4,0,.3)}
    else if(a==='slide'){r.mid.rotation.x=-.5;r.mid.position.y=.5;S(0,-1.2,.1);S(1,-1.05,.1);S(2,-1.25,1.2);S(3,-1.15,1.1);h.neck.rotation.x=.5;r.torso.rotation.x=-.75;r.head.rotation.x=.5}
    else if(a==='cheer'||a==='charge'){const j=a==='charge'?ss(0,.7,k):Math.abs(Math.sin(t*5));r.mid.rotation.x=-.5*j;r.mid.position.y=.72+.12*j;S(0,-1.2*j,1.4*j);S(1,-.9*j,1.6*j);S(2,.45*j,0);S(3,.45*j,0)}
    else{const q=Math.sin(u*2.2);S(0,0,0);S(1,Math.max(0,q)*-.5,Math.max(0,q)*.8);S(2,0,0);S(3,0,0);h.neck.rotation.x=.12*Math.sin(u*1.3);r.mid.position.y=Math.max(r.mid.position.y,.7)}})};
const blobG=new THREE.CircleGeometry(1,18).rotateX(-Math.PI/2),blobM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;void main(){float r=dot(p,p);gl_FragColor=vec4(.05,.05,.12,.5*(1.-r)*(1.-r*.3));}'});
export function makeHero(type,mats,scene,gold=false,mk=null){const k=kit(type),none=()=>new THREE.Object3D(),r=rig(type,none),bones=[];r.root.traverse(g=>{if(g.isGroup)bones.push(g)});
  const m=new THREE.SkinnedMesh(gold?gilded(k):k.g,mats.actor.solid);m.bindMode='detached';m.bind(new THREE.Skeleton(bones,k.inv),new THREE.Matrix4());m.frustumCulled=false;m.receiveShadow=true;const blob=new THREE.Mesh(blobG,blobM);blob.visible=false;scene.add(m,blob);r.mesh=m;r.blob=blob;r.type=type;r.gold=gold;{const p=STYLE[type].pose;r.after=(r,a,...o)=>{if(MOVE[type]&&(a==='way'||a==='charge'))MOVE[type](r,a,...o);else p?.(r,a,...o)}}r.show=v=>{m.visible=v;if(!v)blob.visible=false};r.show(false);return mk?makeGear(r,type,mk):r}
// The eagle: a body and two wings, each wing with an elbow, so it really flaps
const INNER=1.7;
function wingPart(B,q,outer){const top='#8a5a34',mid='#6f4628',dark='#4c2f1b',tip='#33200f',quad=(a,b,c,d,col,th=.07)=>{const f=(p,y)=>V(q*p[0],p[1]+y,p[2]),T=[a,b,c,d].map(p=>f(p,th/2)),U=[a,b,c,d].map(p=>f(p,-th/2)),t=(x,y,z,k=col)=>q>0?B.tri(x,y,z,k,{jit:.05}):B.tri(x,z,y,k,{jit:.05});t(T[0],T[2],T[1]);t(T[0],T[3],T[2]);t(U[0],U[1],U[2],dark);t(U[0],U[2],U[3],dark);for(let i=0;i<4;i++){const j=(i+1)%4;t(T[i],T[j],U[j]);t(T[i],U[j],U[i])}};
  if(!outer){quad([0,0,.5],[INNER,.05,.72],[INNER,.03,-.1],[0,0,-.35],top,.2);for(let i=0;i<6;i++){const x=i*INNER/6;quad([x-.04,-.03-i%2*.02,-.05],[x+.36,-.03-i%2*.02,-.02],[x+.34,-.09,-1.2-i*.03],[x+.02,-.09,-1.14-i*.03],i%2?mid:'#7c5130',.05)}}
  else{quad([0,.05,.72],[1.25,.02,.42],[1.05,0,-.12],[0,.03,-.1],top,.16);for(let i=0;i<4;i++){const x=i*.27;quad([x-.05,-.03-i%2*.02,0],[x+.32,-.03-i%2*.02,0],[x+.42+i*.05,-.09,-1.22+i*.05],[x+.1+i*.04,-.09,-1.24+i*.05],i%2?mid:dark,.05)}
    for(let i=0;i<6;i++){const a=.25+i*.27,L=1.75-i*.1,x=1.02-i*.05,z=.3-i*.1,c=Math.cos(a),n=Math.sin(a),w=.13;quad([x-n*w,-.01-i*.012,z+-c*w],[x+n*w,-.01-i*.012,z+c*w],[x+c*L+n*.05,-.05-i*.012,z-n*L+c*.05],[x+c*L-n*.05,-.05-i*.012,z-n*L-c*.05],i<3?tip:dark,.045)}}}
function eagleBody(B){const c='#7a4e2c',d='#5a3820',w='#f6f0e2',y='#f2b02e';B.ball(.6,c,0,0,.05,{sq:[.86,.8,1.5],ry:0});B.ball(.46,d,0,.0,-.8,{sq:[.78,.62,1.5],ry:0});
  for(let i=-2;i<=2;i++)B.box(.32,.07,1.25,i%2?'#e6dcc6':w,i*.2,-.02-Math.abs(i)*.03,-1.72+Math.abs(i)*.06,{ry:-i*.17}); // tail fan, rooted inside the body
  B.ball(.36,w,0,.2,.8,{sq:[.9,.95,1.1],ry:0});B.ball(.35,w,0,.34,1.12,{});B.cone(.15,.42,5,y,0,.3,1.38,{rx:1.65});B.cone(.08,.2,4,'#d9931f',0,.2,1.66,{rx:2.7});for(const q of[-1,1]){B.ball(.06,'#20242e',q*.26,.42,1.3,{d:0});B.box(.05,.05,.22,d,q*.25,.49,1.26,{rx:.25});
    B.ball(.2,d,q*.24,-.42,-.1,{sq:[.8,1.3,.9]});B.beam([q*.24,-.55,0],[q*.25,-.95,.15],.07,y);for(let k=-1;k<=1;k++)B.beam([q*.25,-.93,.15],[q*.25+k*.12,-1.12,.34],.045,y)}}
export function makeEagle(mk){const g=mk(eagleBody),W=[-1,1].map(q=>{const a=mk(B=>wingPart(B,q,false),21),b=mk(B=>wingPart(B,q,true),22);a.position.set(q*.3,.2,.1);b.position.set(q*(INNER-.03),0,0);a.add(b);g.add(a);return{q,a,b}});
  g.flap=(u,k=1,up=0)=>{const s=Math.sin(u),c=Math.sin(u-.95);for(const{q,a,b}of W){a.rotation.set(.1*Math.cos(u)*k,0,q*(.16+up+.5*k*s));b.rotation.set(0,q*-.12*k*Math.max(0,-s),q*(-.12+.42*k*c))}};g.flap(0,.3);return g}
// A dragon that passes over the country now and then. Faces +z, wings open to about 9 across before scaling.
const DR={skin:'#b8322b',dark:'#7d1f2b',belly:'#f0b45c',horn:'#f4e6c4',web:'#e2653a',web2:'#c9472f'};
function dragonBody(B){const{skin,dark,belly,horn}=DR,N=[[0,.1,-1.2],[0,.12,-.2],[0,.1,.8],[0,.5,1.6],[0,1.0,2.2],[0,1.15,2.8]],T=[[0,.1,-1.1],[0,0,-2.2],[.15,-.15,-3.3],[0,-.05,-4.4],[-.2,.25,-5.4]];
  B.tube(N,t=>t<.4?.62-.1*Math.abs(t-.22):.62-.62*(t-.4),7,skin,{seg:14});B.tube(N.slice(0,4).map(([x,y,z])=>[x,y-.22,z]),t=>.48-.2*t,6,belly,{seg:8});B.tube(T,t=>.5*(1-t)+.05,6,skin,{seg:12});
  B.ball(.42,skin,0,1.22,3,{sq:[.85,.8,1.05],rough:.06});B.box(.42,.24,.8,skin,0,1.02,3.55,{jit:.06});B.box(.36,.1,.66,belly,0,.86,3.45,{rx:.16});for(const q of[-1,1]){B.beam([q*.2,1.45,2.85],[q*.42,2,2.05],.1,horn,{t2:.02});B.beam([q*.3,1.2,2.8],[q*.62,1.3,2.3],.07,horn,{t2:.02});B.ball(.085,'#ffe04a',q*.3,1.34,3.22,{layer:'glow',mul:2.6,d:0});B.cone(.06,.2,4,horn,q*.14,.98,3.9,{rx:Math.PI});
    B.beam([q*.4,-.2,.5],[q*.55,-.7,.1],.15,skin);B.beam([q*.55,-.7,.1],[q*.5,-.85,-.45],.1,dark);B.beam([q*.35,-.15,-.9],[q*.5,-.6,-1.4],.17,skin);B.beam([q*.5,-.6,-1.4],[q*.45,-.7,-2],.1,dark)}
  for(let i=0;i<13;i++){const z=1.7-i*.5,k=1-Math.abs(i-4)/12;B.cone(.13,.42*k+.12,4,i%2?dark:horn,0,z>.9?.55+(z-.9)*.6:z>-1.2?.62:.5-(-1.2-z)*.09,z,{rx:-.35})}
  B.cone(.34,.6,4,dark,-.2,.25,-5.5,{rx:-1.57,sq:[1.3,1,.3]})}
const DW=2.3;
function dragonWing(B,q,outer){const{dark,horn,web,web2}=DR,t=(a,b,c,k)=>{for(const f of[0,1]){const v=[a,b,c].map(([x,y,z])=>V(q*x,y-.03*f,z));if((q>0)!==!!f)v.reverse();B.tri(...v,k)}};
  if(!outer){B.beam([0,0,.4],[q*DW,.1,.75],.13,dark,{t2:.1});t([0,0,.4],[DW,.08,.75],[DW,0,-1.5],web);t([0,0,.4],[DW,0,-1.5],[1.1,-.03,-1.15],web2);t([0,0,.4],[1.1,-.03,-1.15],[0,0,-1.25],web)}
  else{const F=[[2.9,.05,.1],[2.5,0,-1.35],[1.4,-.02,-2.15],[0,-.1,-2.25]],o=[0,-.02,0];B.cone(.1,.4,4,horn,0,.05,.15,{rx:.6});F.forEach((f,i)=>{if(i<3)B.beam([0,0,0],[q*f[0],f[1],f[2]],.07,dark,{t2:.03});const n=F[i+1];if(n){const m=[(f[0]+n[0])*.42,-.03,(f[2]+n[2])*.42];t(o,f,m,i%2?web2:web);t(o,m,n,i%2?web:web2)}})}}
export function makeDragon(mk){const g=mk(dragonBody),W=[-1,1].map(q=>{const a=mk(B=>dragonWing(B,q,false),31),b=mk(B=>dragonWing(B,q,true),32);a.position.set(q*.4,.4,.3);b.position.set(q*DW,.1,.75);a.add(b);g.add(a);return{q,a,b}});
  g.flap=(u,k=1,up=0)=>{const s=Math.sin(u),c=Math.sin(u-.9);for(const{q,a,b}of W){a.rotation.set(0,0,q*(.2+up+.5*k*s));b.rotation.set(0,q*-.15*k*Math.max(0,-s),q*(-.16+.45*k*c))}};g.flap(0,.4);return g}
