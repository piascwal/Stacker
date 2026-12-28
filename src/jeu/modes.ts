export type IdMode = 'classique' | 'cubes' | 'tempete' | 'chrono';

export interface Mode {
  readonly id: IdMode;
  readonly nom: string;
  /** Dimensions du premier étage, en unités du monde. */
  readonly largeur: number;
  readonly hauteur: number;
  readonly profondeur: number;
  /** Côté d'un cube quand l'étage est fait de petits cubes, 0 pour un étage plein. */
  readonly cube: number;
  readonly pulsation: number;
  readonly pulsationMax: number;
  readonly pulsationParEtage: number;
  /** Irrégularité du balancier : 1 en temps calme. */
  readonly chaos: number;
  /** Force des rafales, en radians par seconde carrée. */
  readonly rafales: number;
  /** Durée de la partie en secondes, 0 si elle est illimitée. */
  readonly duree: number;
}

const CLASSIQUE: Mode = {
  id: 'classique',
  nom: 'Classique',
  largeur: 5,
  hauteur: 0.92,
  profondeur: 3.4,
  cube: 0,
  pulsation: 1.75,
  pulsationMax: 3.2,
  pulsationParEtage: 0.045,
  chaos: 1,
  rafales: 0,
  duree: 0,
};

const COTE_CUBE = 0.56;

export const MODES: readonly Mode[] = [
  CLASSIQUE,
  {
    ...CLASSIQUE,
    id: 'cubes',
    nom: 'Cubes',
    largeur: COTE_CUBE * 7,
    hauteur: COTE_CUBE,
    profondeur: COTE_CUBE * 5,
    cube: COTE_CUBE,
    pulsation: 1.85,
    pulsationParEtage: 0.03,
  },
  { ...CLASSIQUE, id: 'tempete', nom: 'Tempête', chaos: 2.1, rafales: 1.5, pulsationMax: 2.8 },
  { ...CLASSIQUE, id: 'chrono', nom: 'Chrono', pulsation: 2.3, duree: 60 },
];

export function modeParId(id: string | null): Mode {
  return MODES.find((m) => m.id === id) ?? CLASSIQUE;
}
