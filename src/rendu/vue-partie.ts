import { Color, Quaternion, Vector3 } from 'three';
import { Ressort } from '../moteur/maths';
import { ETAGES_SOUPLES } from '../jeu/constantes';
import type { Morceau } from '../jeu/decoupe';
import type { Bloc, Etage, Evenement, Pose } from '../jeu/evenements';
import type { Partie } from '../jeu/partie';
import type { Ambiance } from './ambiance';
import { Cable } from './cable';
import type { Debris } from './debris';
import type { LotEtages } from './lot-etages';
import type { Particules } from './particules';

const OR = new Color('#ffb52e');
const BRAISE = new Color('#ff7a2e');
const AXE_Z = new Vector3(0, 0, 1);
/** Ce qui dépasse du sol : la fondation, puis le trottoir qui l'entoure. */
const DEPASSE = 0.16;
const HAUTEUR_SOCLE = 0.5;

interface EtagePose {
  readonly numero: number;
  readonly etage: Etage;
}

/** Traduit une partie en images : tour, bloc suspendu, corde, casse et étincelles. */
export class VuePartie {
  readonly cable: Cable;
  private etages: EtagePose[] = [];
  private socle = -1;
  private bloc = -1;
  private readonly couleurBloc = new Color();
  private readonly tassement = new Ressort(520, 17);
  private readonly p = new Vector3();
  private readonly echelle = new Vector3(1, 1, 1);
  private readonly rotation = new Quaternion();
  private readonly crochet = new Vector3();
  private readonly attache = new Vector3();
  private readonly demi = new Vector3();
  private ondeForce = 0;

  constructor(
    private readonly ambiance: Ambiance,
    private readonly lot: LotEtages,
    private readonly debris: Debris,
    private readonly particules: Particules,
    private partie: Partie,
  ) {
    this.cable = new Cable(ambiance);
    this.commence(partie);
  }

  commence(partie: Partie): void {
    for (const e of this.etages) this.lot.retire(e.numero);
    this.etages = [];
    this.lot.retire(this.socle);
    this.debris.vide();
    this.partie = partie;
    this.tassement.remetAZero();
    const { largeur, profondeur } = partie.mode;
    this.socle = this.lot.ajoute({
      largeur: largeur + 1.3,
      hauteur: HAUTEUR_SOCLE,
      profondeur: profondeur + 1.3,
      couleur: this.ambiance.couleurTon(1),
      graine: 0.5,
      cubes: false,
    });
    this.lot.place(this.socle, this.p.set(0, this.sol + 0.07 - HAUTEUR_SOCLE / 2, 0));
    for (const e of partie.etages) this.ajouteEtage(e, false);
    this.accroche(partie.bloc);
  }

  /** Hauteur du bitume : la fondation est enterrée et seul son dessus dépasse. */
  get sol(): number {
    return this.partie.mode.hauteur - DEPASSE;
  }

  /** Position du dernier étage posé, pour y accrocher les textes flottants. */
  sommetVersEcran(cible: Vector3): Vector3 {
    const e = this.partie.support;
    return cible.set(
      e.x,
      (e.rang + 1.2) * this.partie.mode.hauteur,
      this.partie.mode.profondeur / 2,
    );
  }

  recoit(e: Evenement): void {
    if (e.type === 'nouveauBloc') this.accroche(e.bloc);
    else if (e.type === 'lache') this.coupeCorde(e.bloc);
    else if (e.type === 'pose') this.pose(e);
    else if (e.type === 'rate') this.rate(e.bloc);
  }

  avance(dt: number): void {
    const u = this.ambiance.uniformes;
    this.ondeForce *= Math.exp(-1.1 * dt);
    u.uOnde.value.x -= 26 * dt;
    u.uOnde.value.y = this.ondeForce;
    this.placeTour(dt);
    this.placeBloc(dt);
  }

  /** Fait descendre une vague de lumière du sommet vers le bas de la tour. */
  lanceOnde(force: number, couleur: Color = OR): void {
    this.ambiance.uniformes.uOnde.value.x = this.partie.sommet;
    this.ambiance.uniformes.uOndeCouleur.value.copy(couleur);
    this.ondeForce = force;
  }

  viseLoin(actif: boolean): void {
    const v = this.ambiance.uniformes.uVisee.value;
    const { partie } = this;
    const visible = actif && (partie.phase === 'balance' || partie.phase === 'chute');
    v.set(partie.pointDeChute(), partie.bloc.largeur / 2, partie.sommet, visible ? 1 : 0);
  }

  private ajouteEtage(etage: Etage, eclat: boolean): void {
    const { hauteur, profondeur, cube } = this.partie.mode;
    const numero = this.lot.ajoute({
      largeur: etage.largeur,
      hauteur,
      profondeur,
      couleur: this.ambiance.couleurTon(etage.ton),
      graine: etage.graine,
      cubes: cube > 0,
      parfait: etage.parfait,
      decalage: etage.x - etage.origine,
      casseGauche: etage.casseGauche && !cube,
      casseDroite: etage.casseDroite && !cube,
      eclat,
    });
    this.etages.push({ numero, etage });
    this.placeEtage(this.etages.length - 1, 0);
  }

