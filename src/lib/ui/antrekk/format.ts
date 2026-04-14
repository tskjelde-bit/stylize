/**
 * Display-only pure helpers for the Antrekk-card component tree.
 *
 * All Norwegian strings route through `nb.antrekk.*` — never hardcoded here
 * or in components. Rounding is integer (Math.round) so tie-scores render with
 * stable digit widths (OutfitCard applies `font-variant-numeric: tabular-nums`
 * on the headline to keep rank order visually steady).
 *
 * Consumers: ProportionBar, PlaggDotRow, HarmonyBreakdown, OutfitCard,
 * MissingCategoryHint, AntrekkView (Plan 04-03).
 */

import type { HSL, HarmonyRule } from '$lib/domain/color/types';
import type { Plagg } from '$lib/domain/outfit';
import { nb } from '$lib/i18n';

/** Norwegian label for every HarmonyRule variant — single lookup point. */
export function ruleLabel(rule: HarmonyRule): string {
  return nb.antrekk.regler[rule];
}

/** Integer score string for the Fraunces headline (0..100). */
export function formatScore(total: number): string {
  return Math.round(total).toString();
}

/** Integer pair-score string for HarmonyBreakdown rows. */
export function formatPairScore(score: number): string {
  return Math.round(score).toString();
}

/**
 * Modern space-separated `hsl()` syntax — matches PlaggCard.svelte convention.
 * Render-time only; upstream math already normalised H into [0, 360).
 */
export function hslToCss(hsl: HSL): string {
  return `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)`;
}

/**
 * Returns the required kategorier (overdel/underdel/sko) that are NOT present
 * in the wardrobe. ytterplagg + tilbehor are ignored — only the Phase 1 outfit
 * triple gates antrekk-generation (ANTR-07).
 *
 * Order is stable: ['overdel', 'underdel', 'sko']. Consumers render one
 * MissingCategoryHint per returned entry.
 */
export function missingCategories(
  plagg: Plagg[],
): Array<'overdel' | 'underdel' | 'sko'> {
  const required = ['overdel', 'underdel', 'sko'] as const;
  const have = new Set(plagg.map((p) => p.kategori));
  return required.filter((k) => !have.has(k));
}
