import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { HalfFloatType, Vector2, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { amorti } from '../moteur/maths';

const DEVELOPPEMENT = {
  uniforms: {
    tDiffuse: { value: null },
    uAberration: { value: 0 },
    uTemps: { value: 0 },
    uFlash: { value: 0 },
    uSature: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uAberration, uTemps, uFlash, uSature;
    float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTemps) * 43758.5453); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){
      vec2 c = vUv - 0.5;
      vec2 dec = c * (0.0012 + uAberration * 0.022) * (0.4 + dot(c, c) * 3.0);
      vec3 col = vec3(texture2D(tDiffuse, vUv + dec).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - dec).b);
      col *= 1.0 + uFlash;
      col *= 1.0 - smoothstep(0.35, 0.95, length(c * vec2(0.95, 1.0))) * 0.75;
      float gris = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = aces(mix(vec3(gris) * vec3(0.75, 0.85, 1.2), col, uSature) * 0.95);
      col = mix(col * 12.92, 1.055 * pow(max(col, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
      gl_FragColor = vec4(col + (grain(vUv * 900.0) - 0.5) * 0.028, 1.0);
    }`,
};

/** Halo lumineux puis « développement » : aberration, vignette, teinte, grain. */
export class PostTraitement {
  private readonly compositeur: EffectComposer;
  private readonly halo: UnrealBloomPass;
  private readonly final = new ShaderPass(DEVELOPPEMENT);
  private saturation = 1;

  constructor(rendu: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, lissage: number) {
    const cible = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: lissage });
    this.compositeur = new EffectComposer(rendu, cible);
    this.halo = new UnrealBloomPass(new Vector2(1, 1), 0.38, 0.6, 0.9);
    this.compositeur.addPass(new RenderPass(scene, camera));
    this.compositeur.addPass(this.halo);
    this.compositeur.addPass(this.final);
  }

  redimensionne(largeur: number, hauteur: number, densite: number): void {
    this.compositeur.setPixelRatio(densite);
    this.compositeur.setSize(largeur, hauteur);
    this.halo.setSize((largeur * densite) / 2, (hauteur * densite) / 2);
  }

  /** Décale les couleurs un instant, comme une image qui décroche. */
  decroche(force: number): void {
    this.regle('uAberration', force);
  }

  flash(force: number): void {
    this.regle('uFlash', force);
  }

  eteint(oui: boolean): void {
    this.saturation = oui ? 0.35 : 1;
  }

  dessine(dt: number): void {
    const u = this.final.uniforms;
    this.regle('uTemps', (Number(u['uTemps']?.value) + dt) % 10);
    this.regle('uAberration', amorti(Number(u['uAberration']?.value), 0, 6, dt));
    this.regle('uFlash', amorti(Number(u['uFlash']?.value), 0, 7, dt));
    this.regle('uSature', amorti(Number(u['uSature']?.value), this.saturation, 3, dt));
    this.compositeur.render(dt);
  }

  private regle(nom: string, valeur: number): void {
    const u = this.final.uniforms[nom];
    if (u) u.value = valeur;
  }
}
