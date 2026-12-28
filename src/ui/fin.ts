import type { Partie } from '../jeu/partie';
import type { Succes } from '../jeu/succes';
import { indiceZone, ZONES } from '../jeu/zones';
import { cree, creeIcone, trouve } from './dom';

export interface ResumePartie {
  readonly partie: Partie;
  readonly ancienRecord: number;
  readonly compte: boolean;
  readonly succes: readonly Succes[];
}

const DUREE_COMPTEUR = 900;

/** Écran de fin : l'altitude défile, puis le bilan. */
export function afficheFin({ partie, ancienRecord, compte, succes }: ResumePartie): void {
  const record = compte && partie.altitude > ancienRecord;
  trouve('fin').classList.toggle('record', record);
  trouve('fin-motif').textContent = partie.mode.duree ? 'Temps écoulé' : 'Chute';
  trouve('fin-record').textContent = !compte
    ? 'Labo : record non compté'
    : record
      ? 'Nouveau record'
      : `Record ${ancienRecord} m`;
  const bilan: readonly (readonly [string, string])[] = [
    ['Étages', String(partie.etagesPoses)],
    ['Parfaits', String(partie.parfaits)],
    ['Série', `×${partie.meilleureSerie}`],
    ['Zone', ZONES[indiceZone(partie.altitude)]?.nom ?? ''],
  ];
  trouve('fin-bilan').replaceChildren(
    ...bilan.map(([nom, valeur]) => cree('div', '', cree('dt', '', nom), cree('dd', '', valeur))),
  );
  trouve('fin-succes').replaceChildren(
    ...succes.map((s) => cree('span', '', creeIcone(s.icone), s.nom)),
  );
  compteJusqua(partie.altitude);
}

function compteJusqua(altitude: number): void {
  const e = trouve('fin-altitude').querySelector('span');
  if (!e) return;
  const debut = performance.now();
  const image = (maintenant: number): void => {
    const t = Math.min(1, Math.max(0, (maintenant - debut) / DUREE_COMPTEUR));
    e.textContent = String(Math.round(altitude * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(image);
  };
  image(debut);
}
