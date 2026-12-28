import { NOMS_BONUS, TYPES_BONUS } from '../jeu/bonus';
import { COMMANDES } from '../jeu/commandes';
import type { Reglages } from '../jeu/reglages';
import { reglagesParDefaut } from '../jeu/reglages';
import { choix, glissiere, interrupteur } from './champs';
import { cree, creeIcone, trouve } from './dom';
import { basculePleinEcran, pleinEcranPossible } from './plein-ecran';

type Onglet = 'Jeu' | 'Son' | 'Commandes' | 'Labo';
const ONGLETS: readonly Onglet[] = ['Jeu', 'Son', 'Commandes', 'Labo'];
const POURCENT = { min: 0, max: 100, unite: ' %' };

/** Réglages, en quatre onglets. Le Labo reprend tous les réglages de l'ancien panneau Debug. */
export class PanneauReglages {
  private readonly corps = trouve('reglages').querySelector('.corps');
  private readonly onglets = trouve('reglages').querySelector('.onglets');
  private courant: Onglet = 'Jeu';

  constructor(
    private readonly r: Reglages,
    private readonly surChangement: () => void,
  ) {}

  affiche(): void {
    this.onglets?.replaceChildren(
      ...ONGLETS.map((nom) => {
        const b = cree('button', '', nom);
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(nom === this.courant));
        b.addEventListener('click', () => {
          this.courant = nom;
          this.affiche();
        });
        return b;
      }),
    );
    const champs: Record<Onglet, () => HTMLElement[]> = {
      Jeu: () => this.jeu(),
      Son: () => this.son(),
      Commandes: () => this.commandes(),
      Labo: () => this.labo(),
    };
    this.corps?.replaceChildren(...champs[this.courant]());
  }

  private regle<C extends keyof Reglages>(cle: C): (valeur: Reglages[C]) => void {
    return (valeur) => {
      this.r[cle] = valeur;
      this.surChangement();
    };
  }

  private jeu(): HTMLElement[] {
    const { r } = this;
    const champs = [
      interrupteur('Guide de visée', r.guide, this.regle('guide')),
      interrupteur('Vibrations', r.vibrations, this.regle('vibrations')),
      interrupteur("Secousses d'écran", r.secousses, this.regle('secousses')),
      choix(
        'Image',
        r.qualite,
        { auto: 'Auto', haute: 'Haute', legere: 'Légère' },
        this.regle('qualite'),
      ),
    ];
    if (pleinEcranPossible()) {
      const b = cree('button', 'etage', creeIcone('pleinEcran'), 'Plein écran');
      b.addEventListener('click', basculePleinEcran);
      champs.push(b);
    }
    return champs;
  }

  private son(): HTMLElement[] {
    const { r } = this;
    return [
      interrupteur('Son', r.son, this.regle('son')),
      glissiere('Musique', r.musique, POURCENT, this.regle('musique')),
      glissiere('Effets', r.effets, POURCENT, this.regle('effets')),
    ];
  }

  private commandes(): HTMLElement[] {
    return COMMANDES.map((c) =>
      cree(
        'div',
        'champ commande',
        cree('span', '', c.nom),
        cree('kbd', '', c.affichage),
        cree('em', '', c.geste),
      ),
    );
  }

  private labo(): HTMLElement[] {
    const { r } = this;
    const remise = cree('button', 'etage', creeIcone('rejouer'), 'Valeurs par défaut');
    remise.addEventListener('click', () => {
      const { tolerance, inertie, frequenceBonus, cumulBonus, toujoursParfait, bonus } =
        reglagesParDefaut();
      const defauts = { tolerance, inertie, frequenceBonus, cumulBonus, toujoursParfait, bonus };
      Object.assign(r, defauts);
      this.surChangement();
      this.affiche();
    });
    return [
      glissiere(
        'Marge du Parfait',
        r.tolerance,
        { min: 1, max: 40, unite: '' },
        this.regle('tolerance'),
      ),
      glissiere('Élan du balancier', r.inertie, POURCENT, this.regle('inertie')),
      glissiere('Fréquence des bonus', r.frequenceBonus, POURCENT, this.regle('frequenceBonus')),
      ...TYPES_BONUS.map((type) =>
        interrupteur(NOMS_BONUS[type], r.bonus[type], (v) => {
          r.bonus[type] = v;
          this.surChangement();
        }),
      ),
      interrupteur('Bonus cumulables', r.cumulBonus, this.regle('cumulBonus')),
      interrupteur('Toujours parfait', r.toujoursParfait, this.regle('toujoursParfait')),
      remise,
    ];
  }
}
