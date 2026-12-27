// Materials, light, sky and sea. storm runs from 0 (a golden day) to 1 (Zeus is angry).
import * as THREE from 'three';
export const U = { time: { value: 0 }, storm: { value: 0 }, flash: { value: 0 }, awake: { value: 0 }, gilt: { value: 0 }, gold: { value: 0 }, sun: { value: new THREE.Vector3(.262, .068, -.96).normalize() }, fogNear: { value: new THREE.Color() }, wake: { value: 0 }, sky: { value: null }, pulse: { value: new THREE.Vector4(0, 0, 0, -1) }, giltY: { value: -99 }, awakeY: { value: 99 }, dark: { value: 0 }, face: { value: new THREE.Vector4(0, 0, 0, 1) } };
// The light of each stage of the story. storm then darkens whichever one is there. Lists are plain light values for the shaders, the rest are colours as seen.
// low, mid, top: the sky from the horizon up. cd, cl: clouds in shade and in light. deep, sea, shoal: the water. refl: sky in the water. glint: sun on the water. from: where the sun stands
const MOODS = {
  dawn: { low: [1.75, .62, .26], mid: [.92, .38, .40], top: [.15, .24, .60], cd: [.50, .43, .60], cl: [1.30, .84, .66], haze: '#eaae9e', key: '#ffb57a', kI: 3.2, rim: '#ffd9c0', sky: '#c3c3ef', ground: '#b48a78', sI: .85, deep: [.03, .13, .28], sea: [.07, .33, .46], shoal: [.27, .62, .64], refl: [.92, .50, .46], glint: [1.2, .78, .50], from: [47, 33, 26], dark: .22 },
  day: { low: [.96, .84, .64], mid: [.30, .62, .90], top: [.06, .31, .74], cd: [.60, .68, .80], cl: [1.05, 1.02, .96], haze: '#9fd2f2', key: '#ffe6b8', kI: 3.1, rim: '#fff2d8', sky: '#cfe2f2', ground: '#c2a67a', sI: .9, deep: [.015, .17, .30], sea: [.02, .42, .50], shoal: [.16, .72, .68], refl: [.55, .74, .88], glint: [1, .93, .75], from: [41, 48, 30], dark: 0 },
  gold: { low: [1.85, .98, .36], mid: [.42, .62, .80], top: [.08, .32, .72], cd: [.62, .60, .66], cl: [1.38, 1.08, .74], haze: '#a6cfe6', key: '#ffc06a', kI: 3.4, rim: '#ffd89a', sky: '#cfd9e6', ground: '#cc9c58', sI: .85, deep: [.015, .15, .29], sea: [.03, .37, .47], shoal: [.20, .66, .60], refl: [.80, .72, .52], glint: [1.3, .95, .45], from: [45, 39, 30], dark: .12 },
  dusk: { low: [1.60, .50, .18], mid: [.70, .27, .34], top: [.17, .11, .33], cd: [.23, .12, .21], cl: [1.45, .56, .34], haze: '#8f6f9c', key: '#ffb27a', kI: 3.3, rim: '#ff9a62', sky: '#9c8cc8', ground: '#94583e', sI: .9, deep: [.03, .055, .15], sea: [.08, .13, .26], shoal: [.27, .30, .38], refl: [.95, .40, .24], glint: [1.5, .62, .22], from: [48, 34, 24], dark: .6 },
};
const TINTS = ['low', 'mid', 'top', 'cd', 'cl', 'haze', 'key', 'rim', 'sky', 'ground', 'deep', 'sea', 'shoal', 'refl', 'glint'], tint = c => Array.isArray(c) ? new THREE.Color().setRGB(...c) : new THREE.Color(c);
const moods = Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, { ...m, ...Object.fromEntries(TINTS.map(t => [t, tint(m[t])])), from: new THREE.Vector3(...m.from) }]));
// the light that is there now. Its colours are the uniforms of the water and the clouds
export const NOW = Object.fromEntries(TINTS.map(t => [t, moods.day[t].clone()])); Object.assign(NOW, { from: moods.day.from.clone(), kI: 3, sI: .9, dark: 0 });
export const moodAt = tier => tier < 5 ? 'dawn' : tier < 12 ? 'day' : tier < 17 ? 'gold' : 'dusk';
export function mixMood(a, b, w) { const A = moods[a], B = moods[b]; for (const t of TINTS) NOW[t].lerpColors(A[t], B[t], w); NOW.from.lerpVectors(A.from, B.from, w); for (const k of ['kI', 'sI', 'dark']) NOW[k] = A[k] + (B[k] - A[k]) * w; }
const C = Object.fromEntries(TINTS.map(t => [t, { value: NOW[t] }]));
const noiseMap = (() => { // 32 cells, repeating
  const R = 32, d = new Uint16Array(R ** 3); let q = 7; for (let i = 0; i < d.length; i++) { q = Math.imul(q ^ q >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; d[i] = THREE.DataUtils.toHalfFloat(((q ^ q >>> 13) >>> 0) / 4294967296); }
  const t = new THREE.Data3DTexture(d, R, R, R); t.format = THREE.RedFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
U.noise = { value: noiseMap };
export const NOISE = `uniform highp sampler3D uNoise;
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture(uNoise,(i+f+.5)/32.).r;}
float fb(vec3 p){return .5*n3(p)+.25*n3(p*2.03+7.)+.125*n3(p*4.1+3.);}`;
// far things melt into the colour of the air; one rule for everything
// a line of light that runs outwards over the whole land. uPulse: middle x and z, strength, how far it has come
const PULSE = p => `if(uPulse.z>0.){float pd=uPulse.w-length(${p}-uPulse.xy);if(pd>0.)gl_FragColor.rgb+=mix(vec3(1.2,.6,.16),vec3(.16,.5,1.3),uStorm)*(smoothstep(0.,.3,pd)*exp(-pd*(1.1-.75*smoothstep(10.,120.,uPulse.w)))*1.1+exp(-pd*.11)*.10)*uPulse.z;}`;
const HAZE = PULSE('vWorld.xz') + `float hz=1.-exp(-max(0.,length(vWorld-cameraPosition)-94.)*.0095);gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,hz*.94);`;
const hazed = (m, more) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { uHaze: U.fogNear, uTime: U.time, uStorm: U.storm, uFlash: U.flash, uWake: U.wake, uNoise: U.noise, uAwake: U.awake, uGilt: U.gilt, uPulse: U.pulse, uGiltY: U.giltY, uAwakeY: U.awakeY, uFace: U.face, uDark: U.dark, ...more.uniforms });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;' + (more.vs0 || '')).replace('#include <project_vertex>', (more.vs || '') + '\n#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWorld=(modelMatrix*q).xyz;}');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;uniform vec3 uHaze;uniform float uTime,uStorm,uFlash,uWake;uniform vec4 uPulse;' + (more.fs0 || '')).replace('#include <color_fragment>', '#include <color_fragment>\n' + (more.color || '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (more.rough || '')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (more.metal || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (more.normal || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (more.glow || '')).replace('#include <tonemapping_fragment>', HAZE + '\n#include <tonemapping_fragment>'); }; m.customProgramCacheKey = () => more.key; return m; };

export function materials() {
  // vertex coloured props
  // grow: this kind of the material is only there up to a line (uCut: a direction and how far along it, in the thing's own space), which glows
  const CUT = p => `float cutG=dot(${p},uCut.xyz)-uCut.w+(n3(vWorld*1.9)-.5)*1.1;if(cutG>0.)discard;diffuseColor.rgb*=1.-.95*smoothstep(-1.6,-.3,cutG);`, EDGE = '{float ed=smoothstep(-1.5,-.05,cutG);totalEmissiveRadiance+=mix(vec3(1.15,.3,.02),vec3(.2,.6,1.9),uStorm)*ed*ed+mix(vec3(1.,.55,.16),vec3(1.4),uStorm)*pow(ed,7.);}';
  const propOf = (key, cut) => hazed(new THREE.MeshStandardMaterial({ vertexColors: true }), { key, uniforms: cut && { uCut: { value: cut } }, vs0: 'attribute vec3 finish;varying vec3 vFinish;uniform float uTime;' + (cut ? 'varying vec3 vLocal;' : ''), vs: (cut ? 'vLocal=position;' : '') + `vFinish=finish;if(finish.x>1.05){vec3 w=transformed;float k=finish.x-1.;transformed+=vec3(sin(uTime*1.9+w.x*.9+w.y*1.3),.25*sin(uTime*1.3+w.z),sin(uTime*2.3+w.y*1.7+w.x*.6))*k*.22;vFinish.x=.92;}`, fs0: 'varying vec3 vFinish;' + (cut ? 'varying vec3 vLocal;uniform vec4 uCut;' : '') + NOISE, color: 'float grain=n3(vWorld*7.);diffuseColor.rgb*=.9+.2*grain;' + (cut ? CUT('vLocal') : ''), rough: 'roughnessFactor=vFinish.x;', metal: 'metalnessFactor=vFinish.y;', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z*2.6;' + (cut ? EDGE : '') });
  const cutting = (key, world) => { const cut = new THREE.Vector4(0, 1, 0, 99), m = world ? godOf(key, cut) : propOf(key, cut), d = new THREE.MeshDepthMaterial(); d.onBeforeCompile = s => { s.uniforms.uCut = { value: cut }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvLocal=${world ? '(modelMatrix*vec4(position,1.)).xyz' : 'position'};`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;uniform vec4 uCut;').replace('void main() {', 'void main() {\nif(dot(vLocal,uCut.xyz)>uCut.w)discard;'); }; d.customProgramCacheKey = () => key; m.cut = cut; m.shade = d; return m; };
  const prop = propOf('prop');
  const crowd = hazed(new THREE.MeshStandardMaterial({ vertexColors: true }), { key: 'crowd', vs0: 'attribute vec3 finish;varying vec3 vFinish;uniform float uTime;', vs: `vFinish=finish;{float a=sin(uTime*1.1+float(gl_InstanceID)*2.3);transformed.x+=smoothstep(.8,1.8,transformed.y)*a*.05;}`, fs0: 'varying vec3 vFinish;', rough: 'roughnessFactor=vFinish.x;', metal: 'metalnessFactor=vFinish.y;' });
  // weathered stone for the god and the headland. shade: x corner shade, y patches
  const stone = (key, tune, glow, cut) => hazed(new THREE.MeshStandardMaterial({ roughness: .86, polygonOffset: !!cut, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { key, uniforms: cut && { uCut: { value: cut } }, glow: glow && glow + (cut ? EDGE : ''), rough: glow ? 'roughnessFactor=mix(roughnessFactor,.3,gilt);' : '', metal: glow ? 'metalnessFactor=mix(0.,.85,gilt);' : '', vs0: 'attribute vec2 shade;varying vec2 vShade;varying vec3 vUp;', vs: 'vShade=shade;vUp=normalize(mat3(modelMatrix)*normal);', fs0: 'varying vec2 vShade;varying vec3 vUp;uniform float uAwake,uGilt,uGiltY,uAwakeY,uDark;uniform vec4 uFace;float gilt;' + (cut ? 'uniform vec4 uCut;' : '') + NOISE, color: tune + (cut ? CUT('vWorld') : ''),
    normal: `{vec3 q=vWorld*2.4;float e=.06,k=1.-.65*smoothstep(35.,95.,length(vWorld-cameraPosition));vec3 E=vec3(e,0.,0.);
      #define RG(p) (n3(p)+.55*n3((p)*2.7+5.))
      float b0=RG(q);vec3 g=vec3(RG(q+E.xyy)-b0,RG(q+E.yxy)-b0,RG(q+E.yyx)-b0)/e;vec3 wn=normalize(vUp);g-=dot(g,wn)*wn;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.17*k);}` });
  const godOf = (key, cut) => stone(key, `{float ao=vShade.x,f=fb(vWorld*1.7),g=n3(vWorld*vec3(5.,1.1,5.));vec3 a=vec3(.56,.47,.355),b=vec3(.78,.69,.55);diffuseColor.rgb=mix(a,b,clamp(f*1.5-.1,0.,1.));diffuseColor.rgb*=.86+.24*n3(vWorld*8.);
    float drip=smoothstep(.55,.85,g)*smoothstep(.25,.6,vShade.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.29,.235),drip*.42);
    float moss=smoothstep(.45,.8,vShade.y+.35*vUp.y+.3*(1.-ao)+.35*(f-.45));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.35,.13),moss*.42);
    diffuseColor.rgb*=mix(vec3(.34,.27,.24),vec3(1.),ao);diffuseColor.rgb*=mix(vec3(1.),vec3(1.32,1.36,1.44),uStorm);gilt=smoothstep(.115,.07,abs(n3(vWorld*.75)-.5)+abs(n3(vWorld*2.1+9.)-.5)*.35)*uGilt*smoothstep(uGiltY-.8,uGiltY+.8,vWorld.y)*smoothstep(uFace.w,uFace.w+.9,distance(vWorld,uFace.xyz));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.22),gilt);}`, // veins of light when he wakes
    `totalEmissiveRadiance+=vec3(.55,.30,.06)*gilt*.5;{float rm=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);totalEmissiveRadiance+=mix(vec3(1.,.42,.16),vec3(.30,.52,1.),uStorm)*rm*uDark*.2;}if(uAwake>0.){float v=abs(n3(vWorld*.75)-.5)+abs(n3(vWorld*2.1+9.)-.5)*.35,p=.75+.25*sin(uTime*1.6-vWorld.y*.5);totalEmissiveRadiance+=vec3(.35,.75,1.5)*(smoothstep(.055,.0,v)*2.2+smoothstep(.16,.0,v)*.22)*p*uAwake*mix(.18,1.,smoothstep(uFace.w,uFace.w+.9,distance(vWorld,uFace.xyz)))*smoothstep(uAwakeY+1.2,uAwakeY-1.2,vWorld.y)*(1.+3.*smoothstep(2.,.0,abs(vWorld.y-uAwakeY)));}`, cut), god = godOf('god');
  const rock = stone('rock', `{float ao=vShade.x,f=fb(vWorld*.8),band=n3(vWorld*vec3(.5,2.2,.5));vec3 a=vec3(.42,.34,.255),b=vec3(.74,.62,.46);diffuseColor.rgb=mix(a,b,clamp(f*1.1+band*.5-.15,0.,1.))*(.84+.3*n3(vWorld*5.));
    float grass=smoothstep(.62,.86,vUp.y+.25*(vShade.y-.5)+.2*(f-.45));vec3 gr=mix(vec3(.24,.30,.09),vec3(.45,.42,.17),n3(vWorld*1.3));diffuseColor.rgb=mix(diffuseColor.rgb,gr,grass*smoothstep(.3,.62,vShade.y+.25*(n3(vWorld*2.)-.5)));
    diffuseColor.rgb*=mix(vec3(.3,.26,.27),vec3(1.),ao);}`);
  const cape = hazed(new THREE.MeshStandardMaterial({ color: '#e0302a', roughness: .85, side: THREE.DoubleSide, flatShading: true, emissive: '#5a0806', emissiveIntensity: .5 }), { key: 'cape' });
  const sea = new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uStorm: U.storm, uSun: U.sun, uHaze: U.fogNear, uFlash: U.flash, uNoise: U.noise, uPulse: U.pulse, uDeep: C.deep, uSea: C.sea, uShoal: C.shoal, uRefl: C.refl, uGlint: C.glint, uShore: { value: [] }, uMap: { value: null }, uBox: { value: new THREE.Vector4() } }, defines: { SHORES: 5 }, vertexShader: 'varying vec3 vWorld;void main(){vec4 q=modelMatrix*vec4(position,1.);vWorld=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 vWorld;uniform float uTime,uStorm,uFlash;uniform vec3 uSun,uHaze,uDeep,uSea,uShoal,uRefl,uGlint;uniform vec4 uShore[SHORES],uBox,uPulse;uniform sampler2D uMap;${NOISE}
    void main(){vec3 v=cameraPosition-vWorld;float D=length(v);v/=D;vec2 p=vWorld.xz;float t=uTime,far=smoothstep(40.,260.,D);
      float a=n3(vec3(p*.55+vec2(t*.25,t*.1),t*.22)),b=n3(vec3(p*1.7-vec2(t*.3,-t*.2),t*.4)),c=n3(vec3(p*.12,t*.05));float e=.35;float ax=n3(vec3((p+vec2(e,0.))*.55+vec2(t*.25,t*.1),t*.22)),az=n3(vec3((p+vec2(0.,e))*.55+vec2(t*.25,t*.1),t*.22));
      vec3 n=normalize(vec3((a-ax)*1.3+(b-.5)*.22,2.2+far*5.,(a-az)*1.3+(b-.5)*.18));vec2 mq=(p-uBox.xy)/uBox.zw;vec2 inb=step(vec2(0.),mq)*step(mq,vec2(1.));float s=mix(60.,texture(uMap,clamp(mq,0.,1.)).r,inb.x*inb.y);for(int i=0;i<SHORES;i++){vec4 q=uShore[i];if(q.z<=0.)continue;vec2 r=(p-q.xy)/q.zw;s=min(s,(length(r)-1.)*min(q.z,q.w));}
      s+=(c-.5)*3.;float sh=exp(-max(s,0.)*.16);vec3 deep=mix(uDeep,vec3(.008,.04,.066),uStorm),mid=mix(uSea,vec3(.006,.055,.075),uStorm),lit=mix(uShoal,vec3(.016,.10,.11),uStorm);
      vec3 col=mix(mix(deep,mid,smoothstep(.05,.6,sh+.15*c)),lit,smoothstep(.5,1.,sh));col*=.86+.3*a;
      float fr=pow(1.-max(dot(n,v),0.),4.);vec3 sky=mix(uRefl,mix(vec3(.055,.06,.075),vec3(.75,.38,.15),pow(max(dot(normalize(-v*vec3(1.,0.,1.)),normalize(uSun*vec3(1.,0.,1.))),0.),14.)),uStorm);col=mix(col,sky,fr*.75);
      vec3 h=normalize(v+uSun);float g=pow(max(dot(n,h),0.),mix(260.,120.,uStorm))*smoothstep(.45,.75,b);col+=mix(uGlint,vec3(1.,.62,.28),uStorm)*g*1.5;
      float l1=abs(n3(vec3(p*.95+t*.12,t*.16))-.5),l2=abs(n3(vec3(p*2.3-t*.1,t*.22+4.))-.5),lace=smoothstep(.10,.0,l1)*.75+smoothstep(.09,.0,l2)*.55;float wave=s-.5-.55*sin(t*.6+c*8.);
      float foam=smoothstep(.75,.0,abs(wave))*.75+smoothstep(3.6,.3,s)*smoothstep(-1.,.3,s)*lace*.8;foam+=smoothstep(.62,.80,a+.25*(c-.5))*lace*(.10+.42*uStorm)*(1.-far*.8);foam*=.7+.5*b;col=mix(col,vec3(.9,.95,.93)*mix(1.,.6,uStorm),clamp(foam,0.,1.)*.85);
      col+=vec3(.25,.3,.4)*uFlash*.5;float hz=1.-exp(-max(0.,D-88.)*.0080);gl_FragColor=vec4(col,1.);${PULSE('p')}gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,hz);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  return { prop, crowd, god, rock, cape, sea, grow: cutting('grow'), fall: cutting('fall'), stonegrow: cutting('stonegrow', true) };
}

// The sky is painted once into a picture whenever the weather changes, so it costs nothing while playing.
export class Sky {
  constructor(renderer) {
    this.r = renderer; this.rts = [0, 1].map(() => new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false })); this.k = 0;
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uSun: U.sun, uStorm: { value: 0 }, uGold: { value: 0 }, uNoise: U.noise, ...Object.fromEntries(['low', 'mid', 'top', 'cd', 'cl'].map(t => [t, { value: moods.day[t] }])) }, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 q;uniform vec3 uSun,low,mid,top,cd,cl;uniform float uStorm,uGold;${NOISE}
      float fb6(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.07+vec3(3.1,1.7,5.3);a*=.5;}return s;}
      void main(){float az=(q.x-.5)*2.4,el=-.05+1.3*q.y*q.y;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));float up=max(el,0.),ang=acos(clamp(dot(d,uSun),-1.,1.)),s=max(dot(d,uSun),0.);
        vec3 day=mix(low,mid,smoothstep(-.01,.055,up));day=mix(day,top,smoothstep(.01,.24,up));day+=vec3(1.,.72,.38)*(exp(-ang*22.)*.4+exp(-ang*90.)*.9);
        vec2 b=vec2(az*7.,log(up+.05)*2.6);vec3 p=vec3(b,0.);vec3 w=vec3(fb6(p*1.3+4.),fb6(p*1.3+9.),0.)-.5;float c=fb6(p*1.25+w*1.9+2.),c2=fb6(p*1.25+w*1.9+2.+vec3(.05,-.10,0.));float lit=clamp((c-c2)*6.+.45,0.,1.);
        float puff=smoothstep(.50,.66,c)*smoothstep(.0,.03,up);day=mix(day,mix(cd,cl,lit)*1.06,puff*.92);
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
  paint(storm, scene, gold = 0, mood = 'day') { for (const t of ['low', 'mid', 'top', 'cd', 'cl']) this.mat.uniforms[t].value = moods[mood][t];
    const u = this.dome.material.uniforms; this.k = 1 - this.k; const old = this.r.getRenderTarget(); this.mat.uniforms.uStorm.value = storm; this.mat.uniforms.uGold.value = gold; this.r.setRenderTarget(this.rts[this.k]); this.r.render(this.scene, this.cam); this.r.setRenderTarget(old);
    const s = new THREE.Scene(), d = this.dome.clone(), was = u.k.value; u.k.value = this.k; s.add(d); const e = this.pm.fromScene(s, .02, .1, 1000); u.k.value = was; this.env?.dispose(); this.env = e; scene.environment = e.texture;
  }
  blend(w, storm, scene) { this.dome.material.uniforms.k.value = this.k ? w : 1 - w; scene.environmentIntensity = THREE.MathUtils.lerp(.34, 1.1, storm); U.storm.value = storm; U.fogNear.value.copy(NOW.haze).lerp(new THREE.Color('#2b3040'), storm); U.dark.value = THREE.MathUtils.lerp(NOW.dark, 1, storm); }
}
export function lights(scene) {
  const key = new THREE.DirectionalLight('#ffe2b8', 3), rim = new THREE.DirectionalLight('#ffb46b', 1.2), sky = new THREE.HemisphereLight('#bfe0ff', '#a88d66', .8);
  key.position.set(41, 48, 30); key.target.position.set(9, 0, -18); key.castShadow = true; key.shadow.mapSize.set(2560, 2560); const c = key.shadow.camera; c.left = -40; c.right = 40; c.top = 38; c.bottom = -40; c.near = 5; c.far = 150; key.shadow.bias = -.0006; key.shadow.normalBias = .05; rim.position.set(30, 16, -46); scene.add(key, key.target, rim, rim.target, sky);
  const K = key.position.clone(), O = new THREE.Vector3(), T = key.target.position.clone(), R = rim.position.clone(); return { key, rim, sky, at(x, z) { const o = O.set(x, 0, z); key.position.copy(K).add(o); key.target.position.copy(T).add(o); rim.position.copy(R).add(o); rim.target.position.copy(o); key.target.updateMatrixWorld(); rim.target.updateMatrixWorld(); }, set(s) { const L = THREE.MathUtils.lerp; key.color.copy(NOW.key).lerp(new THREE.Color('#ffc894'), s); key.intensity = L(NOW.kI, 1.75, s); K.lerpVectors(NOW.from, moods.day.from, s); key.position.copy(K).add(O); rim.color.copy(NOW.rim).lerp(new THREE.Color('#ff9a4a'), s); rim.intensity = L(1, 4.2, s); sky.color.copy(NOW.sky).lerp(new THREE.Color('#8f9bb8'), s); sky.groundColor.copy(NOW.ground).lerp(new THREE.Color('#6b5038'), s); sky.intensity = L(NOW.sI, .55, s); } };
}
export const uploadModel = (bin, m) => { const g = new THREE.BufferGeometry(), q = new Uint16Array(bin, m.p, m.v * 3), P = new Float32Array(m.v * 3); for (let i = 0; i < P.length; i++) P[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, m.m, m.v * 3), 3, true)); g.setAttribute('shade', new THREE.BufferAttribute(new Uint8Array(bin, m.s, m.v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(bin, m.i, m.n) : new Uint16Array(bin, m.i, m.n), 1)); return g; };
