/**
 * Hue arithmetic primitives (FARGE-01).
 *
 * Pure math: intentionally has no imports from constants.ts — 360 and 180 are
 * intrinsic to hue-circle geometry, not tunable thresholds.
 *
 * The `((x % 360) + 360) % 360` double-modulo pattern is required to handle
 * negative inputs correctly (JavaScript `%` preserves sign of the dividend).
 */

/**
 * Shortest angular distance between two hues on the 0..360 circle.
 * Returns a value in [0, 180]. Seam-safe: hueDistance(5, 355) === 10.
 */
export function hueDistance(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

/**
 * Normalize a hue into the half-open interval [0, 360).
 * normalizeHue(370) === 10, normalizeHue(-10) === 350, normalizeHue(360) === 0.
 */
export function normalizeHue(h: number): number {
  return ((h % 360) + 360) % 360;
}
