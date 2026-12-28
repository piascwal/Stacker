import {
  BackSide,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { amorti, lisse } from '../moteur/maths';
import type { Ambiance } from './ambiance';
import { CIEL_FRAGMENT, CIEL_VERTEX } from './shaders/ciel';
import { MER_FRAGMENT, MER_VERTEX } from './shaders/ville';
import { Ville } from './ville';

const COUCHES = 3;
const DIRECTION_ECLIPSE = new Vector3(-0.47, 0.06, -1).normalize();

/** Tout ce qui entoure la tour : ciel, ville et mer de nuages. */
export class Decor {
  readonly groupe = new Group();
  private readonly ville: Ville;
  private readonly nuages: Mesh<PlaneGeometry, ShaderMaterial>[] = [];
  private progression = 0;

  constructor(private readonly ambiance: Ambiance) {
    const uniformes = { ...ambiance.uniformes, uEclipse: { value: DIRECTION_ECLIPSE } };
    this.ville = new Ville(uniformes);
    this.ville.groupe.rotation.y = Math.atan2(-DIRECTION_ECLIPSE.x, -DIRECTION_ECLIPSE.z);
    this.groupe.add(this.creeCiel(), this.ville.groupe);
    for (let i = 0; i < COUCHES; i++) this.groupe.add(this.creeNuages(i));
  }

  /** `sol` est la hauteur du bitume, `sommet` celle du haut de la tour. */
  avance(dt: number, sol: number, sommet: number, camera: Vector3): void {
    this.progression = amorti(this.progression, this.ambiance.progression, 2.5, dt);
    this.ville.groupe.position.y = sol;
    this.ville.groupe.visible = this.progression < 3.7;
    const presence = lisse(1.4, 2.1, this.progression) * (1 - lisse(3.4, 3.9, this.progression));
    this.nuages.forEach((n, i) => {
      n.position.set(
        camera.x,
        sommet - 9 - i * 4 - Math.max(0, this.progression - 2) * 7,
        camera.z,
      );
      const dessous = lisse(1, 5, camera.y - n.position.y);
      n.visible = presence * dessous > 0.01;
      const u = n.material.uniforms['uOpacite'];
      if (u) u.value = presence * dessous * (0.95 - i * 0.15);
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

  private creeNuages(couche: number): Mesh {
    const materiau = new ShaderMaterial({
      vertexShader: MER_VERTEX,
      fragmentShader: MER_FRAGMENT,
      uniforms: {
        ...this.ambiance.uniformes,
        uOpacite: { value: 0 },
        uCouche: { value: couche },
      },
      transparent: true,
      depthWrite: false,
    });
    const mer = new Mesh(new PlaneGeometry(480, 480).rotateX(-Math.PI / 2), materiau);
    mer.renderOrder = 1 - couche;
    this.nuages.push(mer);
    return mer;
  }
}
