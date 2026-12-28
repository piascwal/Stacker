import { SUCCES } from '../jeu/succes';
import { cree, creeIcone, trouve } from './dom';

export function afficheSucces(obtenus: readonly string[]): void {
  const corps = trouve('succes').querySelector('.corps');
  corps?.replaceChildren(
    ...SUCCES.map((s) => {
      const obtenu = obtenus.includes(s.id);
      return cree(
        'div',
        obtenu ? 'succes obtenu' : 'succes',
        creeIcone(obtenu ? s.icone : 'verrou'),
        cree('b', '', s.nom),
        cree('small', '', s.but),
      );
    }),
  );
}
