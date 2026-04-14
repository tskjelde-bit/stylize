/**
 * Tests for matchPair — the priority-ordered harmony matcher (FARGE-03, FARGE-04).
 *
 * Each rule has at least one center-case + one edge-case. Priority ordering is
 * pinned by dedicated tests (neutral wins over komplementer; monochromatic wins
 * over analog at d=10). Symmetry is asserted across every fixture pair. The
 * falloff math is pinned by a numeric test that will break if anyone retunes
 * COMP_CENTER, COMP_TOLERANCE, COMP_MAX, or COMP_EDGE without updating the
 * assertion — this is intentional.
 */
import { describe, expect, it } from 'vitest';

import {
  ANALOG_EDGE,
  ANALOG_MAX,
  COMP_EDGE,
  COMP_MAX,
  DISSONANCE_SCORE,
  MONO_SCORE,
  NEUTRAL_BOTH_SCORE,
  NEUTRAL_ONE_SCORE,
  SPLIT_MAX,
  TRIAD_EDGE,
  TRIAD_MAX,
} from './constants';
import { matchPair } from './harmony';
import type { HSL } from './types';

// Canonical chromatic baseline at medium S + L — used when only the hue matters.
const chromatic = (h: number): HSL => ({ h, s: 60, l: 50 });

describe('matchPair — per-rule coverage', () => {
  it('noytral (both): two neutrals score NEUTRAL_BOTH_SCORE', () => {
    const hit = matchPair({ h: 0, s: 0, l: 5 }, { h: 0, s: 0, l: 95 });
    expect(hit.rule).toBe('noytral');
    if (hit.rule === 'noytral') {
      expect(hit.kinds).toEqual(['near-black', 'off-white']);
      expect(hit.score).toBe(NEUTRAL_BOTH_SCORE);
    }
  });

  it('noytral (one-side): neutral + chromatic scores NEUTRAL_ONE_SCORE', () => {
    const hit = matchPair({ h: 0, s: 0, l: 5 }, { h: 180, s: 80, l: 50 });
    expect(hit.rule).toBe('noytral');
    if (hit.rule === 'noytral') {
      expect(hit.kinds).toEqual(['near-black', null]);
      expect(hit.score).toBe(NEUTRAL_ONE_SCORE);
    }
  });

  it('monokromatisk: d<=10 and dL>=15 → MONO_SCORE', () => {
    // d=5, dL=40 passes MONO_MIN_SL_DELTA
    const hit = matchPair({ h: 200, s: 80, l: 30 }, { h: 205, s: 30, l: 70 });
    expect(hit.rule).toBe('monokromatisk');
    if (hit.rule === 'monokromatisk') {
      expect(hit.score).toBe(MONO_SCORE);
    }
  });

  it('monokromatisk NEGATIVE: d<=10 but S/L too close → falls through to dissonans', () => {
    // d=5, dS=5, dL=2 — fails MONO_MIN_SL_DELTA. d=5 is OUTSIDE analog [10..50] → dissonans.
    const hit = matchPair({ h: 200, s: 80, l: 50 }, { h: 205, s: 85, l: 52 });
    expect(hit.rule).toBe('dissonans');
  });

  it('analog at center (d=30): ANALOG_MAX', () => {
    const hit = matchPair(chromatic(20), chromatic(50));
    expect(hit.rule).toBe('analog');
    if (hit.rule === 'analog') {
      expect(hit.delta).toBe(30);
      expect(hit.score).toBeCloseTo(ANALOG_MAX, 6);
    }
  });

  it('analog at edge (d=50): ANALOG_EDGE', () => {
    const hit = matchPair(chromatic(20), chromatic(70));
    expect(hit.rule).toBe('analog');
    if (hit.rule === 'analog') {
      expect(hit.delta).toBe(50);
      expect(hit.score).toBeCloseTo(ANALOG_EDGE, 6);
    }
  });

  it('triadisk at center (d=120): TRIAD_MAX', () => {
    const hit = matchPair(chromatic(0), chromatic(120));
    expect(hit.rule).toBe('triadisk');
    if (hit.rule === 'triadisk') {
      expect(hit.delta).toBe(120);
      expect(hit.score).toBeCloseTo(TRIAD_MAX, 6);
    }
  });

  it('triadisk at edge (d=145): TRIAD_EDGE', () => {
    const hit = matchPair(chromatic(0), chromatic(145));
    expect(hit.rule).toBe('triadisk');
    if (hit.rule === 'triadisk') {
      expect(hit.delta).toBe(145);
      expect(hit.score).toBeCloseTo(TRIAD_EDGE, 6);
    }
  });

  it('split-komplementer at center (d=150): SPLIT_MAX', () => {
    const hit = matchPair(chromatic(0), chromatic(150));
    expect(hit.rule).toBe('split-komplementer');
    if (hit.rule === 'split-komplementer') {
      expect(hit.delta).toBe(150);
      expect(hit.score).toBeCloseTo(SPLIT_MAX, 6);
    }
  });

  it('komplementer at center (d=180, seam-crossing): COMP_MAX', () => {
    // H=10 vs H=190 → |10-190|=180, seam shortest arc = 180. Regression for hueDistance.
    const hit = matchPair(chromatic(10), chromatic(190));
    expect(hit.rule).toBe('komplementer');
    if (hit.rule === 'komplementer') {
      expect(hit.delta).toBe(180);
      expect(hit.score).toBeCloseTo(COMP_MAX, 6);
    }
  });

  it('komplementer at edge (d=155): COMP_EDGE', () => {
    const hit = matchPair(chromatic(10), chromatic(165));
    expect(hit.rule).toBe('komplementer');
    if (hit.rule === 'komplementer') {
      expect(hit.delta).toBe(155);
      expect(hit.score).toBeCloseTo(COMP_EDGE, 6);
    }
  });

  it('dissonans: d=80, outside every rule window → DISSONANCE_SCORE', () => {
    const hit = matchPair(chromatic(0), chromatic(80));
    expect(hit.rule).toBe('dissonans');
    if (hit.rule === 'dissonans') {
      expect(hit.delta).toBe(80);
      expect(hit.score).toBe(DISSONANCE_SCORE);
    }
  });
});

