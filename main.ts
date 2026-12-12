// ASHFALL COVENANT — hand-in program (Node 22+, standard library only).
//
// The game is this repository's game/ folder: plain static files a desktop
// browser loads offline (game/index.html plus its ES modules, no library,
// no network request). This program copies game/ and screenshots/ from
// beside this file into the output directory and writes dossier.json with
// the kit's vendored buildDossier, exactly as the bounty requires.
//
//   node serve.ts                                  play it at localhost:8080
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   hand it in locally
//
// Paths resolve relative to this file, never the working directory, and the
// output never lands under the repository root (the grader mounts the repo
// read-only; MAKEFUN_OUTPUT_DIR stands in for /output outside the grader).

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// ---- Validate the entry the way the gate will, before copying anything ----
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');

const indexBytes = statSync(join(gameDir, 'index.html')).size;
if (indexBytes > 1024 * 1024) fail(`game/index.html is ${indexBytes} bytes (max 1 MiB)`);

let gameFiles = 0;
let gameBytes = 0;
const walk = (dir: string): void => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    gameFiles++;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.isFile()) gameBytes += statSync(path).size;
    else fail(`game/ holds a non-regular file: ${path}`);
  }
};
walk(gameDir);
if (gameFiles > 993) fail(`game/ has ${gameFiles} entries (max 993)`);
if (gameBytes > 48 * 1024 * 1024) fail(`game/ is ${gameBytes} bytes (max 48 MiB)`);

if (!existsSync(shotsDir)) fail('screenshots/ is missing');
const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
if (shots.length < 3 || shots.length > 4) fail(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
/** Read pixel dimensions from a PNG IHDR or JPEG SOF header, no decoder needed. */
function imageSize(path: string): { width: number; height: number } {
  const buf = readFileSync(path);
  if (buf.length > 24 && buf.toString('ascii', 1, 4) === 'PNG') {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) break;
      const marker = buf[offset + 1]!;
      const length = buf.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
      }
      offset += 2 + length;
    }
  }
  return fail(`screenshot ${path} is not a readable PNG or JPEG`);
}

for (const name of shots) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(png|jpe?g)$/i.test(name)) fail(`bad screenshot name: ${name}`);
  const bytes = statSync(join(shotsDir, name)).size;
  if (bytes > 256 * 1024) fail(`screenshot ${name} is ${bytes} bytes (max 256 KiB)`);
  const { width, height } = imageSize(join(shotsDir, name));
  if (Math.max(width, height) > 1280) fail(`screenshot ${name} is ${width}x${height} (long side max 1280)`);
  if (Math.min(width, height) < 480) fail(`screenshot ${name} is ${width}x${height} (short side min 480)`);
}

// ---- Copy game/ + screenshots/ to the output and build the dossier ----
mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const dossier = buildDossier(out, caps);
if (Buffer.byteLength(dossier) > DOSSIER_MAX_BYTES) {
  fail(`dossier.json would be ${Buffer.byteLength(dossier)} bytes (max ${DOSSIER_MAX_BYTES})`);
}
writeFileSync(join(out, 'dossier.json'), dossier);

console.log(
  `ASHFALL COVENANT handed in: ${gameFiles} game entries (${gameBytes} bytes), ` +
  `${shots.length} screenshots (${shots.join(', ')}), dossier ${Buffer.byteLength(dossier)} bytes -> ${out}`,
);
