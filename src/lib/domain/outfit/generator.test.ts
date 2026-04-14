/**
 * Tests for generateOutfits (Plan 04 / ANTR-01, ANTR-02, ANTR-03).
 *
 * Coverage:
 *   - ANTR-01 Cartesian product count over (overdel × underdel) pairs with auto-shoe collapse
 *   - ANTR-02 auto-best-shoe (argmax of scoreOutfit.total) + determinism
 *   - ANTR-03 sort (score desc, newestCreatedAt desc tiebreak) and ≤12 cap
 *   - Empty-category guards (no tops / no bottoms / no shoes / only ytterplagg+tilbehor)
 *   - Input immutability (deepFreeze)
 *   - newestCreatedAt = max(top, bottom, shoe)
 *   - Fixture smoke: komplementer + (triadisk|analog) + noytral all appear among top-12 hits
 */
import { describe, expect, it } from 'vitest';

import { fixtureWardrobe } from '$lib/demo/fixtures';
import type { Plagg } from './types';
import { generateOutfits } from './generator';

/** Recursively freeze an object and all its nested values. */
function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  for (const key of Object.keys(value as object)) {
    const v = (value as Record<string, unknown>)[key];
    if (v !== null && typeof v === 'object' && !Object.isFrozen(v)) {
      deepFreeze(v);
    }
  }
  return Object.freeze(value);
}

const BASE = new Date('2026-01-01T00:00:00Z').getTime();

describe('generateOutfits — ANTR-01 Cartesian count', () => {
  it('covers every (top, bottom) pair (3×2=6 pairs, 2 shoes collapse to 1 per pair)', () => {
    const mini: Plagg[] = [
      { id: 't1', navn: 'T1', kategori: 'overdel', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 1 },
      { id: 't2', navn: 'T2', kategori: 'overdel', hsl: { h: 120, s: 50, l: 50 }, createdAt: BASE + 2 },
      { id: 't3', navn: 'T3', kategori: 'overdel', hsl: { h: 240, s: 50, l: 50 }, createdAt: BASE + 3 },
      { id: 'b1', navn: 'B1', kategori: 'underdel', hsl: { h: 30, s: 50, l: 50 }, createdAt: BASE + 4 },
      { id: 'b2', navn: 'B2', kategori: 'underdel', hsl: { h: 200, s: 50, l: 50 }, createdAt: BASE + 5 },
      { id: 's1', navn: 'S1', kategori: 'sko', hsl: { h: 0, s: 0, l: 8 }, createdAt: BASE + 6 },
      { id: 's2', navn: 'S2', kategori: 'sko', hsl: { h: 0, s: 0, l: 95 }, createdAt: BASE + 7 },
    ];
    expect(generateOutfits(mini).length).toBe(6);
  });

  it('caps the fixture wardrobe (5×5=25 pairs) to 12', () => {
    expect(generateOutfits(fixtureWardrobe).length).toBe(12);
  });
});

describe('generateOutfits — ANTR-02 auto-best-shoe', () => {
  it('picks the shoe that maximizes scoreOutfit.total (complementary beats monochrome-dissonance)', () => {
    // top + bottom both teal (h=180). Shoe A = teal (near-identical hue, low dL → dissonans),
    // Shoe B = red (h=0, complementary to teal). Expect Shoe B wins.
    const wardrobe: Plagg[] = [
      { id: 'top', navn: 'Teal top', kategori: 'overdel', hsl: { h: 180, s: 50, l: 50 }, createdAt: BASE + 1 },
      { id: 'bot', navn: 'Teal bot', kategori: 'underdel', hsl: { h: 180, s: 50, l: 50 }, createdAt: BASE + 2 },
      { id: 'shoeA', navn: 'Teal shoe', kategori: 'sko', hsl: { h: 180, s: 50, l: 50 }, createdAt: BASE + 3 },
      { id: 'shoeB', navn: 'Red shoe', kategori: 'sko', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 4 },
    ];
    const [outfit] = generateOutfits(wardrobe);
    expect(outfit).toBeDefined();
    expect(outfit?.plagg[2]?.id).toBe('shoeB');
  });

  it('is deterministic (two runs produce deep-equal results)', () => {
    const a = generateOutfits(fixtureWardrobe);
    const b = generateOutfits(fixtureWardrobe);
    expect(a).toEqual(b);
  });
});

