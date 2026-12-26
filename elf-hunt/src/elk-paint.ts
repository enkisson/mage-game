import * as THREE from 'three';
import { BONE_INDEX, FLEX_GLSL, HEAD_DIR, HEART, J, POLL, onHead } from './elk-rig';
import { SIT_SPAN } from './elk-skin';

const v3 = (v: THREE.Vector3) => `vec3(${v.toArray().map((x) => x.toFixed(3)).join(',')})`;

export type Uni = Record<string, THREE.IUniform>;
const NOISE = `
  float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float n31(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float ridge(vec3 p){ return 1. - abs(n31(p) * 2. - 1.); }
  // cracks run where this is zero; divided by its slope it tells how many metres away the crack is
  float split(vec3 p){ vec3 q = p + (vec3(n31(p * 1.1), n31(p * 1.1 + 31.), n31(p * 1.1 + 57.)) - .5) * 1.7; return n31(q * vec3(1.35, .45, 1.35)) * .72 + n31(q * vec3(3.1, 1.2, 3.1) + 13.) * .28 - .5; }`;
/** Signs the elves have painted on its bare right side, worn thin by years of rain. */
const SIGNS = `
  float band(float d, float w){ return smoothstep(w, w * .55, abs(d)); }
  float signs(vec3 p, float x, float face, float hair){
    if (p.x > -.35) return 0.;
    vec2 q = p.zy - vec2(-3.25, 8.75); float r = length(q), a = atan(q.y, q.x) / 6.28318, s = 0.;
    float turn = r / .3 - a; s = band(fract(turn) - .5, .2) * smoothstep(1.08, 1.0, r) * smoothstep(.1, .16, r);
    // rays about it, and a line of moons running forward along the ribs
    s = max(s, band(fract(a * 14. + .5) - .5, .13) * smoothstep(1.2, 1.24, r) * smoothstep(1.5, 1.46, r));
    for (int i = 0; i < 6; i++) { float k = float(i); vec2 c = p.zy - vec2(-1.55 + k * .52, 8.7 - k * .09 + .1 * sin(k * 2.)); float R = .17 - k * .012, m = smoothstep(R, R - .035, length(c)); if (i > 1) m *= smoothstep(R * .72, R * .86, length(c + vec2(-.05 - .012 * k, .02))); s = max(s, m); }
    // only on the hide that is turned outward, where a painter could reach
    s *= smoothstep(.12, .45, face);
    // rings round the foreleg
    float wob = (n31(p * 2.3) - .5) * .09, ring = (1. - hair) * smoothstep(-.35, .15, face) * (band(p.y - 5.72 + wob, .125) + band(p.y - 5.36 + wob, .07)) * step(1.8, p.z) * step(p.z, 4.4);
    return max(clamp(s, 0., 1.) * smoothstep(.2, .62, n31(p * 5.) * .55 + x * .55), ring * smoothstep(-.1, .35, x)) * .8;
  }`;
/**
 * One coat of brush strokes, each laid along the grain of the surface. Every stroke has its own
 * tone, a crisp edge and a slightly raised spine, so fur, bark and horn are all painted by one hand.
 * Gives tone, height at the edge (0) to spine (1), and how far across the stroke we are.
 */
const STROKES = `
  vec3 strokes(vec3 p, vec3 f, vec3 n, vec3 cell, float wide){
    vec3 b = cross(n, f), q = p / cell, c0 = floor(q), o = vec3(.5, 0., 0.); float best = -1., L = length(cell * f);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
      vec3 c = c0 + vec3(i, j, k), r = h33(c + 7.), d = (q - c - r) * cell;
      float a = dot(d, f) / L, w = dot(d, b) / (wide * (.7 + r.x * .6)), e = 1. - a * a - w * w;
      float top = r.z + e * .25;
      if (e > 0. && top > best) { best = top; o = vec3(r.y, e, w); }
    }
    return o;
  }`;

