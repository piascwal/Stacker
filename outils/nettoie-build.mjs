// Retire les fichiers du build précédent : leurs noms contiennent un hash et s'accumuleraient.
import { rmSync } from 'node:fs';

rmSync('assets', { recursive: true, force: true });
