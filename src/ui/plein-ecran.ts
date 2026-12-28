export const pleinEcranPossible = (): boolean => document.fullscreenEnabled;

export function basculePleinEcran(): void {
  if (!pleinEcranPossible()) return;
  const demande = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  demande.catch(() => undefined);
}
