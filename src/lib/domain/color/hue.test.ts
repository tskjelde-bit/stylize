/**
 * Tests for hueDistance + normalizeHue (FARGE-01).
 *
 * Oracle: tests/fixtures/seam-crossing.json — every entry is asserted.
 * Plus synthetic property-style cases and boundary checks.
 *
 * These functions are pure math primitives. They MUST NOT import from
 * constants.ts (no tunable thresholds — 360 and 180 are intrinsic to hue math).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hueDistance, normalizeHue } from './hue';

interface SeamFixture {
  a: number;
  b: number;
  expected: number;
  label: string;
}

const seamFixtures: SeamFixture[] = JSON.parse(
  readFileSync(new URL('../../../../tests/fixtures/seam-crossing.json', import.meta.url), 'utf8'),
) as SeamFixture[];

describe('hueDistance — fixture oracle (seam-crossing.json)', () => {
  it.each(seamFixtures)(
    'hueDistance($a, $b) === $expected  ($label)',
    ({ a, b, expected }) => {
      expect(hueDistance(a, b)).toBe(expected);
    },
  );
});

describe('hueDistance — properties', () => {
  it('is commutative', () => {
    expect(hueDistance(50, 200)).toBe(hueDistance(200, 50));
    expect(hueDistance(5, 355)).toBe(hueDistance(355, 5));
    expect(hueDistance(179, 181)).toBe(hueDistance(181, 179));
    expect(hueDistance(0, 0)).toBe(hueDistance(0, 0));
  });

  it('returns 0 for identical hues across wrap multiples of 360', () => {
    expect(hueDistance(0, 360)).toBe(0);
    expect(hueDistance(720, 360)).toBe(0);
    expect(hueDistance(360, 720)).toBe(0);
    expect(hueDistance(90, 450)).toBe(0);
  });

  it('returns value in [0, 180] across a dense 17/23-coprime grid', () => {
    for (let a = 0; a < 360; a += 17) {
      for (let b = 0; b < 360; b += 23) {
        const d = hueDistance(a, b);
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(180);
      }
    }
  });

  it('handles negative hues by wrapping', () => {
    expect(hueDistance(-10, 10)).toBe(20);
    expect(hueDistance(-350, 10)).toBe(0);
    expect(hueDistance(-5, 355)).toBe(0);
  });
});

describe('normalizeHue', () => {
  it('wraps >= 360 into [0, 360)', () => {
    expect(normalizeHue(370)).toBe(10);
    expect(normalizeHue(720)).toBe(0);
    expect(normalizeHue(450)).toBe(90);
  });

  it('wraps negatives into [0, 360)', () => {
    expect(normalizeHue(-10)).toBe(350);
    expect(normalizeHue(-350)).toBe(10);
    expect(normalizeHue(-720)).toBe(0);
  });

  it('is identity for values already in range', () => {
    expect(normalizeHue(0)).toBe(0);
    expect(normalizeHue(180)).toBe(180);
    expect(normalizeHue(359)).toBe(359);
  });

  it('maps 360 to 0 (half-open interval)', () => {
    expect(normalizeHue(360)).toBe(0);
  });
});
