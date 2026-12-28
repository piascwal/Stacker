import type { NomIcone } from './icones';
import { icone } from './icones';

/** Récupère un élément de `index.html` ; son absence est une erreur de programmation. */
export function trouve<T extends HTMLElement = HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Élément #${id} absent de index.html`);
  return e as T;
}

export function cree<K extends keyof HTMLElementTagNameMap>(
  balise: K,
  classe = '',
  ...enfants: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  e.append(...enfants);
  return e;
}

export function creeIcone(nom: NomIcone, classe = 'icone'): HTMLSpanElement {
  const e = cree('span', classe);
  e.innerHTML = icone(nom);
  return e;
}

const FORMAT = new Intl.NumberFormat('fr-FR');
export const nombre = (n: number): string => FORMAT.format(n);

/** Dessine les icônes annoncées par `data-icone` dans la page. */
export function poseIcones(): void {
  for (const e of document.querySelectorAll<HTMLElement>('[data-icone]')) {
    e.prepend(creeIcone(e.dataset['icone'] as NomIcone));
  }
}

/** Rejoue une animation CSS portée par une classe. */
export function relance(e: HTMLElement, classe: string): void {
  e.classList.remove(classe);
  void e.offsetWidth;
  e.classList.add(classe);
}