  private accroche(bloc: Bloc): void {
    this.lot.retire(this.bloc);
    const { hauteur, profondeur, cube } = this.partie.mode;
    this.couleurBloc.copy(bloc.bonus ? OR : this.ambiance.couleurTon(bloc.ton));
    this.bloc = this.lot.ajoute({
      largeur: bloc.largeur,
      hauteur,
      profondeur,
      couleur: this.couleurBloc,
      graine: bloc.graine,
      cubes: cube > 0,
      parfait: bloc.bonus !== null,
    });
    this.demi.set(bloc.largeur / 2, hauteur / 2, profondeur / 2);
    this.cable.rattache(this.couleurBloc);
  }

  private coupeCorde(bloc: Bloc): void {
    this.cable.coupe();
    this.p.set(bloc.x, bloc.y + 1.2, 0);
    this.particules.gerbe(this.p, new Vector3(0.1, 0.1, 0.1), this.couleurBloc, 16, 4);
  }

  private pose({ etage, morceaux, serie }: Pose): void {
    this.lot.retire(this.bloc);
    this.bloc = -1;
    this.ajouteEtage(etage, true);
    this.tassement.vitesse = -5;
    const { hauteur, profondeur } = this.partie.mode;
    const y = etage.rang * hauteur;
    const couleur = etage.parfait ? OR : this.ambiance.couleurTon(etage.ton);
    this.particules.gerbe(
      this.p.set(etage.x, y, 0),
      new Vector3(etage.largeur / 2, 0.05, profondeur / 2),
      couleur,
      etage.parfait ? 40 + Math.min(serie, 10) * 6 : 18,
      etage.parfait ? 7 : 4,
    );
    if (etage.parfait) this.lanceOnde(0.7 + Math.min(serie, 10) * 0.08);
    for (const m of morceaux) this.casse(etage, m, y + hauteur / 2);
  }

  private casse(etage: Etage, m: Morceau, y: number): void {
    const { hauteur, profondeur, cube } = this.partie.mode;
    const centre = new Vector3(m.x + this.partie.secousse.valeur, y, 0);
    this.debris.casse({
      centre,
      taille: new Vector3(m.largeur, hauteur, profondeur),
      couleur: this.ambiance.couleurTon(etage.ton),
      graine: etage.graine,
      cube,
      cote: m.cote,
      elan: this.partie.bloc.vx * 0.35,
    });
    centre.x -= (m.cote * m.largeur) / 2;
    const nombre = 24 + Math.round(m.largeur * 22);
    this.particules.gerbe(centre, new Vector3(0.04, 0.4, profondeur / 2), BRAISE, nombre, 6);
  }

  private rate(bloc: Bloc): void {
    this.lot.retire(this.bloc);
    this.bloc = -1;
    const { hauteur, profondeur, cube } = this.partie.mode;
    const cote = Math.sign(bloc.x) || 1;
    this.debris.bascule(
      {
        centre: new Vector3(bloc.x, bloc.y, 0),
        taille: new Vector3(bloc.largeur, hauteur, profondeur),
        couleur: this.couleurBloc,
        graine: bloc.graine,
        cube,
        cote,
        elan: 0,
      },
      bloc.angle,
      new Vector3(bloc.vx * 0.6 + cote, -13, 0.4),
    );
  }

  private placeTour(dt: number): void {
    const t = this.tassement.avance(dt);
    const debut = Math.max(0, this.etages.length - ETAGES_SOUPLES - 2);
    for (let i = debut; i < this.etages.length; i++) this.placeEtage(i, t);
  }

  private placeEtage(i: number, tassement: number): void {
    const e = this.etages[i];
    if (!e) return;
    const depuisSommet = this.etages.length - 1 - i;
    const souplesse = Math.max(0, 1 - depuisSommet / ETAGES_SOUPLES) ** 2;
    const ecrase = 1 + tassement * Math.exp(-depuisSommet * 1.1);
    const h = this.partie.mode.hauteur;
    const x = e.etage.x + this.partie.secousse.valeur * souplesse;
    this.echelle.set(1 + (1 - ecrase) * 0.35, ecrase, 1 + (1 - ecrase) * 0.35);
    this.p.set(x, (e.etage.rang + ecrase / 2) * h, 0);
    this.lot.place(e.numero, this.p, undefined, this.echelle);
  }

  private placeBloc(dt: number): void {
    const { bloc, pendule, attache } = this.partie;
    const u = this.ambiance.uniformes;
    this.p.set(bloc.x, bloc.y, 0);
    if (this.bloc >= 0) {
      this.lot.place(this.bloc, this.p, this.rotation.setFromAxisAngle(AXE_Z, bloc.angle));
    }
    u.uLampe.value.set(bloc.x, bloc.y - 0.4, 0.6);
    u.uLampeCouleur.value.copy(this.couleurBloc);
    const montee = bloc.y - (attache - pendule.y);
    const decale = this.partie.phase === 'arrivee' ? Math.max(0, montee) : 0;
    this.attache.set(0, attache + decale, 0);
    const longueur = 11;
    this.crochet.set(
      Math.sin(pendule.angle) * longueur,
      this.attache.y - Math.cos(pendule.angle) * longueur,
      0,
    );
    const courbure = -pendule.vitesseAngle * 0.42 - pendule.vent * 0.12;
    this.cable.avance(dt, this.attache, this.crochet, courbure);
    this.cable.tendElingues(this.p, bloc.angle, this.demi);
  }
}
