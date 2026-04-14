/**
 * Phantom-hue normalization (FARGE-07).
 *
 * Plan 03's harmony matcher MUST call this before any pair-scoring. Otherwise
 * two near-blacks with nominally different stored hues (say H=0 vs H=240)
 * would be scored as triadic — a silent correctness bug.
 *
 * Priority rationale:
 *   The PHANTOM_* thresholds gate the collapse-to-effectiveHue=0 behavior and
 *   may diverge from classifyNeutral's thresholds during Phase 4 tuning (at v1
 *   they happen to align, but the PHANTOM_* constants are the authoritative
 *   source for this function). We therefore branch on PHANTOM_* BEFORE
 *   delegating to classifyNeutral for the warm-earth / cool-earth cases —
 *   those retain their hue because their hue is visually meaningful.
 */
import { PHANTOM_LOW_S, PHANTOM_NEAR_BLACK_L, PHANTOM_OFF_WHITE_L } from './constants';
import { classifyNeutral } from './neutral';
import type { HSL, NeutralKind } from './types';

export interface ScoringView {
  /** Neutral classification, or null for chromatic colors. */
  neutralKind: NeutralKind | null;
  /** Hue to use for harmony scoring; 0 for collapsed phantoms, hsl.h otherwise. */
  effectiveHue: number;
  /** Raw input preserved verbatim — display consumers need the stored hue. */
  hsl: HSL;
}

/**
 * Produce the scoring view of an HSL sample, collapsing phantom hues to 0.
 *
 * Collapse fires for near-black, off-white, and ultra-low-saturation inputs —
 * colors whose stored hue is not visually meaningful. Warm-earth and
 * cool-earth keep their hue (via classifyNeutral) because beige and navy have
 * chromatic presence.
 */
export function normalizeForScoring(hsl: HSL): ScoringView {
  if (hsl.l <= PHANTOM_NEAR_BLACK_L) {
    return { neutralKind: 'near-black', effectiveHue: 0, hsl };
  }
  if (hsl.l >= PHANTOM_OFF_WHITE_L) {
    return { neutralKind: 'off-white', effectiveHue: 0, hsl };
  }
  if (hsl.s <= PHANTOM_LOW_S) {
    return { neutralKind: 'gray', effectiveHue: 0, hsl };
  }
  const kind = classifyNeutral(hsl);
  return { neutralKind: kind, effectiveHue: hsl.h, hsl };
}
