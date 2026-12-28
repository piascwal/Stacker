import type { Alea } from '../moteur/alea';
import { borne, Ressort } from '../moteur/maths';
import type { TypeBonus } from './bonus';
import { EffetsBonus } from './bonus';
import * as C from './constantes';
import type { Decoupe } from './decoupe';
import { coupeCubes, coupeNette, recouvre } from './decoupe';
import type { Bloc, Etage, Evenement } from './evenements';
import { habitantsDe } from './habitants';
import type { Mode } from './modes';
import { Pendule } from './pendule';
import type { Regles } from './regles';
import { premierEtage, rangPalier } from './regles';
import { TRANSMISSIONS } from './transmissions';
import { indiceZone } from './zones';

export type Phase = 'arrivee' | 'balance' | 'chute' | 'finie';

/** Une partie : la tour, le bloc suspendu et les règles. Aucun affichage ici. */
export class Partie {
  readonly etages: Etage[] = [];
  readonly effets = new EffetsBonus();
  readonly pendule: Pendule;
  /** Oscillation du sommet de la tour après un choc. */
  readonly secousse = new Ressort(46, 2.6);
  phase: Phase = 'arrivee';
  bloc: Bloc;
  habitants = 0;
  serie = 0;
  meilleureSerie = 0;
  parfaits = 0;
  tempsRestant: number;
  /** Hauteur du point d'attache de la corde. */
  attache = 0;
  private depuisArrivee = 0;
  private pulsation: number;
  private pulsationMax: number;
  private malusTolerance = 0;
  private readonly entendues = new Set<number>();

  constructor(
    readonly mode: Mode,
    private readonly regles: Regles,
    private readonly alea: Alea,
    private readonly emet: (e: Evenement) => void,
  ) {
    this.pendule = new Pendule(alea, mode.chaos, mode.rafales);
    this.pulsation = mode.pulsation;
    this.pulsationMax = mode.pulsationMax;
    this.tempsRestant = mode.duree;
    this.etages.push(premierEtage(mode, alea));
    this.attache = this.attacheVisee;
    this.bloc = this.creeBloc();
  }

  get etagesPoses(): number {
    return this.etages.length - 1;
  }

  /** Altitude du dessus de la tour, en unités du monde. */
  get sommet(): number {
    return this.etages.length * this.mode.hauteur;
  }

  get support(): Etage {
    const dernier = this.etages[this.etages.length - 1];
    if (!dernier) throw new Error('La tour a toujours au moins un étage');
    return dernier;
  }

  get tolerance(): number {
    return (
      Math.max(C.TOLERANCE_MIN, this.regles.tolerance - this.malusTolerance) * C.UNITE_TOLERANCE
    );
  }

  avance(dt: number): void {
    if (this.phase === 'finie') return;
    this.secousse.avance(dt);
    this.attache += (this.attacheVisee - this.attache) * Math.min(1, dt * 9);
    const lenteur = this.effets.ralenti > 0 ? C.FACTEUR_RALENTI : 1;
    this.pendule.avance(dt, this.pulsation * lenteur);
    if (this.phase === 'chute') this.avanceChute(dt);
    else this.avanceBalancier(dt);
    if (this.mode.duree > 0) this.avanceChrono(dt);
  }

  /** Coupe la corde. Renvoie faux si le bloc n'est pas encore prêt. */
  lache(): boolean {
    if (this.phase !== 'balance') return false;
    this.phase = 'chute';
    this.bloc.vx = this.pendule.vitesseX * this.regles.inertie;
    this.bloc.vy = -C.VITESSE_CHUTE_INITIALE;
    this.emet({ type: 'lache', bloc: this.bloc });
    return true;
  }

  /** Position horizontale du bloc à l'impact s'il était lâché maintenant. */
  pointDeChute(): number {
    const chute = Math.max(0, this.bloc.y - this.hauteurPose);
    const v = this.phase === 'chute' ? -this.bloc.vy : C.VITESSE_CHUTE_INITIALE;
    const vx = this.phase === 'chute' ? this.bloc.vx : this.pendule.vitesseX * this.regles.inertie;
    const duree = (-v + Math.sqrt(v * v + 2 * C.GRAVITE * chute)) / C.GRAVITE;
    return this.bloc.x + vx * duree;
  }

