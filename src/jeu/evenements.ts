import type { Morceau } from './decoupe';
import type { TypeBonus } from './bonus';
import type { Transmission } from './transmissions';

export interface Etage {
  readonly rang: number;
  /** Centre horizontal, hors oscillation de la tour. */
  readonly x: number;
  readonly largeur: number;
  /** Alterne 0 et 1 : les deux couleurs de la zone. */
  readonly ton: 0 | 1;
  readonly graine: number;
  /** Centre du bloc avant la casse : garde les fenêtres à leur place une fois coupé. */
  readonly origine: number;
  readonly parfait: boolean;
  readonly casseGauche: boolean;
  readonly casseDroite: boolean;
}

export interface Bloc {
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  largeur: number;
  readonly rang: number;
  readonly ton: 0 | 1;
  readonly graine: number;
  readonly bonus: TypeBonus | null;
  /** Plus large que son support grâce à une série : rien ne se casse si la pose est parfaite. */
  readonly agrandi: boolean;
}

export interface Pose {
  readonly type: 'pose';
  readonly etage: Etage;
  readonly morceaux: readonly Morceau[];
  readonly serie: number;
  /** Habitants qui emménagent dans cet étage. */
  readonly habitants: number;
  readonly sauve: boolean;
}

export type Evenement =
  | { readonly type: 'nouveauBloc'; readonly bloc: Bloc }
  | { readonly type: 'lache'; readonly bloc: Bloc }
  | Pose
  | { readonly type: 'bonus'; readonly bonus: TypeBonus }
  | { readonly type: 'repousse' }
  | { readonly type: 'palier'; readonly etages: number; readonly rang: 1 | 2 | 3 | 4 }
  | { readonly type: 'zone'; readonly indice: number }
  | { readonly type: 'transmission'; readonly transmission: Transmission }
  | { readonly type: 'rate'; readonly bloc: Bloc; readonly fatal: boolean }
  | { readonly type: 'fin' };
