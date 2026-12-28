import type { Partie } from '../jeu/partie';
import type { Meilleur } from '../jeu/sauvegarde';
import type { Succes } from '../jeu/succes';
import { indiceZone, ZONES } from '../jeu/zones';
import { cree, creeIcone, nombre, trouve } from './dom';

export interface ResumePartie {
  readonly partie: Partie;
  readonly ancien: Meilleur;
  readonly compte: boolean;
  readonly succes: readonly Succes[];
}

const DUREE_COMPTEUR = 900;

/** Écran de fin : les compteurs défilent, puis le bilan. */
export function afficheFin({ partie, ancien, compte, succes }: ResumePartie): void {
  const { etagesPoses, habitants } = partie;
  const record = compte && (habitants > ancien.habitants || etagesPoses > ancien.etages);
  trouve('fin').classList.toggle('record', record);
  trouve('fin-motif').textContent = partie.mode.duree ? 'Temps écoulé' : 'Chute';
  trouve('fin-record').textContent = !compte
    ? 'Labo : record non compté'
    : record
      ? 'Nouveau record'
      : `Record ${nombre(ancien.etages)} étages, ${nombre(ancien.habitants)} habitants`;
  const bilan: readonly (readonly [string, string])[] = [
    ['Parfaits', String(partie.parfaits)],
    ['Série', `×${partie.meilleureSerie}`],
    ['Zone', ZONES[indiceZone(etagesPoses)]?.nom ?? ''],
  ];
  trouve('fin-bilan').replaceChildren(
    ...bilan.map(([nom, valeur]) => cree('div', '', cree('dt', '', nom), cree('dd', '', valeur))),
  );
  trouve('fin-succes').replaceChildren(
    ...succes.map((s) => cree('span', '', creeIcone(s.icone), s.nom)),
  );
  compteJusqua('fin-etages', etagesPoses);
  compteJusqua('fin-habitants', habitants);
}

function compteJusqua(id: string, total: number): void {
  const e = trouve(id).querySelector('span');
  if (!e) return;
  const debut = performance.now();
  const image = (maintenant: number): void => {
    const t = Math.min(1, Math.max(0, (maintenant - debut) / DUREE_COMPTEUR));
    e.textContent = nombre(Math.round(total * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(image);
  };
  image(debut);
}
