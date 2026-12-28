const DELAI_MAX = 4000;

/** Vrai si `distante` est une version semver strictement plus récente que `locale`. */
export function estPlusRecente(distante: string, locale: string): boolean {
  const decoupe = (v: string): number[] => v.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const d = decoupe(distante);
  const l = decoupe(locale);
  for (let i = 0; i < 3; i++) {
    const ecart = (d[i] ?? 0) - (l[i] ?? 0);
    if (ecart !== 0) return ecart > 0;
  }
  return false;
}

/** Lit la version publiée ; renvoie null hors ligne ou en cas d'erreur, sans bruit. */
export async function versionPubliee(url: string): Promise<string | null> {
  const arret = new AbortController();
  const minuterie = setTimeout(() => arret.abort(), DELAI_MAX);
  try {
    const reponse = await fetch(`${url}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: arret.signal,
    });
    const contenu: unknown = await reponse.json();
    if (typeof contenu !== 'object' || contenu === null || !('version' in contenu)) return null;
    return typeof contenu.version === 'string' ? contenu.version : null;
  } catch {
    return null;
  } finally {
    clearTimeout(minuterie);
  }
}
