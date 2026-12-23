import * as THREE from 'three';
import {V} from './kit.js';
export function makeMats(env){
  const U={tm:{value:0},glK:{value:1},fogC:{value:new THREE.Color(env.fog||'#9fb7c4')},fogR:{value:new THREE.Vector2(...(env.fogR||[1e5,2e5]))},mC:{value:new THREE.Color(env.mist||'#cfe0ea')},mP:{value:new THREE.Vector4(...(env.mistP||[-3,.12,0,0]))}};
  const mk=(o,mist=true,wat=false)=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,...o});
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 gl;varying vec3 vGl;varying vec3 vWp;varying float vLy;').replace('#include <project_vertex>','#include <project_vertex>\nvGl=gl;vLy=position.y;vWp=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGl;varying vec3 vWp;varying float vLy;uniform vec3 fogC,mC;uniform vec2 fogR;uniform vec4 mP;uniform float tm,glK;').replace('#include <color_fragment>',wat?'#include <color_fragment>\nif(tm>0.)diffuseColor.rgb*=1.+.22*sin(vLy*2.6+tm*11.+sin(vWp.x*2.3+vWp.z*1.7)*3.);':'#include <color_fragment>').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vGl*diffuseColor.rgb*glK;').replace('#include <opaque_fragment>',`#include <opaque_fragment>
        ${mist?'float mi=clamp((mP.x-vLy)*mP.y,0.,1.)*mP.z;gl_FragColor.rgb=mix(gl_FragColor.rgb,mC,mi);':''}
        float fd=distance(vWp,cameraPosition);float ff=smoothstep(fogR.x,fogR.y,fd);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogC,ff);`)};m.customProgramCacheKey=()=>(mist?'a':'b')+(wat?'w':'');return m};
  const glow=new THREE.MeshBasicMaterial({vertexColors:true});
  return{solid:mk({}),skirt:mk({side:THREE.DoubleSide},false),metal:mk({roughness:.38,metalness:.35}),U,water:mk({roughness:.25,transparent:false,side:THREE.DoubleSide},true,true),soft:mk({}),cloud:mk({emissive:'#8a90a0',emissiveIntensity:.35},false),glow,beam:new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor})}}
const FS=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export async function shoot(scene,cam,W,H,o){
  const r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.NoToneMapping;document.body.appendChild(r.domElement);
  const rt=(w,h,t=THREE.HalfFloatType,d=false)=>new THREE.WebGLRenderTarget(w,h,{type:t,depthBuffer:d,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  const A=rt(W,H,THREE.HalfFloatType,true),S=rt(W,H,THREE.FloatType);
  const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
  const pass=(fs,un,t,add)=>{const m=new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:'varying vec2 u;'+fs,uniforms:Object.fromEntries(Object.entries(un).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,blending:add?THREE.CustomBlending:THREE.NoBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});qm.material=m;r.setRenderTarget(t);r.autoClear=false;r.render(qs,qc);m.dispose()};
  const {N=32,sunDir=[-.6,.75,.35],sunC='#ffdca8',sunI=3.4,skyC='#8fb6e8',skyI=2.4,horC='#e8c9b0',amb=.35,ambC='#8aa07a',ext=30,ctr=[0,0,0],soft=.035,lens=0,focus=60}=o;
  const mkL=(c,sz)=>{const l=new THREE.DirectionalLight(c,1);l.castShadow=true;l.shadow.mapSize.set(sz,sz);const k=l.shadow.camera;k.left=k.bottom=-ext;k.right=k.top=ext;k.near=1;k.far=ext*4;l.shadow.bias=-.0006;l.shadow.normalBias=.06;l.target.position.set(...ctr);scene.add(l,l.target);return l};
  const sun=mkL(sunC,4096),sky=mkL(skyC,2048);sun.intensity=sunI;scene.add(new THREE.AmbientLight(ambC,amb));
  const sd=V(...sunDir).normalize(),c0=V(...ctr),p0=cam.position.clone(),q0=cam.quaternion.clone(),right=V(1,0,0).applyQuaternion(q0),up=V(0,1,0).applyQuaternion(q0),fwd=V(0,0,-1).applyQuaternion(q0),fp=p0.clone().addScaledVector(fwd,focus);
  const zen=new THREE.Color(skyC),hor=new THREE.Color(horC);
  r.setRenderTarget(S);r.setClearColor(0,0);r.clear();
  const hal=(i,b)=>{let f=1,x=0;while(i>0){f/=b;x+=f*(i%b);i=Math.floor(i/b)}return x};
  for(let i=0;i<N;i++){const a=hal(i+1,2),b=hal(i+1,3),c=hal(i+1,5),d=hal(i+1,7);
    const j=V((a-.5)*2,(b-.5)*2,(c-.5)*2).multiplyScalar(soft);sun.position.copy(c0).addScaledVector(sd.clone().add(j).normalize(),ext*2);
    const y=.06+.94*Math.sqrt(1-(i+.5)/N)*1,th=c*6.2832,h=Math.sqrt(1-y*y);sky.position.copy(c0).addScaledVector(V(Math.cos(th)*h,y,Math.sin(th)*h),ext*2);sky.color.copy(hor).lerp(zen,Math.min(1,y*1.5));sky.intensity=skyI;
    cam.position.copy(p0);if(lens){const R=lens*Math.sqrt(d),T=a*6.283;cam.position.addScaledVector(right,Math.cos(T)*R).addScaledVector(up,Math.sin(T)*R);cam.up.copy(up);cam.lookAt(fp)}
    cam.setViewOffset(W,H,a-.5,b-.5,W,H);cam.updateMatrixWorld();
    r.autoClear=true;r.setRenderTarget(A);r.setClearColor(0,0);r.clear();r.render(scene,cam);
    pass('uniform sampler2D t;uniform float k;void main(){gl_FragColor=min(texture2D(t,u),vec4(24.))*k;}',{t:A.texture,k:1/N},S,true);window.__p=i+1;await new Promise(q=>setTimeout(q,0))}
  // background + bloom
  const bgT=new THREE.Color(o.bgT||'#26364a'),bgB=new THREE.Color(o.bgB||'#0f1722'),bgM=new THREE.Color(o.bgM||o.bgT||'#26364a');
  const F=rt(W,H);pass(`uniform sampler2D t;uniform vec3 a,b,m;void main(){vec4 c=texture2D(t,u);vec3 g=u.y>.5?mix(m,a,(u.y-.5)*2.):mix(b,m,u.y*2.);float d=distance(u,vec2(.5,.55));${o.radial?'g=mix(m,b,smoothstep(.05,.8,d));':''}gl_FragColor=vec4(c.rgb+g*(1.-clamp(c.a,0.,1.)),1.);}`,{t:S.texture,a:bgT,b:bgB,m:bgM},F);
  let src=F.texture,w=W>>1,h=H>>1,bl=[];const K=`uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float W=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 c=texture2D(t,u+d*float(i)).rgb;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}s+=c*g;W+=g;}gl_FragColor=vec4(s/W,1.);}`;
  for(let i=0;i<5;i++){const a=rt(w,h),b=rt(w,h);pass(K,{t:src,d:new THREE.Vector2(1/w,0),th:i?0:(o.th||1.15)},a);pass(K,{t:a.texture,d:new THREE.Vector2(0,1/h),th:0},b);bl.push(b.texture);src=b.texture;w>>=1;h>>=1}
  pass(`uniform sampler2D t,b0,b1,b2,b3,b4;uniform float ex,bs,sat,vg;
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   void main(){vec3 c=texture2D(t,u).rgb;vec3 b=texture2D(b0,u).rgb*.5+texture2D(b1,u).rgb*.6+texture2D(b2,u).rgb*.7+texture2D(b3,u).rgb*.7+texture2D(b4,u).rgb*.6;c=(c+b*bs)*ex;
   vec2 q=u-.5;c*=1.-vg*dot(q,q)*1.6;c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(-.004,.002,.012)*(1.-l);
   gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}`,{t:F.texture,b0:bl[0],b1:bl[1],b2:bl[2],b3:bl[3],b4:bl[4],ex:o.ex||.8,bs:o.bloom??.35,sat:o.sat||1.12,vg:o.vg??.5},null);
  cam.clearViewOffset();cam.position.copy(p0);cam.quaternion.copy(q0);cam.updateMatrixWorld();return r}
