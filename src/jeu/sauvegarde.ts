import { ecrit, lit } from '../moteur/stockage';
import type { IdMode } from './modes';
import type { Reglages } from './reglages';
import { reglagesParDefaut } from './reglages';

const CLE = 'neonAscension2';

export interface Stats {
  records: Record<IdMode, number>;
  meilleureSerie: number;
  bonusUtilises: number;
  parties: number;
  succes: string[];
}

export interface Sauvegarde {
  mode: IdMode;
  stats: Stats;
  reglages: Reglages;
}

function vierge(): Sauvegarde {
  return {
    mode: 'classique',
    stats: {
      records: { classique: 0, cubes: 0, tempete: 0, chrono: 0 },
      meilleureSerie: 0,
      bonusUtilises: 0,
      parties: 0,
      succes: [],
    },
    reglages: reglagesParDefaut(),
  };
}

type Objet = Record<string, unknown>;
const estObjet = (v: unknown): v is Objet =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function objetJson(texte: string | null): Objet {
  try {
    const v: unknown = JSON.parse(texte ?? '{}');
    return estObjet(v) ? v : {};
  } catch {
    return {};
  }
}

/** Reprend de `lu` les valeurs du même type que dans `defaut`, et ignore le reste. */
function fusionne<T extends object>(defaut: T, lu: unknown): T {
  if (!estObjet(lu)) return defaut;
  const resultat: Objet = { ...(defaut as Objet) };
  for (const [cle, valeur] of Object.entries(defaut)) {
    const recu = lu[cle];
    if (Array.isArray(valeur)) {
      if (Array.isArray(recu)) resultat[cle] = recu.filter((x) => typeof x === 'string');
    } else if (estObjet(valeur)) resultat[cle] = fusionne(valeur, recu);
    else if (typeof recu === typeof valeur) resultat[cle] = recu;
  }
  return resultat as T;
}

/** Récupère record, succès et réglages de la première version du jeu. */
function depuisV1(lire: (cle: string) => string | null): Sauvegarde {
  const s = vierge();
  const anciennes = objetJson(lire('neonStackerStats'));
  s.stats.records.classique = Number(lire('neonStackerBest')) || 0;
  s.stats.meilleureSerie = Number(anciennes['bestCombo']) || 0;
  s.stats.bonusUtilises = Number(anciennes['powerupsUsed']) || 0;
  const succes = anciennes['unlocked'];
  if (Array.isArray(succes)) s.stats.succes = succes.filter((x) => typeof x === 'string');
  s.reglages.son = lire('neonStackerMuted') !== '1';
  s.reglages.guide = lire('neonStackerGuides') === '1';
  return s;
}

export function chargeSauvegarde(lire: (cle: string) => string | null = lit): Sauvegarde {
  const texte = lire(CLE);
  return texte === null ? depuisV1(lire) : fusionne(vierge(), objetJson(texte));
}

export function enregistre(s: Sauvegarde): void {
  ecrit(CLE, JSON.stringify(s));
}
