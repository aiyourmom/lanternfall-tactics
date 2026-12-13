// Lanternfall Tactics hand-in (Node 22, standard library only).
// The game is the static site under game/ (index.html + ES modules, no
// network, keyboard + mouse). This program copies game/ and screenshots/
// beside this file into the output directory and writes dossier.json with
// the vendored make.fun library, unchanged from the kit.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Never chmod the output directory itself (the grader mounts it writable
// but owned by another uid; chmod would EPERM and fail the run). Folders
// this program creates inside it are made readable immediately.
mkdirSync(out, { recursive: true });
const gameOut = join(out, 'game');
mkdirSync(gameOut, { recursive: true });
chmodSync(gameOut, 0o755);
cpSync(join(here, 'game'), gameOut, { recursive: true });
const shotsOut = join(out, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
chmodSync(shotsOut, 0o755);
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), shotsOut, { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
