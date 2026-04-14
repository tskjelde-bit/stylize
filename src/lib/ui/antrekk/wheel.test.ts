/**
 * Unit tests for pure helpers backing ColorWheel.svelte.
 *
 * Scope: placement math (polar → Cartesian, phantom-hue collapse) + chord
 * style lookup tables (CHORD_STROKE / CHORD_DASH). The Svelte component
 * itself is NOT tested here — jsdom cannot draw canvas reliably, so
 * rendering smoke is deferred to the manual / Phase-4 checkpoint.
 *
 * Wheel convention: hue 0° points UP (12 o'clock, Adobe Color style).
 * That is achieved by subtracting 90° before the polar→Cartesian transform
 * so `cos(-90°) = 0, sin(-90°) = -1` puts pure-red at the top.
 */
import { describe, expect, it } from 'vitest';
import type { HarmonyRule } from '$lib/domain/color/types';
import type { Plagg } from '$lib/domain/outfit';
import { CHORD_DASH, CHORD_STROKE, PAIR_INDICES, plaggToPoint } from './wheel';

const ALL_RULES: readonly HarmonyRule[] = [
  'komplementer',
  'triadisk',
  'split-komplementer',
  'analog',
  'monokromatisk',
  'noytral',
  'dissonans',
];

function makePlagg(h: number, s: number, l: number, id = 'p1'): Plagg {
  return {
    id,
    navn: 'test',
    kategori: 'overdel',
    hsl: { h, s, l },
    createdAt: 0,
  };
}

describe('plaggToPoint — chromatic placement (hue 0° = up, radius = saturation·r)', () => {
  const SIZE = 200; // radius = 100; center = (100, 100)

  it('places pure red (h=0, s=100) at the top (cx=100, cy=0)', () => {
    const p = plaggToPoint(makePlagg(0, 100, 50), SIZE);
    expect(p.cx).toBeCloseTo(100, 5);
    expect(p.cy).toBeCloseTo(0, 5);
  });

  it('places pure cyan (h=180, s=100) at the bottom (cx=100, cy=200)', () => {
    const p = plaggToPoint(makePlagg(180, 100, 50), SIZE);
    expect(p.cx).toBeCloseTo(100, 5);
    expect(p.cy).toBeCloseTo(200, 5);
  });

  it('places yellow (h=90, s=100) on the right (cx=200, cy=100)', () => {
    const p = plaggToPoint(makePlagg(90, 100, 50), SIZE);
    expect(p.cx).toBeCloseTo(200, 5);
    expect(p.cy).toBeCloseTo(100, 5);
  });

  it('uses raw hsl — NOT the normalized effectiveHue — in the fill string', () => {
    const p = plaggToPoint(makePlagg(123, 77, 42), SIZE);
    expect(p.fill).toBe('hsl(123 77% 42%)');
  });

  it('scales radius proportionally to saturation', () => {
    // h=0 (up), s=50 → half-radius up from center: (100, 50)
    const p = plaggToPoint(makePlagg(0, 50, 50), SIZE);
    expect(p.cx).toBeCloseTo(100, 5);
    expect(p.cy).toBeCloseTo(50, 5);
  });
});

describe('plaggToPoint — neutral collapse to wheel center', () => {
  const SIZE = 200;

  it('collapses a near-black (h=220, s=60, l=4) to the center', () => {
    const p = plaggToPoint(makePlagg(220, 60, 4), SIZE);
    expect(p.cx).toBeCloseTo(100, 5);
    expect(p.cy).toBeCloseTo(100, 5);
  });

  it('collapses off-white (h=50, s=20, l=97) to the center', () => {
    const p = plaggToPoint(makePlagg(50, 20, 97), SIZE);
    expect(p.cx).toBeCloseTo(100, 5);
    expect(p.cy).toBeCloseTo(100, 5);
  });

  it('collapses gray (h=0, s=0, l=50) to the center', () => {
    const p = plaggToPoint(makePlagg(0, 0, 50), SIZE);
    expect(p.cx).toBeCloseTo(100, 5);
    expect(p.cy).toBeCloseTo(100, 5);
  });

  it('still renders the RAW hsl in the fill, even when position collapses', () => {
    // A near-black plagg paints its actual stored colour on the (center) dot —
    // only POSITION collapses, never the dot's visual fill.
    const p = plaggToPoint(makePlagg(220, 60, 4), SIZE);
    expect(p.fill).toBe('hsl(220 60% 4%)');
  });
});

describe('PAIR_INDICES — mirrors scoreOutfit pair order [top-bot, top-sho, bot-sho]', () => {
  it('locks the order to [[0,1], [0,2], [1,2]]', () => {
    expect(PAIR_INDICES).toEqual([
      [0, 1],
      [0, 2],
      [1, 2],
    ]);
  });

  it('has exactly 3 entries (three pairs for three plagg)', () => {
    expect(PAIR_INDICES).toHaveLength(3);
  });
});

describe('CHORD_STROKE — every HarmonyRule maps to a var(--color-*) token', () => {
  it('has an entry for all 7 HarmonyRule variants', () => {
    for (const rule of ALL_RULES) {
      expect(CHORD_STROKE[rule]).toBeDefined();
    }
  });

  it('uses only var(--color-*) strings — no hex literals', () => {
    for (const rule of ALL_RULES) {
      expect(CHORD_STROKE[rule]).toMatch(/^var\(--color-/);
    }
  });

  it('matches the CONTEXT.md mapping exactly', () => {
    expect(CHORD_STROKE.komplementer).toBe('var(--color-bone)');
    expect(CHORD_STROKE.triadisk).toBe('var(--color-text)');
    expect(CHORD_STROKE['split-komplementer']).toBe('var(--color-bone-dim)');
    expect(CHORD_STROKE.analog).toBe('var(--color-text-dim)');
    expect(CHORD_STROKE.monokromatisk).toBe('var(--color-text-quiet)');
    expect(CHORD_STROKE.noytral).toBe('var(--color-text-quiet)');
    expect(CHORD_STROKE.dissonans).toBe('var(--color-text-quiet)');
  });
});

describe('CHORD_DASH — only noytral and dissonans get a dashed pattern', () => {
  it('dashes noytral with 4 4', () => {
    expect(CHORD_DASH.noytral).toBe('4 4');
  });

  it('dashes dissonans with 4 4', () => {
    expect(CHORD_DASH.dissonans).toBe('4 4');
  });

  it('leaves every other rule undefined (solid line)', () => {
    const solid: readonly HarmonyRule[] = [
      'komplementer',
      'triadisk',
      'split-komplementer',
      'analog',
      'monokromatisk',
    ];
    for (const rule of solid) {
      expect(CHORD_DASH[rule]).toBeUndefined();
    }
  });

  it('has an entry (present or explicit undefined) for all 7 HarmonyRule variants', () => {
    for (const rule of ALL_RULES) {
      // Record<HarmonyRule, string | undefined> requires an entry per key.
      expect(rule in CHORD_DASH).toBe(true);
    }
  });
});
