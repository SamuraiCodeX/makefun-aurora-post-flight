// Aurora Post — Fjord Mail Run
// Entry point for the make.fun flight-game bounty (best-flight-game-20261220-1200).
// Node standard library only. Copies the static game/ tree and the screenshots/
// folder next to this file into the output directory (MAKEFUN_OUTPUT_DIR when
// set, otherwise /output), then writes dossier.json there using the vendored
// make.fun helper so the judge receives a self-contained, offline entry.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Scorer caps, matching the starter kit for this bounty.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(root, name);
  if (!existsSync(from)) {
    throw new Error(`Aurora Post: missing ${name}/ beside main.ts`);
  }
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

// Fail loudly here rather than at the grader if the cover shots are missing:
// the first screenshot by name is the cover the judge sees first.
const shots = readdirSync(join(outputDir, "screenshots"))
  .filter((name) => !name.startsWith("."))
  .sort();
if (shots.length === 0 || shots.length > caps.screenshots.max) {
  throw new Error(`Aurora Post: expected 1-${caps.screenshots.max} screenshots, found ${shots.length}`);
}

const dossier = buildDossier(outputDir, caps);
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(
  `Aurora Post — Fjord Mail Run: dossier.json written to ${outputDir} ` +
  `(cover ${shots[0]}, ${shots.length} screenshots)`,
);
