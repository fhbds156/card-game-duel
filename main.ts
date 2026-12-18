// Aegis & Ember hand-in: copies game/ and screenshots/ to the output
// directory and writes dossier.json with the kit's vendored library.
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTree(name: string): number {
  const from = join(root, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ next to main.ts`);
  cpSync(from, join(output, name), { recursive: true });
  return readdirSync(join(output, name)).length;
}

mkdirSync(output, { recursive: true });
const gameEntries = copyTree("game");
const shotEntries = copyTree("screenshots");

const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(output, "dossier.json"), dossier);
console.log(
  `Aegis & Ember: copied game/ (${gameEntries} entries) and screenshots/ ` +
  `(${shotEntries} entries); dossier.json ${dossier.length} bytes -> ${output}`,
);
