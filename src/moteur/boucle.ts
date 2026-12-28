const PAS = 1 / 120;
const RETARD_MAX = 0.1;

/**
 * Boucle à pas fixe : la simulation avance par tranches de 1/120 s, donc le jeu
 * va à la même vitesse sur un écran 60 Hz ou 120 Hz.
 */
export class Boucle {
  private dernier = 0;
  private reste = 0;
  private id = 0;

  constructor(
    private readonly simule: (dt: number) => void,
    private readonly dessine: (dt: number) => void,
  ) {}

  demarre(): void {
    cancelAnimationFrame(this.id);
    this.dernier = performance.now();
    const image = (maintenant: number): void => {
      this.id = requestAnimationFrame(image);
      this.avance((maintenant - this.dernier) / 1000);
      this.dernier = maintenant;
    };
    this.id = requestAnimationFrame(image);
  }

  arrete(): void {
    cancelAnimationFrame(this.id);
  }

  avance(ecoule: number): void {
    const dt = Math.min(Math.max(ecoule, 0), RETARD_MAX);
    this.reste += dt;
    while (this.reste >= PAS) {
      this.simule(PAS);
      this.reste -= PAS;
    }
    this.dessine(dt);
  }
}
