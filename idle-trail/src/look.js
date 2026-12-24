// The shared look: one sky used for the backdrop, for reflections and for haze, plus painted surfaces, wind and water.
import * as THREE from 'three';
import {V} from './kit.js';
// Random values the shaders blend between. Reading them from two small textures is many times cheaper for a phone than working them out for every pixel.
const dots=(n,d,seed)=>{let s=seed;const a=new Uint8Array(n**d);for(let i=0;i<a.length;i++){s=(Math.imul(s,1664525)+1013904223)|0;a[i]=(s>>>16)&255}const t=d===3?new THREE.Data3DTexture(a,n,n,n):new THREE.DataTexture(a,n,n);t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t};
export const lookU=(env={})=>({nT:{value:dots(256,2,11)},n3:{value:dots(32,3,5)},cS:{value:env.cloudShade||0},tm:{value:1},glK:{value:1},laK:{value:1},bT:{value:9},bS:{value:0},rimK:{value:1},brK:{value:env.brick||110},fogC:{value:new THREE.Color(env.fog||'#9fb7c4')},fogR:{value:new THREE.Vector2(...(env.fogR||[1e5,2e5]))},mC:{value:new THREE.Color(env.mist||'#cfe0ea')},mP:{value:new THREE.Vector4(...(env.mistP||[-3,.12,0,0]))},
  sA:{value:V(.8,.52,.36)},sB:{value:V(.11,.24,.5)},sD:{value:V(-.6,.6,.3).normalize()},sC:{value:V(1,.72,.42)},sK:{value:env.sky?1:0},clK:{value:1},haze:{value:new THREE.Vector4(...(env.haze||[1e5,1,0,0]))}});
export const PK_C=2,PK_G=9; // the brightest colour and lamp light that packed land can hold (play/pack.js)
export const SKY=`uniform vec3 sA,sB,sD,sC,fogC,mC;uniform vec2 fogR;uniform vec4 mP,haze;uniform float tm,glK,sK,clK,rimK,brK,cS;uniform sampler2D nT;uniform highp sampler3D n3;
float h2(vec2 p){p=mod(p,289.);p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(nT,(i+f+.5)/256.).r;}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return texture(n3,(i+f+.5)/32.).r;}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.63,1.27,-1.27,1.63)*p+vec2(3.1,1.7);a*=.5;}return s;}
vec3 skyBase(vec3 d){vec3 c=mix(sA,sB,smoothstep(-.02,.6,d.y));float s=max(dot(d,sD),0.);float s2=s*s,s4=s2*s2,s8=s4*s4,s32=s8*s8;s32*=s32;return c+sC*(s4*s*.22+s32*s8*.45);}
vec3 skyFull(vec3 d){vec3 c=skyBase(d);float s=max(dot(d,sD),0.);c+=sC*smoothstep(.9985,.9992,s)*9.;
  if(d.y>.01&&clK>0.){vec2 p=d.xz/(d.y+.46)*1.7+vec2(tm*.014,0.);float n=fb(p),e=fb(p+normalize(sD.xz+1e-4)*.16);float m=smoothstep(.53,.565,n)*smoothstep(.02,.16,d.y)*clK;
    float lt=smoothstep(-.03,.07,n-e+.02);vec3 dk=mix(sA,sB,.55)*.95,hi=mix(sA,vec3(1.),.35)*1.05+sC*(.35+.8*pow(s,4.));c=mix(c,mix(dk,hi,lt),m*.9);}
  return c;}`;
const FRAG_END=(mist)=>`{
  ${mist?'float mi=clamp((mP.x-vPo.y)*mP.y,0.,1.)*mP.z;gl_FragColor.rgb=mix(gl_FragColor.rgb,mC,mi);':''}
  vec3 wd=vWp-cameraPosition;float fd=length(wd);wd/=fd;float hz=(1.-exp(-max(fd-haze.x,0.)/haze.y))*haze.z;vec3 hc=mix(fogC,skyBase(normalize(vec3(wd.x,max(wd.y,0.)*.35+.01,wd.z))),sK);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,max(hz,smoothstep(fogR.x,fogR.y,fd)));if(!(dot(gl_FragColor.rgb,vec3(1.))<6e4&&dot(gl_FragColor.rgb,vec3(1.))>=0.))gl_FragColor.rgb=fogC;}`;
