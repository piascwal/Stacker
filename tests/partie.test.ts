import { describe, expect, it } from 'vitest';
import type { Evenement } from '../src/jeu/evenements';
import { MODES, modeParId } from '../src/jeu/modes';
import { Partie } from '../src/jeu/partie';
import { Pilote } from '../src/jeu/pilote';
import { reglagesParDefaut, reglesDepuis } from '../src/jeu/reglages';
import { aleaFixe } from '../src/moteur/alea';

const DT = 1 / 120;

function lance(id: string, options = {}, graine = 7) {
  const journal: Evenement[] = [];
  const regles = reglesDepuis({ ...reglagesParDefaut(), frequenceBonus: 0, ...options });
  const partie = new Partie(modeParId(id), regles, aleaFixe(graine), (e) => journal.push(e));
  const passe = (secondes: number): void => {
    for (let t = 0; t < secondes; t += DT) partie.avance(DT);
  };
  /** Attend que le point de chute tombe dans l'intervalle demandé, puis lâche. */
  const lacheVers = (min: number, max: number): void => {
    for (let i = 0; i < 120 * 60; i++) {
      partie.avance(DT);
      const ecart = partie.pointDeChute() - partie.support.x;
      if (partie.phase === 'balance' && ecart >= min && ecart <= max) break;
    }
    expect(partie.lache()).toBe(true);
    passe(0.6);
  };
  return { partie, journal, passe, lacheVers };
}

describe('Partie', () => {
  it('récompense un bloc bien aligné sans rien casser', () => {
    const { partie, lacheVers } = lance('classique');
    lacheVers(-0.05, 0.05);
    lacheVers(-0.05, 0.05);
    expect(partie.serie).toBe(2);
    expect(partie.etagesPoses).toBe(2);
    expect(partie.habitants).toBe(41);
    expect(partie.support.largeur).toBe(partie.mode.largeur);
  });

  it('casse ce qui dépasse et remet la série à zéro', () => {
    const { partie, journal, lacheVers } = lance('classique');
    lacheVers(0.8, 1.2);
    expect(partie.serie).toBe(0);
    expect(partie.support.largeur).toBeLessThan(partie.mode.largeur - 0.6);
    expect(partie.support.casseDroite).toBe(true);
    expect(journal.some((e) => e.type === 'pose' && e.morceaux.length === 1)).toBe(true);
  });

  it('loge moins de monde dans un étage cassé', () => {
    const { partie, lacheVers } = lance('classique');
    lacheVers(2.2, 2.6);
    expect(partie.habitants).toBeGreaterThan(8);
    expect(partie.habitants).toBeLessThan(14);
  });

  it('regagne de la largeur après trois Parfaits, sans la reperdre à la pose', () => {
    const { partie, lacheVers } = lance('classique');
    lacheVers(1.4, 1.6);
    const avant = partie.support.largeur;
    for (let i = 0; i < 4; i++) lacheVers(-0.05, 0.05);
    expect(partie.support.largeur).toBeCloseTo(avant + 0.55);
  });

  it('refuse de lâcher un bloc pas encore arrivé', () => {
    expect(lance('classique').partie.lache()).toBe(false);
  });

  it('termine le Chrono à la fin du temps', () => {
    const { partie, journal, passe } = lance('chrono');
    passe(61);
    expect(partie.phase).toBe('finie');
    expect(journal.filter((e) => e.type === 'fin')).toHaveLength(1);
  });

  it('garde des largeurs entières de cubes', () => {
    const { partie, lacheVers } = lance('cubes');
    lacheVers(0.7, 1.2);
    const colonnes = partie.support.largeur / partie.mode.cube;
    expect(colonnes).toBeCloseTo(Math.round(colonnes));
    expect(colonnes).toBeLessThan(7);
  });

  it('fait repousser une colonne après trois Parfaits en Cubes', () => {
    const { partie, journal, lacheVers } = lance('cubes');
    lacheVers(0.7, 1.2);
    const avant = partie.support.largeur;
    for (let i = 0; i < 4; i++) lacheVers(-0.03, 0.03);
    expect(journal.some((e) => e.type === 'repousse')).toBe(true);
    expect(partie.support.largeur).toBeCloseTo(avant + partie.mode.cube);
  });

  it('sauve un bloc raté avec le bouclier, une seule fois', () => {
    const { partie, passe } = lance('classique');
    passe(0.5);
    partie.effets.bouclier = true;
    partie.bloc.x = 50;
    partie.lache();
    partie.bloc.x = 50;
    passe(0.6);
    expect(partie.phase).not.toBe('finie');
    expect(partie.effets.bouclier).toBe(false);
  });

  it.each(MODES.map((m) => m.id))('reste jouable longtemps en mode %s', (id) => {
    const { partie } = lance(id, { frequenceBonus: 30 }, 3);
    const pilote = new Pilote(aleaFixe(5));
    for (let t = 0; t < 60; t += DT) {
      partie.avance(DT);
      pilote.avance(partie, DT);
      expect(Math.abs(partie.pendule.x)).toBeLessThan(6);
    }
    expect(partie.etagesPoses).toBeGreaterThan(9);
  });
});
