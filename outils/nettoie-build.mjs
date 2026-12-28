// Retire les fichiers du build précédent : leurs noms contiennent un hash et s'accumuleraient.
import { rmSync } from 'node:fs';

for (const d of ['assets', 'icones']) rmSync(d, { recursive: true, force: true });
