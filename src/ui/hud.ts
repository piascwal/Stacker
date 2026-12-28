import type { TypeBonus } from '../jeu/bonus';
import { NOMS_BONUS } from '../jeu/bonus';
import type { Partie } from '../jeu/partie';
import { indiceZone, ZONES } from '../jeu/zones';
import { cree, creeIcone, nombre, relance, trouve } from './dom';

const SERIE_VISIBLE = 10;
const TEMPS_CRITIQUE = 10;

/** Affichage pendant la partie. Ne touche au DOM que lorsqu'une valeur change. */
export class Hud {
  private readonly etages = trouve('etages');
  private readonly habitants = trouve('habitants');
  private readonly temps = trouve('temps');
  private readonly vent = trouve('vent');
  private readonly effets = trouve('effets');
  private readonly serie = trouve('serie');
  private readonly plein = trouve('alt-plein');
  private readonly marque = trouve('alt-record');
  private readonly flottants = trouve('flottants');
  private readonly annonce = trouve('annonce');
  private readonly cartel = trouve('etiquette');
  private bonusAffiche: TypeBonus | null = null;
  private affichee = -1;
  private cleEffets = '';
  private cleTemps = '';
  private record = 0;

  commence(partie: Partie, record: number): void {
    this.record = record;
    this.affichee = -1;
    this.cleEffets = '-';
    this.cleTemps = '-';
    this.flottants.replaceChildren();
    this.annonce.className = '';
    this.vent.hidden = partie.mode.rafales === 0;
    this.temps.hidden = partie.mode.duree === 0;
    this.afficheSerie(0);
    this.avance(partie);
  }

  avance(partie: Partie): void {
    if (partie.etagesPoses !== this.affichee) this.afficheScore(partie);
    this.afficheTemps(partie);
    this.afficheEffets(partie);
    const ventActif = partie.mode.rafales > 0 || partie.pendule.ventFixe !== 0;
    this.vent.hidden = !ventActif;
    if (ventActif) this.vent.style.setProperty('--vent', partie.pendule.vent.toFixed(2));
  }

  afficheSerie(serie: number): void {
    const n = Math.min(serie, SERIE_VISIBLE);
    while (this.serie.childElementCount > n) this.serie.lastElementChild?.remove();
    while (this.serie.childElementCount < n) this.serie.append(cree('i'));
    this.serie.classList.toggle('pleine', serie >= SERIE_VISIBLE);
  }

  /** Texte qui s'envole depuis un point de l'écran. */
  flotte(texte: string, ou: { x: number; y: number }, classe: string): void {
    for (const ancien of this.flottants.querySelectorAll(`.${classe}`)) ancien.remove();
    const e = cree('span', classe, texte);
    e.style.left = `${ou.x}px`;
    e.style.top = `${ou.y}px`;
    e.addEventListener('animationend', () => e.remove());
    this.flottants.append(e);
  }

  /** Accroche le nom du bonus au bloc qui le porte. */
  etiquette(bonus: TypeBonus | null, ou: { x: number; y: number }): void {
    if (bonus !== this.bonusAffiche) {
      this.bonusAffiche = bonus;
      this.cartel.hidden = bonus === null;
      if (bonus) this.cartel.replaceChildren(creeIcone(bonus), NOMS_BONUS[bonus]);
    }
    if (bonus) this.cartel.style.transform = `translate(${ou.x}px, ${ou.y}px) translate(-50%, 0)`;
  }

  /** Grand titre au milieu de l'écran : palier ou nouvelle zone. */
  annonceTitre(titre: string, sousTitre: string, rang: number): void {
    this.annonce.replaceChildren(cree('b', '', titre), cree('span', '', sousTitre));
    this.annonce.dataset['rang'] = String(rang);
    relance(this.annonce, 'visible');
  }

  private afficheScore({ etagesPoses, habitants }: Partie): void {
    this.affichee = etagesPoses;
    this.etages.textContent = String(etagesPoses);
    this.habitants.textContent = nombre(habitants);
    relance(this.etages, 'saute');
    relance(this.habitants, 'saute');
    const zone = indiceZone(etagesPoses);
    const debut = ZONES[zone]?.debut ?? 0;
    const fin = ZONES[zone + 1]?.debut ?? Math.max(this.record, etagesPoses, debut + 50);
    const part = (v: number): number => (v - debut) / (fin - debut);
    this.plein.style.transform = `scaleY(${Math.min(1, part(etagesPoses))})`;
    const marque = part(this.record);
    this.marque.hidden = marque <= 0 || marque > 1 || etagesPoses >= this.record;
    this.marque.style.bottom = `${marque * 100}%`;
    trouve('alt-zone').textContent = ZONES[zone]?.nom ?? '';
    trouve('alt-suivant').textContent = String(fin);
  }

  private afficheTemps(partie: Partie): void {
    if (partie.mode.duree === 0) return;
    const cle = partie.tempsRestant.toFixed(1);
    if (cle === this.cleTemps) return;
    this.cleTemps = cle;
    this.temps.textContent = cle.replace('.', ',');
    this.temps.classList.toggle('critique', partie.tempsRestant < TEMPS_CRITIQUE);
  }

  private afficheEffets({ effets }: Partie): void {
    const actifs: [TypeBonus, number][] = [];
    if (effets.ralenti > 0) actifs.push(['ralenti', effets.ralenti]);
    if (effets.elargi) actifs.push(['elargi', 0]);
    if (effets.aimant) actifs.push(['aimant', 0]);
    if (effets.bouclier) actifs.push(['bouclier', 0]);
    const cle = actifs.join();
    if (cle === this.cleEffets) return;
    this.cleEffets = cle;
    this.effets.replaceChildren(
      ...actifs.map(([type, reste]) => {
        const e = cree('span', '', creeIcone(type), NOMS_BONUS[type]);
        if (reste) e.append(cree('b', '', String(reste)));
        return e;
      }),
    );
  }
}
