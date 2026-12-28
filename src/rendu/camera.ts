import { PerspectiveCamera, Vector3 } from 'three';
import { amorti, Ressort } from '../moteur/maths';

const LACET = 0.42;
const LARGEUR_VUE = 11.6;
const HAUTEUR_VUE = 15.5;

export type Plan = 'menu' | 'jeu' | 'fin';

/** Caméra de cinéma : suit la tour, encaisse les chocs et recule pour le plan final. */
export class CameraJeu {
  readonly camera = new PerspectiveCamera(50, 1, 0.5, 600);
  readonly regard = new Vector3(0, 3, 0);
  plan: Plan = 'menu';
  secoussesPermises = true;
  private distance = 24;
  private lacet = LACET;
  private tangage = 0.2;
  private temps = 0;
  private tremblement = 0;
  private readonly choc = new Ressort(120, 11);
  private readonly zoom = new Ressort(60, 9);
  private largeur = 1;
  private hauteur = 1;
  private decalageX = 0;
  private decalageY = 0;
  private lacetFin = 0;
  private tempsFin = 0;

  redimensionne(largeur: number, hauteur: number): void {
    this.largeur = largeur;
    this.hauteur = hauteur;
    const ratio = largeur / hauteur;
    this.camera.aspect = ratio;
    this.camera.fov = ratio < 0.8 ? 50 : 40;
    this.camera.updateProjectionMatrix();
  }

  impact(force: number): void {
    if (!this.secoussesPermises) return;
    this.choc.vitesse -= force * 3.2;
    this.tremblement = Math.min(1, this.tremblement + force * 0.35);
  }

  coupDeZoom(force: number): void {
    if (this.secoussesPermises) this.zoom.vitesse -= force;
  }

  avance(dt: number, sommet: number): void {
    this.temps += dt;
    this.tremblement = amorti(this.tremblement, 0, 6, dt);
    const fin = this.plan === 'fin';
    const menu = this.plan === 'menu';
    this.tempsFin = fin ? this.tempsFin + dt : 0;
    const balade = Math.sin(this.tempsFin * 0.14) * 0.45;
    this.lacetFin = amorti(this.lacetFin, balade, 3, dt);
    const lacetVise =
      LACET + this.lacetFin + Math.sin(this.temps * (menu ? 0.16 : 0.11)) * (menu ? 0.28 : 0.05);
    this.lacet = amorti(this.lacet, lacetVise, 2, dt);
    this.tangage = amorti(this.tangage, fin ? 0.1 : menu ? 0.13 : 0.2, 2, dt);
    this.distance = amorti(this.distance, this.distanceVisee(sommet), fin ? 1.5 : 3, dt);
    const hauteurRegard = fin ? Math.max(sommet * 0.52, 4) : sommet + 1.9;
    this.regard.y = amorti(this.regard.y, hauteurRegard, fin ? 1.5 : 4.5, dt);
    this.cadre(dt);
    this.pose(dt);
  }

  private distanceVisee(sommet: number): number {
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const largeur = LARGEUR_VUE / (2 * tan * this.camera.aspect);
    const base = Math.max(largeur, HAUTEUR_VUE / (2 * tan));
    if (this.plan === 'jeu') return base;
    if (this.plan === 'menu') return base * 1.12;
    return Math.min(Math.max(base * 1.25, (sommet * 0.62 + 6) / tan), 150);
  }

  /** Décale l'image pour laisser la place aux menus, sans déformer la perspective. */
  private cadre(dt: number): void {
    const paysage = this.largeur > this.hauteur;
    const enJeu = this.plan === 'jeu';
    const viseX = !enJeu && paysage ? -0.2 : 0;
    const viseY = enJeu || paysage ? 0 : this.plan === 'menu' ? 0.02 : 0.13;
    this.decalageX = amorti(this.decalageX, viseX, 3, dt);
    this.decalageY = amorti(this.decalageY, viseY, 3, dt);
    const [l, h] = [this.largeur, this.hauteur];
    this.camera.setViewOffset(l, h, this.decalageX * l, this.decalageY * h, l, h);
  }

  private pose(dt: number): void {
    const choc = this.choc.avance(dt);
    const d = this.distance * (1 + this.zoom.avance(dt) * 0.02);
    const t = this.tremblement * 0.12;
    const [cx, cy] = [Math.sin(this.temps * 61) * t, Math.sin(this.temps * 73 + 2) * t];
    const horizontal = Math.cos(this.tangage) * d;
    this.camera.position.set(
      this.regard.x + Math.sin(this.lacet) * horizontal + cx,
      this.regard.y + Math.sin(this.tangage) * d + choc * 0.35 + cy,
      Math.cos(this.lacet) * horizontal,
    );
    this.camera.lookAt(this.regard.x + cx * 0.5, this.regard.y + choc * 0.35, 0);
    this.camera.updateMatrixWorld();
  }
}
