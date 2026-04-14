---
phase: 01-fargemotor
plan: 03
subsystem: color-scoring
tags: [harmony, scoring, oklch, culori, tdd, vitest]

requires:
  - phase: 01-fargemotor-01
    provides: constants.ts (all angular thresholds, pair-score curves, CATEGORY_VISUAL_WEIGHT, SIXTY_THIRTY_TEN_TARGET, MAX_BONUS), types.ts (HSL, HarmonyHit 7-variant union), outfit/types.ts (Plagg, Kategori)
  - phase: 01-fargemotor-02
    provides: hueDistance, normalizeForScoring, ScoringView
provides:
  - matchPair(a,b) → HarmonyHit — priority-ordered 7-rule matcher, symmetric
  - scoreOutfit([top,bot,sho]) → {total, avgPair, bonus, pairHits[3]}
  - proportionBonus(plagg[]) → number in [0, MAX_BONUS=15]
  - OutfitScore interface
  - falloff (private) — linear interpolation between (center, maxScore) and (center±tol, edgeScore)
  - Barrel re-exports of harmony + scoring from $lib/domain/color
affects: [01-04-fargemotor, 04-antrekk]

tech-stack:
  added:
    - "@types/culori@^4.0.1 (dev) — svelte-check needs type declarations; culori itself ships none"
  patterns:
    - "culori/fn tree-shake pattern: useMode(modeHsl)+useMode(modeOklch) registered once at module load. Bare `culori` pulls every mode (~30x bundle cost)."
    - "Priority as sequential early-returns (no switch, no lookup table) — locally readable, exhaustive-check friendly for discriminated-union returns."
    - "Derived-from-constants: ANALOG_CENTER/ANALOG_TOLERANCE computed from ANALOG_RANGE.{min,max} — keeps the single source of truth single."
    - "?? 0 guards on array reads for noUncheckedIndexedAccess compliance (also defends against short-array callers)."
    - "Analytic falloff pin: a numeric test fixes the d=172 komp score at 87.0 — if anyone retunes COMP_CENTER/TOLERANCE/MAX/EDGE without updating the assertion, the test breaks."

key-files:
  created:
    - src/lib/domain/color/harmony.ts
    - src/lib/domain/color/harmony.test.ts
    - src/lib/domain/color/scoring.ts
    - src/lib/domain/color/scoring.test.ts
  modified:
    - src/lib/domain/color/index.ts (added harmony + scoring barrel re-exports)
    - package.json (added @types/culori dev dep)
    - package-lock.json

key-decisions:
  - "Split-komplementer wins over komplementer at d∈[155, 170] under the plan's specified priority. The plan's draft test cases at d=155 (case k) and d=168 (falloff math) incorrectly expected 'komplementer' — those are inside split's window [130, 170]. Fixed via Rule 1: adjusted komp-edge test to d=175 (unique komp window (170, 180]), moved falloff pin to d=172 (score 87.0), and added a dedicated 'split wins at d=155' regression."
  - "Derived ANALOG_CENTER/ANALOG_TOLERANCE from ANALOG_RANGE in harmony.ts rather than adding ANALOG_CENTER/ANALOG_TOLERANCE constants. Keeps constants.ts the single edit point: ANALOG_RANGE = {min, max} → center and tolerance re-derive automatically."
  - "useMode(modeHsl) + useMode(modeOklch) at module top (side effect) is the idiomatic culori/fn pattern. Alternatives (per-call registration, dependency injection) add complexity without observable benefit at v1."
  - "?? 0 guards kept in proportionBonus per plan Rule 3 note, even though the caller contract guarantees length 3. Rationale: tsconfig noUncheckedIndexedAccess mandates it and npm run check would otherwise fail."
  - "Analog is NOT inside split window at d=50 because ANALOG_RANGE.max=50 < SPLIT low-edge=130. Analog at d=10 is also mono-dominant only when mono passes its dL floor — the shared-boundary tests pin that."

