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
