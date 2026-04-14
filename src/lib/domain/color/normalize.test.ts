/**
 * Tests for normalizeForScoring (FARGE-07).
 *
 * Collapses phantom hues (near-black / off-white / ultra-low-saturation) to
 * effectiveHue=0 so Plan 03 scoring never treats two blacks as "triadic".
 *
 * Warm-earth and cool-earth keep their hue — their hue is visually meaningful
 * for display consumers AND for the scoring neutral pair logic.
 */
import { describe, expect, it } from 'vitest';
import { normalizeForScoring, type ScoringView } from './normalize';

describe('normalizeForScoring — phantom-hue collapse', () => {
  it('near-black collapses effectiveHue to 0 (preserves raw hsl)', () => {
    const input = { h: 240, s: 30, l: 8 };
    const result: ScoringView = normalizeForScoring(input);
    expect(result).toEqual({
      neutralKind: 'near-black',
      effectiveHue: 0,
      hsl: { h: 240, s: 30, l: 8 },
    });
  });

  it('two near-blacks with different stored hues both yield effectiveHue=0', () => {
    const a = normalizeForScoring({ h: 0, s: 0, l: 5 });
    const b = normalizeForScoring({ h: 240, s: 0, l: 5 });
    expect(a.neutralKind).toBe('near-black');
    expect(b.neutralKind).toBe('near-black');
    expect(a.effectiveHue).toBe(0);
    expect(b.effectiveHue).toBe(0);
  });

  it('off-white collapses effectiveHue to 0', () => {
    const result = normalizeForScoring({ h: 50, s: 5, l: 97 });
    expect(result.neutralKind).toBe('off-white');
    expect(result.effectiveHue).toBe(0);
  });

  it('low-saturation (S<=5) coerces to gray with effectiveHue=0 even if hue looks chromatic', () => {
    const result = normalizeForScoring({ h: 100, s: 3, l: 50 });
    expect(result.neutralKind).toBe('gray');
    expect(result.effectiveHue).toBe(0);
  });
});

describe('normalizeForScoring — non-collapsed passthrough', () => {
  it('saturated chromatic color passes through with its hue', () => {
    const input = { h: 180, s: 80, l: 50 };
    const result = normalizeForScoring(input);
    expect(result).toEqual({
      neutralKind: null,
      effectiveHue: 180,
      hsl: { h: 180, s: 80, l: 50 },
    });
  });

  it('warm-earth retains its hue (beige/camel are visually chromatic)', () => {
    const input = { h: 35, s: 20, l: 70 };
    const result = normalizeForScoring(input);
    expect(result).toEqual({
      neutralKind: 'warm-earth',
      effectiveHue: 35,
      hsl: { h: 35, s: 20, l: 70 },
    });
  });

  it('cool-earth retains its hue (navy/slate keep meaningful hue)', () => {
    const input = { h: 220, s: 20, l: 25 };
    const result = normalizeForScoring(input);
    expect(result.neutralKind).toBe('cool-earth');
    expect(result.effectiveHue).toBe(220);
  });
});

describe('normalizeForScoring — raw hsl preservation', () => {
  it('does not mutate input object', () => {
    const input = { h: 240, s: 30, l: 8 };
    const snapshot = { ...input };
    normalizeForScoring(input);
    expect(input).toEqual(snapshot);
  });

  it('returned hsl deep-equals the input for all branches', () => {
    const cases = [
      { h: 0, s: 0, l: 5 },
      { h: 50, s: 5, l: 97 },
      { h: 100, s: 3, l: 50 },
      { h: 180, s: 80, l: 50 },
      { h: 35, s: 20, l: 70 },
      { h: 220, s: 20, l: 25 },
    ];
    for (const c of cases) {
      expect(normalizeForScoring(c).hsl).toEqual(c);
    }
  });
});

describe('normalizeForScoring — priority order', () => {
  it('near-black wins over gray at L=8, S=3', () => {
    expect(normalizeForScoring({ h: 0, s: 3, l: 8 }).neutralKind).toBe('near-black');
  });
});
