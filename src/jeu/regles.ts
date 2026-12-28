import type { Alea } from '../moteur/alea';
import type { ReglesBonus } from './bonus';
import type { Etage } from './evenements';
import type { Mode } from './modes';

export interface Regles {
  /** Marge d'un Parfait, en crans (1 à 40). */
  readonly tolerance: number;
  /** Part de l'élan du balancier gardée pendant la chute, de 0 à 1. */
  readonly inertie: number;
  readonly toujoursParfait: boolean;
  readonly bonus: ReglesBonus;
}

export function premierEtage(mode: Mode, alea: Alea): Etage {
  return {
    rang: 0,
    x: 0,
    largeur: mode.largeur,
    ton: 0,
    graine: alea(),
    origine: 0,
    parfait: false,
    casseGauche: false,
    casseDroite: false,
  };
}

/** Importance de la fête quand la tour atteint `etages` étages, ou null. */
export function rangPalier(etages: number): 1 | 2 | 3 | 4 | null {
  if (etages % 50 === 0) return 4;
  if (etages % 25 === 0) return 3;
  if (etages % 10 === 0) return 2;
  return etages % 5 === 0 ? 1 : null;
}