  private get hauteurPose(): number {
    return this.sommet + this.mode.hauteur / 2;
  }

  private get attacheVisee(): number {
    return this.hauteurPose + C.ECART_SUSPENDU + C.LONGUEUR_CORDE + C.LONGUEUR_ELINGUE;
  }

  private avanceBalancier(dt: number): void {
    this.depuisArrivee += dt;
    const reste = 1 - borne(this.depuisArrivee / C.DUREE_ARRIVEE, 0, 1);
    this.bloc.x = this.pendule.x;
    this.bloc.y = this.attache - this.pendule.y + C.HAUTEUR_ARRIVEE * reste ** 3;
    this.bloc.angle = this.pendule.inclinaison;
    if (this.phase === 'arrivee' && reste === 0) this.phase = 'balance';
  }

  private avanceChute(dt: number): void {
    const b = this.bloc;
    b.vy -= C.GRAVITE * dt;
    b.y += b.vy * dt;
    b.x += b.vx * dt;
    b.angle *= Math.exp(-11 * dt);
    const cible = this.support.x + this.secousse.valeur;
    if (this.effets.aimant && Math.abs(b.x - cible) < this.tolerance * C.FACTEUR_AIMANT) {
      b.x += (cible - b.x) * Math.min(1, dt * 16);
    }
    if (b.y > this.hauteurPose) return;
    b.y = this.hauteurPose;
    b.angle = 0;
    this.impact();
  }

  private avanceChrono(dt: number): void {
    this.tempsRestant = Math.max(0, this.tempsRestant - dt);
    if (this.tempsRestant === 0 && this.phase !== 'chute') this.termine();
  }

  private impact(): void {
    const b = this.bloc;
    b.x -= this.secousse.valeur;
    const support = this.support;
    const ecart = b.x - support.x;
    const marge = this.tolerance * (this.effets.aimant ? C.FACTEUR_AIMANT : 1);
    const cale = this.regles.toujoursParfait || Math.abs(ecart) <= marge;
    this.effets.aimant = false;
    // Un bloc décalé glisse un peu vers son support : la casse pardonne d'autant.
    b.x = cale ? support.x : b.x - Math.sign(ecart) * this.tolerance;

    let coupe = this.coupe(cale);
    let sauve = false;
    if (!coupe.reste) {
      if (!this.effets.bouclier) {
        this.rate();
        return;
      }
      this.effets.bouclier = false;
      sauve = true;
      coupe = { reste: { x: support.x, largeur: support.largeur }, morceaux: [] };
    }
    const parfait = !sauve && (cale || recouvre(b, support));
    this.secousse.vitesse += sauve ? 0 : borne(ecart, -1.5, 1.5) * 0.9;
    this.pose(coupe, parfait, sauve);
  }

  private coupe(cale: boolean): Decoupe {
    const b = this.bloc;
    const coupe = this.mode.cube
      ? coupeCubes(b, this.support, this.mode.cube)
      : coupeNette(b, this.support);
    if (coupe.reste && (b.bonus === 'incassable' || (b.agrandi && cale))) {
      return { reste: { x: b.x, largeur: b.largeur }, morceaux: [] };
    }
    return coupe;
  }