describe('matchPair — priority ordering', () => {
  it('neutral wins over komplementer when at least one side is neutral', () => {
    // d=180 would be komplementer; but a is near-black → noytral MUST fire.
    const hit = matchPair({ h: 0, s: 0, l: 5 }, { h: 180, s: 80, l: 50 });
    expect(hit.rule).toBe('noytral');
  });

  it('monokromatisk wins over analog when d=10 (shared boundary)', () => {
    // d=10 passes both the mono ceiling (<=10) and the analog floor (>=10).
    // Mono must fire first. dL=40 clears MONO_MIN_SL_DELTA.
    const hit = matchPair({ h: 0, s: 60, l: 30 }, { h: 10, s: 60, l: 70 });
    expect(hit.rule).toBe('monokromatisk');
  });
});

describe('matchPair — linear falloff math', () => {
  it('komplementer at d=168 yields exactly 83.0 (deviation 12, t=0.48)', () => {
    // d = hueDistance(0, 168) = 168. deviation = |168-180| = 12. t = 12/25 = 0.48.
    // score = 95 - 0.48*(95-70) = 95 - 12 = 83.0.
    const hit = matchPair(chromatic(0), chromatic(168));
    expect(hit.rule).toBe('komplementer');
    if (hit.rule === 'komplementer') {
      expect(hit.delta).toBe(168);
      expect(hit.score).toBeCloseTo(83.0, 6);
    }
  });
});

describe('matchPair — symmetry', () => {
  // Every ordered pair in the suite must yield the same rule AND score when swapped.
  const cases: Array<[string, HSL, HSL]> = [
    ['noytral-both', { h: 0, s: 0, l: 5 }, { h: 0, s: 0, l: 95 }],
    ['noytral-one', { h: 0, s: 0, l: 5 }, { h: 180, s: 80, l: 50 }],
    ['monokromatisk', { h: 200, s: 80, l: 30 }, { h: 205, s: 30, l: 70 }],
    ['mono-negative', { h: 200, s: 80, l: 50 }, { h: 205, s: 85, l: 52 }],
    ['analog-center', chromatic(20), chromatic(50)],
    ['analog-edge', chromatic(20), chromatic(70)],
    ['triadisk-center', chromatic(0), chromatic(120)],
    ['triadisk-edge', chromatic(0), chromatic(145)],
    ['split', chromatic(0), chromatic(150)],
    ['komp-center', chromatic(10), chromatic(190)],
    ['komp-edge', chromatic(10), chromatic(165)],
    ['dissonans', chromatic(0), chromatic(80)],
    ['falloff-168', chromatic(0), chromatic(168)],
  ];

  it.each(cases)('symmetric rule+score for %s', (_label, a, b) => {
    const ab = matchPair(a, b);
    const ba = matchPair(b, a);
    expect(ab.rule).toBe(ba.rule);
    expect(ab.score).toBeCloseTo(ba.score, 6);
  });
});
