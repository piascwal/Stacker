/** Un segment horizontal : centre et largeur. */
export interface Segment {
  readonly x: number;
  readonly largeur: number;
}

export interface Morceau extends Segment {
  /** Côté d'où il tombe : -1 à gauche, 1 à droite. */
  readonly cote: -1 | 1;
}

export interface Decoupe {
  /** Partie qui tient, ou null si le bloc est tombé à côté. */
  readonly reste: Segment | null;
  readonly morceaux: readonly Morceau[];
}

const LARGEUR_MINIMALE = 0.04;
const JEU = 1e-6;

const gauche = (s: Segment): number => s.x - s.largeur / 2;
const droite = (s: Segment): number => s.x + s.largeur / 2;
const segment = (g: number, d: number): Segment => ({ x: (g + d) / 2, largeur: d - g });

function morceauxHors(bloc: Segment, g: number, d: number): Morceau[] {
  const morceaux: Morceau[] = [];
  if (g - gauche(bloc) > JEU) morceaux.push({ ...segment(gauche(bloc), g), cote: -1 });
  if (droite(bloc) - d > JEU) morceaux.push({ ...segment(d, droite(bloc)), cote: 1 });
  return morceaux;
}

/** Tranche net tout ce qui dépasse du support. */
export function coupeNette(bloc: Segment, support: Segment): Decoupe {
  const g = Math.max(gauche(bloc), gauche(support));
  const d = Math.min(droite(bloc), droite(support));
  if (d - g < LARGEUR_MINIMALE) return { reste: null, morceaux: [] };
  return { reste: segment(g, d), morceaux: morceauxHors(bloc, g, d) };
}

/** Fait tomber les colonnes de cubes dont le centre n'est pas au-dessus du support. */
export function coupeCubes(bloc: Segment, support: Segment, cote: number): Decoupe {
  const total = Math.round(bloc.largeur / cote);
  let premiere = -1;
  let derniere = -1;
  for (let i = 0; i < total; i++) {
    const centre = gauche(bloc) + (i + 0.5) * cote;
    if (centre < gauche(support) - JEU || centre > droite(support) + JEU) continue;
    if (premiere < 0) premiere = i;
    derniere = i;
  }
  if (premiere < 0) return { reste: null, morceaux: [] };
  const g = gauche(bloc) + premiere * cote;
  const d = gauche(bloc) + (derniere + 1) * cote;
  return { reste: segment(g, d), morceaux: morceauxHors(bloc, g, d) };
}

/** Vrai si le bloc couvre tout le support et dépasse des deux côtés. */
export function recouvre(bloc: Segment, support: Segment): boolean {
  const jeu = 0.01;
  return gauche(bloc) <= gauche(support) + jeu && droite(bloc) >= droite(support) - jeu;
}
