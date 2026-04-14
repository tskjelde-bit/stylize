/**
 * Public outfit / wardrobe types.
 *
 * Shared shape contract between Plans 02-04 and Phase 3 (garderobe-shell).
 * Keep this file pure — no functions, no store imports (FARGE-08).
 */

import type { HSL, HarmonyHit } from '../color/types';

export type Kategori = 'overdel' | 'underdel' | 'sko' | 'ytterplagg' | 'tilbehor';

export interface Plagg {
  id: string;
  navn: string;
  kategori: Kategori;
  hsl: HSL;
  createdAt: number;
}

export interface Outfit {
  /** [top, bottom, shoe] — exactly 3 entries in Phase 1. */
  plagg: Plagg[];
  /** 0..100, avgPair + bonus (capped). */
  score: number;
  /** 0..100, mean of the 3 pairHits scores. */
  avgPair: number;
  /** 0..15, 60-30-10 proportion bonus. */
  bonus: number;
  /** Exactly 3 entries, one per pair (top-bot, top-sho, bot-sho). */
  pairHits: HarmonyHit[];
  /** max(plagg.createdAt); used as tiebreak in Plan 04 sort. */
  newestCreatedAt: number;
}
