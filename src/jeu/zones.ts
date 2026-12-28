export interface Zone {
  readonly nom: string;
  /** Nombre d'étages posés à partir duquel on y entre. */
  readonly debut: number;
}

export const ZONES: readonly Zone[] = [
  { nom: 'Surface', debut: 0 },
  { nom: 'Ligne des toits', debut: 10 },
  { nom: 'Mer de nuages', debut: 25 },
  { nom: 'Stratosphère', debut: 45 },
  { nom: 'Orbite', debut: 75 },
];

export function indiceZone(etages: number): number {
  let indice = 0;
  ZONES.forEach((z, i) => {
    if (etages >= z.debut) indice = i;
  });
  return indice;
}

/** Position continue dans les zones : 1.5 = à mi-chemin entre la 2e et la 3e. */
export function progressionZones(etages: number): number {
  const i = indiceZone(etages);
  const debut = ZONES[i]?.debut ?? 0;
  const fin = ZONES[i + 1]?.debut;
  return fin === undefined ? i : i + (etages - debut) / (fin - debut);
}