/** Its hindquarters have a second shape, for when it sits. */
const SIT = 'attribute vec4 sitL, sitR, sitLn, sitRn; uniform vec2 uSit;', SIT_MOVE = `transformed += mat3(getBoneMatrix(${BONE_INDEX.pelvis}.)) * (sitL.xyz * uSit.x + sitR.xyz * uSit.y) * ${SIT_SPAN.toFixed(1)};`;
/** The elk's own coat of paint, for its skin (`fur` false) and for the hair that grows on it. */
export function hide(uni: Uni, fur: boolean) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: fur ? THREE.DoubleSide : THREE.FrontSide });
  m.customProgramCacheKey = () => (fur ? 'elk-fur' : 'elk-hide');
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = `attribute vec4 ext; attribute vec4 flow; attribute float ao; ${SIT} ${fur ? 'attribute float tip;' : ''} uniform float uTime; uniform vec3 uLag, uMane, uManeWas; varying vec3 vRest, vRestN; varying vec4 vExt, vFlow; varying float vAo; varying vec3 vBx, vBy, vBz;\n${FLEX_GLSL}\n` + s.vertexShader
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        ${SIT_MOVE}
        // when a leg lies along the ground, the feathering on it no longer stands off it but falls down its sides
        if (flow.w < 0. && position.y < 5.) {
          vec3 up = normalize((skinMatrix * vec4(0., 1., 0., 0.)).xyz), rr = vec3(position.x - sign(position.x) * 1.22, 0., position.z - (position.z > 0. ? 2.85 : -4.35)); float R = length(rr.xz), flat_ = smoothstep(.8, .3, up.y);
          vec3 rw = (skinMatrix * vec4(rr / max(R, .01), 0.)).xyz; float over = smoothstep(-.35, .35, rw.y);
          transformed += (-rw * max(R - .3, 0.) * .8 * over + vec3(0., .45 * flow.w, 0.) * (1. - over)) * flat_;
        }`)
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
        { mat3 pm = mat3(getBoneMatrix(${BONE_INDEX.pelvis}.)); objectNormal = mix(objectNormal, pm * sitLn.xyz, sitLn.w * uSit.x); objectNormal = mix(objectNormal, pm * sitRn.xyz, sitRn.w * uSit.y); }
        { mat3 sm = normalMatrix * mat3(skinMatrix); vBx = sm[0]; vBy = sm[1]; vBz = sm[2]; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRest = position; vRestN = normal; vExt = ext; vFlow = flow; vAo = ao;
        { float bare = step(-2.6, position.z) * step(position.z, -.6) * (sitL.w * uSit.x * step(0., position.x) + sitR.w * uSit.y * step(position.x, 0.)); vColor.rgb = mix(vColor.rgb, vec3(.25, .1, .042), bare * ext.x); vExt.x *= 1. - bare; vExt.w *= 1. - bare; vAo = mix(vAo, max(vAo, .9), bare); }
        transformed = flexed(transformed, uLag);
        // heavy hair swings behind the body, the tips last
        float hang = max(-flow.w, 0.); hang *= hang * (1.6 - .6 * hang); transformed += (mix(uMane, uManeWas, min(hang, 1.)) + vec3(.07, 0., .05) * sin(uTime * 1.5 + position.y * 1.1 + position.z * .7) + cross(uMane, vec3(0., 1., 0.)) * .35 * sin(uTime * 5. + position.y * 2.)) * hang;
        ${fur ? 'float w = sin(uTime * 1.7 + position.z * .9 + position.y * .6) + .5 * sin(uTime * 3.9 + position.x * 2.3 + position.y); transformed += vec3(.06, 0., .05) * w * tip;' : ''}`);
    s.fragmentShader = `uniform float uTime, uHeat, uPulse, uCall, uOpen; varying vec3 vRest, vRestN; varying vec4 vExt, vFlow; varying float vAo; varying vec3 vBx, vBy, vBz;\n${NOISE}\n${SIGNS}\n${fur ? '' : STROKES}\n` + s.fragmentShader
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0'))
      .replace('#include <normal_fragment_begin>', fur ? 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' : `#include <normal_fragment_begin>
        {
          vec3 g = across * (stroke.z * mix(.16, .34, wood) + fine.z * mix(.08, .15, wood)) * near;
          normal = normalize(normal + vBx * g.x + vBy * g.y + vBz * g.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float seam = 0., halo = 0., white = 0.;
        ${fur ? '' : `
        vec3 rn = normalize(vRestN), fl = normalize(vFlow.xyz - rn * dot(vFlow.xyz, rn) + 1e-4), across = cross(rn, fl), stroke = vec3(.5, .5, 0.), fine = stroke;
        float bone = max(vFlow.w, 0.), wood = max(vExt.x, bone), dist = length(vViewPosition), near = smoothstep(75., 14., dist);
        {
          vec3 af = abs(fl), axis = step(af.yzx, af) * step(af.zxy, af);
          float s = mix(.19, .17, wood);
          stroke = strokes(vRest, fl, rn, vec3(s) * (1. + axis * mix(.7, 2.2, wood)), s * mix(.5, .42, wood));
          if (dist < 26.) fine = strokes(vRest + 3.7, fl, rn, vec3(s * .42) * (1. + axis * mix(1., 2.4, wood)), s * .2);
        }
        {
          float edge = smoothstep(0., .3, stroke.y), detail = smoothstep(26., 12., dist);
          float tone = mix(.5, stroke.x, near) + (fine.x - .5) * .45 * detail;
          diffuseColor.rgb *= mix(.8 + tone * .4, (.75 + tone * .42) * mix(1., .76 + .26 * edge, near), wood);
          // each stroke leans a little warm or cool
          diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.07, 1., .9), vec3(.94, 1., 1.06), fract(stroke.x * 7.3)), near * .8);
          // lichen in slow rings on the oldest wood
          if (vExt.x > .05) {
            vec3 lw = vec3(n31(vRest * 2.7), n31(vRest * 2.7 + 17.), n31(vRest * 2.7 + 41.)) - .5;
            float li = n31(vRest * 1.35 + 9. + lw * 1.5) * .68 + n31(vRest * 6.1 + lw) * .32 + (stroke.x - .5) * .14 + (stroke.y - .5) * .1 * near;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .33, .2) * (.65 + tone * .7), vExt.x * smoothstep(.58, .76, li) * .34 * smoothstep(.4, .05, vExt.y));
          }
          // moss: soft dabs that thin out toward the edge
          float ms = smoothstep(.34, .52, vExt.w + (stroke.x - .5) * .34 + (n31(vRest * 3.1) - .5) * .3);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.13, .19, .035), vec3(.36, .4, .08), tone) * (.75 + .5 * fine.x * detail + .2), ms * .94 * smoothstep(.75, .3, vExt.y));
          // sap glows deep in the creases between the strokes of bark, brightest by the heart, and pulses outward with each beat
          float dh = distance(vRest, ${v3(HEART)}), onFace = smoothstep(.1, 1.1, dot(vRest - ${v3(POLL)}, ${v3(HEAD_DIR)})) * step(11., vRest.y);
          float reach = smoothstep(mix(3., 12.5, uCall), 1.3, dh) * vExt.x * (1. - ms) * (1. - onFace);
          if (reach > .01) {
            float l0 = split(vRest), e = .035; vec3 slope = vec3(split(vRest + vec3(e, 0., 0.)), split(vRest + vec3(0., e, 0.)), split(vRest + vec3(0., 0., e))) - l0;
            float cd = abs(l0) / max(length(slope) / e, .12);
            // here and there the bark is thin: there the crack gapes, and it runs out to a hair at both ends
            float where = smoothstep(.5 - uCall * .34, .74 - uCall * .16, n31(vRest * .85 + 3.) * .7 + n31(vRest * 2.1 + 7.) * .3) * smoothstep(1., .72, vAo) * (1. - vExt.y * .6);
            float wd = (.004 + .085 * pow(n31(vRest * 1.7 + 11.), 2.)) * where * (.55 + .45 * uCall), px = dist * .0011, w = max(wd, px), thin = wd / w;
            float wave = pow(.5 + .5 * sin(uPulse - dh * 1.1), 3.), hot = reach * smoothstep(0., .3, where) * (.3 + .7 * wave + uCall * (.5 + .8 * wave)), awake = clamp(uCall * 2. + uOpen, 0., 1.);
            // the lips of the crack are charred, its edges glow orange, and its depth is almost white
            diffuseColor.rgb *= 1. - .72 * smoothstep(w * 4.5, w, cd) * thin * reach;
            seam = smoothstep(w * 1.25, w * .55, cd) * thin * hot * awake; white = smoothstep(w * .75, 0., cd) * hot * awake * smoothstep(.012, .04, wd);
            halo = (exp(-cd * 11.) * .75 + exp(-cd * 3.2) * .3) * where * hot * (.35 + uCall);
          }
        }`}
        // winter has the bare side: the coat goes white from the back down, blue in its depths, with rime on the tips of the long hair; muzzle, belly and legs stay dark
        float cold = 0.;
        {
          vec3 q = vRest; float lum = dot(diffuseColor.rgb, vec3(.35, .5, .15)), n = n31(q * .9 + 5.) - .5, m = n31(q * 3.1 + 2.) - .5;
          cold = smoothstep(.1, -.75, q.x + n * 1.0 + m * .3) * (1. - smoothstep(.02, .3, vExt.x)) * (1. - max(vFlow.w, 0.));
          float high = smoothstep(4.6, 7.4, q.y + n * 2.2 + m * .8), nose = smoothstep(1.15, 2.1, dot(q - ${v3(POLL)}, ${v3(HEAD_DIR)})) * step(11., q.y), sock = 1.;
          float up = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), viewMatrix).y;
          float rime = cold * clamp(max(high, (.62 + .3 * smoothstep(-.3, .5, m * 2. + up * .4)) * smoothstep(1.2, 2.2, q.y)) * (1. - nose * .85), 0., 1.);
          vec3 snow = mix(vec3(.13, .16, .27), vec3(.5, .55, .68), smoothstep(.015, .11, lum)); ${fur ? '' : '{ float dabs = fine.x * .5 + stroke.x * .5, big = n31(q * .75 + 11.); lum *= mix(.22, 1.15, smoothstep(.2, .75, dabs * .6 + big * .4)); snow = mix(vec3(.15, .18, .31), vec3(.46, .52, .67), smoothstep(.012, .1, lum)); }'}
          snow = mix(snow, vec3(.8, .83, .92), smoothstep(.07, .3, lum) * .75 + smoothstep(.3, .95, up + m * .6) * ${fur ? '.28' : '.16'});
          // down the legs the white is thinner and warmer: the red coat shows through it
          float low = smoothstep(6.6, 3.8, q.y); snow = mix(snow, snow * vec3(1.16, 1.0, .8), low);
          diffuseColor.rgb = mix(diffuseColor.rgb, snow, rime * mix(.92, .74, low));
          cold *= max(rime, .25);
        }
        // the painter's light: broad planes that face the sky are laid in light, those that face the ground in shadow, on the shaded side too
        { float up = inverseTransformDirection(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), viewMatrix).y; diffuseColor.rgb *= mix(vec3(.5, .49, .56), vec3(1.24, 1.2, 1.12), smoothstep(-.75, .85, up)); }
        // where the hide runs under the bark: a soft line of shade, broken by the strokes, instead of a cut edge
        { float b = vExt.x + (${fur ? '0.' : '(stroke.x - .5) * .5 + (fine.x - .5) * .25'}); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .045, .03), smoothstep(.04, .3, b) * smoothstep(.96, .55, b) * .72 * (1. - max(vFlow.w, 0.))); }
        if (vRest.x < -.35) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.8, .74, .55), vec3(.34, .035, .04), smoothstep(.15, .5, cold)), signs(vRest, ${fur ? '.6' : 'stroke.x'}, -normalize(vRestN).x, ${fur ? '1.' : '0.'}) * (1. - vExt.x) * smoothstep(.2, .5, vAo) * (1. - max(vFlow.w, 0.)));
        vec3 paint = diffuseColor.rgb;`)
      .replace('#include <opaque_fragment>', `
        vec3 wn = (vec4(normal, 0.) * viewMatrix).xyz;
        // shade is never black: wine-brown in the hollows, green-gold where the meadow throws light back up
        outgoingLight *= mix(vec3(.5, .42, .4), vec3(1.), smoothstep(.1, .95, vAo));
        outgoingLight += paint * mix(vec3(.17, .1, .085), vec3(.4, .42, .16), smoothstep(.25, -.85, wn.y)) * (.45 + .55 * vAo);
        vec3 toH = ${v3(HEART)} - vRest; float hd = length(toH), beat = .8 + .2 * sin(uPulse) + uHeat * .7;
        float bare = clamp(uOpen, 0., 1.); vec3 hue = mix(vec3(1., .36, .06), vec3(1., .24, .2), bare); float lit = pow(max(dot(normalize(vRestN), toH / hd) * .7 + .3, 0.), 1.5) * smoothstep(.12, .75, vExt.y) / (1. + hd * hd * .62);
        outgoingLight += hue * (paint * 1.6 + .035) * lit * beat * (.45 + uOpen * 2.6 + uCall * 5.) * mix(1., .34, smoothstep(.55, .9, vExt.y));
        // no line of light on the very last grain of an edge: there it would break up into dots
        float turned = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), firm = smoothstep(.02, .24, turned);
        // the low sun finds its edges: a warm line down whichever side is turned toward it
        outgoingLight += (paint * 1.1 + .05) * vec3(1., .56, .24) * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.4) * smoothstep(-.1, .8, dot(wn, normalize(vec3(-.66, .36, .5)))) * 1.5 * firm;
        // the open sky draws a cool edge along its back, neck and brow, so it stands clear of the trees
        outgoingLight += (paint * .8 + .1) * vec3(.55, .72, .85) * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.) * smoothstep(-.1, .65, wn.y) * .75 * firm;
        // in shade the bark is violet, and only its broadest ridges take the light
        outgoingLight += paint * vec3(.2, .16, .34) * vExt.x * (.35 + .65 * vAo);
        outgoingLight = mix(outgoingLight, mix(vec3(1.05, .19, .012), vec3(3.4, 2.3, 1.05), clamp(white * .95, 0., 1.)), clamp(seam * 1.3, 0., 1.));
        outgoingLight += (paint * 1.7 + vec3(.03, .012, .004)) * vec3(1., .33, .05) * halo * 2.1;
        // when it calls, the light comes up through the skin of its throat and stands in its open mouth
        float th = distance(vRest, ${v3(onHead(-0.05, -1.0, 0))}), under = exp(-th * th * .5) * smoothstep(-.3, .6, .75 * vRestN.z - .5 * vRestN.y) * (1. - vExt.x);
        outgoingLight += (paint * 1.5 + .012) * vec3(1., .3, .05) * under * uCall * (.75 + .35 * sin(uPulse - 5.5));
        float mo = distance(vRest, ${v3(onHead(0.95, -0.5, 0))});
        outgoingLight += vec3(1., .33, .045) * uCall * (paint * 1.4 + .09) * 3.4 * pow(smoothstep(2.1, .15, mo), 1.5) * smoothstep(.62, .12, vAo);
        vec3 vd = normalize(vViewPosition);
        float rim = pow(1. - max(dot(normal, vd), 0.), 3.) * smoothstep(-.35, .7, wn.y);
        outgoingLight += (paint * .8 + .07) * vec3(1., .86, .56) * rim * ${fur ? '.75' : 'mix(1.4, .7, vExt.x) * firm'} * vAo;
        outgoingLight *= mix(.5, 1., smoothstep(.6, 1.3, distance(vRest, ${v3(J.ear.clone().add(new THREE.Vector3(0.8, 0.25, -0.35)))})));
        #include <opaque_fragment>`);
  };
  return m;
}
/** Shadows bend with the crown. */
export function shade(uni: Uni, instanced = false, skin = false) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.customProgramCacheKey = () => 'elk-shade' + instanced + skin;
  m.onBeforeCompile = (s) => {
    s.uniforms.uLag = uni.uLag; s.uniforms.uSit = uni.uSit;
    s.vertexShader = `uniform vec3 uLag;\n${skin ? SIT : ''}\n${FLEX_GLSL}\n` + s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + (skin ? SIT_MOVE : '')).replace(instanced ? '#include <project_vertex>' : '#include <begin_vertex>', instanced ? BENT : '#include <begin_vertex>\ntransformed = flexed(transformed, uLag);');
  };
  return m;
}
const BENT = `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); mvPosition.xyz += flexed(instanceMatrix[3].xyz, uLag) - instanceMatrix[3].xyz;
  mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`;
