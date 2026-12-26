// The hero is never lost on a ride. Two tiny unseen dots, on the chest and the head, ask the graphics chip whether anything stands in front of them.
// While something does, the hero shows through it as a warm shape, and the camera is told to come closer until the way is clear.
import * as THREE from 'three';
import {clamp} from '../src/kit.js';
// lit only round the edges: an outline of the hero with a hint of their shape, never a flat cut-out
const rim=()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);[[0,'#1c1c1c'],[.55,'#2c2c2c'],[.8,'#7a7a7a'],[.95,'#ffffff'],[1,'#ffffff']].forEach(a=>g.addColorStop(...a));x.fillStyle='#fff';x.fillRect(0,0,128,128);x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
export function makePeek(scene,r,geo,solid){const gl=r.getContext(),qs=[];
  const ghostM=new THREE.MeshMatcapMaterial({matcap:rim(),depthFunc:THREE.GreaterDepth,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const ghost=new THREE.SkinnedMesh(geo.g,ghostM);ghost.bindMode='detached';ghost.bind(geo.sk,new THREE.Matrix4());ghost.frustumCulled=false;ghost.renderOrder=1.5;ghost.visible=false;
  // and over it the hero in full colour, drawn as if right in front of the lens: what blocks the view seems to turn to glass there
  const frontM=solid.clone();frontM.transparent=true;frontM.opacity=0;frontM.onBeforeCompile=(s,q)=>{solid.onBeforeCompile(s,q);s.vertexShader=s.vertexShader.replace(/}\s*$/,'gl_Position.z=-gl_Position.w+(gl_Position.z+gl_Position.w)*.02;}')};frontM.customProgramCacheKey=()=>'front'+solid.customProgramCacheKey();
  const front=new THREE.SkinnedMesh(geo.g,frontM);front.bindMode='detached';front.bind(geo.sk,new THREE.Matrix4());front.frustumCulled=false;front.renderOrder=1.6;front.visible=false;
  const dm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),dg=new THREE.OctahedronGeometry(1,0);
  const dots=[0,1].map(()=>{const m=new THREE.Mesh(dg,dm);m.frustumCulled=false;m.renderOrder=1.4;m.visible=false;const d={m,q:null,wait:false,open:false,hid:0};
    m.onBeforeRender=()=>{if(d.wait||d.open)return;d.q??=gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED,d.q);d.open=true};
    m.onAfterRender=()=>{if(!d.open)return;gl.endQuery(gl.ANY_SAMPLES_PASSED);d.open=false;d.wait=true};qs.push(d);return m});
  scene.add(ghost,front,...dots);let who=null;const order=(h,n)=>h?.mesh&&(h.mesh.renderOrder=n,h.root.traverse(o=>{if(o.isMesh)o.renderOrder=n})),p=new THREE.Vector3(),st={g:1,hold:0,k:0,all:[ghost,front,...dots]};
  // h: the hero to watch, or null; foot, up: where they stand and which way is up for them; s: their height; cam: the camera as it was last frame
  st.update=(dt,h,foot,up,s,cam)=>{if(who!==h){order(who,0);who=h;if(h){order(h,2);ghost.geometry=h.mesh.geometry;ghost.bind(h.mesh.skeleton,ghost.bindMatrix);front.geometry=h.mesh.geometry;front.bind(h.mesh.skeleton,front.bindMatrix)}for(const d of qs)d.hid=0;st.hold=0}
    for(const d of qs)if(d.wait&&gl.getQueryParameter(d.q,gl.QUERY_RESULT_AVAILABLE)){d.hid=gl.getQueryParameter(d.q,gl.QUERY_RESULT)?0:1;d.wait=false}
    let n=0;if(h)dots.forEach((m,i)=>{m.position.copy(foot).addScaledVector(up,s*(i?.82:.45));m.scale.setScalar(s*.07);m.updateMatrixWorld();p.copy(m.position).project(cam);const seen=p.z<1&&Math.abs(p.x)<.98&&Math.abs(p.y)<.98;if(!seen)qs[i].hid=0;n+=qs[i].hid});
    for(const m of dots)m.visible=!!h;const to=h&&n>1?1:0;st.k+=clamp(to-st.k,-dt*5,dt*8);ghost.visible=front.visible=st.k>.01;frontM.opacity=Math.min(1,1.4*st.k);ghostM.color.setRGB(1.1*st.k,.8*st.k,.4*st.k);
    // closer at once while nobody can see the hero, back again slowly
    if(n===2)st.hold=1.1;else st.hold-=dt;st.g=clamp(st.g+(n===2?-dt*1.5:st.hold>0||!h?h?0:dt*2:dt*.3),.8,1);return st.g};
  return st}
