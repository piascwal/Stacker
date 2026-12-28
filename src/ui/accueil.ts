import type { IdMode, Mode } from '../jeu/modes';
import { MODES } from '../jeu/modes';
import { cree, creeIcone, trouve } from './dom';

/** Choix du mode sur l'écran titre. Le décor derrière change avec lui. */
export class Accueil {
  private readonly boutons = new Map<IdMode, HTMLButtonElement>();

  constructor(surChoix: (mode: Mode) => void) {
    for (const mode of MODES) {
      const b = cree('button', 'mode', creeIcone(mode.id), cree('b', '', mode.nom), cree('small'));
      b.setAttribute('role', 'radio');
      b.addEventListener('click', () => surChoix(mode));
      this.boutons.set(mode.id, b);
      trouve('modes').append(b);
    }
  }

  affiche(choisi: IdMode, records: Readonly<Record<IdMode, number>>): void {
    for (const [id, b] of this.boutons) {
      b.setAttribute('aria-checked', String(id === choisi));
      const record = b.querySelector('small');
      if (record) record.textContent = records[id] ? `${records[id]} m` : '–';
    }
  }
}
