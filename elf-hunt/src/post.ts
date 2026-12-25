import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/** The last brushstrokes over the whole picture: light that spills, shadows that lean violet, a darker frame. */
export class Post {
  private composer: EffectComposer; private bloom: UnrealBloomPass; soft = true;
  constructor(private r: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera) {
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.55, 1.05);
    const last = new ShaderPass(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, e: { value: r.toneMappingExposure } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float e; varying vec2 u;
        vec3 aces(vec3 c){ c *= e / .6; c = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * (a / b), 0., 1.); }
        void main(){ vec3 c = aces(texture2D(tDiffuse, u).rgb); float l = dot(c, vec3(.2126, .7152, .0722));
          c = mix(c, c * vec3(.9, .94, 1.14) + vec3(.006, .002, .016), smoothstep(.42, .0, l)); c = mix(c, c * vec3(1.05, 1., .93), smoothstep(.4, .95, l));
          c = mix(vec3(l), c, 1.1); vec2 q = (u - .5) * vec2(1.05, 1.); c *= 1. - .5 * smoothstep(.34, .85, length(q));
          gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }`,
    }));
    this.composer.addPass(new RenderPass(scene, camera)); this.composer.addPass(this.bloom); this.composer.addPass(last);
  }
  size(w: number, h: number, ratio: number) { this.composer.setPixelRatio(ratio); this.composer.setSize(w, h); this.bloom.setSize((w * ratio) / 2, (h * ratio) / 2); }
  /** On a machine that cannot keep up the spilled light goes first. */
  plain() { this.soft = false; this.bloom.enabled = false; }
  draw() { this.composer.render(); }
}
