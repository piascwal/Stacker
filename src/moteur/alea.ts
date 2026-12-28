/** Source de hasard injectable : `Math.random` en jeu, une suite fixe dans les tests. */
export type Alea = () => number;

export const entre = (alea: Alea, min: number, max: number): number => min + alea() * (max - min);

export function choisit<T>(alea: Alea, liste: readonly T[]): T | undefined {
  return liste[Math.floor(alea() * liste.length)];
}

/** Suite pseudo-aléatoire reproductible (mulberry32). */
export function aleaFixe(graine: number): Alea {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
