import type { TableDeMixage } from './table';
import { joueNote, joueSouffle } from './table';

const TEMPO = 96;
const PAS = 60 / TEMPO / 4;
const AVANCE = 0.18;
const PAS_PAR_ACCORD = 32;

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Quatre accords flottants, en la mineur. */
const ACCORDS: readonly (readonly number[])[] = [
  [45, 57, 60, 64, 71],
  [41, 57, 60, 64, 67],
  [48, 55, 59, 64, 67],
  [43, 55, 59, 62, 69],
];
const MOTIF = [0, 2, 3, 1, 4, 2, 3, 2] as const;

/**
 * Musique générée en direct. L'intensité (0 à 1) ajoute les couches une à une :
 * nappe, basse, arpège, percussions. Elle monte avec la tour et les séries.
 */
export class Musique {
  intensite = 0;
  private lissee = 0;
  private pas = 0;
  private prochain = 0;
  private minuterie: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly table: TableDeMixage) {}

  demarre(): void {
    if (this.minuterie !== null) return;
    this.prochain = this.table.ctx.currentTime + 0.08;
    this.minuterie = setInterval(() => this.programme(), 60);
  }

  arrete(): void {
    if (this.minuterie !== null) clearInterval(this.minuterie);
    this.minuterie = null;
  }

  private programme(): void {
    const { ctx } = this.table;
    if (this.prochain < ctx.currentTime - 0.5) this.prochain = ctx.currentTime + 0.05;
    while (this.prochain < ctx.currentTime + AVANCE) {
      this.lissee += (this.intensite - this.lissee) * 0.03;
      this.joue(this.pas, this.prochain);
      this.pas = (this.pas + 1) % (PAS_PAR_ACCORD * ACCORDS.length);
      this.prochain += PAS;
    }
  }

  private joue(pas: number, quand: number): void {
    const accord = ACCORDS[Math.floor(pas / PAS_PAR_ACCORD)] ?? [];
    const p = pas % PAS_PAR_ACCORD;
    if (p === 0) this.nappe(accord, quand);
    if (this.lissee > 0.12) this.basse(accord, p, quand);
    if (this.lissee > 0.28 || p % 4 === 0) this.arpege(accord, pas, quand);
    if (this.lissee > 0.45) this.percussions(p, quand);
  }

  private nappe(accord: readonly number[], quand: number): void {
    const duree = PAS * PAS_PAR_ACCORD * 1.15;
    for (const [i, midi] of accord.slice(1).entries()) {
      for (const ecart of [-0.06, 0.07]) {
        joueNote(this.table, this.table.musique, {
          frequence: hz(midi + ecart),
          duree,
          volume: 0.032,
          attaque: 1.1 + i * 0.25,
          onde: 'sawtooth',
          filtre: 520 + this.lissee * 900,
          echo: 0.7,
          quand,
        });
      }
    }
  }

  private basse(accord: readonly number[], p: number, quand: number): void {
    if (![0, 6, 10, 16, 22, 26].includes(p)) return;
    joueNote(this.table, this.table.musique, {
      frequence: hz((accord[0] ?? 45) - (p === 26 ? 0 : 12)),
      duree: PAS * 4.5,
      volume: 0.2,
      attaque: 0.01,
      onde: 'triangle',
      filtre: 420,
      quand,
    });
  }

  private arpege(accord: readonly number[], pas: number, quand: number): void {
    const degre = MOTIF[pas % MOTIF.length] ?? 0;
    const midi = accord[degre] ?? 57;
    const octave = 12 + (degre === 0 ? 12 : 0) + (pas % 16 > 11 && this.lissee > 0.6 ? 12 : 0);
    joueNote(this.table, this.table.musique, {
      frequence: hz(midi + octave),
      duree: PAS * 2.6,
      volume: 0.028 + 0.03 * this.lissee,
      onde: 'square',
      filtre: 900 + 2200 * this.lissee,
      echo: 0.5,
      quand,
    });
  }

  private percussions(p: number, quand: number): void {
    const { table } = this;
    if (p % 8 === 0) {
      joueNote(table, table.musique, {
        frequence: 130,
        vers: 42,
        duree: 0.24,
        volume: 0.42,
        quand,
      });
    }
    if (p % 8 === 4 && this.lissee > 0.6) {
      const claque = { frequence: 1700, duree: 0.16, volume: 0.13, echo: 0.35, quand };
      joueSouffle(table, table.musique, claque);
    }
    if (p % 2 === 0) {
      const volume = p % 4 === 2 ? 0.05 : 0.022;
      joueSouffle(table, table.musique, {
        frequence: 8000,
        type: 'highpass',
        duree: 0.05,
        volume,
        quand,
      });
    }
  }
}
