// Turns builders into compact buffers: flat normals, lamp light and sky light baked per corner, split into chunks for culling.
import * as THREE from 'three';
import {V,clamp,lerp} from '../src/kit.js';
import {PK_C,PK_G} from '../src/look.js';
// colours and lamp light go into single bytes, finer in the dark where the eye is fussier; src/look.js unpacks them the same way
const byte=(v,m)=>v<=0?0:v>=m?255:Math.round(Math.sqrt(v/m)*255),CHUNK=44,NOLIT=n=>n==='glow'||n==='beam';
const SAME={soft:'solid',skirt:'solid'}; // drawn with the same material, so merged into one draw
const SKY=(()=>{const M=10,hal=(i,b)=>{let f=1,x=0;while(i>0){f/=b;x+=f*(i%b);i=Math.floor(i/b)}return x},zen=new THREE.Color('#7aa4f0'),hor=new THREE.Color('#bfa3c8');
  return Array.from({length:M},(_,i)=>{const y=.06+.94*Math.sqrt(1-(i+.5)/M),a=hal(i+1,5)*6.2832,h=Math.sqrt(1-y*y);return{d:V(Math.cos(a)*h,y,Math.sin(a)*h),c:hor.clone().lerp(zen,Math.min(1,y*1.5)).multiplyScalar(1.75/Math.PI/M*1.12)}})})();
