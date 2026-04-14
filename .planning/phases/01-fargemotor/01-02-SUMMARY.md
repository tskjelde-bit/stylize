---
phase: 01-fargemotor
plan: 02
subsystem: color-math
tags: [hue, neutral-classifier, phantom-hue, tdd, vitest]

requires:
  - phase: 01-fargemotor-01
    provides: constants.ts (NEAR_BLACK_MAX_L, OFF_WHITE_MIN_L, OFF_WHITE_L_S_BAND, GRAY_MAX_S, WARM_EARTH, COOL_EARTH, PHANTOM_NEAR_BLACK_L, PHANTOM_OFF_WHITE_L, PHANTOM_LOW_S), types.ts (HSL, NeutralKind), fixtures (seam-crossing.json, neutrals.json), barrel index.ts
provides:
  - hueDistance(a,b) — seam-safe shortest-arc distance on the 0..360 circle, result in [0, 180]
  - normalizeHue(h) — wraps any real into [0, 360)
  - classifyNeutral(hsl) — priority-ordered multi-band classifier returning NeutralKind | null
  - normalizeForScoring(hsl) — phantom-hue collapse to effectiveHue=0 for near-black / off-white / ultra-low-S
  - ScoringView interface — { neutralKind, effectiveHue, hsl } for Plan 03 scoring contracts
  - Barrel re-exports for hue, neutral, normalize in $lib/domain/color
affects: [01-03-fargemotor, 01-04-fargemotor, 03-garderobe-shell, 04-antrekk]

tech-stack:
  added: []
  patterns:
    - "Fixture-as-oracle TDD: it.each iterates every entry in tests/fixtures/*.json so adding fixtures tightens coverage without touching test code."
    - "Priority-guard sequential classifier (no lookup tables): classifyNeutral uses explicit if/else chain — priority semantics are clearest as sequential guards."
    - "Pure-math primitives have no constants import: hue.ts intentionally does not import from constants.ts because 360 and 180 are intrinsic geometry, not tunable thresholds."
    - "Raw input preservation on derived views: ScoringView carries the raw hsl so display consumers keep the stored hue while scoring consumers use effectiveHue."

key-files:
  created:
    - src/lib/domain/color/hue.ts
    - src/lib/domain/color/hue.test.ts
    - src/lib/domain/color/neutral.ts
    - src/lib/domain/color/neutral.test.ts
    - src/lib/domain/color/normalize.ts
    - src/lib/domain/color/normalize.test.ts
  modified:
    - src/lib/domain/color/index.ts (added three barrel re-exports)

key-decisions:
  - "hue.ts has no constants import — 360/180 are intrinsic hue geometry, not tunable. Prevents accidental future drift where a well-meaning PR parameterizes the seam."
  - "classifyNeutral uses explicit sequential if/else (not switch / lookup table). Priority semantics (near-black beats gray, off-white beats gray, warm-earth beats cool-earth at boundary) are clearest as guards."
  - "normalizeForScoring branches on PHANTOM_* constants BEFORE delegating to classifyNeutral — the PHANTOM_* thresholds are the authoritative source for this function and may diverge from the classifier's thresholds during Phase 4 tuning."
  - "Warm-earth and cool-earth retain their hue via the classifyNeutral delegation path. Rationale: beige (H=35) and navy (H=220) have visually meaningful hues — only phantom hues (black/white/desaturated) collapse."
  - "ScoringView preserves the raw hsl on the returned view. Display consumers in Phase 3 (color picker echo) need the stored hue even for neutrals."

patterns-established:
  - "TDD RED→GREEN per module: each of the three modules produced one test commit and one impl commit; six commits for this plan."
  - "Fixture-driven it.each: tests/fixtures/seam-crossing.json drives 13 parameterized cases in hue.test.ts; tests/fixtures/neutrals.json drives 31 parameterized cases in neutral.test.ts. Adding a fixture entry extends coverage automatically."
  - "Seam-math containment: handwritten 0/360 wrap logic lives exclusively in hue.ts. Verified via grep; no leaked `% 360` or `Math.abs(x - 360)` outside hue.ts."

