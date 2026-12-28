import type { TableDeMixage } from '../moteur/audio/table';
import { joueNote, joueSouffle } from '../moteur/audio/table';

/** Gamme pentatonique : chaque Parfait d'une série monte d'une note. */
const GAMME = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24] as const;
const BASE = 440;

const degre = (demiTons: number): number => BASE * 2 ** (demiTons / 12);

/** Tous les bruitages du jeu, synthétisés. */
export class Bruitages {
  constructor(private readonly t: TableDeMixage) {}

  coupe(): void {
    const bus = this.t.effets;
    joueNote(this.t, bus, {
      frequence: 1900,
      vers: 240,
      duree: 0.13,
      volume: 0.13,
      onde: 'sawtooth',
    });
    joueSouffle(this.t, bus, { frequence: 5200, duree: 0.06, volume: 0.35, finesse: 2 });
    joueSouffle(this.t, bus, {
      frequence: 500,
      vers: 1900,
      duree: 0.34,
      volume: 0.1,
      attaque: 0.12,
    });
  }

  impact(force: number): void {
    const bus = this.t.effets;
    joueNote(this.t, bus, { frequence: 118, vers: 36, duree: 0.4, volume: 0.55 + force * 0.3 });
    joueSouffle(this.t, bus, {
      frequence: 900,
      vers: 180,
      duree: 0.16,
      volume: 0.4,
      type: 'lowpass',
    });
    joueNote(this.t, bus, { frequence: 262, duree: 0.24, volume: 0.06, onde: 'square', echo: 0.5 });
  }

  casse(ampleur: number): void {
    const maintenant = this.t.ctx.currentTime;
    const n = 6 + Math.round(ampleur * 8);
    for (let i = 0; i < n; i++) {
      joueNote(this.t, this.t.effets, {
        frequence: 1800 + Math.random() * 4600,
        duree: 0.07 + Math.random() * 0.22,
        volume: 0.035,
        onde: 'triangle',
        echo: 0.5,
        quand: maintenant + Math.random() ** 2 * 0.5,
      });
    }
    joueSouffle(this.t, this.t.effets, {
      frequence: 3400,
      vers: 1300,
      duree: 0.38,
      volume: 0.3,
      finesse: 0.7,
      echo: 0.3,
    });
  }

  parfait(serie: number): void {
    const note = GAMME[Math.min(serie - 1, GAMME.length - 1)] ?? 0;
    const maintenant = this.t.ctx.currentTime;
    for (const [i, ajout] of [0, 7, 12].entries()) {
      joueNote(this.t, this.t.effets, {
        frequence: degre(note + ajout),
        duree: 0.9 - i * 0.15,
        volume: 0.13 / (i + 1),
        onde: i ? 'sine' : 'triangle',
        echo: 0.8,
        quand: maintenant + i * 0.045,
      });
    }
  }

  bonus(): void {
    this.arpege([0, 4, 7, 11, 14], 0.05, 0.09);
  }

  palier(rang: number): void {
    this.arpege([-12, 0, 7, 12, 16, 19, 24].slice(0, 3 + rang), 0.07, 0.12);
    joueNote(this.t, this.t.effets, { frequence: 55, duree: 1.4, volume: 0.35, echo: 0.6 });
  }

  zone(): void {
    joueSouffle(this.t, this.t.effets, {
      frequence: 260,
      vers: 4200,
      duree: 1.6,
      volume: 0.13,
      attaque: 1.1,
      echo: 0.8,
    });
    this.arpege([0, 7, 14, 19], 0.16, 0.1);
  }

  chute(): void {
    const bus = this.t.effets;
    joueNote(this.t, bus, {
      frequence: 420,
      vers: 34,
      duree: 1.7,
      volume: 0.22,
      onde: 'sawtooth',
      filtre: 900,
      echo: 0.5,
    });
    joueNote(this.t, bus, { frequence: 48, duree: 2.2, volume: 0.5, attaque: 0.4, echo: 0.7 });
  }

  tonnerre(): void {
    joueSouffle(this.t, this.t.effets, {
      frequence: 420,
      vers: 60,
      duree: 2.8,
      volume: 0.42,
      attaque: 0.08,
      type: 'lowpass',
      echo: 0.8,
      quand: this.t.ctx.currentTime + 0.25 + Math.random() * 0.7,
    });
  }

  lettre(): void {
    joueNote(this.t, this.t.effets, {
      frequence: 210 + Math.random() * 160,
      duree: 0.035,
      volume: 0.045,
      onde: 'square',
    });
  }

  touche(): void {
    joueNote(this.t, this.t.effets, {
      frequence: 880,
      vers: 1320,
      duree: 0.08,
      volume: 0.08,
      echo: 0.3,
    });
  }

  private arpege(notes: readonly number[], ecart: number, volume: number): void {
    const maintenant = this.t.ctx.currentTime;
    notes.forEach((n, i) => {
      joueNote(this.t, this.t.effets, {
        frequence: degre(n),
        duree: 0.7,
        volume,
        onde: 'triangle',
        echo: 0.9,
        quand: maintenant + i * ecart,
      });
    });
  }
}
