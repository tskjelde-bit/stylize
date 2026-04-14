/**
 * Multi-band neutral classifier (FARGE-02, RESEARCH Decision 2).
 *
 * Sequential guard chain — priority order matters. Tests encode the priority
 * as regression guards (near-black beats gray, off-white beats gray, etc).
 *
 * Thresholds come exclusively from ./constants so Phase 4 tuning touches only
 * that file.
 */
import {
  COOL_EARTH,
  GRAY_MAX_S,
  NEAR_BLACK_MAX_L,
  OFF_WHITE_L_S_BAND,
  OFF_WHITE_MIN_L,
  WARM_EARTH,
} from './constants';
import type { HSL, NeutralKind } from './types';

/**
 * Classify an HSL sample into a NeutralKind, or null for chromatic colors.
 *
 * Priority:
 *   1. near-black   — L <= NEAR_BLACK_MAX_L
 *   2. off-white    — L >= OFF_WHITE_MIN_L OR (L >= 90 AND S <= 20)
 *   3. gray         — S <= GRAY_MAX_S and not near-black/off-white
 *   4. warm-earth   — S in (WARM_EARTH.minS, WARM_EARTH.maxS],
 *                     H in [WARM_EARTH.minH, WARM_EARTH.maxH],
 *                     L in [WARM_EARTH.minL, WARM_EARTH.maxL]
 *   5. cool-earth   — S in (COOL_EARTH.minS, COOL_EARTH.maxS],
 *                     H in [COOL_EARTH.minH, COOL_EARTH.maxH],
 *                     L <= COOL_EARTH.maxL
 *   6. null         — chromatic, not a neutral
 */
export function classifyNeutral(hsl: HSL): NeutralKind | null {
  const { h, s, l } = hsl;

  // 1) near-black — hue is visually meaningless at very low lightness
  if (l <= NEAR_BLACK_MAX_L) return 'near-black';

  // 2) off-white — either extreme lightness, or very light and low-saturated
  if (l >= OFF_WHITE_MIN_L) return 'off-white';
  if (l >= OFF_WHITE_L_S_BAND.minL && s <= OFF_WHITE_L_S_BAND.maxS) return 'off-white';

  // 3) gray — low saturation, mid lightness range
  if (s <= GRAY_MAX_S) return 'gray';

  // 4) warm-earth — beige/camel/taupe/sand/chestnut band
  if (
    s > WARM_EARTH.minS &&
    s <= WARM_EARTH.maxS &&
    h >= WARM_EARTH.minH &&
    h <= WARM_EARTH.maxH &&
    l >= WARM_EARTH.minL &&
    l <= WARM_EARTH.maxL
  ) {
    return 'warm-earth';
  }

  // 5) cool-earth — navy/slate/dark-denim band
  if (
    s > COOL_EARTH.minS &&
    s <= COOL_EARTH.maxS &&
    h >= COOL_EARTH.minH &&
    h <= COOL_EARTH.maxH &&
    l <= COOL_EARTH.maxL
  ) {
    return 'cool-earth';
  }

  // 6) chromatic — not a neutral
  return null;
}
