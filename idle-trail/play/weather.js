// Time of day, storms and lightning. Every look is a list of numbers, so any two can be mixed; nothing here adds a light or a shader.
import * as THREE from 'three';
import {V,lerp,clamp,ss} from '../src/kit.js';
import {MOOD} from '../src/film.js';
const col=h=>new THREE.Color(h).toArray(),flat=m=>[m.sun,m.am,m.gl,m.cl,m.rk,m.la??Math.max(1,m.gl),...m.a,...m.b,...m.s,...col(m.f),...col(m.m),...col(m.light||'#ffc88c'),...(m.lo||[.86,.93,1.16]),...(m.hi||[1.05,1,.93])];
const LOOK={...MOOD,day:{...MOOD.day,a:[.8,.66,.56],b:[.075,.27,.68],f:'#b3c3da'},dusk:{...MOOD.dusk,sun:.72,gl:.92,am:2,b:[.1,.17,.3]},storm:{...MOOD.storm,sun:.34,gl:.58,am:2,a:[.4,.24,.56],b:[.05,.05,.15]},blood:{...MOOD.blood,sun:.85,gl:.78,am:2.3,a:[.92,.34,.2],b:[.26,.12,.2]},black:{...MOOD.black,am:14,gl:1.7,la:1.7},
  sunset:{sun:.96,gl:.78,la:1.35,s:[1.2,.58,.3],cl:1,rk:1.5,a:[1,.5,.3],b:[.2,.15,.42],f:'#d99a84',m:'#dca3a2',am:1.35,light:'#ffc492',lo:[.9,.88,1.16],hi:[1.15,1,.82]},
  night:{sun:.8,gl:.5,la:2.35,lo:[.74,.88,1.24],hi:[1.16,1.01,.86],s:[.46,.55,.85],cl:.75,rk:1.7,a:[.085,.135,.34],b:[.008,.014,.075],f:'#2f3f6e',m:'#4b5d8a',am:2.3,light:'#8fb0ff'},
  dawn:{sun:.88,gl:.8,la:1.25,s:[1.1,.6,.45],cl:1,rk:1.3,a:[.8,.5,.5],b:[.12,.2,.45],f:'#b99aa8',m:'#c6b8c6',am:1.2,light:'#ffcaa6',lo:[.92,.9,1.14],hi:[1.1,1,.9]},
  rain:{sun:.2,gl:.62,la:1.7,s:[.34,.4,.54],cl:1,rk:1.5,a:[.22,.29,.42],b:[.07,.11,.22],f:'#5b6a84',m:'#76869e',am:1.45,light:'#b9c8e6'}};
