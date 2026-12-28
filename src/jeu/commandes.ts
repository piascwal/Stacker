/** Source unique des commandes : les entrées et l'écran Réglages la lisent. */
export type Action = 'lacher' | 'pause' | 'son' | 'guide' | 'pleinEcran';

export interface Commande {
  readonly action: Action;
  readonly nom: string;
  readonly touches: readonly string[];
  readonly affichage: string;
  readonly geste: string;
}

export const COMMANDES: readonly Commande[] = [
  {
    action: 'lacher',
    nom: 'Couper la corde',
    touches: ['Space', 'Enter', 'ArrowDown'],
    affichage: 'Espace',
    geste: 'Toucher',
  },
  {
    action: 'pause',
    nom: 'Pause',
    touches: ['Escape', 'KeyP'],
    affichage: 'Échap',
    geste: 'Bouton pause',
  },
  { action: 'son', nom: 'Son', touches: ['KeyM'], affichage: 'M', geste: 'Réglages' },
  { action: 'guide', nom: 'Guide de visée', touches: ['KeyG'], affichage: 'G', geste: 'Réglages' },
  {
    action: 'pleinEcran',
    nom: 'Plein écran',
    touches: ['KeyF'],
    affichage: 'F',
    geste: 'Réglages',
  },
];

export function actionDeTouche(code: string): Action | null {
  return COMMANDES.find((c) => c.touches.includes(code))?.action ?? null;
}
