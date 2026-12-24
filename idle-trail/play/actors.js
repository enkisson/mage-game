// Heroes and moving props. Each one is a single draw: parts are merged and moved with bones.
import * as THREE from 'three';
import {Builder,V} from '../src/kit.js';
import {rig} from '../src/film.js';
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
const blobG=new THREE.CircleGeometry(1,18).rotateX(-Math.PI/2),blobM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;void main(){float r=dot(p,p);gl_FragColor=vec4(.05,.05,.12,.5*(1.-r)*(1.-r*.3));}'});
export function makeHero(type,mats,scene){const k=kit(type),none=()=>new THREE.Object3D(),r=rig(type,none),bones=[];r.root.traverse(g=>{if(g.isGroup)bones.push(g)});
  const m=new THREE.SkinnedMesh(k.g,mats.actor.solid);m.bindMode='detached';m.bind(new THREE.Skeleton(bones,k.inv),new THREE.Matrix4());m.frustumCulled=false;m.receiveShadow=true;const blob=new THREE.Mesh(blobG,blobM);blob.visible=false;scene.add(m,blob);r.mesh=m;r.blob=blob;r.type=type;r.show=v=>{m.visible=v;if(!v)blob.visible=false};r.show(false);return r}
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
  g.flap=(u,k=1)=>{const s=Math.sin(u),c=Math.sin(u-.95);for(const{q,a,b}of W){a.rotation.set(.1*Math.cos(u)*k,0,q*(.16+.5*k*s));b.rotation.set(0,q*-.12*k*Math.max(0,-s),q*(-.12+.42*k*c))}};g.flap(0,.3);return g}
