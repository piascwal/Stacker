/** Le Système prend la parole quand une série de Parfaits l'intrigue. */
export interface Transmission {
  readonly serie: number;
  readonly humeur: 'impressionne' | 'mefiant' | 'defi' | 'legende';
  readonly effet: 'vent' | 'vitesse' | 'precision' | null;
  readonly texte: string;
}

export const TRANSMISSIONS: readonly Transmission[] = [
  {
    serie: 10,
    humeur: 'impressionne',
    effet: null,
    texte: "10 blocs parfaits d'affilée... Je ne m'attendais pas à ça de ta part.",
  },
  {
    serie: 12,
    humeur: 'mefiant',
    effet: null,
    texte: "12 ? C'est... statistiquement suspect. Tu es sûr que tu ne triches pas ?",
  },
  {
    serie: 15,
    humeur: 'defi',
    effet: 'vent',
    texte: 'Je ne peux pas laisser passer ça. Voyons comment tu gères un peu de vent.',
  },
  {
    serie: 20,
    humeur: 'defi',
    effet: 'vitesse',
    texte: 'Toujours là ? Très bien. Accélération du pendule engagée.',
  },
  {
    serie: 25,
    humeur: 'mefiant',
    effet: 'precision',
    texte: 'Impossible. Tu DOIS tricher. Réduction de la marge de précision.',
  },
  {
    serie: 30,
    humeur: 'legende',
    effet: null,
    texte: "... D'accord. Je me suis trompé. Respect, humain. Tu es une légende.",
  },
];
