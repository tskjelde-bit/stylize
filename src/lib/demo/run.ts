/**
 * Console entry point for Phase 1 — the Fargemotor delivery gate.
 *
 * Loads the deterministic fixtureWardrobe, runs generateOutfits, and prints
 * the ranked results with per-pair rule attribution and the 60-30-10 bonus.
 *
 * Output format (matches RESEARCH Code Examples):
 *
 *    1. 93.4  Hvit skjorte + Marineblå dongeri + Brune chelseas
 *         komplementer         92.1
 *         noytral              80.0
 *         analog               78.0
 *         bonus 60-30-10: +5.3
 *
 * Usage:
 *   npm run demo     # tsx src/lib/demo/run.ts
 *
 * Exit codes:
 *   0  normal completion (≥1 outfit printed)
 *   1  fixture wardrobe produced zero outfits (fixture integrity failure)
 *
 * This file sits in src/lib/demo/ — NOT under src/lib/domain/ — so the FARGE-08
 * domain-purity lint rule does not apply. Still, only domain + demo imports
 * are used; no Svelte, no DOM, no state.
 */
import { generateOutfits } from '$lib/domain/outfit';

import { fixtureWardrobe } from './fixtures';

const top = generateOutfits(fixtureWardrobe);

if (top.length === 0) {
  console.error(
    'Fixture wardrobe produced no outfits — check that overdel/underdel/sko are populated',
  );
  process.exit(1);
}

console.log(`Genererte ${top.length} antrekk fra ${fixtureWardrobe.length} plagg.\n`);

for (const [i, outfit] of top.entries()) {
  const names = outfit.plagg.map((p) => p.navn).join(' + ');
  console.log(`${(i + 1).toString().padStart(2)}. ${outfit.score.toFixed(1)}  ${names}`);
  for (const hit of outfit.pairHits) {
    console.log(`     ${hit.rule.padEnd(22)} ${hit.score.toFixed(1)}`);
  }
  console.log(`     bonus 60-30-10: +${outfit.bonus.toFixed(1)}`);
  console.log();
}
