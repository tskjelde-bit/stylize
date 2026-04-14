/**
 * Outfit generator (ANTR-01, ANTR-02, ANTR-03).
 *
 * generateOutfits(wardrobe) enumerates the Cartesian product of
 *   overdel × underdel
 * and, for each (top, bottom) pair, selects the sko that MAXIMIZES
 *   scoreOutfit([top, bottom, shoe]).total
 * (ANTR-02 auto-best-shoe — collapses N shoes into 1 outfit per pair).
 *
 * Results are sorted by score descending with newestCreatedAt descending as
 * the tiebreak (ANTR-03), and capped at 12 entries.
 *
 * Empty-category guards: if any of {overdel, underdel, sko} is empty, we
 * return [] immediately — a 3-plagg outfit cannot be formed in v1.
 *
 * Purity: does not mutate the input wardrobe or any plagg inside it. Works
 * against a deep-frozen wardrobe (see generator.test.ts immutability case).
 *
 * Determinism: no Math.random, no Date.now. The only ordering tiebreak below
 * score equality is newestCreatedAt (provided by the plagg fixtures) plus
 * ES2019 stable sort.
 */
import { scoreOutfit } from '../color/scoring';
import type { Outfit, Plagg } from './types';

/** Maximum outfits returned. Spec range is 10..12; we return up to 12 and let
 * the UI phase trim down if needed. */
const MAX_OUTFITS = 12;

export function generateOutfits(wardrobe: Plagg[]): Outfit[] {
  const tops = wardrobe.filter((p) => p.kategori === 'overdel');
  const bottoms = wardrobe.filter((p) => p.kategori === 'underdel');
  const shoes = wardrobe.filter((p) => p.kategori === 'sko');

  if (tops.length === 0 || bottoms.length === 0 || shoes.length === 0) return [];

  const outfits: Outfit[] = [];
  for (const top of tops) {
    for (const bottom of bottoms) {
      let best: Outfit | null = null;
      for (const shoe of shoes) {
        const scored = scoreOutfit([top, bottom, shoe]);
        const outfit: Outfit = {
          plagg: [top, bottom, shoe],
          score: scored.total,
          avgPair: scored.avgPair,
          bonus: scored.bonus,
          pairHits: scored.pairHits,
          newestCreatedAt: Math.max(top.createdAt, bottom.createdAt, shoe.createdAt),
        };
        // Strictly-greater update — keeps the first shoe in category order on
        // score ties (ES2019 stable behavior is relied on for sort, not here).
        if (best === null || outfit.score > best.score) best = outfit;
      }
      if (best !== null) outfits.push(best);
    }
  }

  outfits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.newestCreatedAt - a.newestCreatedAt;
  });

  return outfits.slice(0, MAX_OUTFITS);
}
