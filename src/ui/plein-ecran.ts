export const pleinEcranPossible = (): boolean => document.fullscreenEnabled;

export function basculePleinEcran(): void {
  if (!pleinEcranPossible()) return;
  const demande = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  demande.catch(() => undefined);
}

/** Les boutons ne s'affichent que là où le plein écran existe et n'est pas déjà actif. */
export function suitPleinEcran(): void {
  const installe = matchMedia('(display-mode: fullscreen), (display-mode: standalone)');
  const montre = (): void => {
    const utile = pleinEcranPossible() && !document.fullscreenElement && !installe.matches;
    document.body.classList.toggle('sans-plein-ecran', !utile);
  };
  document.addEventListener('fullscreenchange', montre);
  installe.addEventListener('change', montre);
  montre();
}