/** Keeps the heart's lamp off things that sit right beside it, where it would burn them out. */
export function unlamped<T extends THREE.Material>(m: T) {
  const was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
  const name = 'elk-unlamped ' + key();
  m.customProgramCacheKey = () => name;
  m.onBeforeCompile = (s, r) => { was(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0')); };
  return m;
}
/** One solid piece fixed to the head that bends with the crown. */
export function bends<T extends THREE.Material>(m: T, uni: Uni) {
  m.customProgramCacheKey = () => 'elk-bends' + m.type;
  m.onBeforeCompile = (s) => { s.uniforms.uLag = uni.uLag; s.vertexShader = `uniform vec3 uLag;\n${FLEX_GLSL}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = flexed(transformed, uLag);'); };
  return m;
}
/** Leaves and other small things that grow on the crown ride along when it bends. */
export function rides<T extends THREE.Material>(m: T, uni: Uni) {
  const was = m.onBeforeCompile.bind(m);
  m.customProgramCacheKey = () => 'elk-rides' + m.type + (m as unknown as { alphaTest: number }).alphaTest;
  m.onBeforeCompile = (s, r) => {
    was(s, r);
    s.uniforms.uLag = uni.uLag; s.uniforms.uCall = uni.uCall; s.uniforms.uTime = uni.uTime;
    s.vertexShader = `uniform vec3 uLag; uniform float uCall, uTime;\n${FLEX_GLSL}\n` + s.vertexShader.replace('#include <project_vertex>', `transformed += sin(uTime * 37. + instanceMatrix[3].xyz * 5.) * uCall * .07;\n${BENT}`);
  };
  return m;
}

/**
 * Amber: old resin, clear gold at the core and blood-dark at the skin, with slow veils hanging in it. In the heart
 * (`seed`) a sprouting acorn is the light itself. `uBreak` cracks the resin and puts it out; `uOpen` lays the heart bare.
 */
export function amber(uni: Uni, broke: THREE.IUniform, veins: number, seed = false) {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false });
  m.fog = false; m.customProgramCacheKey = () => 'elk-amber' + veins + seed;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, { uBreak: broke });
    s.vertexShader = 'varying vec3 vP, vV, vN, vE, vM;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvP = position; vM = normal; vV = mvPosition.xyz; vN = normalMatrix * normal; { mat3 R = mat3(modelViewMatrix); vec3 k = vec3(dot(R[0], R[0]), dot(R[1], R[1]), dot(R[2], R[2])); vE = (transpose(R) * mvPosition.xyz) / k; }');
    s.fragmentShader = `uniform float uTime, uPulse, uHeat, uCall, uOpen, uBreak; varying vec3 vP, vV, vN, vE, vM;\n${NOISE}
${STROKES}
      float seg(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - mix(ra, rb, t); }
      float leafy(vec3 p, vec3 a, vec3 d, float L){ vec3 q = p - a; float t = clamp(dot(q, d) / L, 0., 1.); vec3 o = q - d * t * L; return length(o) - L * .36 * sqrt(max(0., t * (1. - t))) * (1.6 - t); }
      // a seedling the moment before it stands up: an acorn, a root feeling downward, the shoot still bowed over with two leaves folded. It faces out of the ribs
      float sprout(vec3 q){
        { float bend = sin(uTime * .8) * .16 * smoothstep(-.3, .5, q.y); float cs = cos(bend), sn = sin(bend); q.xz = mat2(cs, sn, -sn, cs) * q.xz; q.z += .035 * sin(uTime * 1.1 + q.y * 3.) * smoothstep(-.35, .4, q.y); }
        vec3 p = vec3(-q.z, q.y + .02, q.x); float d = (length((p - vec3(.1, -.27, 0.)) / vec3(.13, .17, .13)) - 1.) * .13;
        d = min(d, seg(p, vec3(.1, -.4, 0.), vec3(.03, -.58, .03), .03, .009)); d = min(d, seg(p, vec3(.1, -.42, 0.), vec3(.2, -.56, -.02), .02, .007));
        d = min(d, seg(p, vec3(.08, -.13, 0.), vec3(-.07, .06, 0.), .04, .036)); d = min(d, seg(p, vec3(-.07, .06, 0.), vec3(-.1, .27, 0.), .036, .032));
        d = min(d, seg(p, vec3(-.1, .27, 0.), vec3(-.01, .42, 0.), .032, .029)); d = min(d, seg(p, vec3(-.01, .42, 0.), vec3(.14, .41, 0.), .029, .024));
        d = min(d, leafy(p, vec3(.14, .41, .01), normalize(vec3(.75, -.66, .1)), .4)); return min(d, leafy(p, vec3(.12, .41, -.01), normalize(vec3(.12, -1., -.1)), .36));
      }\n` + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 nn = normalize(vN), vd = normalize(-vV), dir = refract(normalize(vE), normalize(vM), .8); float face = clamp(dot(nn, vd), 0., 1.);
      float beat = pow(.5 + .5 * sin(uPulse), 2.), wake = clamp(uOpen + uCall, 0., 1.), life = ${seed ? '.2 + beat * .1 + uHeat * .08 + wake * .95' : '(.78 + beat * .2 + uHeat * .12 + uCall * .3) * (1. - .55 * clamp(uOpen, 0., 1.))'};
      // it is painted like the rest of the animal: broad dabs of the brush, each a shade of its own
      vec3 mt = normalize(cross(vM, vec3(.3, .1, 1.)) + 1e-3), dab = strokes(vP * 1.0, mt, normalize(vM), vec3(.34), .2);
      float len = 2. * max(.12, -dot(vP, dir)), mid = max(0., -dot(vP, dir)), near = length(vP + dir * mid);
      // the deeper the light has to travel, the redder it comes out; veils of old sap cross it
      float deep = 1. - smoothstep(.0, 1.02, near), v0 = n31((vP + dir * mid * .55) * ${veins.toFixed(1)} + vec3(0., uTime * .03, 0.)), v1 = n31((vP + dir * mid * 1.3) * ${(veins * 1.5).toFixed(1)} - vec3(uTime * .02)), veil = smoothstep(.3, .75, v0 * .65 + v1 * .35);
      vec3 c = mix(vec3(.16, .012, .002), vec3(.62, .1, .006), smoothstep(.0, .4, deep)); c = mix(c, vec3(1.05, .34, .03), smoothstep(.25, .8, deep) * (.62 + .38 * veil));
      // flecks of bark and old bubbles, drowned in it long ago
      vec3 ip = vP + dir * mid * .5; float fleck = smoothstep(.8, .9, n31(ip * vec3(4., 13., 4.) + 9.)); c = mix(c, vec3(.16, .03, .005), clamp(fleck, 0., 1.) * .5 * (1. - .6 * wake));
      c *= .74 + .5 * dab.x + .12 * dab.y;
      c += ${seed ? 'vec3(.95, .52, .1)' : 'vec3(.92, .4, .045)'} * exp(-near * near * ${seed ? '5.' : '6.'}) * (${seed ? '.12' : '.7'} + ${seed ? '.14' : '.35'} * beat);
      ${seed ? `// the sprout: the ray is walked to where it passes closest
      float st = 0., md = 1.; for (int i = 0; i < 14; i++) { float d = sprout((vP + dir * st) * 1.02); md = min(md, d); st += max(d * .85, .03); if (st > len) break; }
      float w = max(fwidth(md), .014), body = 1. - smoothstep(-w * .4, w * 1.6, md - .004); vec3 at = vP + dir * min(st, len);
      // asleep it is a dark thing in the resin; woken, it stands black against the blaze
      float behind = exp(-max(md, 0.) * 3.2); c += vec3(.85, .34, .035) * behind * (.4 + .3 * beat) * (1. - body);
      vec3 sleep = mix(vec3(.14, .035, .008), vec3(.34, .3, .03), smoothstep(.05, .3, at.y)) * (.8 + .5 * dab.x), fire = mix(vec3(.2, .03, .004), vec3(.3, .12, .01), smoothstep(-.05, .35, at.y)) * (.8 + .5 * dab.x);
      c += vec3(1.2, .5, .07) * exp(-max(md, 0.) * 15.) * wake * (.45 + .3 * beat); vec3 sk = vec3(sprout((at + vec3(.03, 0., 0.)) * 1.02), sprout((at + vec3(0., .03, 0.)) * 1.02), sprout((at + vec3(0., 0., .03)) * 1.02)) - sprout(at * 1.02); vec3 sn = normalize(sk + 1e-5);
      // light wraps it from the core behind, and the resin in front of it takes some of its darkness away
      vec3 grown = mix(sleep / max(life, .3), fire, wake); grown *= .55 + .75 * smoothstep(-.5, .9, sn.y); grown += vec3(1.1, .4, .04) * pow(1. - abs(dot(sn, dir)), 2.) * (.35 + .4 * wake); grown = mix(grown, c, smoothstep(.15, 1.1, st) * .32);
      c = mix(c, grown, body * .94);` : ''}
      c *= life * mix(.3, 1., smoothstep(.0, .5, face));
      // light that has come right through gathers along the lower edge
      c += vec3(.9, .2, .01) * pow(1. - face, 2.2) * smoothstep(.3, -.7, nn.y) * .7;
      // the wet skin holds the sky: one long dab of the brush and a thin cool edge
      vec3 hv = normalize(vd + normalize((viewMatrix * vec4(-.42, .68, .5, 0.)).xyz)); float shine = max(dot(nn, hv), 0.);
      c += vec3(1., .86, .6) * smoothstep(.93, .985, shine + (n31(vP * vec3(6., 2., 6.)) - .5) * .03) * ${seed ? '.5' : '.38'};
      c += vec3(.3, .38, .32) * pow(1. - face, 4.) * max(nn.y, 0.) * ${seed ? '.7' : '.3'};
      float rv = ridge(vP * ${(veins * 1.1).toFixed(1)} + 4.), fw = fwidth(rv), crack = smoothstep(.8 - fw, .95, rv) * (1. - .7 * smoothstep(.1, .5, fw));
      c = mix(c, mix(vec3(.045, .018, .01) * (.35 + .5 * dab.x) * (1. - .7 * face), vec3(1., .24, .02) * (.35 + .4 * beat) * (1. - face * .6), crack * .8), uBreak);
      ${seed ? '// laid bare it burns with the colour of its own blossom, unlike any other light on it\n      { float rind = smoothstep(.15, .85, near); c = mix(c, mix(vec3(c.r * 1.1, c.g * .95 + .05, c.b + .1), vec3(c.r * .95, c.g * .42 + c.r * .06, c.r * .3 + c.g * .2), rind), clamp(uOpen, 0., 1.)); }' : ''}
      diffuseColor.rgb = c;`);
  };
  return m;
}
