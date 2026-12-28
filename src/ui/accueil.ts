import type { IdMode, Mode } from '../jeu/modes';
import type { Meilleur } from '../jeu/sauvegarde';
import { MODES } from '../jeu/modes';
import { cree, creeIcone, nombre, trouve } from './dom';

/** Choix du mode sur l'écran titre. Le décor derrière change avec lui. */
export class Accueil {
  private readonly boutons = new Map<IdMode, HTMLButtonElement>();

  constructor(surChoix: (mode: Mode) => void) {
    for (const mode of MODES) {
      const b = cree(
        'button',
        'mode',
        creeIcone(mode.id),
        cree('b', '', mode.nom),
        cree('small', '', creeIcone('habitants'), cree('span')),
      );
      b.setAttribute('role', 'radio');
      b.addEventListener('click', () => surChoix(mode));
      this.boutons.set(mode.id, b);
      trouve('modes').append(b);
    }
  }

  affiche(choisi: IdMode, records: Readonly<Record<IdMode, Meilleur>>): void {
    for (const [id, b] of this.boutons) {
      b.setAttribute('aria-checked', String(id === choisi));
      const record = b.querySelector('small > span:last-child');
      if (record) record.textContent = nombre(records[id].habitants);
    }
  }
}
