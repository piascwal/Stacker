import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  Mesh,
  OctahedronGeometry,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { Color } from 'three';
import type { Ambiance } from './ambiance';

const TRONCONS = 28;
const COTES = 6;
const EPAISSEUR = 0.055;
const HAUT = new Vector3(0, 1, 0);

const FRAGMENT = /* glsl */ `
varying vec3 vN; varying float vLong;
uniform vec3 uTeinte; uniform float uTemps, uTorsade;
void main(){
  float face = pow(max(normalize(vN).z, 0.0), 1.5);
  float torsade = 0.55 + 0.45 * sin(vLong * uTorsade + vN.x * 2.5);
  float pouls = pow(0.5 + 0.5 * sin(vLong * 1.6 + uTemps * 5.0), 14.0);
  gl_FragColor = vec4(vec3(0.10, 0.12, 0.17) * (0.3 + face) * torsade + uTeinte * (0.22 * torsade + pouls * 1.8), 1.0);
}`;
const VERTEX = /* glsl */ `
attribute float aLong;
varying vec3 vN; varying float vLong;
void main(){
  vN = normalMatrix * normal; vLong = aLong;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Corde torsadée, crochet et élingues. Après la coupe, la corde fouette et remonte. */
export class Cable {
  readonly groupe = new Group();
  private readonly position = new BufferAttribute(new Float32Array((TRONCONS + 1) * COTES * 3), 3);
  private readonly normale = new BufferAttribute(new Float32Array((TRONCONS + 1) * COTES * 3), 3);
  private readonly elingues: Mesh[] = [];
  private readonly crochet: Mesh;
  private readonly teinte: { value: Color };
  private readonly bout = new Vector3();
  private readonly coin = new Vector3();
  private depuisCoupe = -1;

  constructor(ambiance: Ambiance) {
    this.teinte = { value: ambiance.uniformes.uAccentA.value.clone() };
    const materiau = (uTorsade: number): ShaderMaterial =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: {
          uTeinte: this.teinte,
          uTemps: ambiance.uniformes.uTemps,
          uTorsade: { value: uTorsade },
        },
      });
    const corde = new Mesh(this.creeGeometrie(), materiau(22));
    corde.frustumCulled = false;
    this.crochet = new Mesh(new OctahedronGeometry(0.2), materiau(0));
    this.groupe.add(corde, this.crochet);
    for (let i = 0; i < 4; i++) {
      const e = new Mesh(new CylinderGeometry(0.022, 0.022, 1, 5), materiau(0));
      this.elingues.push(e);
      this.groupe.add(e);
    }
  }

  coupe(): void {
    this.depuisCoupe = 0;
  }

  rattache(couleur: Color): void {
    this.depuisCoupe = -1;
    this.teinte.value.copy(couleur);
  }

  /** `bout` est le crochet, `courbure` le retard du milieu de la corde. */
  avance(dt: number, attache: Vector3, bout: Vector3, courbure: number): void {
    let fouet = 0;
    this.bout.copy(bout);
    if (this.depuisCoupe >= 0) {
      this.depuisCoupe += dt;
      const t = this.depuisCoupe;
      fouet = Math.sin(t * 34) * Math.exp(-t * 5) * 0.55;
      this.bout.y += 9 * t * t + 1.2 * (1 - Math.exp(-t * 14));
      this.bout.x += Math.sin(t * 22) * Math.exp(-t * 4) * 0.35;
    }
    this.traceCorde(attache, this.bout, courbure, fouet);
    this.crochet.position.copy(this.bout);
    this.crochet.rotation.y += dt;
  }

  /** Tend les élingues du crochet aux quatre coins du bloc. */
  tendElingues(centre: Vector3, angle: number, demi: Vector3): void {
    const visible = this.depuisCoupe < 0;
    this.elingues.forEach((e, i) => {
      e.visible = visible;
      if (!visible) return;
      const x = (i % 2 ? 1 : -1) * Math.min(demi.x * 0.72, 1.7);
      const z = (i < 2 ? 1 : -1) * demi.z * 0.7;
      this.coin.set(
        centre.x + x * Math.cos(angle) - demi.y * Math.sin(angle),
        centre.y + x * Math.sin(angle) + demi.y * Math.cos(angle),
        z,
      );
      const longueur = this.coin.distanceTo(this.bout);
      e.position.copy(this.coin).add(this.bout).multiplyScalar(0.5);
      e.scale.set(1, longueur, 1);
      e.quaternion.setFromUnitVectors(HAUT, this.coin.sub(this.bout).divideScalar(longueur));
    });
  }

  private traceCorde(a: Vector3, b: Vector3, courbure: number, fouet: number): void {
    for (let i = 0; i <= TRONCONS; i++) {
      const t = i / TRONCONS;
      const ventre = Math.sin(t * Math.PI) * courbure + Math.sin(t * 19) * t * fouet;
      const x = a.x + (b.x - a.x) * t + ventre;
      const y = a.y + (b.y - a.y) * t;
      for (let j = 0; j < COTES; j++) {
        const angle = (j / COTES) * Math.PI * 2;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const k = i * COTES + j;
        this.position.setXYZ(k, x + c * EPAISSEUR, y, s * EPAISSEUR);
        this.normale.setXYZ(k, c, 0, s);
      }
    }
    this.position.needsUpdate = true;
    this.normale.needsUpdate = true;
  }

  private creeGeometrie(): BufferGeometry {
    const g = new BufferGeometry();
    const longueurs = new Float32Array((TRONCONS + 1) * COTES);
    const indices: number[] = [];
    for (let i = 0; i <= TRONCONS; i++) {
      for (let j = 0; j < COTES; j++) {
        longueurs[i * COTES + j] = (i / TRONCONS) * 11;
        if (i === TRONCONS) continue;
        const [a, b] = [i * COTES + j, i * COTES + ((j + 1) % COTES)];
        indices.push(a, b, a + COTES, b, b + COTES, a + COTES);
      }
    }
    this.position.setUsage(DynamicDrawUsage);
    g.setAttribute('position', this.position);
    g.setAttribute('normal', this.normale);
    g.setAttribute('aLong', new BufferAttribute(longueurs, 1));
    g.setIndex(indices);
    return g;
  }
}
