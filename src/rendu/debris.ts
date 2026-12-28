import type { Color } from 'three';
import { Euler, Quaternion, Vector3 } from 'three';
import type { LotEtages } from './lot-etages';

const GRAVITE = 24;
const DUREE = 2.6;
const TAILLE_MIN = 0.22;

interface Eclat {
  readonly numero: number;
  readonly position: Vector3;
  readonly vitesse: Vector3;
  readonly rotation: Quaternion;
  readonly axe: Vector3;
  readonly tournoiement: number;
  age: number;
  readonly duree: number;
}

export interface Fracture {
  readonly centre: Vector3;
  readonly taille: Vector3;
  readonly couleur: Color;
  readonly graine: number;
  /** Côté de cube, ou 0 pour casser en éclats irréguliers. */
  readonly cube: number;
  readonly cote: number;
  readonly elan: number;
}

/** Morceaux qui se détachent : ils se brisent, tournoient et tombent dans la brume. */
export class Debris {
  private eclats: Eclat[] = [];
  private readonly tour = new Quaternion();
  private readonly echelle = new Vector3();

  constructor(private readonly lot: LotEtages) {}

  casse(f: Fracture): void {
    const pieces: { c: Vector3; t: Vector3 }[] = [];
    if (f.cube) decoupeEnCubes(f, pieces);
    else brise(new Vector3(), f.taille.clone(), 3, pieces);
    for (const { c, t } of pieces) this.jette(f, c, t);
  }

  /** Un bloc entier qui bascule dans le vide, sans se briser. */
  bascule(f: Fracture, angle: number, vitesse: Vector3): void {
    this.ajoute(f, f.centre.clone(), f.taille, vitesse, {
      rotation: new Quaternion().setFromEuler(new Euler(0, 0, angle)),
      axe: new Vector3(0.25, 0.1, -f.cote).normalize(),
      tournoiement: 2.4,
      duree: 4,
    });
  }

  avance(dt: number): void {
    this.eclats = this.eclats.filter((e) => {
      e.age += dt;
      if (e.age > e.duree) {
        this.lot.retire(e.numero);
        return false;
      }
      e.vitesse.y -= GRAVITE * dt;
      e.position.addScaledVector(e.vitesse, dt);
      e.rotation.premultiply(this.tour.setFromAxisAngle(e.axe, e.tournoiement * dt));
      const reste = Math.min(1, (e.duree - e.age) * 2.5);
      this.lot.place(e.numero, e.position, e.rotation, this.echelle.setScalar(reste));
      return true;
    });
  }

  vide(): void {
    for (const e of this.eclats) this.lot.retire(e.numero);
    this.eclats = [];
  }

  private jette(f: Fracture, c: Vector3, t: Vector3): void {
    const h = Math.random;
    const legerete = 1 / (0.6 + t.x * t.y * t.z);
    const vitesse = new Vector3(
      f.cote * (0.8 + h() * 2.6 * Math.min(legerete, 1.5)) + f.elan,
      h() * 3.2 - 0.8,
      (c.z / Math.max(f.taille.z, 0.1)) * 3 + (h() - 0.5) * 1.6,
    );
    this.ajoute(f, c.clone().add(f.centre), t, vitesse, {
      rotation: new Quaternion(),
      axe: new Vector3(h() - 0.5, h() - 0.5, -f.cote * (0.4 + h())).normalize(),
      tournoiement: (1.5 + h() * 5) * Math.min(1.6, legerete),
      duree: DUREE * (0.7 + h() * 0.5),
    });
  }

  private ajoute(
    f: Fracture,
    position: Vector3,
    t: Vector3,
    vitesse: Vector3,
    mouvement: Pick<Eclat, 'rotation' | 'axe' | 'tournoiement' | 'duree'>,
  ): void {
    const numero = this.lot.ajoute({
      largeur: t.x,
      hauteur: t.y,
      profondeur: t.z,
      couleur: f.couleur,
      graine: (f.graine + position.z * 0.13) % 1,
      cubes: f.cube > 0,
      decalage: position.x - f.centre.x,
      casseGauche: !f.cube,
      casseDroite: !f.cube,
    });
    this.eclats.push({ numero, position, vitesse, age: 0, ...mouvement });
  }
}

function decoupeEnCubes(f: Fracture, sortie: { c: Vector3; t: Vector3 }[]): void {
  const c = f.cube;
  const nx = Math.round(f.taille.x / c);
  const nz = Math.round(f.taille.z / c);
  for (let i = 0; i < nx; i++) {
    for (let k = 0; k < nz; k++) {
      sortie.push({
        c: new Vector3((i + 0.5 - nx / 2) * c, 0, (k + 0.5 - nz / 2) * c),
        t: new Vector3(c, c, c).multiplyScalar(0.97),
      });
    }
  }
}

/** Coupe récursivement la plus grande dimension à un endroit irrégulier. */
function brise(c: Vector3, t: Vector3, niveau: number, sortie: { c: Vector3; t: Vector3 }[]): void {
  const axe = t.z >= t.x && t.z >= t.y ? 'z' : t.x >= t.y ? 'x' : 'y';
  if (niveau === 0 || t[axe] < TAILLE_MIN * 2 || (niveau < 3 && Math.random() < 0.2)) {
    sortie.push({ c, t });
    return;
  }
  const part = 0.3 + Math.random() * 0.4;
  for (const [debut, longueur] of [
    [0, part],
    [part, 1 - part],
  ] as const) {
    const cc = c.clone();
    const tt = t.clone();
    tt[axe] = t[axe] * longueur;
    cc[axe] = c[axe] - t[axe] / 2 + t[axe] * (debut + longueur / 2);
    brise(cc, tt, niveau - 1, sortie);
  }
}
