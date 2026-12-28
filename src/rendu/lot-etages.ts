import type { Color } from 'three';
import {
  BoxGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { Ambiance } from './ambiance';
import { ETAGE_FRAGMENT, ETAGE_VERTEX } from './shaders/etage';

const CAPACITE = 3000;
const JAMAIS = -1000;
const CACHEE = new Matrix4().makeScale(0, 0, 0);
const SANS_ROTATION = new Quaternion();
const UN = new Vector3(1, 1, 1);

export interface Boite {
  readonly largeur: number;
  readonly hauteur: number;
  readonly profondeur: number;
  readonly couleur: Color;
  readonly graine: number;
  readonly cubes: boolean;
  readonly parfait?: boolean;
  /** Décalage des fenêtres : elles ne bougent pas quand l'étage est coupé. */
  readonly decalage?: number;
  readonly casseGauche?: boolean;
  readonly casseDroite?: boolean;
  /** Vrai si l'étage doit flasher en apparaissant. */
  readonly eclat?: boolean;
}

/**
 * Toutes les boîtes du monde (étages, bloc suspendu, débris, cubes) dans un seul
 * appel de dessin. Chaque boîte garde un numéro tant qu'elle n'est pas rendue.
 */
export class LotEtages {
  readonly maillage: InstancedMesh;
  private readonly taille = new InstancedBufferAttribute(new Float32Array(CAPACITE * 3), 3);
  private readonly couleur = new InstancedBufferAttribute(new Float32Array(CAPACITE * 3), 3);
  private readonly etat = new InstancedBufferAttribute(new Float32Array(CAPACITE * 4), 4);
  private readonly coupe = new InstancedBufferAttribute(new Float32Array(CAPACITE * 4), 4);
  private readonly libres: number[] = [];
  private suivante = 0;
  private readonly matrice = new Matrix4();

  constructor(private readonly ambiance: Ambiance) {
    const geometrie = new BoxGeometry(1, 1, 1);
    geometrie.setAttribute('aTaille', this.taille);
    geometrie.setAttribute('aCouleur', this.couleur);
    geometrie.setAttribute('aEtat', this.etat);
    geometrie.setAttribute('aCoupe', this.coupe);
    const materiau = new ShaderMaterial({
      vertexShader: ETAGE_VERTEX,
      fragmentShader: ETAGE_FRAGMENT,
      uniforms: ambiance.uniformes,
    });
    this.maillage = new InstancedMesh(geometrie, materiau, CAPACITE);
    this.maillage.instanceMatrix.setUsage(DynamicDrawUsage);
    this.maillage.frustumCulled = false;
    this.maillage.count = 0;
  }

  ajoute(b: Boite): number {
    const i = this.libres.pop() ?? this.suivante++;
    if (i >= CAPACITE) {
      this.suivante = CAPACITE;
      return -1;
    }
    const temps = this.ambiance.uniformes.uTemps.value;
    this.taille.setXYZ(i, b.largeur, b.hauteur, b.profondeur);
    this.couleur.setXYZ(i, b.couleur.r, b.couleur.g, b.couleur.b);
    this.etat.setXYZW(i, b.graine, b.parfait ? 1 : 0, b.eclat ? temps : JAMAIS, b.cubes ? 1 : 0);
    this.coupe.setXYZW(
      i,
      b.casseGauche ? temps : -1,
      b.casseDroite ? temps : -1,
      b.decalage ?? 0,
      1,
    );
    this.maillage.count = this.suivante;
    this.maillage.setMatrixAt(i, CACHEE);
    for (const a of [this.taille, this.couleur, this.etat, this.coupe]) a.needsUpdate = true;
    this.maillage.instanceMatrix.needsUpdate = true;
    return i;
  }

  place(i: number, position: Vector3, rotation = SANS_ROTATION, echelle = UN): void {
    if (i < 0) return;
    this.maillage.setMatrixAt(i, this.matrice.compose(position, rotation, echelle));
    this.maillage.instanceMatrix.needsUpdate = true;
  }

  retire(i: number): void {
    if (i < 0) return;
    this.maillage.setMatrixAt(i, CACHEE);
    this.maillage.instanceMatrix.needsUpdate = true;
    this.libres.push(i);
  }
}
