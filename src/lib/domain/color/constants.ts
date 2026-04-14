/**
 * Single tuning surface for the Fargemotor (color engine).
 *
 * This file is the sole source of truth for every tunable numeric threshold
 * used by the harmony classifier, neutral-band detector, phantom-hue
 * normalizer, and 60-30-10 proportion scorer.
 *
 * Phase 4 tuning MUST only touch this file. If you find yourself needing to
 * change a magic number elsewhere in src/lib/domain/**, stop and move it here
 * first — every consumer imports these by name.
 *
 * Sources:
 *   - REQUIREMENTS.md: FARGE-01..FARGE-08 (angular tolerances, domain purity)
 *   - RESEARCH Decision 1: pair-score curves per harmony rule
 *   - RESEARCH Decision 2: multi-band neutral classification
 *   - RESEARCH Decision 3: category visual weights + 60-30-10 target
 *
 * All exports use `as const` so TypeScript infers literal types (enables
 * exhaustive-narrowing downstream).
 */

// ---------------------------------------------------------------------------
// Angular thresholds — center + tolerance for each harmony rule
// ---------------------------------------------------------------------------
export const ANALOG_RANGE = { min: 10, max: 50 } as const; // center 30, tol 20
export const TRIAD_CENTER = 120;
export const TRIAD_TOLERANCE = 25;
export const SPLIT_CENTER = 150;
export const SPLIT_TOLERANCE = 20;
export const COMP_CENTER = 180;
export const COMP_TOLERANCE = 25;
export const MONO_MAX_HUE_DELTA = 10;
export const MONO_MIN_SL_DELTA = 15;

// ---------------------------------------------------------------------------
// Pair-score per rule (max at exact center, edge value at the tolerance edge)
// ---------------------------------------------------------------------------
export const COMP_MAX = 95;
export const COMP_EDGE = 70;
export const TRIAD_MAX = 90;
export const TRIAD_EDGE = 65;
export const SPLIT_MAX = 85;
export const SPLIT_EDGE = 65;
export const ANALOG_MAX = 80;
export const ANALOG_EDGE = 55;
export const MONO_SCORE = 85;
export const NEUTRAL_BOTH_SCORE = 90;
export const NEUTRAL_ONE_SCORE = 80;
export const DISSONANCE_SCORE = 40;

// ---------------------------------------------------------------------------
// Neutral bands (RESEARCH Decision 2) — multi-band classifier thresholds
// ---------------------------------------------------------------------------
export const NEAR_BLACK_MAX_L = 10;
export const OFF_WHITE_MIN_L = 95;
export const OFF_WHITE_L_S_BAND = { minL: 90, maxS: 20 } as const;
export const GRAY_MAX_S = 8;
export const WARM_EARTH = {
  minS: 8,
  maxS: 25,
  minH: 20,
  maxH: 50,
  minL: 25,
  maxL: 80,
} as const;
export const COOL_EARTH = {
  minS: 8,
  maxS: 25,
  minH: 200,
  maxH: 240,
  maxL: 40,
} as const;

// ---------------------------------------------------------------------------
// Phantom-hue normalization (FARGE-07) — hue becomes meaningless at extremes
// ---------------------------------------------------------------------------
export const PHANTOM_NEAR_BLACK_L = 10;
export const PHANTOM_OFF_WHITE_L = 95;
export const PHANTOM_LOW_S = 5;

// ---------------------------------------------------------------------------
// 60-30-10 category proportion scoring (RESEARCH Decision 3)
// ---------------------------------------------------------------------------
export const CATEGORY_VISUAL_WEIGHT = {
  overdel: 0.35,
  underdel: 0.4,
  sko: 0.1,
  ytterplagg: 0.5,
  tilbehor: 0.05,
} as const;
export const SIXTY_THIRTY_TEN_TARGET = [0.6, 0.3, 0.1] as const;
export const MAX_BONUS = 15;
