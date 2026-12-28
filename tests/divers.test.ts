import { describe, expect, it } from 'vitest';
import { indiceZone, progressionZones } from '../src/jeu/zones';
import { chargeSauvegarde } from '../src/jeu/sauvegarde';
import { estPlusRecente } from '../src/moteur/version';

const memoire = (contenu: Record<string, string>) => (cle: string) => contenu[cle] ?? null;

describe('sauvegarde', () => {
  it('reprend le record et les succès de la première version', () => {
    const s = chargeSauvegarde(
      memoire({
        neonStackerBest: '42',
        neonStackerStats: '{"bestCombo":9,"unlocked":["first","m10"]}',
        neonStackerMuted: '1',
      }),
    );
    expect(s.stats.records.classique).toBe(42);
    expect(s.stats.meilleureSerie).toBe(9);
    expect(s.stats.succes).toEqual(['first', 'm10']);
    expect(s.reglages.son).toBe(false);
  });

  it('assouplit la marge par défaut de la 2.0, mais garde un choix du joueur', () => {
    const lue = (contenu: string): number =>
      chargeSauvegarde(memoire({ neonAscension2: contenu })).reglages.tolerance;
    expect(lue('{"reglages":{"tolerance":5}}')).toBe(7);
    expect(lue('{"reglages":{"tolerance":12}}')).toBe(12);
    expect(lue('{"format":1,"reglages":{"tolerance":5}}')).toBe(5);
  });

  it('ignore les valeurs abîmées', () => {
    const s = chargeSauvegarde(
      memoire({ neonAscension2: '{"reglages":{"musique":"fort","tolerance":9},"stats":3}' }),
    );
    expect(s.reglages.musique).toBe(60);
    expect(s.reglages.tolerance).toBe(9);
    expect(s.stats.records.classique).toBe(0);
  });
});

describe('versions', () => {
  it('compare les numéros un par un', () => {
    expect(estPlusRecente('2.10.0', '2.9.9')).toBe(true);
    expect(estPlusRecente('2.0.0', '2.0.0')).toBe(false);
    expect(estPlusRecente('1.9.0', '2.0.0')).toBe(false);
  });
});

describe('zones', () => {
  it('progresse avec l’altitude', () => {
    expect(indiceZone(9)).toBe(0);
    expect(indiceZone(10)).toBe(1);
    expect(progressionZones(35)).toBeCloseTo(2.5);
    expect(progressionZones(500)).toBe(4);
  });
});
