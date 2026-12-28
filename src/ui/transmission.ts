import type { Transmission } from '../jeu/transmissions';
import { trouve } from './dom';

const PAR_LETTRE = 26;
const LECTURE = 2600;

/** Messages du Système : ils s'écrivent lettre à lettre sans arrêter la partie. */
export class PanneauTransmission {
  private readonly cadre = trouve('transmission');
  private readonly texte = this.cadre.querySelector('p');
  private minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly surLettre: () => void) {}

  affiche(t: Transmission): void {
    clearTimeout(this.minuterie);
    this.cadre.dataset['humeur'] = t.humeur;
    this.cadre.classList.add('visible');
    this.ecrit(t.texte, 0);
  }

  cache(): void {
    clearTimeout(this.minuterie);
    this.cadre.classList.remove('visible');
  }

  private ecrit(texte: string, n: number): void {
    if (this.texte) this.texte.textContent = texte.slice(0, n);
    if (n > texte.length) {
      this.minuterie = setTimeout(() => this.cache(), LECTURE);
      return;
    }
    if (n % 2 === 0) this.surLettre();
    this.minuterie = setTimeout(() => this.ecrit(texte, n + 1), PAR_LETTRE);
  }
}
