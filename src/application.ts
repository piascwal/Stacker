import { Boucle } from './moteur/boucle';
import type { Action } from './jeu/commandes';
import { actionDeTouche } from './jeu/commandes';
import type { Evenement } from './jeu/evenements';
import type { Mode } from './jeu/modes';
import { modeParId } from './jeu/modes';
import { Partie } from './jeu/partie';
import { Pilote } from './jeu/pilote';
import { reglagesParDefaut, reglesDepuis } from './jeu/reglages';
import type { Sauvegarde } from './jeu/sauvegarde';
import { chargeSauvegarde, enregistre } from './jeu/sauvegarde';
import { Son } from './jeu/son';
import type { Succes } from './jeu/succes';
import { debloque } from './jeu/succes';
import { Monde } from './rendu/monde';
import { MiseEnScene } from './mise-en-scene';
import { Accueil } from './ui/accueil';
import { relance, trouve } from './ui/dom';
import { afficheFin } from './ui/fin';
import { PanneauReglages } from './ui/panneau-reglages';
import { afficheSucces } from './ui/panneau-succes';
import { basculePleinEcran } from './ui/plein-ecran';

type Ecran = 'accueil' | 'jeu' | 'pause' | 'fin';

const ETAGES_DEMO = 34;
const DELAI_FIN = 1.15;

/** Chef d'orchestre : écrans, parties, sauvegarde et commandes. */
export class Application {
  private readonly sauvegarde: Sauvegarde = chargeSauvegarde();
  private readonly son = new Son(this.sauvegarde.reglages);
  private readonly pilote = new Pilote(Math.random);
  private readonly accueil = new Accueil((m) => this.choisitMode(m));
  private readonly reglages = new PanneauReglages(this.sauvegarde.reglages, () => {
    this.appliqueReglages();
    enregistre(this.sauvegarde);
  });
  private partie: Partie;
  private readonly monde: Monde;
  private readonly scene: MiseEnScene;
  private ecran: Ecran = 'accueil';
  private attenteFin = 0;
  private succesPartie: Succes[] = [];
  readonly boucle = new Boucle(
    (dt) => this.simule(dt),
    (dt) => this.dessine(dt),
  );

  constructor() {
    this.partie = this.creePartie(true);
    this.monde = new Monde(trouve<HTMLCanvasElement>('scene'), this.partie);
    this.scene = new MiseEnScene(this.monde, this.son, this.sauvegarde.reglages);
    this.monde.surEclair = () => {
      if (this.ecran !== 'pause') this.son.joue((b) => b.tonnerre());
    };
    this.appliqueReglages();
    this.brancheBoutons();
    this.brancheEntrees();
    this.vaA('accueil');
  }

  private get mode(): Mode {
    return modeParId(this.sauvegarde.mode);
  }

  private creePartie(demo: boolean): Partie {
    const r = demo ? reglagesParDefaut() : this.sauvegarde.reglages;
    const partie: Partie = new Partie(this.mode, reglesDepuis(r), Math.random, (e) => {
      if (demo) this.scene.recoitDemo(e);
      else this.recoit(e, partie);
    });
    return partie;
  }

  private vaA(ecran: Ecran): void {
    this.ecran = ecran;
    document.body.dataset['ecran'] = ecran;
    if (ecran === 'accueil')
      this.accueil.affiche(this.sauvegarde.mode, this.sauvegarde.stats.meilleurs);
    if (ecran === 'jeu') this.monde.camera.plan = 'jeu';
  }

  private demarreDemo(): void {
    relance(trouve('voile'), 'passe');
    this.partie = this.creePartie(true);
    this.monde.commence(this.partie);
    this.monde.camera.plan = 'menu';
    this.son.intensite(0.05);
  }

  private choisitMode(mode: Mode): void {
    if (mode.id === this.sauvegarde.mode) return;
    this.sauvegarde.mode = mode.id;
    enregistre(this.sauvegarde);
    this.demarreDemo();
    this.vaA('accueil');
  }

  private joue(): void {
    relance(trouve('voile'), 'passe');
    this.partie = this.creePartie(false);
    this.succesPartie = [];
    this.attenteFin = 0;
    this.monde.commence(this.partie);
    this.scene.commence(this.partie, this.sauvegarde.stats.meilleurs[this.mode.id].etages);
    this.vaA('jeu');
  }

  private rentre(): void {
    this.demarreDemo();
    this.vaA('accueil');
  }

  private pause(): void {
    if (this.ecran === 'jeu' && this.attenteFin === 0) this.vaA('pause');
  }

