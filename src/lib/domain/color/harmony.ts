/**
 * Priority-ordered harmony rule matcher (FARGE-03, FARGE-04).
 *
 * Every pair of plagg HSL values resolves to exactly one HarmonyHit via a
 * strict priority chain. Priority is encoded as sequential early-returns — NOT
 * a lookup table — so the semantics are locally readable and exhaustive-check
 * friendly for the discriminated-union return type.
 *
 * Priority:
 *   1. noytral        — at least one side classified as neutral
 *   2. monokromatisk  — hueDistance <= MONO_MAX_HUE_DELTA AND (dS >= MONO_MIN_SL_DELTA OR dL >= MONO_MIN_SL_DELTA)
 *   3. analog         — hueDistance in [ANALOG_RANGE.min, ANALOG_RANGE.max]
 *   4. triadisk       — |d - TRIAD_CENTER| <= TRIAD_TOLERANCE
 *   5. split-komp     — |d - SPLIT_CENTER| <= SPLIT_TOLERANCE
 *   6. komplementer   — |d - COMP_CENTER| <= COMP_TOLERANCE
 *   7. dissonans      — everything else
 *
 * Scoring uses linear falloff inside each threshold-bounded rule:
 *   score = maxScore - (|d - center| / tol) * (maxScore - edgeScore)
 *
 * Both inputs pass through normalizeForScoring first so phantom hues collapse
 * (FARGE-07) and neutral classification is consistent with Plan 02's
 * contract.
 */
import {
  ANALOG_EDGE,
  ANALOG_MAX,
  ANALOG_RANGE,
  COMP_CENTER,
  COMP_EDGE,
  COMP_MAX,
  COMP_TOLERANCE,
  DISSONANCE_SCORE,
  MONO_MAX_HUE_DELTA,
  MONO_MIN_SL_DELTA,
  MONO_SCORE,
  NEUTRAL_BOTH_SCORE,
  NEUTRAL_ONE_SCORE,
  SPLIT_CENTER,
  SPLIT_EDGE,
  SPLIT_MAX,
  SPLIT_TOLERANCE,
  TRIAD_CENTER,
  TRIAD_EDGE,
  TRIAD_MAX,
  TRIAD_TOLERANCE,
} from './constants';
import { hueDistance } from './hue';
import { normalizeForScoring } from './normalize';
import type { HSL, HarmonyHit } from './types';

// Analog center + tolerance are derived from ANALOG_RANGE (center 30, tol 20 at v1).
const ANALOG_CENTER = (ANALOG_RANGE.min + ANALOG_RANGE.max) / 2;
const ANALOG_TOLERANCE = ANALOG_RANGE.max - ANALOG_CENTER;

/**
 * Linear falloff between (center, maxScore) and (center ± tol, edgeScore).
 * t clamps at 1 at the tolerance edge; values beyond that are outside the
 * rule window and handled by the caller's priority chain.
 */
function falloff(
  value: number,
  center: number,
  tol: number,
  maxScore: number,
  edgeScore: number,
): number {
  const t = Math.abs(value - center) / tol;
  return maxScore - t * (maxScore - edgeScore);
}

/**
 * Classify and score a pair of HSL samples under the harmony priority chain.
 * Symmetric: matchPair(a, b) === matchPair(b, a) for both rule and score.
 */
export function matchPair(a: HSL, b: HSL): HarmonyHit {
  const va = normalizeForScoring(a);
  const vb = normalizeForScoring(b);

  // 1) noytral — either side is classified as neutral
  if (va.neutralKind !== null || vb.neutralKind !== null) {
    const bothNeutral = va.neutralKind !== null && vb.neutralKind !== null;
    return {
      rule: 'noytral',
      kinds: [va.neutralKind, vb.neutralKind],
      score: bothNeutral ? NEUTRAL_BOTH_SCORE : NEUTRAL_ONE_SCORE,
    };
  }

  const d = hueDistance(va.effectiveHue, vb.effectiveHue);
  const dS = Math.abs(a.s - b.s);
  const dL = Math.abs(a.l - b.l);

  // 2) monokromatisk — near-identical hue with meaningful S or L separation
  if (d <= MONO_MAX_HUE_DELTA && (dS >= MONO_MIN_SL_DELTA || dL >= MONO_MIN_SL_DELTA)) {
    return { rule: 'monokromatisk', deltaH: d, deltaL: dL, score: MONO_SCORE };
  }

  // 3) analog — hues are neighbors on the wheel
  if (d >= ANALOG_RANGE.min && d <= ANALOG_RANGE.max) {
    return {
      rule: 'analog',
      delta: d,
      score: falloff(d, ANALOG_CENTER, ANALOG_TOLERANCE, ANALOG_MAX, ANALOG_EDGE),
    };
  }

  // 4) triadisk — ~120° apart
  if (Math.abs(d - TRIAD_CENTER) <= TRIAD_TOLERANCE) {
    return {
      rule: 'triadisk',
      delta: d,
      score: falloff(d, TRIAD_CENTER, TRIAD_TOLERANCE, TRIAD_MAX, TRIAD_EDGE),
    };
  }

  // 5) split-komplementer — ~150° apart
  if (Math.abs(d - SPLIT_CENTER) <= SPLIT_TOLERANCE) {
    return {
      rule: 'split-komplementer',
      delta: d,
      score: falloff(d, SPLIT_CENTER, SPLIT_TOLERANCE, SPLIT_MAX, SPLIT_EDGE),
    };
  }

  // 6) komplementer — ~180° apart
  if (Math.abs(d - COMP_CENTER) <= COMP_TOLERANCE) {
    return {
      rule: 'komplementer',
      delta: d,
      score: falloff(d, COMP_CENTER, COMP_TOLERANCE, COMP_MAX, COMP_EDGE),
    };
  }

  // 7) dissonans — outside every rule window
  return { rule: 'dissonans', delta: d, score: DISSONANCE_SCORE };
}
