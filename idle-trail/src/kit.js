import * as THREE from 'three';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// how close the camera is: 1 while riding along, 0 in the view from above, where the biggest creatures are drawn smaller so they do not hide the place
export const VIEW={k:1};
export const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function hash(x,y,z=0){const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)}
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)*2-1}
// castle stone gets block courses drawn on it by the 'stone' material
const STONE=new Set(['#a9adb8','#a5a6ab','#a3a4a8','#eee8dc','#3a3d4a','#454957','#3f424f','#4a4e5c','#474a57','#5a5e6d','#5d6274','#757b90','#efe6cc','#efe4cc','#f1ede2']);
const E=new THREE.Euler(),Q=new THREE.Quaternion();
export class Builder{
  constructor(seed=1){this.R=rng(seed);this.L={};this.m=new THREE.Matrix4();this.lights=[]}
  r(a=0,b=1){return a+(b-a)*this.R()}
  pick(a){return a[Math.floor(this.R()*a.length)]}
  at(x,y,z,o,fn){if(typeof o==='function'){fn=o;o={}}const {ry=0,rx=0,rz=0,s=1}=o,save=this.m.clone();
    const sc=Array.isArray(s)?V(...s):V(s,s,s);
    this.m.multiply(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),sc));fn();this.m=save}
  layer(n){return this.L[n]??={p:[],c:[]}}
  add(g,color,{p=[0,0,0],r=[0,0,0],s=1,layer='solid',jit=.05,quad=false,mul=1}={}){
    if(layer==='solid'&&STONE.has(color)&&!g.type.startsWith('Icosa')){g.computeBoundingBox();const b=g.boundingBox;if(b.max.y-b.min.y>.9&&Math.max(b.max.x-b.min.x,b.max.z-b.min.z)>.6)layer='stone'}
    if(g.index)g=g.toNonIndexed();
    const sc=Array.isArray(s)?V(...s):V(s,s,s);
    const M=this.m.clone().multiply(new THREE.Matrix4().compose(V(...p),Q.setFromEuler(E.set(r[0],r[1],r[2],'YXZ')).clone(),sc));
    const a=g.attributes.position,L=this.layer(layer),v=V(),c=new THREE.Color(color);let k=1,skip=false;const dy=this.drop?M.elements[13]:0,dr=this.drop?hash(M.elements[12],M.elements[14],dy):0;
    for(let i=0;i<a.count;i++){if(i%(quad?6:3)===0)k=(1+(this.R()-.5)*2*jit)*mul;
      if(i%3===0){skip=false;for(let e=0;e<3;e++){const A=i+e,Z=i+(e+1)%3;if(Math.abs(a.getX(A)-a.getX(Z))+Math.abs(a.getY(A)-a.getY(Z))+Math.abs(a.getZ(A)-a.getZ(Z))<.004)skip=true}} // slivers at cone tips are invisible
      if(skip)continue;v.fromBufferAttribute(a,i).applyMatrix4(M);L.p.push(v.x,v.y,v.z);L.c.push(c.r*k,c.g*k,c.b*k);if(this.drop&&layer!=='water'&&i%3===2)(L.d??=[]).push(dy,dr)}
    return this}
  tri(a,b,c,color,{layer='solid',jit=.05,mul=1}={}){const L=this.layer(layer),q=new THREE.Color(color),k=(1+(this.R()-.5)*2*jit)*mul,v=V();
    for(const p of[a,b,c]){v.copy(p).applyMatrix4(this.m);L.p.push(v.x,v.y,v.z);L.c.push(q.r*k,q.g*k,q.b*k)}if(this.drop&&L!==this.L.water)(L.d??=[]).push(v.y,hash(Math.floor(v.x),Math.floor(v.z),3))}
  // y is always the base of the shape
  box(w,h,d,col,x=0,y=0,z=0,o={}){return this.add(new THREE.BoxGeometry(w,h,d).translate(0,h/2,0),col,{p:[x,y,z],r:[o.rx||0,o.ry||0,o.rz||0],quad:true,...o})}
  cyl(rt,rb,h,n,col,x=0,y=0,z=0,o={}){return this.add(new THREE.CylinderGeometry(rt,rb,h,n).translate(0,h/2,0),col,{p:[x,y,z],r:[o.rx||0,o.ry||0,o.rz||0],...o})}
  // a post whose ends are never seen; the spare draws keep every later random choice the same
  trunk(rt,rb,h,n,col,x,y,z){if(!this.lite)return this.cyl(rt,rb,h,n,col,x,y,z);this.add(new THREE.CylinderGeometry(rt,rb,h,n,1,true).translate(0,h/2,0),col,{p:[x,y,z]});for(let i=0;i<n*2;i++)this.R();return this}
  cone(r,h,n,col,x=0,y=0,z=0,o={}){return this.cyl(0.001,r,h,n,col,x,y,z,o)}
  ball(r,col,x=0,y=0,z=0,o={}){let lo=o.d===undefined&&(o.layer==='soft'&&r<1||o.lo);const g=new THREE.IcosahedronGeometry(1,lo?0:o.d??1),a=g.attributes.position,k=o.rough??.12,sd=this.R()*99;
    for(let i=0;i<a.count;i++){const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),q=1+(hash(Math.round(X*50)+sd,Math.round(Y*50),Math.round(Z*50))-.5)*2*k;a.setXYZ(i,X*q,Y*q,Z*q)}
    const sq=o.sq||[1,1,1];if(lo)r*=1.12;this.add(g,col,{p:[x,y,z],...o,r:[o.rx||0,o.ry??this.R()*6,o.rz||0],s:[r*sq[0],r*sq[1],r*sq[2]]});if(lo)for(let i=0;i<60;i++)this.R();return this} // the extra draws keep every later random choice the same
  rock(r,col,x,y,z,o={}){return this.ball(r,col,x,y,z,{rough:.28,sq:[1,this.r(.6,.95),this.r(.75,1.1)],jit:.09,...o})}
  beam(a,b,t,col,o={}){a=Array.isArray(a)?V(...a):a;b=Array.isArray(b)?V(...b):b;const d=b.clone().sub(a),l=d.length(),q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());
    const n=o.n||4,t2=o.t2??t,op=!!(o.open&&this.lite),g=(n===4&&t2===t?new THREE.BoxGeometry(t,l,o.w||t):new THREE.CylinderGeometry(t2,t,l,n,1,op)).translate(0,l/2,0).applyQuaternion(q);
    this.add(g,col,{...o,p:[a.x,a.y,a.z]});if(op)for(let i=0;i<n*2;i++)this.R();return this}
  tube(pts,rad,n,col,o={}){pts=pts.map(p=>Array.isArray(p)?V(...p):p);const cv=new THREE.CatmullRomCurve3(pts,false,'centripetal'),S=o.seg||pts.length*4,rings=[];
    for(let i=0;i<=S;i++){const t=i/S,p=cv.getPoint(t),d=cv.getTangent(t);let up=Math.abs(d.y)>.95?V(1,0,0):V(0,1,0);const x=up.clone().cross(d).normalize(),y=d.clone().cross(x).normalize(),R=typeof rad==='function'?rad(t):rad,ring=[];
      for(let j=0;j<n;j++){const a=j/n*Math.PI*2+(o.tw||0)*t,k=R*(1+(o.rough||0)*(hash(i,j,3)-.5)*2);ring.push(p.clone().addScaledVector(x,Math.cos(a)*k).addScaledVector(y,Math.sin(a)*k))}
      rings.push(ring)}
    for(let i=0;i<S;i++)for(let j=0;j<n;j++){const a=rings[i][j],b=rings[i][(j+1)%n],c=rings[i+1][j],d=rings[i+1][(j+1)%n];const C=typeof col==='function'?col(i/S,j/n):col;this.tri(a,b,d,C,o);this.tri(a,d,c,C,o)}
    return cv}
  // side profile in (z,y), extruded along x
  slab(shape,w,col,o={}){const g=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false,curveSegments:o.cs||10}).translate(0,0,-w/2).rotateY(-Math.PI/2);return this.add(g,col,o)}
  light(x,y,z,col,i=1,d=6){const p=V(x,y,z).applyMatrix4(this.m),k=this.m.getMaxScaleOnAxis();this.lights.push({p,c:new THREE.Color(col),i,d:d*k,k})}
  flame(x,y,z,s=1,col='#ff7a1c',core='#ffd36b'){const g={layer:'glow',jit:.15};
    this.cone(.34*s,1.1*s,5,col,x,y,z,{...g,mul:2.2});this.cone(.2*s,.8*s,5,core,x+.05*s,y,z+.08*s,{...g,mul:4});
    this.cone(.2*s,.7*s,4,col,x+.25*s,y,z,{...g,mul:2,rz:-.25});this.cone(.18*s,.65*s,4,col,x-.22*s,y,z+.1*s,{...g,mul:2,rz:.25});this.light(x,y+.7*s,z,col,(col==='#5dff2c'?.7:1.6)*s,5+4*s)}
  torch(x,y,z,h=1.4,col){this.cyl(.07,.06,h,5,'#5a3c26',x,y,z);this.cyl(.13,.08,.18,5,'#3a3330',x,y+h-.1,z);this.flame(x,y+h,z,.42,col,col?'#eaffc0':undefined)}
  lantern(x,y,z,s=1,col='#ffb545'){this.box(.22*s,.28*s,.22*s,col,x,y,z,{layer:'glow',mul:3.4});this.cone(.25*s,.2*s,4,'#8a5a30',x,y+.28*s,z,{ry:.78});this.box(.3*s,.04*s,.3*s,'#d9a040',x,y+.26*s,z,{jit:.02});this.light(x,y+.15*s,z,col,.8*s,4.5*s)}
  banner(x,y,z,col,h=2.6,o={}){this.at(x,y,z,{ry:o.ry||0},()=>{this.cyl(.05,.06,h,5,'#4a3524');this.ball(.1,'#e8b84a',0,h,0,{d:0,rough:0});
    const w=o.w||.75,l=o.l||h*.55,a=V(.05,h-.1,0),b=V(.05+w,h-.18,.06),c=V(.05,h-.1-l*.5,.09),d=V(.05+w,h-.2-l*.5,.16),e=V(.05,h-.1-l,0),f=V(.05+w,h-.2-l,.05),m=V(.05+w/2,h-.1-l*.72,.05);
    for(const s of[0,.02]){for(const t of[[a,b,d],[a,d,c],[c,m,e],[c,d,m],[d,f,m]]){const q=t.map(v=>v.clone().add(V(0,0,-s)));if(s)q.reverse();this.tri(...q,col)}}
    this.box(w*.36,w*.36,.03,'#f0c65a',.05+w/2,h-.1-l*.42,.14,{rz:.78})})}
  build(mats,o={}){const G=new THREE.Group(),CS=12,grid=new Map(),key=(a,b)=>a*4096+b;for(const l of this.lights)for(let a=Math.floor((l.p.x-l.d)/CS);a<=Math.floor((l.p.x+l.d)/CS);a++)for(let b=Math.floor((l.p.z-l.d)/CS);b<=Math.floor((l.p.z+l.d)/CS);b++){const k=key(a,b);grid.has(k)||grid.set(k,[]);grid.get(k).push(l)}const none=[];
    for(const[n,L]of Object.entries(this.L)){const g=new THREE.BufferGeometry(),P=new Float32Array(L.p),C=new Float32Array(L.c),N=new Float32Array(P.length),W=new Float32Array(P.length);
      const a=V(),b=V(),c=V(),nn=V(),d=V();
      for(let i=0;i<P.length;i+=9){a.fromArray(P,i);b.fromArray(P,i+3);c.fromArray(P,i+6);nn.copy(b).sub(a).cross(d.copy(c).sub(a)).normalize();for(let k=0;k<3;k++)nn.toArray(N,i+k*3)}
      if(n!=='glow'&&n!=='beam')for(let i=0;i<P.length;i+=3){for(const l of grid.get(key(Math.floor(P[i]/CS),Math.floor(P[i+2]/CS)))||none){const x=l.p.x-P[i],y=l.p.y-P[i+1],z=l.p.z-P[i+2],q=Math.sqrt(x*x+y*y+z*z);if(q>l.d)continue;
          const nl=clamp((x*N[i]+y*N[i+1]+z*N[i+2])/(q+.01)*.75+.25),f=l.i*nl*(1-q/l.d)**2/(1+.35*q*q/(l.k*l.k))*3.2;W[i]+=l.c.r*f;W[i+1]+=l.c.g*f;W[i+2]+=l.c.b*f}}
      g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('gl',new THREE.BufferAttribute(W,3));
      if(o.chunk){const m2=new Map(),cs=o.chunk;for(let i=0;i<P.length;i+=9){const k=Math.floor(P[i]/cs)+','+Math.floor(P[i+2]/cs);let a=m2.get(k);a||m2.set(k,a=[]);a.push(i)}for(const I of m2.values()){const h=new THREE.BufferGeometry();for(const[nm,A]of[['position',P],['normal',N],['color',C],['gl',W]]){const F=new Float32Array(I.length*9);I.forEach((i,j)=>F.set(A.subarray(i,i+9),j*9));h.setAttribute(nm,new THREE.BufferAttribute(F,3))}const q=new THREE.Mesh(h,mats[n]||mats.solid);q.castShadow=!['glow','water','soft','beam'].includes(n);q.receiveShadow=n!=='glow'&&n!=='beam';q.userData.n=n;G.add(q)}continue}const m=new THREE.Mesh(g,mats[n]||mats.solid);m.castShadow=!['glow','water','soft','beam'].includes(n);m.receiveShadow=n!=='glow'&&n!=='beam';G.add(m)}
    return G}
}
export function terrain(B,{x0,x1,z0,z1,step,h,col,skirt,xs,cut}){ // xs: columns of uneven width, fine in the middle
  const nx=xs?xs.length-1:Math.round((x1-x0)/step),nz=Math.round((z1-z0)/step),P=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){let x=xs?xs[i]:x0+i*step,z=z0+j*step;const e=i===0||j===0||i===nx||j===nz;if(!e){x+=(hash(i,j,1)-.5)*(xs?Math.min(xs[i+1]-xs[i],xs[i]-xs[i-1]):step)*.55;z+=(hash(i,j,2)-.5)*step*.55}P.push(V(x,h(x,z),z))}
  const at=(i,j)=>P[j*(nx+1)+i],n=V(),u=V();
  // cut: how far a point is from lines the ground colour changes along. Faces are split there, so a path has a clean outline instead of teeth.
  const C=new Map(),D=p=>{let v=C.get(p);if(!v)C.set(p,v=cut(p.x,p.z));return v},X=new Map(),mid=(p,q,k)=>{const K=p.x*7+p.z*131+q.x*7+q.z*131+k*.37;let m=X.get(K);if(!m){const a=D(p)[k],b=D(q)[k];let u=a/(a-b);const f=u=>cut(lerp(p.x,q.x,u),lerp(p.z,q.z,u))[k],v=f(u);u=clamp(Math.abs(v)<.02?u:v*a>0?u+(1-u)*v/(v-b):u*a/(a-v),.04,.96);const x=lerp(p.x,q.x,u),z=lerp(p.z,q.z,u);X.set(K,m=V(x,h(x,z),z));const d=cut(x,z);d[k]=0;C.set(m,d)}return m};
  const T=(a,b,c,k=0)=>{if(!cut||k>1)return F(a,b,c);const s=[a,b,c].map(p=>D(p)[k]);if(Math.min(...s)>=0||Math.max(...s)<=0)return T(a,b,c,k+1);const P=[a,b,c],z=s.findIndex(v=>v===0);if(z>=0){const p=P[z],q=P[(z+1)%3],r=P[(z+2)%3],m=mid(q,r,k);T(p,q,m,k+1);T(p,m,r,k+1);return}
    const o=s.findIndex((v,i)=>v*s[(i+1)%3]<0&&v*s[(i+2)%3]<0),p=P[o],q=P[(o+1)%3],r=P[(o+2)%3],m=mid(p,q,k),n=mid(p,r,k);T(p,m,n,k+1);T(m,q,r,k+1);T(m,r,n,k+1)};
  const F=(a,b,c)=>{n.copy(b).sub(a).cross(u.copy(c).sub(a)).normalize();const m=a.clone().add(b).add(c).divideScalar(3);B.tri(a,b,c,col(m.x,m.y,m.z,n.y),{jit:.045})};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);if((i+j)%2){T(a,c,b);T(b,c,d)}else{T(a,c,d);T(a,d,b)}}
  if(skirt){let mn=1e9;for(const p of P)mn=Math.min(mn,p.y);const base=Math.min(-2.6,mn-1.8);
    const side=(a,b,ia,ib)=>{const lv=(p,i,f)=>{const y0=p.y-.45,y=f<=0?p.y:lerp(y0,base-(hash(i,7)*1.6),f-.0),cx=(x0+x1)/2,cz=(z0+z1)/2,k=f<=0?1:1-.05*f-(hash(i,Math.round(f*9))*.03);return V(cx+(p.x-cx)*k,y,cz+(p.z-cz)*k)};
      const fs=[0,.001,.22,.5,.78,1],cs=['#5f8d3e','#6e563f','#61503f','#55525a','#474856'];
      for(let k=0;k<5;k++){const p=lv(a,ia,fs[k]),q=lv(b,ib,fs[k]),r=lv(a,ia,fs[k+1]),s=lv(b,ib,fs[k+1]);const C=a.y<-1?(k?cs[4]:'#5c5660'):cs[k];B.tri(p,r,q,C,{layer:'skirt',jit:.08});B.tri(q,r,s,C,{layer:'skirt',jit:.08})}};
    for(let i=0;i<nx;i++){side(at(i,nz),at(i+1,nz),i,i+1);side(at(i+1,0),at(i,0),i+901,i+900)}
    for(let j=0;j<nz;j++){side(at(nx,j+1),at(nx,j),j+nx+1===0?0:(j+1===nz?nx:300+j+1),300+j);side(at(0,j),at(0,j+1),600+j,j+1===nz?0:600+j+1)}}
}
