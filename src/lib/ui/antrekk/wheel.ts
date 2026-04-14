/**
 * Pure helpers for ColorWheel.svelte.
 *
 * No Svelte, no DOM, no culori — just trig + lookup tables so the SVG
 * component stays skinny and the math is fully unit-tested.
 *
 * Wheel convention:
 *   - Hue 0° points UP (12 o'clock). Achieved by subtracting 90° before
 *     polar→Cartesian so cos(-90°)=0, sin(-90°)=-1 puts pure-red at the top.
 *   - Radius = saturation-as-unit × (size/2). Fully saturated plagg sit on
 *     the rim; grays-and-beige-family neutrals collapse to the center.
 *   - A plagg's `fill` always uses its RAW hsl. Only position responds to
 *     neutral classification, never the visual colour of the dot itself.
 */
import { normalizeForScoring } from '$lib/domain/color/normalize';
import type { HarmonyRule } from '$lib/domain/color/types';
import type { Plagg } from '$lib/domain/outfit';

export interface DotXY {
  cx: number;
  cy: number;
  /** Raw-hsl CSS colour for the dot fill. */
  fill: string;
}

/**
 * Map a plagg to its (cx, cy, fill) on a square wheel of side `size`.
 *
 * Chromatic plagg sit at (effectiveHue − 90°, saturation·radius); neutrals
 * (any `neutralKind !== null`) collapse to the wheel's centre.
 */
export function plaggToPoint(plagg: Plagg, size: number): DotXY {
  const view = normalizeForScoring(plagg.hsl);
  const radius = size / 2;
  // Neutrals collapse to center; chromatic use raw saturation as radius fraction.
  const satUnit = view.neutralKind !== null ? 0 : plagg.hsl.s / 100;
  // Subtract 90° so hue 0° points UP (Adobe Color convention).
  const hueRad = ((view.effectiveHue - 90) * Math.PI) / 180;
  return {
    cx: radius + radius * satUnit * Math.cos(hueRad),
    cy: radius + radius * satUnit * Math.sin(hueRad),
    fill: `hsl(${plagg.hsl.h} ${plagg.hsl.s}% ${plagg.hsl.l}%)`,
  };
}

/**
 * Chord endpoint index pairs. Mirrors `scoreOutfit`'s pair order so
 * `pairHits[i]` pairs with `plagg[PAIR_INDICES[i][0]]` / `plagg[PAIR_INDICES[i][1]]`.
 *
 * Order: [top-bot, top-sho, bot-sho].
 */
export const PAIR_INDICES = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const satisfies ReadonlyArray<readonly [number, number]>;

/**
 * HarmonyRule → stroke colour. All values are `var(--color-*)` tokens; no
 * hex literals (Phase-4 Pitfall 11 — chord colours must inherit from the
 * editorial palette in `app.css`).
 */
export const CHORD_STROKE: Record<HarmonyRule, string> = {
  komplementer: 'var(--color-bone)',
  triadisk: 'var(--color-text)',
  'split-komplementer': 'var(--color-bone-dim)',
  analog: 'var(--color-text-dim)',
  monokromatisk: 'var(--color-text-quiet)',
  noytral: 'var(--color-text-quiet)',
  dissonans: 'var(--color-text-quiet)',
};

/**
 * HarmonyRule → stroke-dasharray. Only noytral + dissonans render as dashed;
 * every other rule is solid (`undefined` → SVG default).
 */
export const CHORD_DASH: Record<HarmonyRule, string | undefined> = {
  komplementer: undefined,
  triadisk: undefined,
  'split-komplementer': undefined,
  analog: undefined,
  monokromatisk: undefined,
  noytral: '4 4',
  dissonans: '4 4',
};
