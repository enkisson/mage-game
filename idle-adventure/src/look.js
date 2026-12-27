// Materials, light, sky and sea. storm runs from 0 (a golden day) to 1 (Zeus is angry).
import * as THREE from 'three';
export const U = { time: { value: 0 }, storm: { value: 0 }, flash: { value: 0 }, awake: { value: 0 }, gilt: { value: 0 }, gold: { value: 0 }, sun: { value: new THREE.Vector3(.262, .068, -.96).normalize() }, fogNear: { value: new THREE.Color() }, wake: { value: 0 }, sky: { value: null } };
const noiseMap = (() => { // 32 cells, repeating
  const R = 32, d = new Uint16Array(R ** 3); let q = 7; for (let i = 0; i < d.length; i++) { q = Math.imul(q ^ q >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; d[i] = THREE.DataUtils.toHalfFloat(((q ^ q >>> 13) >>> 0) / 4294967296); }
  const t = new THREE.Data3DTexture(d, R, R, R); t.format = THREE.RedFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
U.noise = { value: noiseMap };
export const NOISE = `uniform highp sampler3D uNoise;
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uNoise,(i+f+.5)/32.).r;}
float fb(vec3 p){return .5*n3(p)+.25*n3(p*2.03+7.)+.125*n3(p*4.1+3.);}`;
// far things melt into the colour of the air; one rule for everything
const HAZE = `float hz=1.-exp(-max(0.,length(vWorld-cameraPosition)-78.)*.0095);gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,hz*.94);`;
const hazed = (m, more) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { uHaze: U.fogNear, uTime: U.time, uStorm: U.storm, uFlash: U.flash, uWake: U.wake, uNoise: U.noise, uAwake: U.awake, uGilt: U.gilt });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;' + (more.vs0 || '')).replace('#include <project_vertex>', (more.vs || '') + '\n#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWorld=(modelMatrix*q).xyz;}');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;uniform vec3 uHaze;uniform float uTime,uStorm,uFlash,uWake;' + (more.fs0 || '')).replace('#include <color_fragment>', '#include <color_fragment>\n' + (more.color || '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (more.rough || '')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (more.metal || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (more.normal || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (more.glow || '')).replace('#include <tonemapping_fragment>', HAZE + '\n#include <tonemapping_fragment>'); }; m.customProgramCacheKey = () => more.key; return m; };

export function materials() {
  // vertex coloured props
  const prop = hazed(new THREE.MeshStandardMaterial({ vertexColors: true }), { key: 'prop', vs0: 'attribute vec3 finish;varying vec3 vFinish;uniform float uTime;', vs: `vFinish=finish;if(finish.x>1.05){vec3 w=transformed;float k=finish.x-1.;transformed+=vec3(sin(uTime*1.9+w.x*.9+w.y*1.3),.25*sin(uTime*1.3+w.z),sin(uTime*2.3+w.y*1.7+w.x*.6))*k*.22;vFinish.x=.92;}`, fs0: 'varying vec3 vFinish;' + NOISE, color: 'float grain=n3(vWorld*7.);diffuseColor.rgb*=.9+.2*grain;', rough: 'roughnessFactor=vFinish.x;', metal: 'metalnessFactor=vFinish.y;', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z*2.6;' });
  const crowd = hazed(new THREE.MeshStandardMaterial({ vertexColors: true }), { key: 'crowd', vs0: 'attribute vec3 finish;varying vec3 vFinish;uniform float uTime;', vs: `vFinish=finish;{float a=sin(uTime*5.+float(gl_InstanceID)),l=step(transformed.y,.88)*step(abs(transformed.x),.2)*(.88-transformed.y);transformed.z+=l*a*.55*sign(transformed.x);}`, fs0: 'varying vec3 vFinish;', rough: 'roughnessFactor=vFinish.x;', metal: 'metalnessFactor=vFinish.y;' });
  // weathered stone for the god and the headland. shade: x corner shade, y patches
  const stone = (key, tune, glow) => hazed(new THREE.MeshStandardMaterial({ roughness: .86 }), { key, glow, rough: key === 'god' ? 'roughnessFactor=mix(roughnessFactor,.3,gilt);' : '', metal: key === 'god' ? 'metalnessFactor=mix(0.,.85,gilt);' : '', vs0: 'attribute vec2 shade;varying vec2 vShade;varying vec3 vUp;', vs: 'vShade=shade;vUp=normalize(mat3(modelMatrix)*normal);', fs0: 'varying vec2 vShade;varying vec3 vUp;uniform float uAwake,uGilt;float gilt;' + NOISE, color: tune,
    normal: `{vec3 q=vWorld*2.4;float e=.06,k=1.-.65*smoothstep(35.,95.,length(vWorld-cameraPosition));vec3 E=vec3(e,0.,0.);
      #define RG(p) (n3(p)+.55*n3((p)*2.7+5.))
      float b0=RG(q);vec3 g=vec3(RG(q+E.xyy)-b0,RG(q+E.yxy)-b0,RG(q+E.yyx)-b0)/e;vec3 wn=normalize(vUp);g-=dot(g,wn)*wn;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.17*k);}` });
  const god = stone('god', `{float ao=vShade.x,f=fb(vWorld*1.7),g=n3(vWorld*vec3(5.,1.1,5.));vec3 a=vec3(.56,.47,.355),b=vec3(.78,.69,.55);diffuseColor.rgb=mix(a,b,clamp(f*1.5-.1,0.,1.));diffuseColor.rgb*=.86+.24*n3(vWorld*8.);
    float drip=smoothstep(.55,.85,g)*smoothstep(.25,.6,vShade.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.29,.235),drip*.42);
    float moss=smoothstep(.45,.8,vShade.y+.35*vUp.y+.3*(1.-ao)+.35*(f-.45));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.35,.13),moss*.42);
    diffuseColor.rgb*=mix(vec3(.34,.27,.24),vec3(1.),ao);diffuseColor.rgb*=mix(vec3(1.),vec3(1.32,1.36,1.44),uStorm);gilt=smoothstep(.06,.035,abs(n3(vWorld*.75)-.5)+abs(n3(vWorld*2.1+9.)-.5)*.35)*uGilt;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.22),gilt);}`, // veins of light when he wakes
    `totalEmissiveRadiance+=vec3(.55,.30,.06)*gilt*.5;if(uAwake>0.){float v=abs(n3(vWorld*.75)-.5)+abs(n3(vWorld*2.1+9.)-.5)*.35,p=.75+.25*sin(uTime*1.6-vWorld.y*.5);totalEmissiveRadiance+=vec3(.35,.75,1.5)*(smoothstep(.055,.0,v)*2.2+smoothstep(.16,.0,v)*.22)*p*uAwake;}`);
  const rock = stone('rock', `{float ao=vShade.x,f=fb(vWorld*.8),band=n3(vWorld*vec3(.5,2.2,.5));vec3 a=vec3(.42,.34,.255),b=vec3(.74,.62,.46);diffuseColor.rgb=mix(a,b,clamp(f*1.1+band*.5-.15,0.,1.))*(.84+.3*n3(vWorld*5.));
    float grass=smoothstep(.62,.86,vUp.y+.25*(vShade.y-.5)+.2*(f-.45));vec3 gr=mix(vec3(.24,.30,.09),vec3(.45,.42,.17),n3(vWorld*1.3));diffuseColor.rgb=mix(diffuseColor.rgb,gr,grass*smoothstep(.3,.62,vShade.y+.25*(n3(vWorld*2.)-.5)));
    diffuseColor.rgb*=mix(vec3(.3,.26,.27),vec3(1.),ao);}`);
  const cape = hazed(new THREE.MeshStandardMaterial({ color: '#e0302a', roughness: .85, side: THREE.DoubleSide, flatShading: true, emissive: '#5a0806', emissiveIntensity: .5 }), { key: 'cape' });
  const sea = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uStorm: U.storm, uSun: U.sun, uHaze: U.fogNear, uFlash: U.flash, uNoise: U.noise, uShore: { value: [] }, uMap: { value: null }, uBox: { value: new THREE.Vector4() } }, defines: { SHORES: 5 }, vertexShader: 'varying vec3 vWorld;void main(){vec4 q=modelMatrix*vec4(position,1.);vWorld=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 vWorld;uniform float uTime,uStorm,uFlash;uniform vec3 uSun,uHaze;uniform vec4 uShore[SHORES],uBox;uniform sampler2D uMap;${NOISE}
    void main(){vec3 v=cameraPosition-vWorld;float D=length(v);v/=D;vec2 p=vWorld.xz;float t=uTime,far=smoothstep(40.,260.,D);
      float a=n3(vec3(p*.55+vec2(t*.25,t*.1),t*.22)),b=n3(vec3(p*1.7-vec2(t*.3,-t*.2),t*.4)),c=n3(vec3(p*.12,t*.05));float e=.35;float ax=n3(vec3((p+vec2(e,0.))*.55+vec2(t*.25,t*.1),t*.22)),az=n3(vec3((p+vec2(0.,e))*.55+vec2(t*.25,t*.1),t*.22));
      vec3 n=normalize(vec3((a-ax)*1.3+(b-.5)*.22,2.2+far*5.,(a-az)*1.3+(b-.5)*.18));vec2 mq=(p-uBox.xy)/uBox.zw;vec2 inb=step(vec2(0.),mq)*step(mq,vec2(1.));float s=mix(60.,texture(uMap,clamp(mq,0.,1.)).r,inb.x*inb.y);for(int i=0;i<SHORES;i++){vec4 q=uShore[i];if(q.z<=0.)continue;vec2 r=(p-q.xy)/q.zw;s=min(s,(length(r)-1.)*min(q.z,q.w));}
      s+=(c-.5)*3.;float sh=exp(-max(s,0.)*.16);vec3 deep=mix(vec3(.015,.17,.30),vec3(.008,.04,.066),uStorm),mid=mix(vec3(.02,.42,.50),vec3(.006,.055,.075),uStorm),lit=mix(vec3(.16,.72,.68),vec3(.016,.10,.11),uStorm);
      vec3 col=mix(mix(deep,mid,smoothstep(.05,.6,sh+.15*c)),lit,smoothstep(.5,1.,sh));col*=.86+.3*a;
      float fr=pow(1.-max(dot(n,v),0.),4.);vec3 sky=mix(vec3(.55,.74,.88),mix(vec3(.055,.06,.075),vec3(.75,.38,.15),pow(max(dot(normalize(-v*vec3(1.,0.,1.)),normalize(uSun*vec3(1.,0.,1.))),0.),14.)),uStorm);col=mix(col,sky,fr*.75);
      vec3 h=normalize(v+uSun);float g=pow(max(dot(n,h),0.),mix(260.,120.,uStorm))*smoothstep(.45,.75,b);col+=mix(vec3(1.,.93,.75),vec3(1.,.62,.28),uStorm)*g*1.5;
      float l1=abs(n3(vec3(p*.95+t*.12,t*.16))-.5),l2=abs(n3(vec3(p*2.3-t*.1,t*.22+4.))-.5),lace=smoothstep(.10,.0,l1)*.75+smoothstep(.09,.0,l2)*.55;float wave=s-.5-.55*sin(t*.6+c*8.);
      float foam=smoothstep(.75,.0,abs(wave))*.75+smoothstep(3.6,.3,s)*smoothstep(-1.,.3,s)*lace*.8;foam+=smoothstep(.62,.80,a+.25*(c-.5))*lace*(.10+.42*uStorm)*(1.-far*.8);foam*=.7+.5*b;col=mix(col,vec3(.9,.95,.93)*mix(1.,.6,uStorm),clamp(foam,0.,1.)*.85);
      col+=vec3(.25,.3,.4)*uFlash*.5;float hz=1.-exp(-max(0.,D-78.)*.0080);gl_FragColor=vec4(mix(col,uHaze,hz),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  return { prop, crowd, god, rock, cape, sea };
}

// The sky is painted once into a picture whenever the weather changes, so it costs nothing while playing.
export class Sky {
  constructor(renderer) {
    this.r = renderer; this.rts = [0, 1].map(() => new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false })); this.k = 0;
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uSun: U.sun, uStorm: { value: 0 }, uGold: { value: 0 }, uNoise: U.noise }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 q;uniform vec3 uSun;uniform float uStorm,uGold;${NOISE}
      float fb6(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.07+vec3(3.1,1.7,5.3);a*=.5;}return s;}
      void main(){float az=(q.x-.5)*2.4,el=-.05+1.3*q.y*q.y;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));float up=max(el,0.),ang=acos(clamp(dot(d,uSun),-1.,1.)),s=max(dot(d,uSun),0.);
        vec3 day=mix(vec3(.96,.84,.64),vec3(.30,.62,.90),smoothstep(-.01,.045,up));day=mix(day,vec3(.06,.31,.74),smoothstep(.01,.24,up));day+=vec3(1.,.72,.38)*(exp(-ang*22.)*.4+exp(-ang*90.)*.9);
        vec2 b=vec2(az*7.,log(up+.05)*2.6);vec3 p=vec3(b,0.);vec3 w=vec3(fb6(p*1.3+4.),fb6(p*1.3+9.),0.)-.5;float c=fb6(p*1.25+w*1.9+2.),c2=fb6(p*1.25+w*1.9+2.+vec3(.05,-.10,0.));float lit=clamp((c-c2)*6.+.45,0.,1.);
        float puff=smoothstep(.50,.66,c)*smoothstep(.0,.03,up);day=mix(day,mix(vec3(.66,.72,.83),vec3(1.10,1.04,.94),lit),puff*.92);
        // storm: a heavy lid of cloud, torn open round the sun
        float body=smoothstep(.28,.70,c);vec3 dark=mix(vec3(.007,.009,.014),vec3(.066,.068,.082),body*(.22+.95*lit));dark=mix(dark,vec3(.095,.066,.055),smoothstep(.06,.0,up)*.75);
        float tear=smoothstep(.095+uGold*.10,.025+uGold*.035,ang+(c-.42)*(.30+uGold*.15));vec3 fire=mix(vec3(.34,.09,.03),vec3(.78,.34,.10),smoothstep(.085+uGold*.08,.02,ang));fire=mix(fire,vec3(1.15,.74,.34),smoothstep(.045,.0,ang));
        dark+=vec3(.50,.17,.045)*exp(-ang*(15.-uGold*9.))*lit*body*1.2;dark=mix(dark,fire,tear*.95);dark=mix(dark,vec3(.95,.46,.17),smoothstep(.022,.0,up)*exp(-ang*8.)*.8);
        gl_FragColor=vec4(mix(day,dark,uStorm),1.);}` });
    this.scene = new THREE.Scene(); this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)); this.cam = new THREE.Camera(); this.pm = new THREE.PMREMGenerator(renderer);
    const g = new THREE.SphereGeometry(600, 48, 24, 0, Math.PI * 2, 0, Math.PI * .62);
    this.dome = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: this.rts[0].texture }, t2: { value: this.rts[1].texture }, k: { value: 0 }, uFlash: U.flash, uTime: U.time, uHaze: U.fogNear }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 d;uniform sampler2D t,t2;uniform vec3 uHaze;uniform float uFlash,k;void main(){vec3 n=normalize(d);float az=atan(n.x,-n.z),el=asin(n.y);vec2 w=vec2(az/2.4+.5,sqrt(max(0.,el+.05)/1.3));vec3 c=mix(texture2D(t,w).rgb,texture2D(t2,w).rgb,k);c=mix(uHaze,c,smoothstep(-.02,.05,el));c+=c*uFlash*1.6+vec3(.10,.12,.17)*uFlash;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10;
    this.env = null;
  }
  // paints the weather to come; blend() then fades it in
  paint(storm, scene, gold = 0) {
    const u = this.dome.material.uniforms; this.k = 1 - this.k; const old = this.r.getRenderTarget(); this.mat.uniforms.uStorm.value = storm; this.mat.uniforms.uGold.value = gold; this.r.setRenderTarget(this.rts[this.k]); this.r.render(this.scene, this.cam); this.r.setRenderTarget(old);
    const s = new THREE.Scene(), d = this.dome.clone(), was = u.k.value; u.k.value = this.k; s.add(d); const e = this.pm.fromScene(s, .02, .1, 1000); u.k.value = was; this.env?.dispose(); this.env = e; scene.environment = e.texture;
  }
  blend(w, storm, scene) { this.dome.material.uniforms.k.value = this.k ? w : 1 - w; scene.environmentIntensity = THREE.MathUtils.lerp(.34, 1.1, storm); U.storm.value = storm; U.fogNear.value.set('#9fd2f2').lerp(new THREE.Color('#2b3040'), storm); }
}
export function lights(scene) {
  const key = new THREE.DirectionalLight('#ffe2b8', 3), rim = new THREE.DirectionalLight('#ffb46b', 1.2), sky = new THREE.HemisphereLight('#bfe0ff', '#a88d66', .8);
  key.position.set(41, 48, 30); key.target.position.set(9, 0, -18); key.castShadow = true; key.shadow.mapSize.set(2560, 2560); const c = key.shadow.camera; c.left = -40; c.right = 40; c.top = 38; c.bottom = -40; c.near = 5; c.far = 150; key.shadow.bias = -.0006; key.shadow.normalBias = .05; rim.position.set(30, 16, -46); scene.add(key, key.target, rim, rim.target, sky);
  const K = key.position.clone(), T = key.target.position.clone(), R = rim.position.clone(); return { key, rim, sky, at(x, z) { const o = new THREE.Vector3(x, 0, z); key.position.copy(K).add(o); key.target.position.copy(T).add(o); rim.position.copy(R).add(o); rim.target.position.copy(o); key.target.updateMatrixWorld(); rim.target.updateMatrixWorld(); }, set(s) { const L = THREE.MathUtils.lerp; key.color.set('#ffe6b8').lerp(new THREE.Color('#ffc894'), s); key.intensity = L(3.1, 1.75, s); rim.color.set('#fff2d8').lerp(new THREE.Color('#ff9a4a'), s); rim.intensity = L(1, 4.2, s); sky.color.set('#cfe2f2').lerp(new THREE.Color('#8f9bb8'), s); sky.groundColor.set('#c2a67a').lerp(new THREE.Color('#6b5038'), s); sky.intensity = L(.9, .55, s); } };
}
export const uploadModel = (bin, m) => { const g = new THREE.BufferGeometry(), q = new Uint16Array(bin, m.p, m.v * 3), P = new Float32Array(m.v * 3); for (let i = 0; i < P.length; i++) P[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, m.m, m.v * 3), 3, true)); g.setAttribute('shade', new THREE.BufferAttribute(new Uint8Array(bin, m.s, m.v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(bin, m.i, m.n) : new Uint16Array(bin, m.i, m.n), 1)); return g; };