requirements-completed: [FARGE-01, FARGE-02, FARGE-07]

duration: 3 min
completed: 2026-04-14
---

# Phase 01 Plan 02: Color-math primitives Summary

**Hue arithmetic (seam-safe), multi-band neutral classifier, and phantom-hue normalization — the three pure-math modules that Plan 03's harmony scorer will call on every pair.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-04-14T03:34:01Z
- **Completed:** 2026-04-14T03:36:45Z
- **Tasks:** 3 (each a full TDD RED→GREEN cycle)
- **Files created:** 6
- **Files modified:** 1

## Accomplishments

- 71 tests across three modules, all green: 21 hue (13 fixture pairs + 8 synthetic), 40 neutral (31 fixture entries + 7 band-boundary + 2 priority guards), 10 normalize (4 collapse + 3 passthrough + 2 preservation + 1 priority).
- Every pitfall from PITFALLS.md is provably neutralized: hue-wrap bug (Task 1), saturation-only neutral detection (Task 2), phantom hue at extremes (Task 3).
- `npm test -- --run` exits 0; `npm run lint` clean; `npm run check` 0 errors / 0 warnings; `npm run build` 185 ms.
- Seam-math containment audit: `grep "% 360" src/lib/domain/` matches only hue.ts.
- Plan 03 can now `import { hueDistance, classifyNeutral, normalizeForScoring, type ScoringView } from '$lib/domain/color'`.

## Exact Exported Signatures

```ts
// src/lib/domain/color/hue.ts
export function hueDistance(a: number, b: number): number; // result in [0, 180]
export function normalizeHue(h: number): number;           // result in [0, 360)

// src/lib/domain/color/neutral.ts
export function classifyNeutral(hsl: HSL): NeutralKind | null;

// src/lib/domain/color/normalize.ts
export interface ScoringView {
  neutralKind: NeutralKind | null;
  effectiveHue: number; // 0 for collapsed phantoms, hsl.h otherwise
  hsl: HSL;             // raw preserved for display consumers
}
export function normalizeForScoring(hsl: HSL): ScoringView;
```

## Test Counts per Module

| Module | Fixture-driven cases | Synthetic cases | Total |
| ------ | -------------------- | --------------- | ----- |
| hue    | 13 (seam-crossing.json) | 8 (commutativity, identity across wrap, dense 17/23 grid, negatives, normalizeHue) | 21 |
| neutral | 31 (neutrals.json) | 9 (7 band-boundary + 2 priority guards) | 40 |
| normalize | 0 | 10 (4 collapse + 3 passthrough + 2 raw-hsl preservation + 1 priority) | 10 |
| **Totals** | **44** | **27** | **71** |

## Priority-Order Rationale for normalizeForScoring

`normalizeForScoring` branches on PHANTOM_* constants BEFORE delegating to `classifyNeutral`. Two reasons:

