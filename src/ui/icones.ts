/** Icônes au trait, dessinées pour le jeu sur une grille de 24. */
const TRACES = {
  classique: '<path d="M5 20h14M6 20v-4h12v4M8 16v-4h9v4M7 12V8h8v4"/><path d="M11 8V3"/>',
  cubes: '<path d="M4 14h6v6H4zM10 14h6v6h-6zM7 8h6v6H7zM17 4h4v4h-4z"/>',
  tempete:
    '<path d="M7 15a4 4 0 1 1 .8-7.9A5 5 0 0 1 17 8.5 3.3 3.3 0 0 1 17 15"/><path d="m13 11-3 5h4l-3 5"/>',
  chrono: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 2M9.5 2.5h5M12 2.5V6"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  jouer: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  reglages:
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  trophee:
    '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.5c0 3 1.5 4.7 4 5M17 6h3.5c0 3-1.5 4.7-4 5M12 14v4M8 20h8"/>',
  pleinEcran: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  fermer: '<path d="m6 6 12 12M18 6 6 18"/>',
  accueil: '<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5"/>',
  rejouer: '<path d="M5 12a7 7 0 1 0 2.2-5.1M4.5 4v4.5H9"/>',
  verrou: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  ralenti: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
  elargi: '<path d="M8 9h8v6H8zM5.5 12H2m0 0 2-2m-2 2 2 2M18.5 12H22m0 0-2-2m2 2-2 2"/>',
  aimant: '<path d="M5 4v8a7 7 0 0 0 14 0V4h-4.5v8a2.5 2.5 0 0 1-5 0V4zM5 8h4.5M14.5 8H19"/>',
  bouclier: '<path d="M12 3 5 6v5.5c0 4.5 3 7.5 7 9.5 4-2 7-5 7-9.5V6z"/>',
  incassable: '<path d="M8 4h8l5 6-9 11L3 10zM3 10h18M8 4l4 17 4-17"/>',
  envol: '<path d="M12 21V6M6 11l6-7 6 7M8 21h8"/>',
  habitants:
    '<circle cx="9" cy="7.5" r="3.2"/><path d="M3 20v-2.5a6 6 0 0 1 12 0V20M15.5 4.7a3.2 3.2 0 0 1 0 5.6M17.5 12.5A6 6 0 0 1 21 17.5V20"/>',
  etages: '<path d="M5 19h14M6 15h12M7 11h10M8 7h8M10 3h4"/>',
  ville: '<path d="M3 21h18M5 21V9h5v12M10 21V4h6v17M16 21v-9h4v9M12.5 8h1M12.5 12h1"/>',
  eclipse:
    '<circle cx="12" cy="12" r="6"/><path d="M12 2v1.5M12 20.5V22M2 12h1.5M20.5 12H22M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1"/>',
  eclair: '<path d="m13 3-7 11h5l-1 7 8-12h-5z"/>',
  oeil: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  couronne: '<path d="m4 8 4 4 4-7 4 7 4-4-1.5 10h-13z"/>',
  orbite:
    '<circle cx="12" cy="12" r="3.5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-28 12 12)"/>',
} as const;

export type NomIcone = keyof typeof TRACES;

export function icone(nom: NomIcone): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${TRACES[nom]}</svg>`;
}
