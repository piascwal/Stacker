# Consignes

- Lire `README.md` d'abord : principe, direction artistique, architecture.
- `npm run check` doit passer avant chaque livraison.
- 300 lignes max par fichier, textes et noms de domaine en français, aucun `any`.
- À chaque livraison : incrémenter `version` dans `package.json`, lancer `npm run build` et commiter le build (`index.html`, `assets/`, `icones/`, `manifest.webmanifest`, `sw.js`, `version.json`), car GitHub Pages sert la racine de `main`.
- Les règles vivent dans `src/jeu/`, sans DOM ni Three.js. Le rendu réagit aux évènements de `Partie`.
- Toute couleur émise par un shader passe par `borneLumiere` : un pixel infini blanchit l'écran à travers le halo.
- Ne pas changer les clés de la sauvegarde sans reprise des anciennes (`src/jeu/sauvegarde.ts`, champ `format`).
