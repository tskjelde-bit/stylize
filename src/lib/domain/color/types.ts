/**
 * Public color types for the Fargemotor.
 *
 * No implementation lives here — only typed contracts. Plans 02-04 import
 * from this module and `constants.ts`; nothing else should be added.
 *
 * HSL units: h in [0, 360), s in [0, 100], l in [0, 100].
 * OKLCH units: l in [0, 1], c in [0, ~0.4], h in [0, 360).
 */

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface OKLCH {
  l: number;
  c: number;
  h: number;
}

export type NeutralKind = 'gray' | 'off-white' | 'near-black' | 'warm-earth' | 'cool-earth';

export type HarmonyRule =
  | 'komplementer'
  | 'triadisk'
  | 'split-komplementer'
  | 'analog'
  | 'monokromatisk'
  | 'noytral'
  | 'dissonans';

export type HarmonyHit =
  | { rule: 'komplementer'; delta: number; score: number }
  | { rule: 'triadisk'; delta: number; score: number }
  | { rule: 'split-komplementer'; delta: number; score: number }
  | { rule: 'analog'; delta: number; score: number }
  | { rule: 'monokromatisk'; deltaH: number; deltaL: number; score: number }
  | { rule: 'noytral'; kinds: [NeutralKind | null, NeutralKind | null]; score: number }
  | { rule: 'dissonans'; delta: number; score: number };