const REACH=[1.3,2.4,3.8,5.6,8,12];
const FINE=new Set(['solid','leaf','glow']),tiny=(p,i)=>{for(let a=0;a<9;a+=3){const b=(a+3)%9;if(Math.hypot(p[i+a]-p[i+b],p[i+a+1]-p[i+b+1],p[i+a+2]-p[i+b+2])>1.05)return false}return true};
// the undersides of things that stand on the ground are never seen (over the gorge they are, from below)
const under=(p,i,site)=>{const y=(p[i+1]+p[i+4]+p[i+7])/3;if(y>1||y<-2||site===0&&Math.abs(p[i+2])<34)return false;const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;return ny<-.8*Math.hypot(nx,ny,nz)};
export function pack(builders,o={}){
  // pieces of the obstacle carry a number saying when they drop into place (src/look.js reads it back)
  const L={},lights=[];let lo=1e9,hi=-1e9;for(const B of builders)for(const l of Object.values(B.L))if(l.d)for(let i=0;i<l.d.length;i+=2){if(l.d[i]<lo)lo=l.d[i];if(l.d[i]>hi)hi=l.d[i]}const when=(l,i)=>l.d?(.03+.97*(.78*(l.d[i/9*2]-lo)/Math.max(1,hi-lo)+.22*l.d[i/9*2+1])):0;for(const B of builders){lights.push(...B.lights);for(const[n,l]of Object.entries(B.L)){const k=SAME[n]||n;(L[k]??=[]).push(l)}}
  // which one-unit cells are filled, for sky light
  const[X0,Y0,Z0,NX,NY,NZ]=o.grid||[-150,-60,-210,300,170,360],occ=o.sky===false?null:new Uint8Array(NX*NY*NZ),cell=(x,y,z)=>{const i=Math.floor(x)-X0,j=Math.floor(y)-Y0,k=Math.floor(z)-Z0;return i<0||j<0||k<0||i>=NX||j>=NY||k>=NZ?-1:(j*NZ+k)*NX+i};
  if(occ)for(const n in L){const G=n==='glow';if(NOLIT(n)&&!G||n==='water'&&!o.thin||n==='cloud')continue; /* falls stand in the camera's way at the tree */for(const{p}of L[n])for(let i=0;i<p.length;i+=9){const ax=p[i],ay=p[i+1],az=p[i+2],bx=p[i+3]-ax,by=p[i+4]-ay,bz=p[i+5]-az,cx=p[i+6]-ax,cy=p[i+7]-ay,cz=p[i+8]-az,m=Math.max(Math.abs(bx),Math.abs(by),Math.abs(bz),Math.abs(cx),Math.abs(cy),Math.abs(cz));if(m<(G?1.6:.45)||o.thin&&Math.hypot(by*cz-bz*cy,bz*cx-bx*cz,bx*cy-by*cx)/m<o.thin)continue;const q=Math.min(24,Math.ceil(m/.8));
      for(let a=0;a<=q;a++)for(let b=0;b<=q-a;b++){const u=a/q,v=b/q,c=cell(ax+bx*u+cx*v,ay+by*u+cy*v,az+bz*u+cz*v);if(c>=0&&!occ[c])occ[c]=G?2:1}}} // 2: glowing things, which stand in the camera's way but cast no shade
  const CS=12,grid=new Map();for(const l of lights)for(let a=Math.floor((l.p.x-l.d)/CS);a<=Math.floor((l.p.x+l.d)/CS);a++)for(let b=Math.floor((l.p.z-l.d)/CS);b<=Math.floor((l.p.z+l.d)/CS);b++){const k=a*4096+b;grid.has(k)||grid.set(k,[]);grid.get(k).push(l)}
  const out=[],a=V(),b=V(),c=V(),n=V(),d=V(),g=[0,0,0];
  for(const name in L){const cells=new Map();for(const l of L[name]){const p=l.p;for(let i=0;i<p.length;i+=9){if(o.site!==undefined&&under(p,i,o.site))continue;const k=o.chunk===false?0:Math.floor((p[i]+CHUNK/2)/CHUNK)*999+Math.floor((p[i+2]+CHUNK/2)/CHUNK);let q=cells.get(k);q||cells.set(k,q=[]);q.push(l,i)}}
    // small stuff gets a buffer of its own, so it can be left out from far away
    if(o.site!==undefined&&FINE.has(name))for(const[k,q]of[...cells]){const a=[],b=[];for(let j=0;j<q.length;j+=2)(tiny(q[j].p,q[j+1])?a:b).push(q[j],q[j+1]);if(a.length>900&&b.length){cells.set(k,b);cells.set(k+'~',a);a.fine=true}}
    for(const q of cells.values()){const T=q.length/2,P=new Float32Array(T*9),N=new Int8Array(T*12),lit=!NOLIT(name),K=lit?new Uint8Array(T*12):new Float32Array(T*12),G=lit?new Uint8Array(T*12):null;let bx0=1e9,by0=1e9,bz0=1e9,bx1=-1e9,by1=-1e9,bz1=-1e9;
      for(let t=0;t<T;t++){const l=q[t*2],i=q[t*2+1],p=l.p,C=l.c,wh=when(l,i);a.set(p[i],p[i+1],p[i+2]);b.set(p[i+3],p[i+4],p[i+5]);c.set(p[i+6],p[i+7],p[i+8]);n.copy(b).sub(a).cross(d.copy(c).sub(a)).normalize();const mx=(a.x+b.x+c.x)/3,my=(a.y+b.y+c.y)/3,mz=(a.z+b.z+c.z)/3;
        for(let k=0;k<3;k++){const x=p[i+k*3],y=p[i+k*3+1],z=p[i+k*3+2],w=t*9+k*3,v=t*12+k*4;P[w]=x;P[w+1]=y;P[w+2]=z;N[v]=n.x*127;N[v+1]=n.y*127;N[v+2]=n.z*127;for(let e=0;e<3;e++)K[v+e]=lit?byte(C[i+k*3+e],PK_C):C[i+k*3+e];K[v+3]=lit?Math.round(127.5+wh*127.5):wh;
          if(x<bx0)bx0=x;if(x>bx1)bx1=x;if(y<by0)by0=y;if(y>by1)by1=y;if(z<bz0)bz0=z;if(z>bz1)bz1=z;
          if(!G)continue;g[0]=g[1]=g[2]=0;
          for(const l of grid.get(Math.floor(x/CS)*4096+Math.floor(z/CS))||[]){const X=l.p.x-x,Y=l.p.y-y,Z=l.p.z-z,r=Math.sqrt(X*X+Y*Y+Z*Z);if(r>l.d)continue;const f=l.i*clamp((X*n.x+Y*n.y+Z*n.z)/(r+.01)*.75+.25)*(1-r/l.d)**2/(1+.35*r*r/(l.k*l.k))*3.2;g[0]+=l.c.r*f;g[1]+=l.c.g*f;g[2]+=l.c.b*f}
          {const m=Math.max(g[0],g[1],g[2]);if(m>.7){const q=(.7+.5*(1-Math.exp((.7-m)/.5)))/m;g[0]*=q;g[1]*=q;g[2]*=q}} // close to a lamp things get bright, never white
          const lamp=g[0]+g[1]+g[2],sx=x*.72+mx*.28+n.x*.7,sy=y*.72+my*.28+n.y*.7,sz=z*.72+mz*.28+n.z*.7;
          for(const S of SKY){const w=n.x*S.d.x+n.y*S.d.y+n.z*S.d.z;if(w<=0)continue;let vis=1;if(occ)for(let e=0;e<6;e++){const r=REACH[e],k=cell(sx+S.d.x*r,sy+S.d.y*r,sz+S.d.z*r);if(k>=0&&occ[k]===1){vis=e<1?.2:.3+e*.05;break}}g[0]+=S.c.r*w*vis;g[1]+=S.c.g*w*vis;g[2]+=S.c.b*w*vis}
          for(let e=0;e<3;e++)G[v+e]=byte(g[e],PK_G);G[v+3]=255*(1-lamp/(g[0]+g[1]+g[2]+1e-4))}} // last: how much of it is sky, so lamps can stay lit at night
      out.push({n:name,fine:!!q.fine,P,N,K,G,c:[(bx0+bx1)/2,(by0+by1)/2,(bz0+bz1)/2],h:[(bx1-bx0)/2,(by1-by0)/2,(bz1-bz0)/2],r:Math.hypot(bx1-bx0,by1-by0,bz1-bz0)/2})}}
  if(occ)out.occ={d:occ,X0,Y0,Z0,NX,NY,NZ};return out}