Object.assign(LOOK,{ember:{sun:.82,gl:.8,la:1.5,s:[1.3,.52,.26],cl:1.1,rk:1.5,a:[.9,.52,.36],b:[.2,.14,.26],f:'#b48c80',m:'#b89488',am:1.35,light:'#ffb880',lo:[.93,.87,1.08],hi:[1.12,1,.86]},dusk2:{sun:.62,gl:.62,la:2,s:[.6,.6,1],cl:.85,rk:1.7,a:[.24,.28,.62],b:[.04,.05,.2],f:'#4a5a96',m:'#6a78b4',am:2.1,light:'#b0b4ff',lo:[.82,.86,1.24],hi:[1.1,1,1]}});
const F=Object.fromEntries(Object.entries(LOOK).map(([k,m])=>[k,flat(m)]));
const mix=(a,b,w,o)=>{for(let i=0;i<a.length;i++)o[i]=lerp(a[i],b[i],w);return o};
// a day lasts about five minutes; now and then a storm blows through
const DAY=[['day',70],['sunset',52],['night',70],['dawn',44],['day',50]],LEN=DAY.reduce((a,d)=>a+d[1],0);
export function makeWeather({U,sun,amb,scene}){const cur=F.day.slice(),tmp=F.day.slice(),out=F.day.slice();let clock=12,storm=0,want=0,next=150,left=0,bolt=0,boltIn=5;
  // rain: short streaks in a box that follows the camera
  const N=1800,g=new THREE.BufferGeometry(),p=new Float32Array(N*6),e=new Float32Array(N*2);for(let i=0;i<N;i++){const x=Math.random(),y=Math.random(),z=Math.random();p.set([x,y,z,x,y,z],i*6);e[i*2+1]=1}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},k:{value:0},c:{value:V()},b:{value:60}},vertexShader:'attribute float e;uniform float t,b;uniform vec3 c;varying float f;void main(){vec3 q=position;q.y-=t*1.15;q.x-=t*.12;q=fract(q-c/b)-.5;f=(1.-e*.7)*smoothstep(.5,.3,length(q));vec3 w=q*b+c;w.y+=e*b*.05;w.x+=e*b*.005;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying float f;uniform float k;void main(){gl_FragColor=vec4(vec3(.72,.82,1.),f*k*.7);}'}),rain=new THREE.LineSegments(g,m);rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  // one lightning bolt, redrawn for each strike
  const BN=16,bg=new THREE.BufferGeometry(),bp=new Float32Array(BN*18);bg.setAttribute('position',new THREE.BufferAttribute(bp,3));const bm=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:new THREE.Color(5,5.6,8),side:THREE.DoubleSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));bm.frustumCulled=false;bm.visible=false;scene.add(bm);
  const strike=(at,cam)=>{const top=at.clone().add(V((Math.random()-.5)*26,85,(Math.random()-.5)*20)),side=V().subVectors(at,cam).cross(V(0,1,0)).normalize();let a=top.clone();for(let i=0;i<BN;i++){const k=(i+1)/BN,b=top.clone().lerp(at,k);if(i<BN-1)b.addScaledVector(side,(Math.random()-.5)*9).add(V(0,0,(Math.random()-.5)*6));const w=.75*(1-k*.6);const P=[a.clone().addScaledVector(side,-w),a.clone().addScaledVector(side,w),b.clone().addScaledVector(side,-w),b.clone().addScaledVector(side,-w),a.clone().addScaledVector(side,w),b.clone().addScaledVector(side,w)];P.forEach((v,j)=>v.toArray(bp,i*18+j*3));a=b}bg.attributes.position.needsUpdate=true;bolt=1};
  return{objects:[rain,bm],tone:null,get storm(){return storm},get night(){return clamp((cur[5]-1.35)/.5)},get clock(){return clock},set clock(v){clock=v},set force(v){want=v;left=v?1e9:0},
    // ride: a look the ride asks for, and how much of it
    update(dt,o){const{camPos,ride,rideW,calm,target,thunder}=o;clock=(clock+dt)%LEN;if(o.fresh&&clock>55&&clock<120)clock=55;let t=clock,i=0;while(t>DAY[i][1])t-=DAY[i++][1];const fade=ss(DAY[i][1]-14,DAY[i][1],t);mix(F[DAY[i][0]],F[DAY[(i+1)%DAY.length][0]],fade,cur);
      if(left>0){left-=dt;if(left<=0){want=0;next=140+Math.random()*160}}else if((next=o.young?Math.max(next,40):next-dt)<=0){want=1;left=34+Math.random()*16}
      if(o.air)mix(cur,F[o.air.look],o.air.w,cur);storm+=clamp(want-storm,-dt/6,dt/6);if(storm>0){mix(cur,F.rain,storm*(DAY[i][0]==='night'?.35:.9),cur)}
      if(storm>.7&&(boltIn-=dt)<=0){boltIn=3.5+Math.random()*7;strike(target(),camPos);thunder()}
      if(bolt>0){bolt=Math.max(0,bolt-dt*3.2);bm.visible=true;bm.material.opacity=bolt>.75||bolt<.5?Math.min(1,bolt*1.4):.15}else bm.visible=false;
      U.niK.value=(DAY[i][0]==='night'?1-fade:DAY[(i+1)%DAY.length][0]==='night'?fade:0)*(1-.8*storm)*(ride?1-rideW:1);const a=ride&&rideW>0?mix(cur,F[ride]||F.day,rideW,out):cur,fl=calm?0:bolt*bolt*.9;
      sun.intensity=5.2*a[0]+fl*2.2;amb.intensity=.24*a[1]+fl*.5;U.glK.value=a[2]*(1+fl*.6);U.laK.value=a[5];U.clK.value=a[3];U.rimK.value=a[4];U.sA.value.fromArray(a,6);U.sB.value.fromArray(a,9);U.sC.value.fromArray(a,12);U.fogC.value.fromArray(a,15);U.mC.value.fromArray(a,18);sun.color.fromArray(a,21);if(this.tone){this.tone.lo.value.fromArray(a,24);this.tone.hi.value.fromArray(a,27)}
      rain.visible=storm>.02&&!(ride==='black'&&rideW>.5);m.uniforms.k.value=storm;m.uniforms.t.value+=dt;const c=m.uniforms.c.value;if(o.near)c.copy(o.look).sub(camPos).normalize().multiplyScalar(12).add(camPos);else c.copy(o.look);m.uniforms.b.value=o.near?30:120;g.setDrawRange(0,o.near?1400:N*2)}}}
