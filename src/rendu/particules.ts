import type { Color } from 'three';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  LineSegments,
  Points,
  ShaderMaterial,
  Vector3,
} from 'three';

const NOMBRE = 900;
const POUSSIERES = 160;
const GOUTTES = 700;

const VERTEX = /* glsl */ `
attribute vec4 aTeinte; attribute float aGrosseur;
varying vec4 vTeinte;
uniform float uEchelle;
void main(){
  vTeinte = aTeinte;
  vec4 p = viewMatrix * vec4(position, 1.0);
  gl_PointSize = aTeinte.a > 0.0 ? aGrosseur * uEchelle / -p.z : 0.0;
  gl_Position = projectionMatrix * p;
}`;
const FRAGMENT = /* glsl */ `
varying vec4 vTeinte;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float f = exp(-d * d * 5.0) * smoothstep(1.0, 0.8, d);
  gl_FragColor = vec4(vTeinte.rgb * vTeinte.a * f * 3.0, 1.0);
}`;

/** Étincelles d'impact (simulées) et poussières lumineuses qui montent en continu. */
export class Particules {
  readonly points: Points;
  private readonly echelle = { value: 800 };
  private readonly position = new BufferAttribute(new Float32Array(NOMBRE * 3), 3);
  private readonly teinte = new BufferAttribute(new Float32Array(NOMBRE * 4), 4);
  private readonly grosseur = new BufferAttribute(new Float32Array(NOMBRE), 1);
  private readonly vitesse = new Float32Array(NOMBRE * 3);
  private readonly vie = new Float32Array(NOMBRE);
  private readonly duree = new Float32Array(NOMBRE).fill(1);
  private curseur = POUSSIERES;

  constructor() {
    const g = new BufferGeometry();
    this.position.setUsage(DynamicDrawUsage);
    this.teinte.setUsage(DynamicDrawUsage);
    g.setAttribute('position', this.position);
    g.setAttribute('aTeinte', this.teinte);
    g.setAttribute('aGrosseur', this.grosseur);
    this.points = new Points(
      g,
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uEchelle: this.echelle },
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.points.frustumCulled = false;
  }

  redimensionne(hauteurPixels: number): void {
    this.echelle.value = hauteurPixels;
  }

  /** Gerbe d'étincelles partant d'un segment de demi-largeur `etendue`. */
  gerbe(centre: Vector3, etendue: Vector3, couleur: Color, nombre: number, force: number): void {
    for (let n = 0; n < nombre; n++) {
      const i = this.curseur;
      this.curseur = i + 1 < NOMBRE ? i + 1 : POUSSIERES;
      const a = Math.random() * Math.PI * 2;
      const v = force * (0.25 + Math.random());
      this.position.setXYZ(
        i,
        centre.x + (Math.random() * 2 - 1) * etendue.x,
        centre.y + (Math.random() * 2 - 1) * etendue.y,
        centre.z + (Math.random() * 2 - 1) * etendue.z,
      );
      this.vitesse.set([Math.cos(a) * v, (Math.random() * 0.9 + 0.1) * v, Math.sin(a) * v], i * 3);
      this.teinte.setXYZW(i, couleur.r, couleur.g, couleur.b, 1);
      this.duree[i] = this.vie[i] = 0.35 + Math.random() * 0.75;
      this.grosseur.setX(i, 0.12 + Math.random() * 0.2);
    }
    this.grosseur.needsUpdate = true;
  }

