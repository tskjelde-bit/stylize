/**
 * Tests for classifyNeutral (FARGE-02).
 *
 * Oracle: tests/fixtures/neutrals.json — every entry (31 total) is asserted.
 * Plus band-boundary assertions and a priority-order regression.
 *
 * Fixtures are the oracle: if a fixture fails, the implementation is wrong.
 * Do NOT tune fixture values to make a buggy implementation pass.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classifyNeutral } from './neutral';
import type { HSL, NeutralKind } from './types';

interface NeutralFixture {
  hsl: HSL;
  expectedKind: NeutralKind | null;
  label: string;
}

const fixtures: NeutralFixture[] = JSON.parse(
  readFileSync(new URL('../../../../tests/fixtures/neutrals.json', import.meta.url), 'utf8'),
) as NeutralFixture[];

describe('classifyNeutral — fixture oracle (neutrals.json)', () => {
  it.each(fixtures)(
    '$label → $expectedKind',
    ({ hsl, expectedKind }) => {
      expect(classifyNeutral(hsl)).toBe(expectedKind);
    },
  );
});

describe('classifyNeutral — band boundary assertions', () => {
  it('L=10 is still near-black (inclusive upper edge)', () => {
    expect(classifyNeutral({ h: 0, s: 0, l: 10 })).toBe('near-black');
  });

  it('L=11 is no longer near-black', () => {
    expect(classifyNeutral({ h: 0, s: 0, l: 11 })).not.toBe('near-black');
  });

  it('L=95 qualifies as off-white (inclusive lower edge)', () => {
    expect(classifyNeutral({ h: 0, s: 0, l: 95 })).toBe('off-white');
  });

  it('L=50, S=0 is well inside gray', () => {
    expect(classifyNeutral({ h: 0, s: 0, l: 50 })).toBe('gray');
  });

  it('H=35, S=15, L=60 sits inside warm-earth', () => {
    expect(classifyNeutral({ h: 35, s: 15, l: 60 })).toBe('warm-earth');
  });

  it('H=220, S=15, L=25 sits inside cool-earth', () => {
    expect(classifyNeutral({ h: 220, s: 15, l: 25 })).toBe('cool-earth');
  });

  it('saturated green (H=100, S=50, L=50) is NOT neutral', () => {
    expect(classifyNeutral({ h: 100, s: 50, l: 50 })).toBeNull();
  });
});

describe('classifyNeutral — priority order', () => {
  it('near-black wins over gray when L<=10 AND S<=8 both match', () => {
    // L=8 qualifies as near-black; S=3 would also match gray — but near-black is rule 1.
    expect(classifyNeutral({ h: 0, s: 3, l: 8 })).toBe('near-black');
  });

  it('off-white wins over gray when L>=95 AND S<=8 both match', () => {
    // L=96 qualifies as off-white; S=2 would also match gray — but off-white is rule 2.
    expect(classifyNeutral({ h: 0, s: 2, l: 96 })).toBe('off-white');
  });
});
