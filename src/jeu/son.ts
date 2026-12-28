import { Musique } from '../moteur/audio/musique';
import { TableDeMixage } from '../moteur/audio/table';
import { Bruitages } from './bruitages';
import type { Evenement } from './evenements';
import type { Reglages } from './reglages';

/** Façade du son : naît au premier geste, se tait dès que le jeu n'est plus à l'écran. */
export class Son {
  private table: TableDeMixage | null = null;
  private bruitages: Bruitages | null = null;
  private musique: Musique | null = null;

  constructor(private readonly reglages: Reglages) {}

  /** À appeler depuis un geste du joueur : les navigateurs l'exigent. */
  reveille(): void {
    if (!this.table) {
      try {
        this.table = new TableDeMixage(new AudioContext());
      } catch {
        return;
      }
      this.bruitages = new Bruitages(this.table);
      this.musique = new Musique(this.table);
      this.applique();
    }
    this.musique?.demarre();
    if (this.table.ctx.state !== 'running') void this.table.ctx.resume();
  }

  endort(): void {
    this.musique?.arrete();
    void this.table?.ctx.suspend();
  }

  applique(): void {
    const r = this.reglages;
    this.table?.regle(r.son, r.musique / 100, r.effets / 100);
  }

  intensite(valeur: number): void {
    if (this.musique) this.musique.intensite = valeur;
  }

  joue(effet: (b: Bruitages) => void): void {
    if (this.bruitages && this.reglages.son && this.table?.ctx.state === 'running') {
      effet(this.bruitages);
    }
  }

  recoit(e: Evenement): void {
    this.joue((b) => {
      if (e.type === 'lache') b.coupe();
      else if (e.type === 'bonus' || e.type === 'repousse') b.bonus();
      else if (e.type === 'palier') b.palier(e.rang);
      else if (e.type === 'zone') b.zone();
      else if (e.type === 'rate') b.chute();
      else if (e.type === 'pose') {
        b.impact(e.etage.parfait ? 0.2 : 0.6);
        if (e.etage.parfait) b.parfait(e.serie);
        if (e.morceaux.length) b.casse(e.morceaux.reduce((s, m) => s + m.largeur, 0));
      }
    });
  }
}
