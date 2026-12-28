import {
  AdditiveBlending,
  BoxGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  BackSide,
} from 'three';
import { aleaFixe, entre } from '../moteur/alea';
import { lisse } from '../moteur/maths';
import type { Ambiance } from './ambiance';
import { CIEL_FRAGMENT, CIEL_VERTEX } from './shaders/ciel';
import * as V from './shaders/ville';

const IMMEUBLES = 520;
const VEHICULES = 150;
const RAYON_VIDE = 42;
const RAYON_VILLE = 230;
/** Descente du décor par mètre d'altitude : donne la vitesse de l'ascension. */
const DESCENTE = 1.15;
const ALTITUDE_NUAGES = 35;
const DIRECTION_ECLIPSE = new Vector3(-0.47, 0.06, -1).normalize();

/** Dégage la vue vers l'éclipse : les immeubles y sont plus bas. */
function hauteurPermise(angle: number): number {
  const vers = Math.atan2(DIRECTION_ECLIPSE.z, DIRECTION_ECLIPSE.x);
  const ecart = Math.abs(Math.atan2(Math.sin(angle - vers), Math.cos(angle - vers)));
  return 0.72 + 0.4 * lisse(0.05, 0.5, ecart);
}

/** Tout ce qui entoure la tour : ciel, ville, circulation et mer de nuages. */
export class Decor {
  readonly groupe = new Group();
  private readonly ville = new Group();
  private readonly nuages: Mesh<PlaneGeometry, ShaderMaterial>[] = [];
  private altitude = 0;

  constructor(private readonly ambiance: Ambiance) {
    this.groupe.add(this.creeCiel(), this.ville);
    this.ville.add(this.creeImmeubles(), this.creeTrafic());
    for (let i = 0; i < 3; i++) this.groupe.add(this.creeNuages(i));
  }

  avance(dt: number, altitude: number, base: number, camera: Vector3): void {
    this.altitude += (altitude - this.altitude) * Math.min(1, dt * 2.5);
    const descente = this.altitude * DESCENTE;
    this.ville.position.y = base - descente;
    this.ville.visible = this.altitude < 95;
    const presence = lisse(18, 38, this.altitude) * (1 - lisse(100, 125, this.altitude));
    this.nuages.forEach((n, i) => {
      n.position.set(
        camera.x,
        base - 9 - i * 5 - (this.altitude - ALTITUDE_NUAGES) * 0.32,
        camera.z,
      );
      n.visible = presence > 0.01 && n.position.y < camera.y - 1;
      const u = n.material.uniforms['uOpacite'];
      if (u) u.value = presence * (0.95 - i * 0.15);
    });
  }

  private creeCiel(): Mesh {
    const materiau = new ShaderMaterial({
      vertexShader: CIEL_VERTEX,
      fragmentShader: CIEL_FRAGMENT,
      uniforms: { ...this.ambiance.uniformes, uEclipse: { value: DIRECTION_ECLIPSE } },
      side: BackSide,
      depthWrite: false,
    });
    const ciel = new Mesh(new SphereGeometry(1, 32, 24), materiau);
    ciel.frustumCulled = false;
    ciel.renderOrder = -10;
    return ciel;
  }

  private creeImmeubles(): InstancedMesh {
    const alea = aleaFixe(2049);
    const geometrie = new BoxGeometry(1, 1, 1);
    const tailles = new Float32Array(IMMEUBLES * 3);
    const graines = new Float32Array(IMMEUBLES);
    const lot = new InstancedMesh(
      geometrie,
      new ShaderMaterial({
        vertexShader: V.VILLE_VERTEX,
        fragmentShader: V.VILLE_FRAGMENT,
        uniforms: this.ambiance.uniformes,
      }),
      IMMEUBLES,
    );
    for (let i = 0; i < IMMEUBLES; i++) {
      const rayon = RAYON_VIDE + (RAYON_VILLE - RAYON_VIDE) * Math.pow(alea(), 1.5);
      const angle = alea() * Math.PI * 2;
      const geant = alea() > 0.86 && rayon > 85;
      const h = (geant ? entre(alea, 48, 70) : entre(alea, 14, 42)) * hauteurPermise(angle);
      const l = entre(alea, 3.5, 9) * (geant ? 1.3 : 1);
      const p = l * entre(alea, 0.7, 1.4);
      tailles.set([l, h, p], i * 3);
      graines[i] = alea();
      const y = -44 + h / 2;
      const x = Math.round((Math.cos(angle) * rayon) / 4) * 4;
      const z = Math.sin(angle) * rayon;
      // Rien de trop près de la caméra, qui se tient côté z positif.
      lot.setMatrixAt(i, new Matrix4().makeTranslation(x, y, z > -18 ? z + 70 : z));
    }
    geometrie.setAttribute('aTaille', new InstancedBufferAttribute(tailles, 3));
    geometrie.setAttribute('aGraine', new InstancedBufferAttribute(graines, 1));
    lot.frustumCulled = false;
    return lot;
  }

  private creeTrafic(): InstancedMesh {
    const alea = aleaFixe(88);
    const geometrie = new BoxGeometry(1, 1, 1);
    const voies = new Float32Array(VEHICULES * 4);
    const allures = new Float32Array(VEHICULES * 2);
    for (let i = 0; i < VEHICULES; i++) {
      const sens = alea() < 0.65 ? 0 : 1;
      const voie = Math.floor(alea() * 7);
      const ecart = (voie % 2 === 0 ? -1 : 1) * (15 + voie * 9);
      const y = -26 + voie * 4.2 + alea() * 0.5;
      voies.set(sens ? [ecart, y, 0, 1] : [0, y, -Math.abs(ecart), 0], i * 4);
      allures.set([entre(alea, 9, 17) * (alea() < 0.5 ? -1 : 1), alea()], i * 2);
    }
    geometrie.setAttribute('aVoie', new InstancedBufferAttribute(voies, 4));
    geometrie.setAttribute('aAllure', new InstancedBufferAttribute(allures, 2));
    const materiau = new ShaderMaterial({
      vertexShader: V.TRAFIC_VERTEX,
      fragmentShader: V.TRAFIC_FRAGMENT,
      uniforms: this.ambiance.uniformes,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const lot = new InstancedMesh(geometrie, materiau, VEHICULES);
    lot.frustumCulled = false;
    return lot;
  }

  private creeNuages(couche: number): Mesh {
    const materiau = new ShaderMaterial({
      vertexShader: V.MER_VERTEX,
      fragmentShader: V.MER_FRAGMENT,
      uniforms: {
        ...this.ambiance.uniformes,
        uOpacite: { value: 0 },
        uCouche: { value: couche },
      },
      transparent: true,
      depthWrite: false,
    });
    const mer = new Mesh(new PlaneGeometry(480, 480).rotateX(-Math.PI / 2), materiau);
    mer.renderOrder = -5 - couche;
    this.nuages.push(mer);
    return mer;
  }
}