  private recoit(e: Evenement, partie: Partie): void {
    this.scene.recoit(e);
    const { stats } = this.sauvegarde;
    if (e.type === 'bonus') stats.bonusUtilises++;
    if (e.type === 'fin') this.attenteFin = DELAI_FIN;
    if (e.type !== 'pose' || this.sauvegarde.reglages.toujoursParfait) return;
    stats.meilleureSerie = Math.max(stats.meilleureSerie, partie.serie);
    const nouveaux = debloque({
      mode: partie.mode.id,
      etages: partie.etagesPoses,
      habitants: partie.habitants,
      stats,
    });
    this.succesPartie.push(...nouveaux);
  }

  private termine(): void {
    const { stats, reglages } = this.sauvegarde;
    const { partie } = this;
    const id = partie.mode.id;
    const ancien = { ...stats.meilleurs[id] };
    const compte = !reglages.toujoursParfait;
    if (compte) {
      stats.meilleurs[id] = {
        etages: Math.max(ancien.etages, partie.etagesPoses),
        habitants: Math.max(ancien.habitants, partie.habitants),
      };
    }
    stats.parties++;
    enregistre(this.sauvegarde);
    this.scene.termine();
    afficheFin({ partie, ancien, compte, succes: this.succesPartie });
    this.vaA('fin');
  }

  private simule(dt: number): void {
    if (this.ecran === 'pause') return;
    this.partie.avance(dt * this.scene.allure);
    if (this.ecran !== 'accueil') return;
    this.pilote.avance(this.partie, dt);
    if (this.partie.etagesPoses >= ETAGES_DEMO || this.partie.phase === 'finie') this.demarreDemo();
  }

  private dessine(dt: number): void {
    const enPause = this.ecran === 'pause';
    this.scene.avance(enPause ? 0 : dt);
    if (this.ecran === 'jeu') this.scene.avanceHud();
    this.monde.dessine(dt);
    if (this.attenteFin <= 0 || enPause) return;
    this.attenteFin -= dt;
    if (this.attenteFin <= 0) {
      this.attenteFin = 0;
      this.termine();
    }
  }

  private appliqueReglages(): void {
    const r = this.sauvegarde.reglages;
    this.son.applique();
    this.monde.regleQualite(r.qualite);
    this.monde.camera.secoussesPermises =
      r.secousses && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private execute(action: Action): void {
    const r = this.sauvegarde.reglages;
    if (action === 'lacher') {
      if (this.ecran === 'jeu') this.partie.lache();
      else if (this.ecran === 'pause') this.vaA('jeu');
      else this.joue();
      return;
    }
    if (action === 'pause') {
      if (this.ecran === 'pause') this.vaA('jeu');
      else this.pause();
    } else if (action === 'pleinEcran') basculePleinEcran();
    else {
      if (action === 'son') r.son = !r.son;
      else r.guide = !r.guide;
      this.appliqueReglages();
      enregistre(this.sauvegarde);
    }
  }

  private brancheBoutons(): void {
    const clic = (selecteur: string, fait: (e: HTMLElement) => void): void => {
      for (const b of document.querySelectorAll<HTMLElement>(selecteur)) {
        b.addEventListener('click', () => {
          this.son.joue((s) => s.touche());
          fait(b);
        });
      }
    };
    clic('#jouer', () => this.joue());
    clic('[data-plein-ecran]', basculePleinEcran);
    clic('#reprendre', () => this.vaA('jeu'));
    clic('#bouton-pause', () => this.pause());
    clic('[data-action="recommencer"]', () => this.joue());
    clic('[data-action="accueil"]', () => this.rentre());
    clic('[data-ferme]', (b) => b.closest('dialog')?.close());
    clic('[data-ouvre]', (b) => {
      const id = b.dataset['ouvre'] ?? '';
      if (id === 'succes') afficheSucces(this.sauvegarde.stats.succes);
      else this.reglages.affiche();
      trouve<HTMLDialogElement>(id).showModal();
    });
  }

  private brancheEntrees(): void {
    const reveille = (): void => this.son.reveille();
    window.addEventListener('pointerdown', reveille);
    window.addEventListener('pointerup', reveille);
    window.addEventListener('resize', () => this.monde.redimensionne());
    trouve('hud').addEventListener('pointerdown', (e) => {
      if (e.target instanceof Element && e.target.closest('button')) return;
      this.execute('lacher');
    });
    window.addEventListener('keydown', (e) => {
      reveille();
      const action = actionDeTouche(e.code);
      if (!action || e.repeat || document.querySelector('dialog[open]')) return;
      if (e.target instanceof HTMLButtonElement && e.code === 'Enter') return;
      e.preventDefault();
      this.execute(action);
    });
    const quitte = (): void => {
      this.pause();
      this.son.endort();
    };
    window.addEventListener('blur', quitte);
    window.addEventListener('pagehide', quitte);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) quitte();
    });
    for (const nom of ['contextmenu', 'gesturestart', 'dblclick']) {
      document.addEventListener(nom, (e) => e.preventDefault());
    }
  }
}
