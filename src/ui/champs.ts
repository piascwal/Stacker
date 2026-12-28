import { cree } from './dom';

export function interrupteur(
  nom: string,
  valeur: boolean,
  change: (v: boolean) => void,
): HTMLElement {
  const entree = cree('input');
  entree.type = 'checkbox';
  entree.setAttribute('role', 'switch');
  entree.checked = valeur;
  entree.addEventListener('change', () => change(entree.checked));
  return cree('label', 'champ', cree('span', '', nom), entree);
}

export interface Bornes {
  readonly min: number;
  readonly max: number;
  readonly unite: string;
}

export function glissiere(
  nom: string,
  valeur: number,
  { min, max, unite }: Bornes,
  change: (v: number) => void,
): HTMLElement {
  const entree = cree('input');
  entree.type = 'range';
  entree.min = String(min);
  entree.max = String(max);
  entree.value = String(valeur);
  const lecture = cree('output');
  const montre = (): void => {
    lecture.textContent = entree.value + unite;
    entree.style.setProperty('--part', `${((Number(entree.value) - min) / (max - min)) * 100}%`);
  };
  montre();
  entree.addEventListener('input', () => {
    montre();
    change(Number(entree.value));
  });
  return cree('label', 'champ large', cree('span', '', nom), lecture, entree);
}

export function choix<T extends string>(
  nom: string,
  valeur: T,
  options: Readonly<Record<T, string>>,
  change: (v: T) => void,
): HTMLElement {
  const groupe = cree('div', 'segments');
  groupe.setAttribute('role', 'radiogroup');
  const boutons = (Object.entries(options) as [T, string][]).map(([cle, texte]) => {
    const b = cree('button', '', texte);
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(cle === valeur));
    b.addEventListener('click', () => {
      for (const autre of boutons) autre.setAttribute('aria-checked', String(autre === b));
      change(cle);
    });
    return b;
  });
  groupe.append(...boutons);
  return cree('div', 'champ large', cree('span', '', nom), groupe);
}
