export const borne = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

export const melange = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Transition douce de 0 à 1 quand `v` passe de `a` à `b`. */
export function lisse(a: number, b: number, v: number): number {
  const t = borne((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Rapproche `v` de `cible`, à la même allure quel que soit le nombre d'images par seconde. */
export const amorti = (v: number, cible: number, raideur: number, dt: number): number =>
  melange(cible, v, Math.exp(-raideur * dt));

/** Ressort amorti : position et vitesse, intégrées en Euler semi-implicite. */
export class Ressort {
  valeur = 0;
  vitesse = 0;

  constructor(
    private readonly raideur: number,
    private readonly frottement: number,
  ) {}

  avance(dt: number, cible = 0): number {
    this.vitesse += ((cible - this.valeur) * this.raideur - this.vitesse * this.frottement) * dt;
    this.valeur += this.vitesse * dt;
    return this.valeur;
  }

  remetAZero(): void {
    this.valeur = 0;
    this.vitesse = 0;
  }
}
