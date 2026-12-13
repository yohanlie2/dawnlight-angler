// Dawnlight Angler entry hand-in (Node 22+, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json
// with the vendored make.fun library, so the judge sees the same summary the
// gate rebuilds byte for byte.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly here rather than handing in an empty entry: the game page and
// its 3-4 screenshots must be beside this file before anything is copied.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('Dawnlight Angler: game/index.html is missing beside main.ts');
  process.exit(1);
}
const shotCount = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => /\.(png|jpe?g)$/i.test(n)).length
  : 0;
if (shotCount < 3 || shotCount > 4) {
  console.error(`Dawnlight Angler: expected 3 or 4 screenshots, found ${shotCount}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB, game/ within its file,
// byte and path limits, and a bounded dossier text size.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Dawnlight Angler: game, screenshots and dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('Dawnlight Angler: dossier refused:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
