import type { Alea } from '../moteur/alea';
import type { Partie } from './partie';

const PART_DE_PARFAITS = 0.72;
const ERREUR_MAX = 0.35;

/** Joue tout seul derrière le menu : vise juste, avec quelques maladresses pour la casse. */
export class Pilote {
  private marge = 0.05;
  private patience = 0;

  constructor(private readonly alea: Alea) {}

  avance(partie: Partie, dt: number): void {
    if (partie.phase !== 'balance') return;
    this.patience += dt;
    if (this.patience < 1.1) return;
    const ecart = Math.abs(partie.pointDeChute() - partie.support.x);
    const rate = this.marge > 0.1;
    if (ecart > this.marge || (rate && ecart < this.marge * 0.6)) return;
    if (!partie.lache()) return;
    this.patience = 0;
    this.marge =
      this.alea() < PART_DE_PARFAITS ? 0.05 : partie.support.largeur * 0.3 * this.alea() + 0.12;
    this.marge = Math.min(this.marge, ERREUR_MAX);
  }
}
