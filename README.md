# Neon Ascension

Empile des étages au sommet d'une ville néon, sous une éclipse. Chaque étage se balance au bout d'une corde : coupe-la au bon moment. Ce qui dépasse se brise et tombe.

Jouer : https://piascwal.github.io/Stacker/

La tour part du sol, sur une place. Chaque étage posé accueille des habitants : 20 pour un étage intact, moins s'il a été réduit, jusqu'à 5 de plus pendant une série de Parfaits. Le score compte les étages et les habitants. Trois Parfaits d'affilée font regagner de la largeur.

Le jeu s'installe (PWA) et se joue sans réseau.

## Modes

| Mode      | Ce qui change                                                                                      |
| --------- | -------------------------------------------------------------------------------------------------- |
| Classique | Étages pleins, tranchés net au ras du support.                                                     |
| Cubes     | Étages plus petits, faits de cubes qui tombent un par un. La largeur repousse colonne par colonne. |
| Tempête   | Rafales, pluie, éclairs et balancier bien plus imprévisible.                                       |
| Chrono    | 60 secondes. Un Parfait rend 1,5 s, un raté en coûte 5.                                            |

Les commandes sont dans Réglages > Commandes. Tous les réglages de l'ancien panneau Debug sont dans Réglages > Labo.

## Direction artistique

- **Ton** : vertige, précision, éclat.
- **Signe** : l'éclipse et son anneau, toujours derrière la tour ; le titre tranché comme un étage mal posé.
- **Couleurs** : deux néons par zone (cyan et magenta à la surface) sur une nuit violette. L'or est réservé aux Parfaits et aux bonus.
- **Lumière** : tout ce qui éclaire est un néon, une vitre ou une braise ; le reste est du verre sombre qui reflète.
- **Lettres** : Big Shoulders Display (titres, chiffres, boutons), Chakra Petch (texte).
- **Zones** : Surface, Ligne des toits, Mer de nuages, Stratosphère, Orbite. Ciel, brume et néons changent ensemble (`src/rendu/ambiance.ts`).

## Développer

```sh
npm install
npm run dev      # serveur local
npm run check    # types, lint, format, tests
npm run build    # écrit le jeu à la racine du dépôt
```

GitHub Pages sert la racine de `main`. **Le build est donc commité** : `index.html`, `assets/`, `icones/`, `manifest.webmanifest`, `sw.js` et `version.json` à la racine sont générés, on ne les modifie jamais à la main. La source est dans `src/`.

Hors ligne : `sw.js` (modèle dans `outils/sw-modele.js`) garde tous les fichiers sur l'appareil. Une nouvelle version n'est activée que si le joueur touche « Mettre à jour ». L'icône se redessine avec `node outils/dessine-icones.mjs`.

## Architecture

- `src/moteur/` : boucle à pas fixe, hasard, stockage, version, audio. Aucune règle de jeu.
- `src/jeu/` : règles pures et testées. `partie.ts` fait avancer la partie et émet des évènements ; `pendule.ts` simule la corde ; `decoupe.ts` décide de ce qui casse ; `constantes.ts` et `modes.ts` règlent le ressenti.
- `src/rendu/` : scène Three.js. Les boîtes (étages, débris, cubes) partagent un seul lot et un seul shader (`shaders/etage.ts`), où fenêtres et pièces sont calculées.
- `src/ui/` : écrans, HUD, réglages.
- `src/mise-en-scene.ts` : traduit chaque évènement en image, son, vibration et ralenti.
- `src/application.ts` : écrans, sauvegarde, commandes.
