// Film picture chain, in order: contact shading, sun shafts, background softness, bloom, grade, tone curve, lens, dither.
import * as THREE from 'three';
export function makePost(r,W,H,exposure=1){
  const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,...o});
  const A=rt(W,H,{depthBuffer:true,samples:4});A.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
  const hw=W>>1,hh=H>>1,o1=rt(hw,hh),o2=rt(hw,hh),g1=rt(W>>2,H>>2),g2=rt(W>>2,H>>2),C=rt(W,H),b1=[],b2=[];for(let i=0,w=hw,h=hh;i<4;i++,w>>=1,h>>=1){b1.push(rt(w,h));b2.push(rt(w,h))}
  const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
  const sm=(fs,un)=>new THREE.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+fs,uniforms:un,depthTest:false,depthWrite:false}),blit=(m,t)=>{qm.material=m;r.setRenderTarget(t);r.render(qs,qc)},v2=(a=0,b=0)=>({value:new THREE.Vector2(a,b)}),T=t=>({value:t}),N=(v=0)=>({value:v});
  const nf=v2(),tn=v2(),LD='uniform sampler2D dt;uniform vec2 nf,tn;float ld(vec2 p){float d=texture2D(dt,p).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
  const mA=sm(LD+`uniform vec2 px;uniform float R;vec3 vp(vec2 p){float z=ld(p);return vec3((p*2.-1.)*tn*z,-z);}
    void main(){vec3 P=vp(u);if(-P.z>260.){gl_FragColor=vec4(1.);return;}vec3 a=vp(u+vec2(px.x,0.))-P,b=P-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-P,d=P-vp(u-vec2(0.,px.y));vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    vec2 f=mod(floor(gl_FragCoord.xy),4.);float n=(mod(f.x*4.+f.y*7.+f.x*f.y*3.,16.)+.5)/16.;float o=0.;
    for(int i=0;i<14;i++){float k=(float(i)+n)/14.,rr=mix(.35,2.1,step(6.,float(i)))*R;float an=n*6.283+float(i)*2.39996;vec2 of=vec2(cos(an),sin(an))*rr*sqrt(fract(k*2.33+.07))/(-P.z*2.*tn);vec3 Q=vp(u+of)-P;float l=length(Q)+1e-4;o+=max(0.,dot(N,Q)/l-.1)*smoothstep(rr*1.6,rr*.5,l);}
    float ao=clamp(1.-o/14.*2.3,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(120.,260.,-P.z)));}`,{dt:T(A.depthTexture),nf,tn,px:v2(1/hw,1/hh),R:N(1.25)});
  const mAb=sm(LD+'uniform sampler2D t;uniform vec2 px;void main(){float z=ld(u),s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 p=u+(vec2(x,y)+.5)*px;float k=exp(-abs(ld(p)-z)*(4./(1.+z*.05)));s+=texture2D(t,p).x*k;w+=k;}gl_FragColor=vec4(w>.001?s/w:texture2D(t,u).x);}',{dt:T(A.depthTexture),nf,tn,t:T(o1.texture),px:v2(1/hw,1/hh)});
  // sun shafts: bright sky near the sun, smeared away from it
  const sp=v2(),mG=sm(LD+'uniform sampler2D t;uniform vec2 sp;uniform float asp;void main(){float s=step(500.,ld(u));vec2 d=(u-sp)*vec2(1.,asp);gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(3.))*s*exp(-dot(d,d)*2.2),1.);}',{dt:T(A.depthTexture),nf,tn,t:T(A.texture),sp,asp:N(H/W)});
  const mGb=sm('uniform sampler2D t;uniform vec2 sp;uniform float ln;void main(){vec3 c=vec3(0.);vec2 d=(sp-u)*ln;float w=0.;for(int i=0;i<16;i++){float k=1.-float(i)/20.;c+=texture2D(t,u+d*float(i)/16.).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}',{t:T(g1.texture),sp,ln:N(.85)});
  const mC=sm(LD+`uniform sampler2D t,ao,gr;uniform float gk,aok,fz,dk;uniform vec2 px;uniform vec3 aoc,gc;
    void main(){float z=ld(u);vec3 c=texture2D(t,u).rgb;float r=clamp((z-fz*2.6)/(fz*7.),0.,1.)*dk;
    if(r>.03){float w=1.;for(int i=0;i<18;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/18.);vec2 p=u+vec2(cos(a),sin(a))*q*r*px*7.;float k=step(z*.72,ld(p));c+=min(texture2D(t,p).rgb,vec3(6.))*k;w+=k;}c/=w;}
    float o=texture2D(ao,u).x;float l=max(c.r,max(c.g,c.b));o=mix(1.,o,aok*(1.-smoothstep(1.2,2.4,l)));c*=mix(aoc,vec3(1.),o);c+=texture2D(gr,u).rgb*gc*gk;gl_FragColor=vec4(c,1.);}`,{dt:T(A.depthTexture),nf,tn,t:T(A.texture),ao:T(o2.texture),gr:T(g2.texture),gk:N(),aok:N(.95),fz:N(10),dk:N(0),px:v2(1/W,1/H),aoc:{value:new THREE.Vector3(.1,.09,.2)},gc:{value:new THREE.Vector3(1,.85,.65)}});
  const mB=sm('uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float W=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/10.);vec3 c=min(texture2D(t,u+d*float(i)).rgb,vec3(12.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}s+=c*g;W+=g;}gl_FragColor=vec4(s/W,1.);}',{t:T(null),d:v2(),th:N()});
  const mF=sm(`uniform sampler2D t,b0,b1,b2,b3;uniform float ex,rb,cg,bk,sat;uniform vec3 shC,hiC;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 dv=u-.5;vec3 c=vec3(0.);for(int i=0;i<10;i++){float q=1.-rb*float(i)*.1*smoothstep(.05,.7,length(dv));c+=min(texture2D(t,.5+dv*q).rgb,vec3(14.));}c*=.1;if(cg>0.){c.r=mix(c.r,texture2D(t,.5+dv*(1.-cg)).r,.8);c.b=mix(c.b,texture2D(t,.5+dv*(1.+cg)).b,.8);}
    vec3 b=texture2D(b0,u).rgb*.5+texture2D(b1,u).rgb*.6+texture2D(b2,u).rgb*.7+texture2D(b3,u).rgb*.7;c=(c+b*bk)*ex;float l0=dot(c,vec3(.3,.59,.11));c*=mix(shC,hiC,smoothstep(.02,.75,l0));c*=1.-.55*dot(dv,dv);c=aces(c);c=mix(c,c*c*(3.-2.*c),.34);float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,sat),0.);
    c=pow(c,vec3(1./2.2));vec2 p=gl_FragCoord.xy;c+=(fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5)/255.*1.5;gl_FragColor=vec4(c,1.);}`,{t:T(C.texture),b0:T(b2[0].texture),b1:T(b2[1].texture),b2:T(b2[2].texture),b3:T(b2[3].texture),ex:N(.8*exposure),rb:N(),cg:N(),bk:N(.24),sat:N(1.17),shC:{value:new THREE.Vector3(.86,.93,1.16)},hiC:{value:new THREE.Vector3(1.05,1,.93)}});
  const q=new THREE.Vector3(),f=new THREE.Vector3();
  return{A,mF,mC,warm(){blit(mG,g1);blit(mGb,g2)},run(cam,sunD,o){nf.value.set(cam.near,cam.far);const k=Math.tan(cam.fov*Math.PI/360);tn.value.set(k*cam.aspect,k);
    blit(mA,o1);blit(mAb,o2);cam.getWorldDirection(f);const fc=f.dot(sunD);let g=Math.max(0,Math.min(1,(fc-.25)/.4))*(o.shafts??1);if(g>0){q.copy(cam.position).addScaledVector(sunD,500).project(cam);sp.value.set(q.x*.5+.5,q.y*.5+.5);blit(mG,g1);blit(mGb,g2)}
    mC.uniforms.gk.value=g*.55;mC.uniforms.fz.value=o.focus;mC.uniforms.dk.value=o.soft||0;blit(mC,C);
    let src=C.texture,w=hw,h=hh;for(let i=0;i<4;i++){mB.uniforms.t.value=src;mB.uniforms.d.value.set(1/w,0);mB.uniforms.th.value=i?0:1.25;blit(mB,b1[i]);mB.uniforms.t.value=b1[i].texture;mB.uniforms.d.value.set(0,1/h);mB.uniforms.th.value=0;blit(mB,b2[i]);src=b2[i].texture;w>>=1;h>>=1}
    mF.uniforms.rb.value=o.blur||0;mF.uniforms.cg.value=o.fringe||0;blit(mF,null)}}}