// one tier: detailed land with full light, plus the far part drawn plainly
const TALL=[-120,-16,-170,240,196,330]; // the tree: higher, and no gorge under it
export function packTier(b,id=''){const i=id==='gorge'?0:id==='tree'?2:1,n=pack(b,{site:i,grid:i===2?TALL:null,thin:i===2?.42:id==='mine'?.68:id==='webs'||id==='caps'?.5:0}),f=pack([b.far],{sky:false,chunk:false}),o=n.occ;for(const q of f)q.far=true;const l=[...n,...f];l.occ=o;l.gobs=b.gobs;return l}
export const buffers=l=>l.flatMap(q=>[q.P.buffer,q.N.buffer,q.K.buffer,...(q.G?[q.G.buffer]:[])]);
export function meshes(list,mats){const G=new THREE.Group();for(const q of list){if(!q.P)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(q.P,3));g.setAttribute('normal',new THREE.BufferAttribute(q.N,4,true));g.setAttribute('color',new THREE.BufferAttribute(q.K,4,!!q.G));if(q.G)g.setAttribute('gl',new THREE.BufferAttribute(q.G,4,true));g.boundingSphere=new THREE.Sphere(V(...q.c),q.r);g.boundingBox=new THREE.Box3().setFromCenterAndSize(V(...q.c),V(...q.h).multiplyScalar(2));
    const m=new THREE.Mesh(g,mats[q.n]||mats.solid);m.castShadow=!q.far&&!['glow','water','beam','cloud'].includes(q.n);m.receiveShadow=!q.far&&!NOLIT(q.n);m.userData.n=q.n;m.userData.fine=q.fine;m.matrixAutoUpdate=false;G.add(m)}return G}
