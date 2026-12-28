import { describe, expect, it } from 'vitest';
import { coupeCubes, coupeNette, recouvre } from '../src/jeu/decoupe';

const support = { x: 0, largeur: 4 };

describe('coupeNette', () => {
  it('garde la partie posée et fait tomber ce qui dépasse', () => {
    const { reste, morceaux } = coupeNette({ x: 1, largeur: 4 }, support);
    expect(reste).toEqual({ x: 0.5, largeur: 3 });
    expect(morceaux).toEqual([{ x: 2.5, largeur: 1, cote: 1 }]);
  });

  it('ne garde rien quand le bloc tombe à côté', () => {
    expect(coupeNette({ x: 5, largeur: 4 }, support).reste).toBeNull();
  });

  it('coupe des deux côtés un bloc plus large que son support', () => {
    const large = { x: 0, largeur: 6 };
    expect(coupeNette(large, support).morceaux.map((m) => m.cote)).toEqual([-1, 1]);
    expect(recouvre(large, support)).toBe(true);
  });
});

describe('coupeCubes', () => {
  it('garde un cube dont le centre est encore au-dessus du support', () => {
    const { reste, morceaux } = coupeCubes({ x: 0.4, largeur: 4 }, support, 1);
    expect(reste?.largeur).toBeCloseTo(4);
    expect(morceaux).toHaveLength(0);
  });

  it('fait tomber des cubes entiers, jamais une fraction', () => {
    const { reste, morceaux } = coupeCubes({ x: 1.7, largeur: 4 }, support, 1);
    expect(reste?.largeur).toBeCloseTo(2);
    expect(morceaux[0]?.largeur).toBeCloseTo(2);
  });

  it('ne garde rien quand aucun cube ne tient', () => {
    expect(coupeCubes({ x: 4, largeur: 4 }, support, 1).reste).toBeNull();
  });
});
