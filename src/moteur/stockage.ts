/** Accès au stockage local, sans jamais planter s'il est bloqué (navigation privée, iframe). */
export function lit(cle: string): string | null {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

export function ecrit(cle: string, valeur: string): void {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    // Stockage indisponible : la partie continue, seul l'enregistrement est perdu.
  }
}
