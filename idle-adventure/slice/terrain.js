// The ground as real rock and earth: one material that chooses rock for steep faces and earth and grass for flat tops,
// laid on from three sides so that nothing stretches on a cliff.
import * as THREE from 'three'; import { AREA } from './area.js';
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), L = (a, b, t) => a + (b - a) * t; return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; };
export const GLSL_NOISE = `float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); } float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const terrain = (H, TEX, ROCK) => {
  const { x: X0, z: Z0, cell: C, n: N } = AREA;
  // the sculpted rock: points, normals, openness, corners, and its tops for walking
  const hd = new Float32Array(ROCK, 0, 11), [nv, ni, rx, rz, ox, oy, oz, sx, sy, sz, RV] = hd, al = n => n + (4 - n % 4) % 4; let o = 44; const q16 = new Uint16Array(ROCK, o, nv * 3); o += al(nv * 6); const n8 = new Int8Array(ROCK, o, nv * 3); o += al(nv * 3); const ao8 = new Uint8Array(ROCK, o, nv * 2); o += al(nv * 2); const ridx = new Uint32Array(ROCK, o, ni); o += ni * 4; const top16 = new Uint16Array(ROCK, o, rx * rz);
  const inside = (x, z) => x > ox && x < ox + sx && z > oz && z < oz + sz;
  const field = (x, z) => { const u = Math.min(N - 1.001, Math.max(0, (x - X0) / C)), v = Math.min(N - 1.001, Math.max(0, (z - Z0) / C)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b; };
  const heightAt = (x, z) => { if (!inside(x, z)) return field(x, z); const u = Math.min(rx - 1.001, (x - ox) / RV), v = Math.min(rz - 1.001, (z - oz) / RV), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * rx + i, t = q => top16[q] / 65535 * sy + oy; return (t(k) * (1 - a) + t(k + 1) * a) * (1 - b) + (t(k + rx) * (1 - a) + t(k + rx + 1) * a) * b; };
  // how much of the sky a point sees over the ground around it (1 = all)
  const open = (x, y, z) => { let s = 0; for (let d = 0; d < 8; d++) { const a = d / 8 * Math.PI * 2 + .2, cx = Math.cos(a), cz = Math.sin(a); let t = 0; for (const q of [.8, 1.8, 3.6, 7, 13]) t = Math.max(t, (heightAt(x + cx * q, z + cz * q) - y) / q); s += 1 - Math.sin(Math.atan(Math.max(0, t))); } return s / 8; };
  const pos = new Float32Array(N * N * 3), ao = new Float32Array(N * N * 2), idx = new Uint32Array((N - 1) * (N - 1) * 6);
  const slope = (i, j) => { const k = j * N + i, dx = (H[k + (i < N - 1 ? 1 : 0)] - H[k - (i ? 1 : 0)]) / (2 * C), dz = (H[k + (j < N - 1 ? N : 0)] - H[k - (j ? N : 0)]) / (2 * C); return [dx, dz]; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = X0 + i * C, z = Z0 + j * C, y = H[k], [dx, dz] = slope(i, j), l = Math.hypot(dx, dz), far = Math.max(ox - x, x - ox - sx, oz - z, z - oz - sz), steep = Math.min(1, Math.max(0, (l - .9) / 1.6)) * Math.min(1, Math.max(0, far / 3));
    // a cliff is not a curtain: push its face in and out in blocks, so that it gets ledges, cracks and overhangs of its own
    const b = (noise(x * .33, y * .5, z * .33) * .55 + noise(x * .9 + 7, y * 1.5, z * .9) * .3 + noise(x * 2.3, y * 3.1 + 3, z * 2.3) * .15) * steep * .75, nx = l > 1e-4 ? -dx / l : 0, nz = l > 1e-4 ? -dz / l : 0;
    pos.set([x + nx * b, far < -.1 ? y - .3 : y, z + nz * b], k * 3); ao[k * 2] = 1; ao[k * 2 + 1] = far < 0 ? 1 : open(x, y + .15, z); }
  let q = 0; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const k = j * N + i; if (Math.min(X0 + i * C - ox, ox + sx - X0 - (i + 1) * C, Z0 + j * C - oz, oz + sz - Z0 - (j + 1) * C) > .5) continue; if ((i + j) & 1) { idx[q++] = k; idx[q++] = k + N; idx[q++] = k + 1; idx[q++] = k + 1; idx[q++] = k + N; idx[q++] = k + N + 1; } else { idx[q++] = k; idx[q++] = k + N; idx[q++] = k + N + 1; idx[q++] = k; idx[q++] = k + N + 1; idx[q++] = k + 1; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('open', new THREE.BufferAttribute(ao, 2)); g.setIndex(new THREE.BufferAttribute(idx.slice(0, q), 1)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.defines = { USE_UV: '' };
  const U = { cliffA: { value: TEX.cliff_a.col }, cliffAn: { value: TEX.cliff_a.nor || null }, cliffB: { value: TEX.cliff_b.col }, soil: { value: TEX.ground.col }, soilN: { value: TEX.ground.nor || null }, grass: { value: TEX.grass.col }, hasN: { value: TEX.cliff_a.nor ? 1 : 0 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 open; varying vec3 wP; varying vec3 wN; varying vec2 vOpen;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz; wN=normalize(mat3(modelMatrix)*objectNormal); vOpen=open;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D cliffA,cliffAn,cliffB,soil,soilN,grass; uniform float hasN; varying vec3 wP; varying vec3 wN; varying vec2 vOpen; ${GLSL_NOISE}
      vec3 tri(sampler2D t,vec3 p,vec3 w){ return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z; }
      vec3 triN(sampler2D t,vec3 p,vec3 w,vec3 n){ vec3 a=texture2D(t,p.zy).xyz*2.-1., b=texture2D(t,p.xz).xyz*2.-1., c=texture2D(t,p.xy).xyz*2.-1.; a=vec3(a.xy+n.zy,abs(a.z)*n.x); b=vec3(b.xy+n.xz,abs(b.z)*n.y); c=vec3(c.xy+n.xy,abs(c.z)*n.z); return normalize(a.zyx*w.x+b.xzy*w.y+c.xyz*w.z); }
      float gTop, gGrass; vec3 gW; float jh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }`)
      .replace('#include <map_fragment>', `vec3 gN=normalize(wN); gW=pow(abs(gN),vec3(5.)); gW/=gW.x+gW.y+gW.z;
        float big=n3(wP*.07)*.6+n3(wP*.23)*.4, mid=n3(wP*.9), fine=n3(wP*3.7);
        vec3 ra=mix(vec3(.42),tri(cliffA,wP*.175,gW),.6), rb=tri(cliffB,wP*.21+3.,gW), rf=tri(cliffA,wP*.047+5.,gW);
        vec3 rock=mix(ra,rb,.35*smoothstep(.45,.8,big))*mix(vec3(1.),rf/max(vec3(.08),vec3(dot(rf,vec3(.333)))) ,.0)*(.62+.9*dot(rf,vec3(.333)));
        rock=mix(vec3(dot(rock,vec3(.333))),rock,.34)*vec3(.955,.955,.95)*1.0; rock*=mix(vec3(1.06,1.,.92),vec3(.94,.97,1.04),big);  rock*=1.-.22*smoothstep(.55,.9,n3(vec3(wP.x*.4,wP.y*2.6,wP.z*.4)));
        // joints: the walls are split into upright blocks, with dark cracks between them and a slightly different tone for each block
        { float ju=(abs(gN.x)>abs(gN.z)?wP.z:wP.x)+(big-.5)*2.4+(mid-.5)*.35, jv=wP.y+(n3(wP*.55+4.)-.5)*1.1, cu=ju/2.5, ci=floor(cu), hh=2.2+2.2*jh(vec2(ci,3.)), cv=jv/hh+jh(vec2(ci,7.))*5., cj=floor(cv);
          float du=min(fract(cu),1.-fract(cu))*2.5, dv=min(fract(cv),1.-fract(cv))*hh, wall=smoothstep(.8,.5,gN.y), joint=max(1.-smoothstep(.02,.13,du),.55*(1.-smoothstep(.02,.1,dv)));
          rock*=(1.-.45*joint*wall*(.35+.65*smoothstep(.3,.7,n3(wP*.33+2.))))*(1.+(jh(vec2(ci,cj))-.5)*.3*wall); }
        gTop=smoothstep(.62,.86,gN.y+(mid-.5)*.16); gGrass=gTop*smoothstep(.35,.6,vOpen.y)*smoothstep(.42,.62,n3(wP*.19+9.)*.6+mid*.25+fine*.15+(gN.y-.9)*1.2);
        vec3 earth=texture2D(soil,wP.xz*.25).rgb*vec3(.72,.7,.64), turf=texture2D(grass,wP.xz*.5).rgb*mix(vec3(.42,.52,.28),vec3(.62,.62,.34),fine);
        float yard=smoothstep(2.,0.,max(max(-30.-wP.x,wP.x-2.),max(-101.-wP.z,wP.z+87.)))+smoothstep(2.,0.,max(max(-27.-wP.x,wP.x+7.),max(-80.-wP.z,wP.z+68.))); gGrass*=1.-.85*clamp(yard,0.,1.); earth=mix(earth,vec3(.36,.30,.22)*(.8+.4*mid),.6*clamp(yard,0.,1.));
        vec3 top=mix(mix(earth,rock*1.05,max(.6,1.-smoothstep(.3,.6,vOpen.y))),turf,gGrass); diffuseColor.rgb=mix(rock,top,gTop);
        diffuseColor.rgb*=mix(.16,1.,smoothstep(.12,.95,vOpen.x));`)
      .replace('#include <normal_fragment_maps>', `if(hasN>.5){ vec3 nr=triN(cliffAn,wP*.175,gW,gN), nt=triN(soilN,wP*.25,gW,gN); vec3 wn=normalize(mix(nr,nt,gTop)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=mix(.1,1.,smoothstep(.04,.38,vOpen.y));')
      .replace('#include <aomap_fragment>', `float occ=mix(.14,1.,smoothstep(.05,.85,vOpen.y))*mix(.4,1.,vOpen.x); diffuseColor.rgb*=mix(vec3(.42,.52,.7),vec3(1.),smoothstep(.0,.5,vOpen.y)); reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ;`); };
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const rp = new Float32Array(nv * 3), rn = new Float32Array(nv * 3), ro = new Float32Array(nv * 2); for (let i = 0; i < nv; i++) { rp[i * 3] = q16[i * 3] / 65535 * sx + ox; rp[i * 3 + 1] = q16[i * 3 + 1] / 65535 * sy + oy; rp[i * 3 + 2] = q16[i * 3 + 2] / 65535 * sz + oz; rn[i * 3] = n8[i * 3] / 127; rn[i * 3 + 1] = n8[i * 3 + 1] / 127; rn[i * 3 + 2] = n8[i * 3 + 2] / 127; ro[i * 2] = ao8[i * 2] / 255; ro[i * 2 + 1] = ao8[i * 2 + 1] / 255; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('normal', new THREE.BufferAttribute(rn, 3)); rg.setAttribute('open', new THREE.BufferAttribute(ro, 2)); rg.setIndex(new THREE.BufferAttribute(ridx, 1));
  const rock = new THREE.Mesh(rg, m); rock.castShadow = rock.receiveShadow = true; rock.frustumCulled = false;
  return { mesh, rock, heightAt, open, uniforms: U };
};
