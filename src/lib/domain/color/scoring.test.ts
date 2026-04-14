/**
 * Tests for scoreOutfit + proportionBonus (FARGE-05, FARGE-06).
 *
 * FARGE-05: average pair score + bonus cap at 100; pairHits length 3.
 * FARGE-06: 60-30-10 proportion bonus bounded in [0, MAX_BONUS]; uses OKLCH L
 *           (not HSL L) so differently-hued outfits at identical HSL L score
 *           differently — the canonical Pitfall 2 regression.
 *
 * The "near-target vs mismatched" test (e) asserts a monotonic preference
 * rather than a hand-crafted exact target hit: crafting an exact 0.6/0.3/0.1
 * across category × OKLCH L is brittle; the monotonic form is robust to
 * Phase 4 tuning of CATEGORY_VISUAL_WEIGHT.
 */
import { describe, expect, it } from 'vitest';

import { MAX_BONUS } from './constants';
import { proportionBonus, scoreOutfit } from './scoring';
import type { HSL } from './types';
import type { Kategori, Plagg } from '../outfit/types';

const plagg = (id: string, kategori: Kategori, hsl: HSL): Plagg => ({
  id,
  navn: id,
  kategori,
  hsl,
  createdAt: 0,
});

describe('scoreOutfit — FARGE-05', () => {
  it('avgPair = mean of 3 pair scores (triadisk trio → 90)', () => {
    const outfit = [
      plagg('top', 'overdel', { h: 0, s: 60, l: 50 }),
      plagg('bot', 'underdel', { h: 120, s: 60, l: 50 }),
      plagg('sho', 'sko', { h: 240, s: 60, l: 50 }),
    ];
    const result = scoreOutfit(outfit);
    expect(result.avgPair).toBeCloseTo(90, 6);
  });

  it('returns exactly 3 pairHits', () => {
    const outfit = [
      plagg('top', 'overdel', { h: 0, s: 60, l: 50 }),
      plagg('bot', 'underdel', { h: 120, s: 60, l: 50 }),
      plagg('sho', 'sko', { h: 240, s: 60, l: 50 }),
    ];
    const result = scoreOutfit(outfit);
    expect(result.pairHits).toHaveLength(3);
    for (const hit of result.pairHits) {
      expect(hit.rule).toBe('triadisk');
    }
  });

  it('total caps at 100 when avgPair + bonus exceeds 100', () => {
    // Triadisk trio avgPair=90, any non-trivial bonus → total capped at 100.
    const outfit = [
      plagg('top', 'overdel', { h: 0, s: 60, l: 50 }),
      plagg('bot', 'underdel', { h: 120, s: 60, l: 50 }),
      plagg('sho', 'sko', { h: 240, s: 60, l: 50 }),
    ];
    const result = scoreOutfit(outfit);
    expect(result.avgPair + result.bonus).toBeGreaterThan(100);
    expect(result.total).toBe(100);
  });

  it('total = avgPair + bonus when below cap', () => {
    // Dissonans trio → avgPair=40, bonus<=15 → well below cap.
    const outfit = [
      plagg('top', 'overdel', { h: 0, s: 60, l: 50 }),
      plagg('bot', 'underdel', { h: 80, s: 60, l: 50 }),
      plagg('sho', 'sko', { h: 200, s: 60, l: 50 }),
    ];
    const result = scoreOutfit(outfit);
    expect(result.avgPair + result.bonus).toBeLessThan(100);
    expect(result.total).toBeCloseTo(result.avgPair + result.bonus, 6);
  });
});