  avance(dt: number, regard: Vector3, couleur: Color): void {
    this.avancePoussieres(dt, regard, couleur);
    for (let i = POUSSIERES; i < NOMBRE; i++) {
      const vie = (this.vie[i] ?? 0) - dt;
      if (vie <= -dt) continue;
      this.vie[i] = vie;
      const j = i * 3;
      const frein = Math.exp(-1.6 * dt);
      const vx = (this.vitesse[j] ?? 0) * frein;
      const vy = (this.vitesse[j + 1] ?? 0) * frein - 14 * dt;
      const vz = (this.vitesse[j + 2] ?? 0) * frein;
      this.vitesse.set([vx, vy, vz], j);
      this.position.setXYZ(
        i,
        this.position.getX(i) + vx * dt,
        this.position.getY(i) + vy * dt,
        this.position.getZ(i) + vz * dt,
      );
      this.teinte.setW(i, Math.max(0, vie / (this.duree[i] ?? 1)));
    }
    this.position.needsUpdate = true;
    this.teinte.needsUpdate = true;
  }

  private avancePoussieres(dt: number, regard: Vector3, couleur: Color): void {
    const dans = (v: number, centre: number, demi: number): number =>
      centre + ((((v - centre + demi) % (2 * demi)) + 2 * demi) % (2 * demi)) - demi;
    for (let i = 0; i < POUSSIERES; i++) {
      const vive = 0.3 + ((i * 7) % 10) / 9;
      if (this.grosseur.getX(i) === 0) {
        this.grosseur.setX(i, 0.05 + 0.07 * Math.random());
        this.position.setXYZ(i, Math.random() * 60, Math.random() * 60, Math.random() * 60);
        this.grosseur.needsUpdate = true;
      }
      const derive = Math.sin(this.position.getY(i) * 0.6 + i) * 0.35;
      this.position.setXYZ(
        i,
        dans(this.position.getX(i) + derive * dt, regard.x, 11),
        dans(this.position.getY(i) + vive * dt, regard.y, 14),
        dans(this.position.getZ(i), regard.z, 9),
      );
      this.teinte.setXYZW(i, couleur.r, couleur.g, couleur.b, 0.35 * vive);
    }
  }
}

/** Rideau de pluie incliné par le vent. */
export class Pluie {
  readonly lignes: LineSegments;
  private force = 0;
  private readonly uniformes = {
    uTemps: { value: 0 },
    uVent: { value: 0 },
    uForce: { value: 0 },
    uCentre: { value: new Vector3() },
  };

  constructor() {
    const g = new BufferGeometry();
    const p = new Float32Array(GOUTTES * 6);
    for (let i = 0; i < GOUTTES; i++) {
      const goutte = [Math.random(), Math.random(), Math.random()] as const;
      p.set([...goutte, goutte[0] + 2, goutte[1], goutte[2]], i * 6);
    }
    g.setAttribute('position', new BufferAttribute(p, 3));
    this.lignes = new LineSegments(
      g,
      new ShaderMaterial({
        vertexShader: /* glsl */ `
          uniform float uTemps, uVent; uniform vec3 uCentre; varying float vBout;
          void main(){
            vBout = step(1.5, position.x);
            vec3 p = vec3(position.x - 2.0 * vBout, position.yz);
            float v = 1.1 + p.z * 0.6;
            p.y = fract(p.y - uTemps * v);
            p.x = fract(p.x + uTemps * uVent * 0.35);
            vec3 m = uCentre + (p - 0.5) * vec3(26.0, 32.0, 22.0);
            m += vBout * vec3(-uVent * 0.35, 1.1, 0.0);
            gl_Position = projectionMatrix * viewMatrix * vec4(m, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uForce; varying float vBout;
          void main(){ gl_FragColor = vec4(vec3(0.5, 0.75, 1.0) * uForce * (1.0 - vBout) * 0.55, 1.0); }`,
        uniforms: this.uniformes,
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.lignes.frustumCulled = false;
  }

  avance(dt: number, active: boolean, vent: number, centre: Vector3): void {
    this.force += ((active ? 1 : 0) - this.force) * Math.min(1, dt * 2);
    this.lignes.visible = this.force > 0.02;
    this.uniformes.uTemps.value += dt;
    this.uniformes.uVent.value = vent;
    this.uniformes.uForce.value = this.force;
    this.uniformes.uCentre.value.copy(centre);
  }
}
