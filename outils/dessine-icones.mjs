// Redessine les icônes PNG à partir de icone.svg : node outils/dessine-icones.mjs (Playwright requis).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const svg = readFileSync('outils/icone.svg', 'utf8');
const navigateur = await chromium.launch();
const page = await navigateur.newPage();
// L'icône « masque » est réduite sur le même fond : Android peut la découper en rond.
const dessins = [
  ['icone-180', 180, 1],
  ['icone-192', 192, 1],
  ['icone-512', 512, 1],
  ['icone-masque-512', 512, 0.8],
];
for (const [nom, taille, echelle] of dessins) {
  const fond = svg.replace(/<circle[^>]*filter[^>]*>|<circle cx="256" cy="206" r="118"[^>]*>/g, '');
  const vide = fond.slice(0, fond.indexOf('<g id="tour">')) + '</svg>';
  const image = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  const dessus =
    echelle === 1 ? svg : svg.replace('<rect width="512" height="512" fill="url(#nuit)"/>', '');
  await page.setViewportSize({ width: taille, height: taille });
  await page.setContent(
    `<style>body{margin:0;height:100vh;background:${image(vide)} 0/100% 100%}
     div{height:100%;background:${image(dessus)} center ${echelle === 1 ? 'center' : 'bottom'}/${echelle * 100}% no-repeat}</style><div></div>`,
  );
  await page.screenshot({ path: `src/public/icones/${nom}.png` });
}
await navigateur.close();