describe('proportionBonus — FARGE-06', () => {
  it('is bounded in [0, MAX_BONUS] over 20 pseudo-random outfits', () => {
    // Deterministic hash-based PRNG (Mulberry32) — no Math.random().
    const kategoriCycle: Kategori[] = ['overdel', 'underdel', 'sko'];
    let seed = 0xc0ffee;
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
    };
    for (let n = 0; n < 20; n++) {
      const outfit: Plagg[] = [0, 1, 2].map((i) =>
        plagg(`p${n}-${i}`, kategoriCycle[i] ?? 'overdel', {
          h: Math.floor(rand() * 360),
          s: Math.floor(rand() * 100),
          l: Math.floor(rand() * 100),
        }),
      );
      const b = proportionBonus(outfit);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(MAX_BONUS);
    }
  });

  it('near-target outfit has higher bonus than mismatched outfit', () => {
    // Mismatched: all same category (overdel) at same lightness → after
    // normalization proportions are ~[0.333, 0.333, 0.333] — far from 60/30/10.
    const mismatched = [
      plagg('a', 'overdel', { h: 0, s: 60, l: 50 }),
      plagg('b', 'overdel', { h: 0, s: 60, l: 50 }),
      plagg('c', 'overdel', { h: 0, s: 60, l: 50 }),
    ];
    // Near-target: categories span the three weight tiers (ytterplagg=0.5,
    // overdel=0.35, tilbehor=0.05) which normalizes toward ~0.56/0.39/0.06 —
    // much closer to 60/30/10 than flat 33s.
    const nearTarget = [
      plagg('a', 'ytterplagg', { h: 0, s: 60, l: 50 }),
      plagg('b', 'overdel', { h: 0, s: 60, l: 50 }),
      plagg('c', 'tilbehor', { h: 0, s: 60, l: 50 }),
    ];
    expect(proportionBonus(nearTarget)).toBeGreaterThan(proportionBonus(mismatched));
  });

  it('uses OKLCH L (not HSL L): yellow-dominant vs blue-dominant differ', () => {
    // Identical HSL L across all plagg for BOTH outfits.
    // A's overdel is yellow (h=60), B's overdel is blue (h=240). Yellow's OKLCH
    // L is ~0.82 vs blue's ~0.44 — after category weighting and normalization,
    // the per-plagg proportions differ by ~0.04 in the top slot, which flows
    // through to a detectable bonus difference.
    const outfitYellow = [
      plagg('top', 'overdel', { h: 60, s: 60, l: 50 }),
      plagg('bot', 'underdel', { h: 0, s: 60, l: 50 }),
      plagg('sho', 'sko', { h: 0, s: 60, l: 50 }),
    ];
    const outfitBlue = [
      plagg('top', 'overdel', { h: 240, s: 60, l: 50 }),
      plagg('bot', 'underdel', { h: 0, s: 60, l: 50 }),
      plagg('sho', 'sko', { h: 0, s: 60, l: 50 }),
    ];
    const bYellow = proportionBonus(outfitYellow);
    const bBlue = proportionBonus(outfitBlue);
    // Regression: if anyone "simplifies" to hsl.l the two outfits collapse to
    // identical bonuses. Require a non-trivial gap (>0.1 out of MAX_BONUS=15).
    expect(Math.abs(bYellow - bBlue)).toBeGreaterThan(0.1);
  });

  it('returns 0 when all perceived weights are zero (pure-black outfit)', () => {
    // HSL l=0 → OKLCH L=0 for every hue; category_weight * 0 = 0 across all 3.
    const outfit = [
      plagg('top', 'overdel', { h: 0, s: 0, l: 0 }),
      plagg('bot', 'underdel', { h: 0, s: 0, l: 0 }),
      plagg('sho', 'sko', { h: 0, s: 0, l: 0 }),
    ];
    expect(proportionBonus(outfit)).toBe(0);
  });
});

describe('scoreOutfit — purity + edge cases', () => {
  it('does not mutate the input array or plagg objects (deep-frozen)', () => {
    const top = Object.freeze(plagg('top', 'overdel', Object.freeze({ h: 0, s: 60, l: 50 })));
    const bot = Object.freeze(plagg('bot', 'underdel', Object.freeze({ h: 120, s: 60, l: 50 })));
    const sho = Object.freeze(plagg('sho', 'sko', Object.freeze({ h: 240, s: 60, l: 50 })));
    const outfit = Object.freeze([top, bot, sho]);
    expect(() => scoreOutfit(outfit as unknown as Plagg[])).not.toThrow();
  });

  it('all-black outfit scores 90+0 on pair-noytral-both and zero bonus', () => {
    const outfit = [
      plagg('top', 'overdel', { h: 0, s: 0, l: 0 }),
      plagg('bot', 'underdel', { h: 0, s: 0, l: 0 }),
      plagg('sho', 'sko', { h: 0, s: 0, l: 0 }),
    ];
    const result = scoreOutfit(outfit);
    expect(result.bonus).toBe(0);
    for (const hit of result.pairHits) {
      expect(hit.rule).toBe('noytral');
    }
    expect(result.avgPair).toBe(90); // NEUTRAL_BOTH_SCORE
    expect(result.total).toBe(90);
  });
});
