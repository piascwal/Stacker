let inscription: ServiceWorkerRegistration | null = null;

/** Garde le jeu sur l'appareil pour y jouer sans réseau. Sans effet si c'est impossible. */
export function installeHorsLigne(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((r) => {
        inscription = r;
      })
      .catch(() => undefined);
  });
}

function enAttente(r: ServiceWorkerRegistration): Promise<ServiceWorker | null> {
  if (r.waiting) return Promise.resolve(r.waiting);
  const arrivant = r.installing;
  if (!arrivant) return Promise.resolve(null);
  return new Promise((resolve) => {
    arrivant.addEventListener('statechange', () => {
      if (arrivant.state === 'installed') resolve(arrivant);
      else if (arrivant.state === 'redundant') resolve(null);
    });
  });
}

/** Installe la version publiée, puis recharge la page dessus. */
export async function passeALaNouvelleVersion(): Promise<void> {
  try {
    if (inscription) {
      await inscription.update();
      const nouveau = await enAttente(inscription);
      if (nouveau) {
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
        nouveau.postMessage('active');
        return;
      }
    }
  } catch {
    // Réseau perdu entre-temps : on recharge simplement la version en place.
  }
  location.reload();
}
