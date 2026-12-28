import type { IUniform } from 'three';
import {
  AdditiveBlending,
  BoxGeometry,
  CapsuleGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Alea } from '../moteur/alea';
import { aleaFixe, entre } from '../moteur/alea';
import * as S from './shaders/sol';
import * as V from './shaders/ville';

const PAS = 24;
const RUE = 7;
const AVENUE = 10;
const PLACE = 15;
const RANGEES = 8;
const VEHICULES = 150;
const PASSANTS = 46;
/** Graine dont l'arête est allumée dans le shader de la ville : un lampadaire est un tube. */
const GRAINE_LAMPADAIRE = 0.056;

interface Immeuble {
  readonly x: number;
  readonly z: number;
  readonly l: number;
  readonly h: number;
  readonly p: number;
  readonly graine: number;
}

type Uniformes = Record<string, IUniform>;

/**
 * La ville au niveau du sol. Son avenue file droit vers l'éclipse (axe -z du groupe) ;
 * la tour pousse au milieu de la place, à l'origine.
 */
export class Ville {
  readonly groupe = new Group();

  constructor(private readonly uniformes: Uniformes) {
    const alea = aleaFixe(2049);
    const plan = [...quartiers(alea), ...lampadaires()];
    this.groupe.add(
      this.creeSol(),
      this.creeImmeubles(plan),
      this.creeTrafic(),
      this.creePassants(),
    );
  }

  private creeSol(): Mesh {
    const sol = new Mesh(
      new PlaneGeometry(700, 700).rotateX(-Math.PI / 2),
      new ShaderMaterial({
        vertexShader: S.SOL_VERTEX,
        fragmentShader: S.SOL_FRAGMENT,
        uniforms: {
          ...this.uniformes,
          uPas: { value: PAS },
          uAvenue: { value: AVENUE },
          uPlace: { value: PLACE },
        },
      }),
    );
    sol.renderOrder = 5;
    return sol;
  }

  private creeImmeubles(plan: readonly Immeuble[]): InstancedMesh {
    const geometrie = new BoxGeometry(1, 1, 1);
    const materiau = new ShaderMaterial({
      vertexShader: V.VILLE_VERTEX,
      fragmentShader: V.VILLE_FRAGMENT,
      uniforms: this.uniformes,
    });
    const lot = new InstancedMesh(geometrie, materiau, plan.length);
    plan.forEach((b, i) => lot.setMatrixAt(i, new Matrix4().makeTranslation(b.x, b.h / 2, b.z)));
    const tailles = new Float32Array(plan.flatMap((b) => [b.l, b.h, b.p]));
    const graines = new Float32Array(plan.map((b) => b.graine));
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
      const sens = alea() < 0.5 ? -1 : 1;
      voies.set(voie(alea, sens), i * 4);
      allures.set([entre(alea, 8, 16) * sens, alea()], i * 2);
    }
    geometrie.setAttribute('aVoie', new InstancedBufferAttribute(voies, 4));
    geometrie.setAttribute('aAllure', new InstancedBufferAttribute(allures, 2));
    const materiau = new ShaderMaterial({
      vertexShader: V.TRAFIC_VERTEX,
      fragmentShader: V.TRAFIC_FRAGMENT,
      uniforms: this.uniformes,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    const lot = new InstancedMesh(geometrie, materiau, VEHICULES);
    lot.frustumCulled = false;
    return lot;
  }

  private creePassants(): InstancedMesh {
    const alea = aleaFixe(12);
    const corps = new CapsuleGeometry(0.075, 0.2, 2, 6).translate(0, 0.18, 0);
    const tete = new SphereGeometry(0.075, 7, 5).translate(0, 0.43, 0);
    const geometrie = mergeGeometries([corps, tete]);
    const marches = new Float32Array(PASSANTS * 4);
    for (let i = 0; i < PASSANTS; i++) {
      const allure = entre(alea, 0.35, 0.9) * (alea() < 0.5 ? -1 : 1);
      marches.set([entre(alea, 4.6, PLACE - 1), alea() * 6.28, allure, alea()], i * 4);
    }
    geometrie.setAttribute('aMarche', new InstancedBufferAttribute(marches, 4));
    const materiau = new ShaderMaterial({
      vertexShader: S.PASSANT_VERTEX,
      fragmentShader: S.PASSANT_FRAGMENT,
      uniforms: this.uniformes,
    });
    const lot = new InstancedMesh(geometrie, materiau, PASSANTS);
    lot.frustumCulled = false;
    return lot;
  }
}

/** Départ et sens d'un véhicule : avenue, rues transversales ou couloirs aériens. */
function voie(alea: Alea, sens: number): number[] {
  const tirage = alea();
  if (tirage < 0.4) return [sens * (alea() < 0.5 ? 2.4 : 6.8), 0.35, -145, 1];
  const rang = -(1 + Math.floor(alea() * 5));
  if (tirage < 0.7) return [0, 0.35, rang * PAS + sens * 1.6, 0];
  return [0, 13 + Math.floor(alea() * 4) * 5, rang * PAS + sens * 2, 0];
}

function quartiers(alea: Alea): Immeuble[] {
  const cote = PAS - RUE;
  const plan: Immeuble[] = [];
  for (let i = 0; i < RANGEES; i++) {
    for (const bord of [-1, 1]) {
      for (let j = -RANGEES; j < RANGEES; j++) {
        const x = bord * (AVENUE + 2 + cote / 2 + i * PAS);
        const z = (j + 0.5) * PAS;
        const parts = alea() < 0.3 ? 1 : 2;
        const l = cote / parts;
        for (let a = 0; a < parts * parts; a++) {
          const px = x + ((a % parts) - (parts - 1) / 2) * l;
          const pz = z + (Math.floor(a / parts) - (parts - 1) / 2) * l;
          if (Math.hypot(px, pz) - l * 0.7 < PLACE + 1) continue;
          const [largeur, profondeur] = [l * entre(alea, 0.78, 0.97), l * entre(alea, 0.78, 0.97)];
          const h = hauteur(alea, px, pz);
          plan.push({ x: px, z: pz, l: largeur, h, p: profondeur, graine: alea() });
        }
      }
    }
  }
  return plan;
}

/** Bas près de la place et derrière la caméra, plus haut au loin, quelques géants. */
function hauteur(alea: Alea, x: number, z: number): number {
  if (z > 0) return entre(alea, 2.5, 4.5);
  const loin = Math.min(Math.hypot(x, z) / 120, 1);
  if (loin > 0.45 && alea() > 0.9) return entre(alea, 34, 50);
  return entre(alea, 5, 11) + loin * entre(alea, 4, 22);
}

function lampadaires(): Immeuble[] {
  const tube = { l: 0.16, h: 3.4, p: 0.16, graine: GRAINE_LAMPADAIRE };
  const plan: Immeuble[] = [];
  for (let k = 1; k < 14; k++) {
    for (const bord of [-1, 1]) plan.push({ ...tube, x: bord * (AVENUE - 1.2), z: -12 * k - 6 });
  }
  return plan;
}