  private pose({ reste, morceaux }: Decoupe, parfait: boolean, sauve: boolean): void {
    if (!reste) return;
    const b = this.bloc;
    const etage: Etage = {
      rang: b.rang,
      x: reste.x,
      largeur: reste.largeur,
      ton: b.ton,
      graine: b.graine,
      origine: b.x,
      parfait,
      casseGauche: morceaux.some((m) => m.cote < 0),
      casseDroite: morceaux.some((m) => m.cote > 0),
    };
    const zoneAvant = indiceZone(this.etagesPoses);
    this.etages.push(etage);
    this.serie = parfait ? this.serie + 1 : 0;
    this.meilleureSerie = Math.max(this.meilleureSerie, this.serie);
    if (parfait) {
      this.parfaits++;
      if (this.mode.duree > 0) this.tempsRestant += C.CHRONO_PAR_PARFAIT;
    }
    const habitants = habitantsDe(etage.largeur, this.mode, this.serie);
    this.habitants += habitants;
    this.pulsation = Math.min(this.pulsationMax, this.pulsation + this.mode.pulsationParEtage);
    this.emet({ type: 'pose', etage, morceaux, serie: this.serie, habitants, sauve });
    this.suites(b.bonus, zoneAvant);
    this.suivant();
  }

  private suites(bonus: TypeBonus | null, zoneAvant: number): void {
    this.effets.consommeRalenti();
    if (bonus) {
      this.effets.active(bonus);
      this.emet({ type: 'bonus', bonus });
    }
    const n = this.etagesPoses;
    const rang = rangPalier(n);
    if (rang) this.emet({ type: 'palier', etages: n, rang });
    const zone = indiceZone(this.etagesPoses);
    if (zone !== zoneAvant) this.emet({ type: 'zone', indice: zone });
    this.ecouteSysteme();
  }

  private ecouteSysteme(): void {
    const t = TRANSMISSIONS.find((m) => m.serie === this.serie && !this.entendues.has(m.serie));
    if (!t) return;
    this.entendues.add(t.serie);
    if (t.effet === 'vent') this.pendule.ventFixe = this.alea() < 0.5 ? -0.7 : 0.7;
    else if (t.effet === 'vitesse') {
      this.pulsationMax += 0.5;
      this.pulsation += 0.35;
    } else if (t.effet === 'precision') this.malusTolerance = 2;
    this.emet({ type: 'transmission', transmission: t });
  }

  private rate(): void {
    this.serie = 0;
    const fatal = this.mode.duree === 0;
    this.emet({ type: 'rate', bloc: this.bloc, fatal });
    if (fatal) {
      this.termine();
      return;
    }
    this.tempsRestant = Math.max(0, this.tempsRestant - C.CHRONO_PENALITE);
    this.suivant();
  }

  private termine(): void {
    this.phase = 'finie';
    this.emet({ type: 'fin' });
  }

  private suivant(): void {
    this.phase = 'arrivee';
    this.depuisArrivee = 0;
    this.pendule.bouscule(0.8);
    this.bloc = this.creeBloc();
    this.emet({ type: 'nouveauBloc', bloc: this.bloc });
  }

  private creeBloc(): Bloc {
    const rang = this.etages.length;
    const bonus = this.effets.tire(this.alea, rang, this.regles.bonus);
    const agrandi = this.serie > 0 && this.serie % C.SERIE_REPOUSSE === 0 && this.peutGrandir;
    if (agrandi) this.emet({ type: 'repousse' });
    return {
      x: this.pendule.x,
      y: this.attache - this.pendule.y + C.HAUTEUR_ARRIVEE,
      angle: this.pendule.inclinaison,
      vx: 0,
      vy: 0,
      largeur: this.largeurSuivante(agrandi),
      rang,
      ton: rang % 2 === 0 ? 0 : 1,
      graine: this.alea(),
      bonus,
      agrandi,
    };
  }

  private get peutGrandir(): boolean {
    return this.support.largeur < this.mode.largeur - 0.01;
  }

  private largeurSuivante(agrandi: boolean): number {
    const { cube, largeur: depart } = this.mode;
    let largeur = this.support.largeur;
    if (agrandi) largeur = cube ? largeur + cube : Math.min(depart, largeur + C.LARGEUR_REPOUSSE);
    if (!this.effets.elargi) return largeur;
    this.effets.elargi = false;
    if (cube) return largeur + cube * C.COLONNES_ELARGI;
    return Math.min(C.LARGEUR_MAX, largeur * C.ELARGISSEMENT);
  }
}