describe('generateOutfits — ANTR-03 ranking', () => {
  it('sorts by score descending (non-increasing)', () => {
    const result = generateOutfits(fixtureWardrobe);
    for (let i = 0; i < result.length - 1; i++) {
      const a = result[i];
      const b = result[i + 1];
      expect(a).toBeDefined();
      expect(b).toBeDefined();
      if (a && b) expect(a.score).toBeGreaterThanOrEqual(b.score);
    }
  });

  it('tiebreaks identical scores by newestCreatedAt desc', () => {
    // Symmetric colors → identical pair scores. Give one combo a newer createdAt.
    // We need DIFFERENT (top, bottom) pairs (auto-shoe collapses per pair) with
    // the same score. Construct: two tops at h=0, two bottoms at h=120, one shoe.
    // Every (top, bot) pair has d=120 (triadisk center) and identical S/L → score 90.
    // The only differentiator will be newestCreatedAt.
    const wardrobe: Plagg[] = [
      { id: 't1', navn: 'Red old', kategori: 'overdel', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 1 },
      { id: 't2', navn: 'Red new', kategori: 'overdel', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 100 },
      { id: 'b1', navn: 'Green old', kategori: 'underdel', hsl: { h: 120, s: 50, l: 50 }, createdAt: BASE + 2 },
      { id: 'b2', navn: 'Green new', kategori: 'underdel', hsl: { h: 120, s: 50, l: 50 }, createdAt: BASE + 50 },
      { id: 's1', navn: 'Blue', kategori: 'sko', hsl: { h: 240, s: 50, l: 50 }, createdAt: BASE + 3 },
    ];
    const result = generateOutfits(wardrobe);
    // 4 outfits; all identical pair scores; sorted by newestCreatedAt desc.
    expect(result.length).toBe(4);
    const newestCreatedAts = result.map((o) => o.newestCreatedAt);
    for (let i = 0; i < newestCreatedAts.length - 1; i++) {
      const x = newestCreatedAts[i];
      const y = newestCreatedAts[i + 1];
      if (x !== undefined && y !== undefined) expect(x).toBeGreaterThanOrEqual(y);
    }
    // Top of list must include t2 (BASE+100).
    expect(result[0]?.newestCreatedAt).toBe(BASE + 100);
  });

  it('caps result length at 12 (never more)', () => {
    expect(generateOutfits(fixtureWardrobe).length).toBeLessThanOrEqual(12);
  });

  it('returns fewer entries when candidates < 12', () => {
    const mini: Plagg[] = [
      { id: 't1', navn: 'T1', kategori: 'overdel', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 1 },
      { id: 'b1', navn: 'B1', kategori: 'underdel', hsl: { h: 120, s: 50, l: 50 }, createdAt: BASE + 2 },
      { id: 'b2', navn: 'B2', kategori: 'underdel', hsl: { h: 60, s: 50, l: 50 }, createdAt: BASE + 3 },
      { id: 's1', navn: 'S1', kategori: 'sko', hsl: { h: 0, s: 0, l: 8 }, createdAt: BASE + 4 },
    ];
    expect(generateOutfits(mini).length).toBe(2);
  });
});

