export interface Zone {
  readonly nom: string;
  /** Altitude à partir de laquelle on y entre, en mètres. */
  readonly debut: number;
}

export const ZONES: readonly Zone[] = [
  { nom: 'Surface', debut: 0 },
  { nom: 'Ligne des toits', debut: 15 },
  { nom: 'Mer de nuages', debut: 35 },
  { nom: 'Stratosphère', debut: 70 },
  { nom: 'Orbite', debut: 120 },
];

export function indiceZone(altitude: number): number {
  let indice = 0;
  ZONES.forEach((z, i) => {
    if (altitude >= z.debut) indice = i;
  });
  return indice;
}

/** Position continue dans les zones : 1.5 = à mi-chemin entre la 2e et la 3e. */
export function progressionZones(altitude: number): number {
  const i = indiceZone(altitude);
  const debut = ZONES[i]?.debut ?? 0;
  const fin = ZONES[i + 1]?.debut;
  return fin === undefined ? i : i + (altitude - debut) / (fin - debut);
}
