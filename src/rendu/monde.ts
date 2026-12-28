import { Scene, Vector3, WebGLRenderer } from 'three';
import type { Partie } from '../jeu/partie';
import type { Qualite } from '../jeu/reglages';
import { Ambiance } from './ambiance';
import { CameraJeu } from './camera';
import { Debris } from './debris';
import { Decor } from './decor';
import { LotEtages } from './lot-etages';
import { Particules, Pluie } from './particules';
import { PostTraitement } from './post-traitement';
import { VuePartie } from './vue-partie';

const DENSITES = [2, 1.5, 1.1, 0.8] as const;
const IMAGE_LENTE = 1 / 45;
const DELAI_MESURE = 2.5;

/** La scène 3D complète. `avance` la fait vivre, `dessine` l'affiche. */
export class Monde {
  readonly ambiance = new Ambiance();
  readonly camera = new CameraJeu();
  readonly post: PostTraitement;
  readonly vue: VuePartie;
  readonly particules = new Particules();
  private readonly rendu: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly decor = new Decor(this.ambiance);
  private readonly pluie = new Pluie();
  private readonly debris: Debris;
  private readonly point = new Vector3();
  private palier = 0;
  private qualite: Qualite = 'auto';
  private mesure = { temps: 0, images: 0 };
  private prochainEclair = 4;

  constructor(
    canvas: HTMLCanvasElement,
    private partie: Partie,
  ) {
    this.rendu = new WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    const lot = new LotEtages(this.ambiance);
    this.debris = new Debris(lot);
    this.vue = new VuePartie(this.ambiance, lot, this.debris, this.particules, partie);
    this.scene.add(
      this.decor.groupe,
      lot.maillage,
      this.vue.cable.groupe,
      this.particules.points,
      this.pluie.lignes,
    );
    this.post = new PostTraitement(this.rendu, this.scene, this.camera.camera, 4);
    this.redimensionne();
  }

  /** Appelé quand un éclair tombe, pour que le son suive. */
  surEclair: () => void = () => undefined;

  commence(partie: Partie): void {
    this.partie = partie;
    this.vue.commence(partie);
    this.post.eteint(false);
  }

  regleQualite(qualite: Qualite): void {
    if (qualite === this.qualite) return;
    this.qualite = qualite;
    this.palier = qualite === 'legere' ? 2 : 0;
    this.redimensionne();
  }

  redimensionne(): void {
    const [l, h] = [window.innerWidth, window.innerHeight];
    const densite = Math.min(window.devicePixelRatio, DENSITES[this.palier] ?? 1);
    this.rendu.setPixelRatio(densite);
    this.rendu.setSize(l, h, false);
    this.post.redimensionne(l, h, densite);
    this.camera.redimensionne(l, h);
    this.particules.redimensionne((h * densite) / 1.0);
  }

  avance(dt: number): void {
    const { partie } = this;
    const tempete = partie.mode.id === 'tempete';
    this.ambiance.couvertVise = tempete ? 1 : 0;
    if (tempete) this.avanceOrage(dt);
    this.ambiance.avance(dt, partie.etagesPoses);
    this.vue.avance(dt);
    this.debris.avance(dt);
    this.camera.avance(dt, partie.sommet);
    const { regard } = this.camera;
    const brume = this.camera.plan === 'fin' ? -26 : regard.y - 27;
    const u = this.ambiance.uniformes;
    u.uBrumeY.value += (brume - u.uBrumeY.value) * Math.min(1, dt * 2);
    u.uDensite.value = this.camera.plan === 'fin' ? 0.007 : 0.012;
    this.decor.avance(dt, this.vue.sol, partie.sommet, this.camera.camera.position);
    this.particules.avance(dt, regard, u.uAccentA.value);
    this.pluie.avance(dt, tempete, partie.pendule.vent, regard);
  }

  dessine(dt: number): void {
    this.post.dessine(dt);
    if (this.qualite === 'auto') this.surveille(dt);
  }

  /** Position à l'écran (en pixels) du sommet de la tour. */
  sommetEcran(): { x: number; y: number } {
    return this.versEcran(this.vue.sommetVersEcran(this.point));
  }

  /** Position à l'écran (en pixels) du dessous du bloc suspendu. */
  blocEcran(): { x: number; y: number } {
    const { bloc, mode } = this.partie;
    return this.versEcran(this.point.set(bloc.x, bloc.y - mode.hauteur, mode.profondeur / 2));
  }

  private versEcran(point: Vector3): { x: number; y: number } {
    const p = point.project(this.camera.camera);
    return { x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight };
  }

  private avanceOrage(dt: number): void {
    this.prochainEclair -= dt;
    if (this.prochainEclair > 0) return;
    this.prochainEclair = 3.5 + Math.random() * 7;
    this.ambiance.uniformes.uEclair.value = 1;
    this.surEclair();
  }

  /** Baisse la finesse d'un cran si l'appareil n'arrive pas à suivre. */
  private surveille(dt: number): void {
    this.mesure.temps += dt;
    this.mesure.images++;
    if (this.mesure.temps < DELAI_MESURE) return;
    const moyenne = this.mesure.temps / this.mesure.images;
    this.mesure = { temps: 0, images: 0 };
    if (moyenne < IMAGE_LENTE || this.palier >= DENSITES.length - 1) return;
    this.palier++;
    this.redimensionne();
  }
}