describe('generateOutfits — empty-category guards', () => {
  it('returns [] for empty wardrobe', () => {
    expect(generateOutfits([])).toEqual([]);
  });

  it('returns [] when wardrobe has only tops', () => {
    const only: Plagg[] = [
      { id: 't1', navn: 'T1', kategori: 'overdel', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 1 },
    ];
    expect(generateOutfits(only)).toEqual([]);
  });

  it('returns [] when wardrobe has tops + bottoms but no shoes', () => {
    const noShoes: Plagg[] = [
      { id: 't1', navn: 'T1', kategori: 'overdel', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 1 },
      { id: 'b1', navn: 'B1', kategori: 'underdel', hsl: { h: 120, s: 50, l: 50 }, createdAt: BASE + 2 },
    ];
    expect(generateOutfits(noShoes)).toEqual([]);
  });

  it('returns [] when wardrobe has only ytterplagg and tilbehor', () => {
    const outerAccessoriesOnly: Plagg[] = [
      { id: 'y1', navn: 'Y1', kategori: 'ytterplagg', hsl: { h: 0, s: 50, l: 50 }, createdAt: BASE + 1 },
      { id: 'a1', navn: 'A1', kategori: 'tilbehor', hsl: { h: 120, s: 50, l: 50 }, createdAt: BASE + 2 },
    ];
    expect(generateOutfits(outerAccessoriesOnly)).toEqual([]);
  });
});

describe('generateOutfits — input immutability', () => {
  it('does not mutate a deep-frozen wardrobe', () => {
    const frozen = deepFreeze(structuredClone(fixtureWardrobe));
    expect(() => generateOutfits(frozen)).not.toThrow();
  });
});

describe('generateOutfits — newestCreatedAt correctness', () => {
  it('equals max(top.createdAt, bottom.createdAt, shoe.createdAt) for each outfit', () => {
    const result = generateOutfits(fixtureWardrobe);
    for (const outfit of result) {
      const [top, bot, sho] = outfit.plagg;
      expect(top).toBeDefined();
      expect(bot).toBeDefined();
      expect(sho).toBeDefined();
      if (top && bot && sho) {
        expect(outfit.newestCreatedAt).toBe(Math.max(top.createdAt, bot.createdAt, sho.createdAt));
      }
    }
  });
});

describe('generateOutfits — engine rule-diversity smoke', () => {
  it('across a chromatic wardrobe produces komp, triad/analog, AND noytral pairHits', () => {
    // The fixture wardrobe is neutral-heavy (hvit, grå, sort sko + chinos etc.),
    // so noytral dominates the top-12 (all-neutral pairs score 90 + high bonus).
    // This is CORRECT behaviour — but it means rule diversity must be proven
    // against a purpose-built chromatic wardrobe. This smoke test exercises the
    // full classifier range end-to-end via the generator.
    const chromatic: Plagg[] = [
      // Two saturated tops: red (h=0) and orange (h=30).
      { id: 't-red', navn: 'Rød', kategori: 'overdel', hsl: { h: 0, s: 70, l: 50 }, createdAt: BASE + 1 },
      { id: 't-ora', navn: 'Oransje', kategori: 'overdel', hsl: { h: 30, s: 70, l: 50 }, createdAt: BASE + 2 },
      // Two saturated bottoms: cyan (komp to red), green (triad to red), plus a neutral for noytral.
      { id: 'b-cya', navn: 'Cyan', kategori: 'underdel', hsl: { h: 180, s: 70, l: 50 }, createdAt: BASE + 3 },
      { id: 'b-grn', navn: 'Grønn', kategori: 'underdel', hsl: { h: 120, s: 70, l: 50 }, createdAt: BASE + 4 },
      { id: 'b-blk', navn: 'Sort', kategori: 'underdel', hsl: { h: 0, s: 0, l: 5 }, createdAt: BASE + 5 },
      // Shoes spread across hues.
      { id: 's-blu', navn: 'Blå', kategori: 'sko', hsl: { h: 240, s: 70, l: 50 }, createdAt: BASE + 6 },
      { id: 's-mag', navn: 'Magenta', kategori: 'sko', hsl: { h: 300, s: 70, l: 50 }, createdAt: BASE + 7 },
    ];
    const result = generateOutfits(chromatic);
    const rules = new Set<string>();
    for (const outfit of result) {
      for (const hit of outfit.pairHits) rules.add(hit.rule);
    }
    expect(rules.has('komplementer') || rules.has('split-komplementer')).toBe(true);
    expect(rules.has('triadisk') || rules.has('analog')).toBe(true);
    expect(rules.has('noytral')).toBe(true);
  });
});
