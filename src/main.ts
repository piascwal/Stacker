import '@fontsource/big-shoulders-display/latin-800.css';
import '@fontsource/big-shoulders-display/latin-900.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-700.css';
import './styles/base.css';
import './styles/accueil.css';
import './styles/hud.css';
import './styles/panneaux.css';
import { Application } from './application';
import { poseIcones } from './ui/dom';
import { installeHorsLigne } from './moteur/hors-ligne';
import { suitPleinEcran } from './ui/plein-ecran';
import { surveilleVersion } from './ui/mise-a-jour';

poseIcones();
for (const e of document.querySelectorAll('.version')) e.textContent = `v${__VERSION__}`;

const application = new Application();
application.boucle.demarre();
suitPleinEcran();
installeHorsLigne();
surveilleVersion();

if (import.meta.env.DEV) Object.assign(window, { application });