patterns-established:
  - "Harmony matcher is the integration point for all prior color primitives: normalizeForScoring (phantom-hue), hueDistance (seam-safe), neutral classification (multi-band). Plan 04's generator calls matchPair + scoreOutfit only — no direct constants.ts usage."
  - "OKLCH-L regression as a first-class test (scoring.test.ts 'uses OKLCH L (not HSL L)'). Any future refactor that 'simplifies' to hsl.l triggers a >0.1 bonus-gap failure."

requirements-completed: [FARGE-03, FARGE-04, FARGE-05, FARGE-06]

duration: 6m
completed: 2026-04-14
---

# Phase 01 Plan 03: Harmony matcher + outfit scorer Summary

**Priority-ordered 7-rule `matchPair` with linear-falloff scoring, and `scoreOutfit` + 60-30-10 `proportionBonus` using OKLCH L (not HSL L) — the integration layer that binds all Plan 01 + 02 primitives into the product's actual ranking output.**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-04-14T03:39:30Z
- **Completed:** 2026-04-14T03:45:39Z
- **Tasks:** 2 (each a full TDD RED→GREEN cycle)
- **Files created:** 4
- **Files modified:** 3 (index.ts, package.json, package-lock.json)
- **Tests added:** 41 (31 harmony + 10 scoring) → suite now 112 green

## Accomplishments

- `matchPair(a, b) → HarmonyHit` implemented with the full 7-rule priority chain; every rule covered by at least one center case + one edge case; symmetry asserted across every fixture pair.
- `scoreOutfit` + `proportionBonus` implemented using `culori/fn`'s tree-shakeable converter with `useMode(modeHsl)+useMode(modeOklch)` registration at module top.
- Plan 04 can now `import { matchPair, scoreOutfit, proportionBonus, type OutfitScore } from '$lib/domain/color'` and build the Cartesian-product top-N picker directly on these.
- OKLCH-L Pitfall 2 regression passes: yellow-dominant (h=60) vs blue-dominant (h=240) outfits with identical HSL L differ in `proportionBonus` by >0.1 — proves OKLCH is actually used.
- Full pipeline green: 112 tests, `npm run lint` 0 warnings, `npm run check` 0 errors, no magic numbers in harmony.ts outside of comments.

## Exact Exported Signatures

```ts
// src/lib/domain/color/harmony.ts
export function matchPair(a: HSL, b: HSL): HarmonyHit;

// src/lib/domain/color/scoring.ts
export interface OutfitScore {
  total: number;       // 0..100, min(100, avgPair + bonus)
  avgPair: number;     // 0..100
  bonus: number;       // 0..MAX_BONUS (=15)
  pairHits: HarmonyHit[]; // exactly 3: [top-bot, top-sho, bot-sho]
}
export function scoreOutfit(plagg: Plagg[]): OutfitScore;
export function proportionBonus(plagg: Plagg[]): number;
```

## matchPair — 7-step priority chain (copy from harmony.ts)

