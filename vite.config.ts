import { readFileSync } from 'node:fs';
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

/**
 * GitHub Pages sert la racine de la branche principale : le build est donc écrit
 * à la racine du dépôt (`index.html`, `assets/`, `version.json`).
 */
export default defineConfig({
  root: 'src',
  base: './',
  define: { __VERSION__: JSON.stringify(version) },
  build: { outDir: '..', emptyOutDir: false, chunkSizeWarningLimit: 900 },
  plugins: [fichierVersion()],
});
