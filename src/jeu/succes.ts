import type { NomIcone } from '../ui/icones';
import type { IdMode } from './modes';
import type { Stats } from './sauvegarde';

/** Ce que les succès regardent : la partie en cours et le cumul de toutes les parties. */
export interface Bilan {
  readonly mode: IdMode;
  readonly altitude: number;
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
  (mode: IdMode, altitude: number) =>
  (b: Bilan): boolean =>
    b.mode === mode && b.altitude >= altitude;

export const SUCCES: readonly Succes[] = [
  {
    id: 'first',
    icone: 'envol',
    nom: 'Premier envol',
    but: '1 m',
    atteint: (b) => b.altitude >= 1,
  },
  { id: 'm10', icone: 'etages', nom: '10 mètres', but: '10 m', atteint: (b) => b.altitude >= 10 },
  { id: 'm50', icone: 'ville', nom: '50 mètres', but: '50 m', atteint: (b) => b.altitude >= 50 },
  {
    id: 'm100',
    icone: 'eclipse',
    nom: '100 mètres',
    but: '100 m',
    atteint: (b) => b.altitude >= 100,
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
    but: '30 m en Cubes',
    atteint: dansMode('cubes', 30),
  },
  {
    id: 'tempete30',
    icone: 'tempete',
    nom: 'Œil du cyclone',
    but: '30 m en Tempête',
    atteint: dansMode('tempete', 30),
  },
  {
    id: 'chrono40',
    icone: 'chrono',
    nom: 'Contre la montre',
    but: '40 m en Chrono',
    atteint: dansMode('chrono', 40),
  },
  {
    id: 'orbite',
    icone: 'orbite',
    nom: 'Mise en orbite',
    but: '120 m',
    atteint: (b) => b.altitude >= 120,
  },
];

/** Ajoute aux stats les succès tout juste atteints, et les renvoie. */
export function debloque(bilan: Bilan): Succes[] {
  const nouveaux = SUCCES.filter((s) => !bilan.stats.succes.includes(s.id) && s.atteint(bilan));
  bilan.stats.succes.push(...nouveaux.map((s) => s.id));
  return nouveaux;
}