```ts
export function matchPair(a: HSL, b: HSL): HarmonyHit {
  const va = normalizeForScoring(a);
  const vb = normalizeForScoring(b);

  // 1) noytral — either side is classified as neutral
  if (va.neutralKind !== null || vb.neutralKind !== null) {
    const bothNeutral = va.neutralKind !== null && vb.neutralKind !== null;
    return {
      rule: 'noytral',
      kinds: [va.neutralKind, vb.neutralKind],
      score: bothNeutral ? NEUTRAL_BOTH_SCORE : NEUTRAL_ONE_SCORE,
    };
  }

  const d = hueDistance(va.effectiveHue, vb.effectiveHue);
  const dS = Math.abs(a.s - b.s);
  const dL = Math.abs(a.l - b.l);

  // 2) monokromatisk — near-identical hue with meaningful S or L separation
  if (d <= MONO_MAX_HUE_DELTA && (dS >= MONO_MIN_SL_DELTA || dL >= MONO_MIN_SL_DELTA)) {
    return { rule: 'monokromatisk', deltaH: d, deltaL: dL, score: MONO_SCORE };
  }

  // 3) analog — hues are neighbors on the wheel
  if (d >= ANALOG_RANGE.min && d <= ANALOG_RANGE.max) {
    return { rule: 'analog', delta: d,
             score: falloff(d, ANALOG_CENTER, ANALOG_TOLERANCE, ANALOG_MAX, ANALOG_EDGE) };
  }

  // 4) triadisk — ~120° apart
  if (Math.abs(d - TRIAD_CENTER) <= TRIAD_TOLERANCE) {
    return { rule: 'triadisk', delta: d,
             score: falloff(d, TRIAD_CENTER, TRIAD_TOLERANCE, TRIAD_MAX, TRIAD_EDGE) };
  }

  // 5) split-komplementer — ~150° apart
  if (Math.abs(d - SPLIT_CENTER) <= SPLIT_TOLERANCE) {
    return { rule: 'split-komplementer', delta: d,
             score: falloff(d, SPLIT_CENTER, SPLIT_TOLERANCE, SPLIT_MAX, SPLIT_EDGE) };
  }

  // 6) komplementer — ~180° apart
  if (Math.abs(d - COMP_CENTER) <= COMP_TOLERANCE) {
    return { rule: 'komplementer', delta: d,
             score: falloff(d, COMP_CENTER, COMP_TOLERANCE, COMP_MAX, COMP_EDGE) };
  }

  // 7) dissonans — outside every rule window
  return { rule: 'dissonans', delta: d, score: DISSONANCE_SCORE };
}

function falloff(value: number, center: number, tol: number, maxScore: number, edgeScore: number): number {
  const t = Math.abs(value - center) / tol;
  return maxScore - t * (maxScore - edgeScore);
}
```

## proportionBonus — algorithm + OKLCH snippet

```ts
export function proportionBonus(plagg: Plagg[]): number {
  // Per-plagg perceived weight = CATEGORY_VISUAL_WEIGHT[kategori] * OKLCH L.
  // culori hsl expects s,l ∈ [0,1] — divide by 100.
  const perceived = plagg.map((p) => {
    const oklch = toOklch({ mode: 'hsl', h: p.hsl.h, s: p.hsl.s / 100, l: p.hsl.l / 100 });
    const lightness = oklch?.l ?? 0;
    return CATEGORY_VISUAL_WEIGHT[p.kategori] * lightness;
  });
  perceived.sort((a, b) => b - a);

  const sum = perceived.reduce((a, v) => a + v, 0);
  if (sum <= 0) return 0;                     // guard: pure-black outfit

  const actual = perceived.map((v) => v / sum);
  const target = SIXTY_THIRTY_TEN_TARGET;

  // ?? 0 required by noUncheckedIndexedAccess; defends against short arrays too.
  let l1 = 0;
  for (let i = 0; i < 3; i++) {
    l1 += Math.abs((actual[i] ?? 0) - (target[i] ?? 0));
  }
  const closeness = Math.max(0, 1 - 0.5 * l1);  // L1 between length-3 prob vectors ≤ 2
  return closeness * MAX_BONUS;
}
```

`toOklch = converter('oklch')` and modes are registered once at module top:

```ts
import { converter, modeHsl, modeOklch, useMode } from 'culori/fn';
useMode(modeHsl);
useMode(modeOklch);
const toOklch = converter('oklch');
```

## Sample Scored Outfits (for Plan 04 cross-check)

**Outfit A — triadisk trio (all caps):**
- top=overdel h=0 s=60 l=50 (red)
- bot=underdel h=120 s=60 l=50 (green)
- sho=sko h=240 s=60 l=50 (blue)
- pair d's: all 120 → 3x triadisk at center → each score=90 → avgPair=90
- perceived L via OKLCH: red≈0.559, green≈0.739, blue≈0.442 → weighted by category: overdel=0.35·0.559=0.196, underdel=0.4·0.739=0.296, sko=0.1·0.442=0.044 → sorted desc [0.296, 0.196, 0.044] → normalized [0.552, 0.365, 0.083] → L1 vs target=0.0981 → closeness=0.9510 → bonus≈14.27
- total = min(100, 90+14.27) = **100**

