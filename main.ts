// Ember Clash, a best-two-player-fighting-game-20261129-1200 entry (Node 22,
// standard library only): the game is this directory's game/ folder, plain
// static files a desktop browser loads offline (game/index.html and its ES
// modules, no library and no network request), and this program hands it in.
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is NEVER removed: in the grader /output is a
// writable mount point under a read-only root, and removing it is refused.
// Only its contents are emptied, after making any read-only files from an
// earlier run writable again, so running twice writes identical bytes.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Make every entry under `dir` writable, so a previous run's read-only
 *  files never block emptying it. Directories need write permission too,
 *  since removing a child entry writes to its parent. */
function makeWritable(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    try {
      if (entry.isDirectory()) {
        makeWritable(path);
        chmodSync(path, 0o755);
      } else {
        chmodSync(path, 0o644);
      }
    } catch {
      // A best effort: the removal below reports what still blocks it.
    }
  }
}

/** Empty `dir`'s contents without removing `dir` itself. */
function emptyDirContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  makeWritable(dir);
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

emptyDirContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; the grader keeps a run's
  // output from you, so a local run (above) is where you read this.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
