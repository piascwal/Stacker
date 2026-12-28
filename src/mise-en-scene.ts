import { Color } from 'three';
import type { Evenement, Pose } from './jeu/evenements';
import type { Partie } from './jeu/partie';
import type { Reglages } from './jeu/reglages';
import type { Son } from './jeu/son';
import { NOMS_BONUS } from './jeu/bonus';
import { indiceZone, ZONES } from './jeu/zones';
import type { Monde } from './rendu/monde';
import { Hud } from './ui/hud';
import { PanneauTransmission } from './ui/transmission';

const ALLURE_CHUTE = 0.32;
const PALIERS = { 1: 'Étages', 2: 'Palier', 3: 'Ascension', 4: 'Légendaire' } as const;
const VIBRATIONS = { 1: [20, 20], 2: [20, 30, 20], 3: [25, 40, 25, 40], 4: [30, 50, 30, 50, 30] };
const BLANC = new Color('#ffffff');

/** Donne du poids à chaque évènement : image, son, vibration et temps qui ralentit. */
export class MiseEnScene {
  /** Vitesse du temps : 1 en temps normal, proche de 0 pendant un arrêt sur impact. */
  allure = 1;
  private gel = 0;
  private partie: Partie | null = null;
  private readonly hud = new Hud();
  private readonly transmission: PanneauTransmission;

  constructor(
    private readonly monde: Monde,
    private readonly son: Son,
    private readonly reglages: Reglages,
  ) {
    this.transmission = new PanneauTransmission(() => son.joue((b) => b.lettre()));
  }

  commence(partie: Partie, record: number): void {
    this.partie = partie;
    this.gel = 0;
    this.allure = 1;
    this.transmission.cache();
    this.hud.commence(partie, record);
    this.son.intensite(0.2);
  }

  termine(): void {
    this.gel = 0;
    this.allure = 1;
    this.monde.camera.plan = 'fin';
    this.transmission.cache();
    this.son.intensite(0.08);
  }

  avance(dt: number): void {
    if (this.gel > 0) {
      this.gel -= dt;
      if (this.gel <= 0) this.allure = 1;
    }
    this.monde.avance(dt * Math.max(this.allure, ALLURE_CHUTE));
  }

  avanceHud(): void {
    if (!this.partie) return;
    this.hud.avance(this.partie);
    this.hud.etiquette(this.partie.bloc.bonus, this.monde.blocEcran());
    this.monde.vue.viseLoin(this.reglages.guide);
  }

  /** Derrière le menu : l'image seule, sans son ni affichage. */
  recoitDemo(e: Evenement): void {
    this.monde.vue.recoit(e);
    if (e.type === 'pose') this.monde.camera.impact(0.5);
  }

  recoit(e: Evenement): void {
    this.monde.vue.recoit(e);
    this.son.recoit(e);
    if (e.type === 'pose') this.pose(e);
    else if (e.type === 'rate') this.rate(e.fatal);
    else if (e.type === 'bonus') this.dit(NOMS_BONUS[e.bonus], 'or');
    else if (e.type === 'repousse') this.dit(this.partie?.mode.cube ? '+1 cube' : 'Agrandi', 'or');
    else if (e.type === 'transmission') this.transmission.affiche(e.transmission);
    else if (e.type === 'zone') this.zone(e.indice);
    else if (e.type === 'palier') this.palier(e.etages, e.rang);
  }

  private pose(e: Pose): void {
    const { camera, post } = this.monde;
    const { serie, etage } = e;
    this.hud.afficheSerie(serie);
    this.dit(`+${e.habitants}`, 'gens');
    if (etage.parfait) {
      camera.impact(0.45);
      camera.coupDeZoom(1.2 + Math.min(serie, 8) * 0.5);
      this.dit(serie > 1 ? `Parfait ×${serie}` : 'Parfait', 'parfait');
      this.vibre(serie > 1 ? [10, 20, 10] : 15);
      if (serie >= 3) this.monde.ambiance.uniformes.uPouls.value = 1;
    } else {
      const casse = e.morceaux.reduce((s, m) => s + m.largeur, 0);
      camera.impact(0.7 + Math.min(casse, 2) * 0.5);
      if (casse > 0.3) this.fige(0.05, 0.05);
      if (casse > 0.8) post.decroche(0.5);
      this.vibre(casse > 0.8 ? [30, 20, 15] : 12);
    }
    if (e.sauve) {
      this.dit('Sauvé', 'or');
      post.decroche(1);
      this.vibre([30, 40, 30]);
    }
    const hauteur = this.partie?.etagesPoses ?? 0;
    this.son.intensite(0.25 + Math.min(hauteur / 70, 0.4) + Math.min(serie, 8) * 0.045);
  }

  private rate(fatal: boolean): void {
    this.hud.afficheSerie(0);
    this.monde.post.decroche(1);
    this.monde.camera.impact(1.2);
    this.vibre(200);
    if (!fatal) {
      this.dit('−5 s', 'danger');
      return;
    }
    this.fige(1.1, ALLURE_CHUTE);
    this.monde.post.eteint(true);
  }

  private zone(indice: number): void {
    this.hud.annonceTitre(ZONES[indice]?.nom ?? '', `${ZONES[indice]?.debut ?? 0} étages`, 3);
    this.monde.post.flash(0.8);
    this.monde.vue.lanceOnde(1.2, BLANC);
  }

  private palier(etages: number, rang: 1 | 2 | 3 | 4): void {
    const zone = indiceZone(this.partie?.etagesPoses ?? 0);
    const vientDeChanger =
      (this.partie?.etagesPoses ?? 0) - (ZONES[zone]?.debut ?? 0) < 1 && zone > 0;
    if (!vientDeChanger) this.hud.annonceTitre(String(etages), PALIERS[rang], rang);
    this.monde.camera.coupDeZoom(rang * 2.4);
    this.monde.vue.lanceOnde(0.5 + rang * 0.2, rang > 1 ? BLANC : undefined);
    if (rang > 1) this.monde.post.flash(0.25 * rang);
    this.vibre(VIBRATIONS[rang]);
  }

  private dit(texte: string, classe: string): void {
    this.hud.flotte(texte, this.monde.sommetEcran(), classe);
  }

  private fige(duree: number, allure: number): void {
    this.gel = duree;
    this.allure = allure;
  }

  private vibre(motif: number | number[]): void {
    if (this.reglages.vibrations && 'vibrate' in navigator) navigator.vibrate(motif);
  }
}
