/**
 * Unit tests for format.ts — pure display helpers for the Antrekk-card.
 *
 * Covers every HarmonyRule variant (7) + every missingCategories permutation
 * (empty, partial, full, with ignored categories). Pure TS, no Svelte runtime.
 */

import { describe, expect, it } from 'vitest';

import {
  formatPairScore,
  formatScore,
  hslToCss,
  missingCategories,
  ruleLabel,
} from './format';

import type { Plagg } from '$lib/domain/outfit';

// --- helpers --------------------------------------------------------------

function p(kategori: Plagg['kategori'], id = kategori): Plagg {
  return {
    id,
    navn: id,
    kategori,
    hsl: { h: 0, s: 0, l: 50 },
    createdAt: 0,
  };
}

// --- ruleLabel ------------------------------------------------------------

describe('ruleLabel', () => {
  it('maps every HarmonyRule variant to its Norwegian label (via nb.antrekk.regler)', () => {
    expect(ruleLabel('komplementer')).toBe('Komplementær');
    expect(ruleLabel('triadisk')).toBe('Triadisk');
    expect(ruleLabel('split-komplementer')).toBe('Split-komplementær');
    expect(ruleLabel('analog')).toBe('Analog');
    expect(ruleLabel('monokromatisk')).toBe('Monokrom');
    expect(ruleLabel('noytral')).toBe('Nøytral');
    expect(ruleLabel('dissonans')).toBe('Dissonans');
  });
});

// --- formatScore ----------------------------------------------------------

describe('formatScore', () => {
  it('rounds down when fractional part < 0.5', () => {
    expect(formatScore(92.4)).toBe('92');
  });

  it('rounds up when fractional part >= 0.5', () => {
    expect(formatScore(92.6)).toBe('93');
  });

  it('formats the cap value (100) without decimals', () => {
    expect(formatScore(100)).toBe('100');
  });

  it('formats the floor value (0) as "0"', () => {
    expect(formatScore(0)).toBe('0');
  });
});

// --- formatPairScore ------------------------------------------------------

describe('formatPairScore', () => {
  it('formats an integer pair score as-is', () => {
    expect(formatPairScore(87)).toBe('87');
  });

  it('rounds half-values (bank-rounding tolerated)', () => {
    // Math.round(87.5) === 88 in JS (half-away-from-zero for positives)
    expect(formatPairScore(87.5)).toBe('88');
  });
});

// --- hslToCss -------------------------------------------------------------

describe('hslToCss', () => {
  it('emits modern space-separated hsl() syntax matching PlaggCard convention', () => {
    expect(hslToCss({ h: 35, s: 40, l: 50 })).toBe('hsl(35 40% 50%)');
  });
});

// --- missingCategories ----------------------------------------------------

describe('missingCategories', () => {
  it('returns the full required triple for an empty wardrobe (stable order)', () => {
    expect(missingCategories([])).toEqual(['overdel', 'underdel', 'sko']);
  });

  it('returns the remaining two when only overdel is present', () => {
    expect(missingCategories([p('overdel')])).toEqual(['underdel', 'sko']);
  });

  it('returns [] when overdel + underdel + sko are all present', () => {
    expect(missingCategories([p('overdel'), p('underdel'), p('sko')])).toEqual([]);
  });

  it('ignores ytterplagg and tilbehor (not required for ANTR-07)', () => {
    // Wardrobe has ytterplagg + tilbehor only — still missing all three required.
    expect(missingCategories([p('ytterplagg'), p('tilbehor')])).toEqual([
      'overdel',
      'underdel',
      'sko',
    ]);
  });
});
