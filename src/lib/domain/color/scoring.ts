/**
 * Outfit scorer (FARGE-05) + 60-30-10 proportion bonus (FARGE-06).
 *
 * scoreOutfit takes exactly 3 plagg ([top, bottom, shoe]) and returns:
 *   - total    ∈ [0, 100] — min(100, avgPair + bonus)
 *   - avgPair  ∈ [0, 100] — mean of the 3 pair scores
 *   - bonus    ∈ [0, MAX_BONUS=15] — 60-30-10 proportion bonus
 *   - pairHits[3] — one HarmonyHit per pair, in the order [top-bot, top-sho, bot-sho]
 *
 * proportionBonus uses OKLCH L (via culori/fn) for perceived lightness — this
 * is the canonical PITFALLS.md Pitfall 2 mitigation. HSL L is NOT perceptually
 * uniform: yellow at HSL L=50 looks light, blue at HSL L=50 looks dark. OKLCH
 * captures that distinction so the dominant/secondary/accent ratios reflect
 * what the eye sees, not what the color picker stored.
 *
 * Purity: no mutation of the input plagg array or any plagg object. The
 * weights array is mapped + sorted locally.
 */
import { converter, modeHsl, modeOklch, useMode } from 'culori/fn';

import { CATEGORY_VISUAL_WEIGHT, MAX_BONUS, SIXTY_THIRTY_TEN_TARGET } from './constants';
import { matchPair } from './harmony';
import type { HarmonyHit } from './types';
import type { Plagg } from '../outfit/types';

// culori/fn is tree-shakeable — modes must be registered explicitly before
// converter('oklch') can resolve the hsl → oklch conversion path. Without
// these calls culori throws "Cannot read properties of undefined (reading
// 'oklch')". This is the whole point of using /fn instead of bare culori.
useMode(modeHsl);
useMode(modeOklch);

const toOklch = converter('oklch');

export interface OutfitScore {
  /** 0..100, min(100, avgPair + bonus). */
  total: number;
  /** 0..100, mean of the 3 pair scores. */
  avgPair: number;
  /** 0..MAX_BONUS (=15), 60-30-10 closeness. */
  bonus: number;
  /** One HarmonyHit per pair: [top-bot, top-sho, bot-sho]. */
  pairHits: HarmonyHit[];
}

/**
 * Score a 3-plagg outfit using priority-ordered harmony on each pair plus the
 * 60-30-10 proportion bonus. Pure: no input mutation.
 */
export function scoreOutfit(plagg: Plagg[]): OutfitScore {
  // noUncheckedIndexedAccess makes these reads `T | undefined`; the caller
  // contract is exactly 3 entries, but we still need the type narrowing.
  const top = plagg[0];
  const bot = plagg[1];
  const sho = plagg[2];
  if (!top || !bot || !sho) {
    throw new Error('scoreOutfit requires exactly 3 plagg ([top, bottom, shoe])');
  }
  const pairHits: HarmonyHit[] = [
    matchPair(top.hsl, bot.hsl),
    matchPair(top.hsl, sho.hsl),
    matchPair(bot.hsl, sho.hsl),
  ];
  const avgPair = pairHits.reduce((acc, h) => acc + h.score, 0) / pairHits.length;
  const bonus = proportionBonus(plagg);
  const total = Math.min(100, avgPair + bonus);
  return { total, avgPair, bonus, pairHits };
}

/**
 * 60-30-10 proportion bonus (FARGE-06).
 *
 * Algorithm:
 *   1. Per-plagg perceived weight = CATEGORY_VISUAL_WEIGHT[kategori] * oklchL
 *      where oklchL = converter('oklch')(hsl).l (0..1).
 *   2. Sort the perceived weights descending — the dominant garment becomes
 *      slot 0 regardless of category.
 *   3. Normalize to a probability distribution (divide by sum). If sum ≤ 0 we
 *      return 0 immediately (pure-black outfit has zero perceived weight).
 *   4. closeness = max(0, 1 - 0.5 * L1(actual, [0.6, 0.3, 0.1])).
 *      The 0.5 factor normalizes: max L1 distance between two probability
 *      vectors of length 3 is 2, so closeness ∈ [0, 1].
 *   5. bonus = closeness * MAX_BONUS.
 */
export function proportionBonus(plagg: Plagg[]): number {
  const perceived = plagg.map((p) => {
    const oklch = toOklch({ mode: 'hsl', h: p.hsl.h, s: p.hsl.s / 100, l: p.hsl.l / 100 });
    const lightness = oklch?.l ?? 0; // converter may omit l for degenerate inputs
    return CATEGORY_VISUAL_WEIGHT[p.kategori] * lightness;
  });
  perceived.sort((a, b) => b - a);

  const sum = perceived.reduce((a, v) => a + v, 0);
  if (sum <= 0) return 0;

  const actual = perceived.map((v) => v / sum);
  const target = SIXTY_THIRTY_TEN_TARGET;

  // noUncheckedIndexedAccess: tsconfig treats actual[i] / target[i] as
  // `number | undefined`. Guard with `?? 0` — this also defends against
  // short arrays if a future caller passes fewer than 3 plagg.
  let l1 = 0;
  for (let i = 0; i < 3; i++) {
    l1 += Math.abs((actual[i] ?? 0) - (target[i] ?? 0));
  }
  const closeness = Math.max(0, 1 - 0.5 * l1);
  return closeness * MAX_BONUS;
}