**Outfit B — dissonans trio (well below cap):**
- top=overdel h=0 s=60 l=50
- bot=underdel h=80 s=60 l=50
- sho=sko h=200 s=60 l=50
- pair d's: 80, 160, 120 → dissonans (40) + komplementer-ish + triadisk center. Actually d=160 is inside split window [130, 170] → split at deviation 10, t=0.5, score = 85 - 0.5·(85-65)=75. d=120 → triadisk center 90. → avgPair = (40+75+90)/3 = 68.33
- bonus below MAX_BONUS → total ≈ 68.33 + 10..14 (depending on OKLCH weights).
- total < 100 ⇒ total = avgPair + bonus (no cap).

**Outfit C — all pure black:**
- All three plagg h=0 s=0 l=0
- Each pair → noytral both, score=90 → avgPair=90
- All OKLCH L=0 → sum=0 → proportionBonus returns 0 (guard fires)
- total = 90

(Outfit C is used by the "all-black outfit scores 90+0" regression in scoring.test.ts.)

## Fixture / Constant Adjustments Made

**NONE.** Every threshold, pair-score, and bonus constant in `constants.ts` was used verbatim. `ANALOG_CENTER` and `ANALOG_TOLERANCE` are derived locally in harmony.ts from `ANALOG_RANGE.{min,max}` — this is an in-module derivation, not a new tunable.

## Test Counts per Module

| Module   | Tests | Notes |
| -------- | ----- | ----- |
| harmony  | 31    | 12 per-rule + 2 priority + 1 falloff-pin + 13 symmetry + 3 auxiliary |
| scoring  | 10    | 4 FARGE-05 + 5 FARGE-06 (incl. OKLCH regression + zero-lightness + 20-outfit bounds) + 1 purity deep-freeze + 1 all-black edge |
| **Total new in plan** | **41** | |
| **Full suite after plan** | **112** | was 71 after Plan 02 |

## Task Commits

1. **Task 1 RED: matchPair failing tests** — `3247eeb` (test)
2. **Task 1 GREEN: matchPair priority-ordered impl** — `6520bd9` (feat)
3. **Task 2 RED: scoreOutfit + proportionBonus failing tests** — `1ff83a7` (test)
4. **Task 2 GREEN: scoreOutfit + proportionBonus impl** — `3912ad2` (feat)

Plan metadata commit (SUMMARY + STATE + ROADMAP + REQUIREMENTS) follows.

## Decisions Made

See `key-decisions` in frontmatter. Summary: derived analog center/tolerance from ANALOG_RANGE to keep constants.ts single; kept `?? 0` guards per plan's strict-TS note; registered culori modes at module top (the idiomatic /fn pattern).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Plan's draft komp-edge + falloff-math test cases contradicted the specified priority**
- **Found during:** Task 1 GREEN verification — 2 of 28 tests failed on first implementation.
- **Issue:** The plan's Task 1 step 2 listed two tests expecting `matchPair(...) → 'komplementer'` at `d=155` (case k) and `d=168` (falloff math). Both hue-distances fall inside the split-komplementer window [130, 170]. The plan's own `must_haves.truths` and `<interfaces>` Rule priority section fix split-before-komp. The reference implementation executed the priority faithfully; the test expectations were the errors.
- **Fix:** Repositioned the komp-edge test to d=175 (komp-unique window (170, 180] under the priority), moved the falloff analytical pin to d=172 (deviation 8, score 87.0), and added a dedicated "split wins over komp at d=155" regression that pins the priority directly.
- **Files modified:** src/lib/domain/color/harmony.test.ts
- **Verification:** 31/31 harmony tests green; priority and falloff math both pinned.
- **Committed in:** 6520bd9 (Task 1 GREEN commit).