// While an obstacle is being built its pieces fall into place, lowest first.
const DROP=a=>`\n#ifdef USE_COLOR_ALPHA\n{float ca=${a};if(bS*ca>.02&&bT<1.){float k=1.-clamp((bT-abs(ca)*.82)/.18,0.,1.);transformed.y+=k*k*20.;if(k>=1.)transformed=vec3(0.,-900.,0.);}}\n#endif\n`;
// kinds: solid, leaf (sways, lets light through), metal and water (reflect the sky)
export function makeMats(env){const U=lookU(env);
  const mk=(o,kind='solid',mist=true,rim=0)=>{const lite=env.lite&&kind!=='metal'&&kind!=='water',m=lite?new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,...o}):new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,flatShading:true,...o}); // lite: cheaper lighting for phones
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute vec4 gl;varying vec3 vGl,vWp,vWn,vPo;uniform float tm,glK,laK,bT,bS;`)
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvPo=position;'+DROP('color.a*2.-1.')+(kind==='leaf'?`{float w=sin(tm*1.7+position.x*.21+position.z*.17)+.5*sin(tm*3.9+position.x*.6+position.y*.5);transformed+=vec3(.16,.03,.11)*w*(.6+.4*sin(position.x*.05+tm*.6));}`:''))
        .replace('#include <project_vertex>','#include <project_vertex>\n\n#ifdef USE_COLOR_ALPHA\nvColor=vec4(color.rgb*color.rgb*'+PK_C.toFixed(1)+',1.);vGl=gl.rgb*gl.rgb*'+PK_G.toFixed(1)+'*mix(laK,glK,gl.w);\n#else\nvGl=gl.rgb*mix(laK,glK,gl.w);\n#endif\n\n#ifdef USE_INSTANCING\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vWn=mat3(modelMatrix)*(mat3(instanceMatrix)*normal);\n#else\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vWn=mat3(modelMatrix)*normal;\n#endif\n#ifdef USE_SKINNING\nvWn=mat3(modelMatrix)*objectNormal;\n#endif\n');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGl,vWp,vWn,vPo;\n'+SKY)
        .replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(Nw,0.)).xyz);\n#ifdef DOUBLE_SIDED\nif(!gl_FrontFacing)normal=-normal;\n#endif\nvec3 nonPerturbedNormal=normal;') // the world normal is there already: no need to send a second one
        .replace('#include <aomap_fragment>',lite?'if(cS>0.){float q=vn(vWp.xz*.021+tm*vec2(.022,-.012))*.68+vn(vWp.zx*.057+tm*vec2(-.026,.034))*.32;reflectedLight.directDiffuse*=1.-cS*clK*smoothstep(.56,.72,q);}':'')
        .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 Nw=normalize(vWn);float camD=distance(vWp,cameraPosition);
        {float a=vn3(vPo*.45)-.5,b=vn3(vPo*vec3(2.6,1.3,2.6))-.5,k=clamp(1.25-camD/70.,0.,1.);float ck=floor(vn3(vPo*vec3(.75,1.1,.75)+a*1.3)*6.)/6.-.42;float n=a*.2+b*.17*k+ck*.22*clamp(1.4-camD/90.,0.,1.);diffuseColor.rgb*=1.+n;diffuseColor.rgb*=vec3(1.+a*.09,1.,1.-a*.1);diffuseColor.rgb*=mix(vec3(.8,.82,.98),vec3(1.0,1.0,1.0),Nw.y*.5+.5);}
        ${kind==='stone'?`if(abs(Nw.y)<.5){vec3 tg=normalize(vec3(-Nw.z,0.,Nw.x));vec2 b=vec2(dot(vPo,tg)/2.1,vPo.y/.95);float rw=floor(b.y);b.x+=.5*mod(rw,2.)+h2(vec2(rw,3.))*.35;vec2 id=vec2(floor(b.x),rw),f=fract(b);float d=min(min(f.x,1.-f.x)*2.1,min(f.y,1.-f.y)*.95),k=clamp(1.3-camD/brK,0.,1.),r=h2(id+floor(Nw.xz*9.));
          diffuseColor.rgb*=mix(1.,mix(.5,1.,smoothstep(.03,.11,d))*(.84+.3*r)*(1.+.14*smoothstep(.72,.95,f.y)-.1*smoothstep(.3,.05,f.y)),k);diffuseColor.rgb*=mix(vec3(1.),r>.86?vec3(1.1,1.0,.86):r<.12?vec3(.84,.92,1.02):vec3(1.),k);}`:''}`)
        .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vGl*diffuseColor.rgb;${kind==='leaf'?'{vec3 v=normalize(vWp-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*sC*(.10+.55*pow(max(dot(v,sD),0.),3.))*max(0.,.35-dot(Nw,sD)*.5)*glK;}':''}
        ${rim?`{vec3 v=normalize(cameraPosition-vWp);float f=pow(1.-clamp(abs(dot(Nw,v)),0.,1.),4.);float bk=.35+.65*clamp(dot(Nw,sD)*.6+.5,0.,1.);totalEmissiveRadiance+=(mix(sA,sB,.35)*.7+sC*.9)*f*bk*rimK*${rim.toFixed(2)}*(.35+diffuseColor.rgb);}`:''}`)
        .replace('#include <opaque_fragment>',`#include <opaque_fragment>
        ${kind==='metal'?`{vec3 v=normalize(vWp-cameraPosition),R=reflect(v,Nw*sign(-dot(Nw,v)));float f=.28+.72*pow(1.-abs(dot(Nw,v)),4.);vec3 q=R.y>0.?skyBase(R):mix(sA*.35,vec3(.1,.11,.12),clamp(-R.y*2.,0.,1.));gl_FragColor.rgb+=q*f*mix(vec3(1.),diffuseColor.rgb*1.6,.6)*.75;}`:''}
        ${kind==='water'?`{vec3 v=normalize(vWp-cameraPosition);float up=abs(Nw.y);
          ${env.lite?`if(up>.6){float t=tm*.5,far=clamp(1.5-camD/90.,0.,1.);vec2 p=vWp.xz*.16;float w1=vn(p+vec2(t*.35,-t*.2)),w2=vn(p*2.1-vec2(t*.3,t*.45)+w1);
            float fl=clamp(1.25-camD/150.,.1,1.);vec3 n=normalize(vec3(((w1-.5)*.34+(w2-.5)*.26)*fl,1.,((w2-.5)*.34-(w1-.5)*.22)*fl));vec3 R=reflect(v,n);R.y=abs(R.y)+.02;float f=.05+.75*pow(1.-clamp(-dot(v,n),0.,1.),4.);
            gl_FragColor.rgb*=mix(1.05,.8+.34*w1+.16*w2,fl);gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBase(R),clamp(f,0.,.7));
            vec2 c=vWp.xz*.34;float r1=abs(vn(c+vec2(t*.5,t*.3)+w1*1.6)-.5),r2=abs(vn(c*1.7-vec2(t*.4,-t*.35)+w2)-.5);float ln=smoothstep(.045,.0,r1)*.75+smoothstep(.035,.0,r2)*.4;ln*=smoothstep(.42,.68,vn(vWp.xz*.09-t*.12));gl_FragColor.rgb+=(sA*.35+.22)*ln*far;
            gl_FragColor.rgb+=sC*pow(max(dot(R,sD),0.),90.)*1.6*fl;}`:`if(up>.6){vec2 p=vWp.xz*.42;float e=.12,t=tm*.55;vec2 q=vec2(t,-t*.7);float a=vn(p+q)+.5*vn(p*2.3-q*1.4),b=vn(p+q+vec2(e,0.))+.5*vn((p+vec2(e,0.))*2.3-q*1.4),c=vn(p+q+vec2(0.,e))+.5*vn((p+vec2(0.,e))*2.3-q*1.4);
            vec3 n=normalize(vec3((a-b)*.9,1.,(a-c)*.9));vec3 R=reflect(v,n);R.y=abs(R.y);float f=.06+.94*pow(1.-clamp(-dot(v,n),0.,1.),4.);vec3 sk=skyBase(R);gl_FragColor.rgb=mix(gl_FragColor.rgb*(.72+.5*(a-.6)),sk,clamp(f,0.,.85));
            gl_FragColor.rgb+=sC*pow(max(dot(R,sD),0.),180.)*7.;gl_FragColor.rgb+=(sA*.5+.35)*smoothstep(.985,1.05,a)*.5${env.lite?'*clamp(1.35-camD/105.,.12,1.)':''};}
          `}
          else{vec2 p=vec2((vWp.x+vWp.z)*1.5,vWp.y*.16+tm*2.3);float s=vn(p)*.6+vn(p*vec2(2.7,1.9))*.4;float l2=vn(vec2(p.x*.45+vn(vWp.xy*.35)*1.5,vWp.y*.09+tm*1.5)),fk=vn(vec2(p.x*3.1,vWp.y*.9+tm*7.));gl_FragColor.rgb*=mix(vec3(.34,.62,.86),vec3(1.12),smoothstep(.25,.75,s*.6+l2*.4));gl_FragColor.rgb+=(sA*.35+vec3(.35,.45,.5))*(smoothstep(.6,.72,s)*.5+smoothstep(.72,.8,fk)*.35)*glK;gl_FragColor.rgb=mix(gl_FragColor.rgb,skyBase(reflect(v,normalize(Nw*sign(-dot(Nw,v))+vec3(0.,.35,0.)))),.18);}}`:''}
        ${FRAG_END(mist)}
        ${kind==='puff'?'{vec3 v=normalize(cameraPosition-vWp);float a=clamp(dot(Nw,v),0.,1.);gl_FragColor.a=pow(a,1.5)*.6*smoothstep(3.,14.,distance(cameraPosition,vWp));}':''}`)};
    m.customProgramCacheKey=()=>kind+mist+rim+lite;return m};
  // lit things keep their colour but still show their facets
  const glow=new THREE.MeshBasicMaterial({vertexColors:true});glow.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWn,vWp;uniform float bT,bS;').replace('#include <begin_vertex>','#include <begin_vertex>'+DROP('color.a')).replace('#include <project_vertex>','#include <project_vertex>\nvWn=mat3(modelMatrix)*normal;vWp=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWn,vWp;').replace('#include <color_fragment>','#include <color_fragment>\n{vec3 n=normalize(vWn),v=normalize(cameraPosition-vWp);diffuseColor.rgb*=.68+.42*clamp(n.y*.6+.4,0.,1.)+.35*pow(1.-abs(dot(n,v)),2.);}')};glow.customProgramCacheKey=()=>'glow3';
  const M={U,solid:mk({}),leaf:mk({},'leaf'),stone:mk({},'stone'),skirt:mk({side:THREE.DoubleSide},'solid',false),metal:mk({roughness:.34,metalness:.3},'metal'),water:mk({roughness:.25,side:THREE.DoubleSide},'water'),soft:mk({}),cloud:mk({emissive:'#8a90a0',emissiveIntensity:.35},'solid',false),glow,beam:new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor})};
  // moving things (heroes, beasts, bosses) get a rim light so they stand out
  M.actor={...M,puff:mk({side:THREE.FrontSide,transparent:true,depthWrite:false},'puff',true),leaf:mk({side:THREE.FrontSide},'solid',true,.9),stone:mk({side:THREE.FrontSide},'solid',true,.9),solid:mk({side:THREE.FrontSide},'solid',true,.9),metal:mk({roughness:.34,metalness:.3},'metal',true,.6),soft:mk({},'solid',true,.6)};return M}
export function skyDome(U){const m=new THREE.Mesh(new THREE.SphereGeometry(800,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',fragmentShader:'varying vec3 p;'+SKY+'void main(){gl_FragColor=vec4(skyFull(normalize(p)),1.);}'}));m.renderOrder=1;m.frustumCulled=false;return m} // last of the solid things, so its clouds are only worked out where the sky shows