1. **Authoritative-source separation.** `constants.ts` defines two *families* of thresholds: `NEAR_BLACK_MAX_L` (classifier's near-black band) and `PHANTOM_NEAR_BLACK_L` (collapse-to-effectiveHue=0 gate). At v1 both are 10, but Phase 4 may tune them independently — e.g., raising the phantom gate to 15 would collapse more phantoms without changing how the classifier labels the neutral. The current code makes `normalize` the sole owner of the PHANTOM_* decisions.

2. **Chromatic neutral retention.** Warm-earth (H=35 beige) and cool-earth (H=220 navy) have visually meaningful hues. They flow through the `classifyNeutral` delegation path with `effectiveHue: hsl.h` preserved. Only the three phantom bands — near-black, off-white, gray — zero the effective hue. This is the exact contract Plan 03's matcher needs: neutral pairs where both partners are warm-earth or cool-earth still carry hue-aware information; pairs where either partner is a phantom collapse to neutral-first scoring.

## Task Commits

Each task produced one RED + one GREEN commit (6 atomic commits total):

1. **Task 1 RED: hueDistance + normalizeHue failing tests** — `3411b47` (test)
2. **Task 1 GREEN: hueDistance + normalizeHue impl** — `4186170` (feat)
3. **Task 2 RED: classifyNeutral failing tests** — `2ad64a0` (test)
4. **Task 2 GREEN: classifyNeutral impl** — `5de53df` (feat)
5. **Task 3 RED: normalizeForScoring failing tests** — `20dfa46` (test)
6. **Task 3 GREEN: normalizeForScoring impl** — `be756cf` (feat)

Plan metadata commit (SUMMARY + STATE + ROADMAP + REQUIREMENTS) follows.

## Files Created/Modified

- `src/lib/domain/color/hue.ts` — hueDistance, normalizeHue (24 lines with docblock)
- `src/lib/domain/color/hue.test.ts` — 21 tests
- `src/lib/domain/color/neutral.ts` — classifyNeutral, 6-step priority chain with inline contract comments
- `src/lib/domain/color/neutral.test.ts` — 40 tests
- `src/lib/domain/color/normalize.ts` — normalizeForScoring + ScoringView
- `src/lib/domain/color/normalize.test.ts` — 10 tests
- `src/lib/domain/color/index.ts` — barrel: added `export * from './hue'`, `./neutral`, `./normalize`

## Decisions Made

See `key-decisions` in frontmatter. Summary: constants-free hue math; sequential-guard classifier; PHANTOM_* gates owned by normalize; warm/cool-earth retain hue; raw hsl preserved on ScoringView.

## Deviations from Plan

None — plan executed exactly as written. No fixture entries had to be re-tuned; every neutrals.json and seam-crossing.json entry passed on the first GREEN run. No band threshold adjustments required.

## Fixture Outcomes

**Neutrals (31 entries):** all passed on first implementation. The ≥2-unit band-edge slack built into the fixtures during Plan 01 (per its Task 3) held — no entry landed inside a ±1 boundary zone.

**Seam-crossing (13 pairs):** all passed on first implementation. The double-modulo `((a-b) % 360 + 360) % 360` correctly handled every case including the two negative-hue synthetic tests `hueDistance(-10, 10) === 20` and `hueDistance(-5, 355) === 0`.

## Issues Encountered

None.

## User Setup Required

None — all three modules are pure TypeScript and run in Vitest's node environment. No env vars, no external services, no CLI dependencies beyond the devDependencies already present.

## Next Phase Readiness

- **Plan 03 unblocked.** Harmony matcher can `import { hueDistance, classifyNeutral, normalizeForScoring, type ScoringView } from '$lib/domain/color'` and build directly on these primitives.
- **No architectural decisions deferred.** The keystone `normalizeForScoring` contract is fixed: phantom-hue collapse before classifier delegation, raw hsl preserved.
- **Scoring tests have an oracle.** Plan 03's tests can combine fixture entries from Plan 01 (neutrals.json for neutral pairs, seam-crossing.json for triadic/complementary edge cases) with the primitives proven here.
- **No concerns raised.** Tuning-sensitivity surface remains constants.ts only. Phase-4 tuning does not require re-architecting these modules.

## Self-Check: PASSED

- All 6 expected files found on disk: hue.ts, hue.test.ts, neutral.ts, neutral.test.ts, normalize.ts, normalize.test.ts. index.ts modified.
- All 6 task commits found in git history: 3411b47, 4186170, 2ad64a0, 5de53df, 20dfa46, be756cf.
- Pipeline snapshot at end of plan: 71 tests pass, `npm run lint` clean, `npm run check` 0 errors / 0 warnings, `npm run build` 185ms.
- Seam-math audit: `grep -rn "% 360" src/lib/domain/` returns matches only in hue.ts (zero matches elsewhere).

---
*Phase: 01-fargemotor*
*Completed: 2026-04-14*
