import { estPlusRecente, versionPubliee } from '../moteur/version';
import { trouve } from './dom';

const INTERVALLE = 10 * 60 * 1000;

/** Signale une version plus récente. Le bandeau est masqué en CSS pendant une partie. */
export function surveilleVersion(): void {
  const verifie = async (): Promise<void> => {
    const publiee = await versionPubliee('version.json');
    if (publiee && estPlusRecente(publiee, __VERSION__)) trouve('mise-a-jour').hidden = false;
  };
  trouve('recharger').addEventListener('click', () => location.reload());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void verifie();
  });
  setInterval(() => void verifie(), INTERVALLE);
  void verifie();
}
