import type { Mode } from './modes';

/** Habitants d'un étage intact. */
const PAR_ETAGE = 20;
const BONUS_SERIE_MAX = 5;

/**
 * Habitants qui emménagent dans un étage : proportionnels à la largeur sauvée,
 * plus quelques-uns attirés par une série de Parfaits.
 */
export function habitantsDe(largeur: number, mode: Mode, serie: number): number {
  const base = Math.max(1, Math.round((PAR_ETAGE * largeur) / mode.largeur));
  return base + Math.min(Math.max(serie - 1, 0), BONUS_SERIE_MAX);
}
