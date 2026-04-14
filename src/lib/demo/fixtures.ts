/**
 * Demo wardrobe fixture consumed by Plan 04 (ranker) and npm run demo.
 *
 * 14 plagg total: 5 overdeler + 5 underdeler + 4 sko. The wardrobe spans
 * near-black (L<=10), off-white (L>=95), warm-earth (beige/camel/sand),
 * cool-earth (navy/marineblå), and chromatic items covering >60 deg of hue
 * range so every harmony rule has at least one positive case.
 *
 * Determinism: BASE is a fixed UTC millisecond; each plagg gets
 * createdAt = BASE + i (i = 1..14). This lets Plan 04's newestCreatedAt
 * tiebreak test assert exact ordering without date mocking.
 *
 * No Date.now(), no Math.random() anywhere (RESEARCH Pitfall 7).
 */

import type { Plagg } from '$lib/domain/outfit/types';

const BASE = new Date('2026-01-01T00:00:00Z').getTime();

export const fixtureWardrobe: Plagg[] = [
  // --- 5 overdeler (i = 1..5) ---
  { id: 'top-1', navn: 'Hvit skjorte', kategori: 'overdel', hsl: { h: 0, s: 0, l: 96 }, createdAt: BASE + 1 },
  { id: 'top-2', navn: 'Navy genser', kategori: 'overdel', hsl: { h: 220, s: 35, l: 25 }, createdAt: BASE + 2 },
  { id: 'top-3', navn: 'Kamel blazer', kategori: 'overdel', hsl: { h: 30, s: 40, l: 55 }, createdAt: BASE + 3 },
  { id: 'top-4', navn: 'Burgunder t-skjorte', kategori: 'overdel', hsl: { h: 350, s: 55, l: 35 }, createdAt: BASE + 4 },
  { id: 'top-5', navn: 'Lysegrå hettegenser', kategori: 'overdel', hsl: { h: 0, s: 3, l: 75 }, createdAt: BASE + 5 },

  // --- 5 underdeler (i = 6..10) ---
  { id: 'bot-1', navn: 'Sort chinos', kategori: 'underdel', hsl: { h: 0, s: 0, l: 8 }, createdAt: BASE + 6 },
  { id: 'bot-2', navn: 'Kakibuks', kategori: 'underdel', hsl: { h: 35, s: 20, l: 55 }, createdAt: BASE + 7 },
  { id: 'bot-3', navn: 'Marineblå dongeri', kategori: 'underdel', hsl: { h: 220, s: 40, l: 30 }, createdAt: BASE + 8 },
  { id: 'bot-4', navn: 'Beige cargo', kategori: 'underdel', hsl: { h: 40, s: 15, l: 70 }, createdAt: BASE + 9 },
  { id: 'bot-5', navn: 'Mørk oliven', kategori: 'underdel', hsl: { h: 75, s: 25, l: 30 }, createdAt: BASE + 10 },

  // --- 4 sko (i = 11..14) ---
  { id: 'sho-1', navn: 'Hvite sneakers', kategori: 'sko', hsl: { h: 0, s: 0, l: 95 }, createdAt: BASE + 11 },
  { id: 'sho-2', navn: 'Brune chelseas', kategori: 'sko', hsl: { h: 25, s: 45, l: 30 }, createdAt: BASE + 12 },
  { id: 'sho-3', navn: 'Sort derby', kategori: 'sko', hsl: { h: 0, s: 0, l: 5 }, createdAt: BASE + 13 },
  { id: 'sho-4', navn: 'Grå runners', kategori: 'sko', hsl: { h: 0, s: 2, l: 45 }, createdAt: BASE + 14 },
];
