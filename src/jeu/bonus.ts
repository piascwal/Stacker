import type { Alea } from '../moteur/alea';
import { choisit } from '../moteur/alea';
import { DUREE_RALENTI, RANG_MIN_BONUS } from './constantes';

export type TypeBonus = 'ralenti' | 'elargi' | 'aimant' | 'bouclier' | 'incassable';

export const NOMS_BONUS: Readonly<Record<TypeBonus, string>> = {
  ralenti: 'Ralenti',
  elargi: 'Élargi',
  aimant: 'Aimant',
  bouclier: 'Bouclier',
  incassable: 'Incassable',
};

export const TYPES_BONUS = Object.keys(NOMS_BONUS) as readonly TypeBonus[];

export interface ReglesBonus {
  /** Chance qu'un bloc porte un bonus, de 0 à 1. */
  readonly frequence: number;
  readonly permis: Readonly<Record<TypeBonus, boolean>>;
  readonly cumul: boolean;
}

/** Effets en cours. L'incassable n'y figure pas : il protège le bloc qui le porte. */
export class EffetsBonus {
  ralenti = 0;
  elargi = false;
  aimant = false;
  bouclier = false;

  get actif(): boolean {
    return this.ralenti > 0 || this.elargi || this.aimant || this.bouclier;
  }

  active(type: TypeBonus): void {
    if (type === 'ralenti') this.ralenti = DUREE_RALENTI;
    else if (type === 'elargi') this.elargi = true;
    else if (type === 'aimant') this.aimant = true;
    else if (type === 'bouclier') this.bouclier = true;
  }

  consommeRalenti(): void {
    this.ralenti = Math.max(0, this.ralenti - 1);
  }

  /** Décide si le prochain bloc porte un bonus. */
  tire(alea: Alea, rang: number, regles: ReglesBonus): TypeBonus | null {
    if (rang < RANG_MIN_BONUS || (this.actif && !regles.cumul)) return null;
    if (alea() >= regles.frequence) return null;
    return (
      choisit(
        alea,
        TYPES_BONUS.filter((t) => regles.permis[t]),
      ) ?? null
    );
  }
}
