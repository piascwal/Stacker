import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

/** Publie `version.json` à côté du jeu, lu par le bandeau de mise à jour. */
function fichierVersion(): Plugin {
  return {
    name: 'fichier-version',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version }) + '\n',
      });
    },
  };
}

/** Produit `sw.js` avec la liste exacte des fichiers à garder pour jouer hors ligne. */
function horsLigne(): Plugin {
  return {
    name: 'hors-ligne',
    apply: 'build',
    generateBundle(_, bundle) {
      const publics = readdirSync('src/public', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => `${f.parentPath}/${f.name}`);
      const empreinte = createHash('sha256').update(version);
      for (const f of ['src/index.html', ...publics].sort()) empreinte.update(readFileSync(f));
      const produits = Object.keys(bundle).filter((f) => f.startsWith('assets/'));
      const locaux = publics.map((f) => f.replace('src/public/', ''));
      const fichiers = ['./', ...[...produits, ...locaux].sort()];
      empreinte.update(fichiers.join());
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: readFileSync('outils/sw-modele.js', 'utf8')
          .replace('__CLE__', `${version}-${empreinte.digest('hex').slice(0, 8)}`)
          .replace('__FICHIERS__', JSON.stringify(fichiers)),
      });
    },
  };
}

/**
 * GitHub Pages sert la racine de la branche principale : le build est donc écrit
 * à la racine du dépôt (`index.html`, `assets/`, `version.json`).
 */
export default defineConfig({
  root: 'src',
  base: './',
  define: { __VERSION__: JSON.stringify(version) },
  build: { outDir: '..', emptyOutDir: false, chunkSizeWarningLimit: 900 },
  plugins: [fichierVersion(), horsLigne()],
});
