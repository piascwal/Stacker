import type { Alea } from '../moteur/alea';
import { entre } from '../moteur/alea';
import { AMPLITUDE, LONGUEUR_CORDE, LONGUEUR_ELINGUE } from './constantes';

const RAPPEL_AMPLITUDE = 1.1;
const RAIDEUR_BLOC = 34;
const FROTTEMENT_BLOC = 1.7;
const ANGLE_REPOS = AMPLITUDE / LONGUEUR_CORDE;
const ECART_AMPLITUDE = 0.16;
const ECART_RYTHME = 0.07;
const ANGLE_MAX = 0.42;

/**
 * Balancier au bout d'une corde. Deux pendules enchaînés : la corde (`angle`), puis le
 * bloc sous ses élingues (`inclinaison`), qui la suit avec du retard et tangue tout seul.
 * À chaque passage au centre, l'élan et le rythme changent un peu : aucun
 * aller-retour n'est exactement le même.
 */
export class Pendule {
  angle = -ANGLE_REPOS;
  inclinaison = -ANGLE_REPOS;
  vent = 0;
  /** Poussée constante du vent, ajoutée par le Système. */
  ventFixe = 0;
  private vitesse = 0;
  private vitesseInclinaison = 0;
  private amplitude = ANGLE_REPOS;
  private rythme = 1;
  private ventVise = 0;
  private attenteRafale = 2;

  constructor(
    private readonly alea: Alea,
    private readonly chaos: number,
    private readonly rafales: number,
  ) {}

  avance(dt: number, pulsation: number): void {
    this.avanceVent(dt);
    const w = pulsation * this.rythme;
    const elan = Math.hypot(this.angle, this.vitesse / w);
    const pompe = (-RAPPEL_AMPLITUDE * (elan - this.amplitude)) / this.amplitude;
    const avant = this.angle;
    this.vitesse += (-w * w * this.angle + pompe * this.vitesse + this.vent * 0.5) * dt;
    this.angle += this.vitesse * dt;
    if (Math.abs(this.angle) > ANGLE_MAX) {
      this.angle = Math.sign(this.angle) * ANGLE_MAX;
      this.vitesse *= -0.2;
    }
    if (avant < 0 !== this.angle < 0) this.changeElan();

    const ecart = this.angle - this.inclinaison;
    this.vitesseInclinaison +=
      (RAIDEUR_BLOC * ecart - FROTTEMENT_BLOC * this.vitesseInclinaison) * dt;
    this.inclinaison += this.vitesseInclinaison * dt;
  }

  /** Décalage horizontal du centre du bloc par rapport au point d'attache. */
  get x(): number {
    return LONGUEUR_CORDE * Math.sin(this.angle) + LONGUEUR_ELINGUE * Math.sin(this.inclinaison);
  }

  /** Profondeur du centre du bloc sous le point d'attache. */
  get y(): number {
    return LONGUEUR_CORDE * Math.cos(this.angle) + LONGUEUR_ELINGUE * Math.cos(this.inclinaison);
  }

  get vitesseX(): number {
    return (
      LONGUEUR_CORDE * Math.cos(this.angle) * this.vitesse +
      LONGUEUR_ELINGUE * Math.cos(this.inclinaison) * this.vitesseInclinaison
    );
  }

  get vitesseAngle(): number {
    return this.vitesse;
  }

  /** Secousse donnée au bloc, par exemple à son arrivée. */
  bouscule(force: number): void {
    this.vitesseInclinaison += entre(this.alea, -force, force) * this.chaos;
  }

  private changeElan(): void {
    const de = ECART_AMPLITUDE * this.chaos;
    this.amplitude = ANGLE_REPOS * entre(this.alea, 1 - de, 1 + de * 0.7);
    const dr = ECART_RYTHME * this.chaos;
    this.rythme = entre(this.alea, 1 - dr, 1 + dr);
    this.vitesseInclinaison += entre(this.alea, -0.35, 0.35) * this.chaos;
  }

  private avanceVent(dt: number): void {
    if (this.rafales > 0) {
      this.attenteRafale -= dt;
      if (this.attenteRafale <= 0) {
        this.attenteRafale = entre(this.alea, 1.2, 3.4);
        this.ventVise = entre(this.alea, -this.rafales, this.rafales);
      }
    }
    this.vent += (this.ventVise + this.ventFixe - this.vent) * Math.min(1, dt * 2.2);
  }
}