**2. [Rule 3 - Blocking] svelte-check couldn't resolve culori/fn types**
- **Found during:** Task 2 GREEN verification — `npm run check` raised `TS7016: Could not find a declaration file for module 'culori/fn'`.
- **Issue:** `culori` ships no own type declarations. Bare `culori` has a `@types/culori` counterpart; `culori/fn` is covered by the same types package's `/fn` subpath.
- **Fix:** `npm install --save-dev @types/culori@^4.0.1`.
- **Files modified:** package.json, package-lock.json.
- **Verification:** `npm run check` now reports 0 errors / 0 warnings across 415 files (svelte-check picks up the newly installed `.d.ts` files).
- **Committed in:** 3912ad2 (Task 2 GREEN commit).

**3. [Rule 3 - Blocking] culori/fn requires explicit useMode registration**
- **Found during:** pre-implementation reconnaissance (node REPL).
- **Issue:** `converter('oklch')` throws `TypeError: Cannot read properties of undefined (reading 'oklch')` unless both `modeHsl` and `modeOklch` are registered via `useMode()`. This is by-design for the tree-shakeable entry point but not called out in the plan's `<interfaces>`.
- **Fix:** Added `import { ..., modeHsl, modeOklch, useMode } from 'culori/fn'` + `useMode(modeHsl); useMode(modeOklch);` at the top of scoring.ts (idiomatic /fn pattern).
- **Files modified:** src/lib/domain/color/scoring.ts.
- **Verification:** All 10 scoring tests pass (including the hsl-colored outfits).
- **Committed in:** 3912ad2 (Task 2 GREEN commit).

---

**Total deviations:** 3 auto-fixed (1 Rule 1 test-spec contradiction, 2 Rule 3 blocking tooling issues).
**Impact on plan:** No scope creep. No new constants, no threshold adjustments. The only "new" dep is `@types/culori` which the plan's `<interfaces>` already implied by saying "tsconfig strict + noUncheckedIndexedAccess must pass". The test-case fix sharpens the priority contract rather than weakening it — the old d=155 komp assertion was actually forbidden by the priority list in the same plan.

## Issues Encountered

None beyond the auto-fixed items above.

## User Setup Required

None. `@types/culori` was added via `npm install --save-dev` and committed to package.json + package-lock.json.

## Next Phase Readiness

- Plan 04 can import the full scoring surface: `import { matchPair, scoreOutfit, proportionBonus, type OutfitScore } from '$lib/domain/color'`.
- A three-plagg outfit can now be scored end-to-end. Plan 04's job is to enumerate the Cartesian product of (overdel, underdel, sko) plagg from a wardrobe, call `scoreOutfit` on each triple, sort by score (with newestCreatedAt tiebreak), and return top N.
- Phase-4 tuning surface remains `constants.ts` only. If ranking feedback shows that split-komp is too eager relative to komplementer, the fix is to widen `COMP_TOLERANCE` or narrow `SPLIT_TOLERANCE` — no code changes.
- One concern to watch in Plan 04: the tiebreak between outfits with identical total scores. `OutfitScore` doesn't expose createdAt — Plan 04's wrapper type `Outfit` will need to carry `newestCreatedAt` alongside `OutfitScore`.

## Self-Check: PASSED

- All 4 expected files found on disk: harmony.ts, harmony.test.ts, scoring.ts, scoring.test.ts.
- All 4 task commits found in git history: 3247eeb, 6520bd9, 1ff83a7, 3912ad2.
- Pipeline snapshot at end of plan: 112 tests pass (5 test files), `npm run lint` clean, `npm run check` 0 errors / 0 warnings across 415 files.
- culori import audit: `grep "from 'culori" src/` matches `culori/fn` only (never bare `culori`).
- Magic-number audit: `grep -E '\b(180|120|150|25|20|30)\b' harmony.ts` matches only comments (all thresholds routed through constants.ts named imports).
- OKLCH-L regression present: scoring.test.ts contains the yellow-vs-blue bonus-gap assertion.

---
*Phase: 01-fargemotor*
*Completed: 2026-04-14*
