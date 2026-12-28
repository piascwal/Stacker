import type { NomIcone } from '../ui/icones';
import type { IdMode } from './modes';
import type { Stats } from './sauvegarde';

/** Ce que les succès regardent : la partie en cours et le cumul de toutes les parties. */
export interface Bilan {
  readonly mode: IdMode;
  readonly etages: number;
  readonly habitants: number;
  readonly stats: Stats;
}

export interface Succes {
  readonly id: string;
  readonly icone: NomIcone;
  readonly nom: string;
  readonly but: string;
  readonly atteint: (b: Bilan) => boolean;
}

const dansMode =
  (mode: IdMode, etages: number) =>
  (b: Bilan): boolean =>
    b.mode === mode && b.etages >= etages;

export const SUCCES: readonly Succes[] = [
  {
    id: 'first',
    icone: 'envol',
    nom: 'Premier envol',
    but: '1 étage',
    atteint: (b) => b.etages >= 1,
  },
  {
    id: 'm10',
    icone: 'etages',
    nom: 'Dix étages',
    but: '10 étages',
    atteint: (b) => b.etages >= 10,
  },
  {
    id: 'm50',
    icone: 'ville',
    nom: 'Gratte-ciel',
    but: '50 étages',
    atteint: (b) => b.etages >= 50,
  },
  {
    id: 'm100',
    icone: 'eclipse',
    nom: 'Cent étages',
    but: '100 étages',
    atteint: (b) => b.etages >= 100,
  },
  {
    id: 'combo5',
    icone: 'eclair',
    nom: 'Enchaîneur',
    but: 'Série de 5 Parfaits',
    atteint: (b) => b.stats.meilleureSerie >= 5,
  },
  {
    id: 'combo10',
    icone: 'oeil',
    nom: 'Le Système doute',
    but: 'Série de 10 Parfaits',
    atteint: (b) => b.stats.meilleureSerie >= 10,
  },
  {
    id: 'legend',
    icone: 'couronne',
    nom: 'Légende',
    but: 'Série de 30 Parfaits',
    atteint: (b) => b.stats.meilleureSerie >= 30,
  },
  {
    id: 'powerup5',
    icone: 'aimant',
    nom: 'Collectionneur',
    but: '5 bonus utilisés',
    atteint: (b) => b.stats.bonusUtilises >= 5,
  },
  {
    id: 'cubes30',
    icone: 'cubes',
    nom: 'Tailleur de cubes',
    but: '30 étages en Cubes',
    atteint: dansMode('cubes', 30),
  },
  {
    id: 'tempete30',
    icone: 'tempete',
    nom: 'Œil du cyclone',
    but: '30 étages en Tempête',
    atteint: dansMode('tempete', 30),
  },
  {
    id: 'chrono40',
    icone: 'chrono',
    nom: 'Contre la montre',
    but: '25 étages en Chrono',
    atteint: dansMode('chrono', 25),
  },
  {
    id: 'orbite',
    icone: 'orbite',
    nom: 'Mise en orbite',
    but: '75 étages',
    atteint: (b) => b.etages >= 75,
  },
  {
    id: 'quartier',
    icone: 'habitants',
    nom: 'Quartier vertical',
    but: '500 habitants',
    atteint: (b) => b.habitants >= 500,
  },
  {
    id: 'megapole',
    icone: 'habitants',
    nom: 'Mégapole',
    but: '1 500 habitants',
    atteint: (b) => b.habitants >= 1500,
  },
];

/** Ajoute aux stats les succès tout juste atteints, et les renvoie. */
export function debloque(bilan: Bilan): Succes[] {
  const nouveaux = SUCCES.filter((s) => !bilan.stats.succes.includes(s.id) && s.atteint(bilan));
  bilan.stats.succes.push(...nouveaux.map((s) => s.id));
  return nouveaux;
}
