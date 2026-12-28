import type { TypeBonus } from './bonus';
import type { Regles } from './regles';

export type Qualite = 'auto' | 'haute' | 'legere';

export interface Reglages {
  son: boolean;
  musique: number;
  effets: number;
  vibrations: boolean;
  guide: boolean;
  qualite: Qualite;
  secousses: boolean;
  tolerance: number;
  inertie: number;
  frequenceBonus: number;
  cumulBonus: boolean;
  toujoursParfait: boolean;
  bonus: Record<TypeBonus, boolean>;
}

export function reglagesParDefaut(): Reglages {
  return {
    son: true,
    musique: 60,
    effets: 80,
    vibrations: true,
    guide: false,
    qualite: 'auto',
    secousses: true,
    tolerance: 7,
    inertie: 15,
    frequenceBonus: 18,
    cumulBonus: false,
    toujoursParfait: false,
    bonus: { ralenti: true, elargi: true, aimant: true, bouclier: true, incassable: true },
  };
}

export function reglesDepuis(r: Reglages): Regles {
  return {
    tolerance: r.tolerance,
    inertie: r.inertie / 100,
    toujoursParfait: r.toujoursParfait,
    bonus: { frequence: r.frequenceBonus / 100, permis: { ...r.bonus }, cumul: r.cumulBonus },
  };
}
