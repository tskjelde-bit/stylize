---
phase: 04-antrekk-fargehjul-polish
plan: 01
subsystem: ui
tags: [svelte5, vitest, tdd, i18n, typescript, antrekk, harmony, hsl]

# Dependency graph
requires:
  - phase: 01-fargemotor
    provides: HarmonyRule + HarmonyHit + Plagg + Outfit types consumed by format.ts and card components
  - phase: 02-data-tilstand
    provides: wardrobeStore + suggestedOutfits selector (consumed by Plan 04-03, not directly here)
  - phase: 03-garderobe
    provides: editorial palette (--color-*), font tokens (--font-*), nb dictionary infrastructure, PlaggCard hslCss convention
provides:
  - Pure format helpers (ruleLabel, formatScore, formatPairScore, hslToCss, missingCategories) with full unit-test coverage
  - Extended nb.antrekk dictionary (regler, emptyForCategory, score.label, hjul.ariaLabel)
  - ProportionBar component (ANTR-05: 60-30-10 bar, underdel-overdel-sko order, zero radius)
  - MissingCategoryHint component (ANTR-07: per-kategori Norwegian copy)
  - PlaggDotRow component (ANTR-04 sub-unit: 56px dots + navn + kategori caption)
  - HarmonyBreakdown component (ANTR-04 sub-unit: ● ● Rule · Score per pair)
  - OutfitCard component (ANTR-04: full editorial card, whole-card tap target, Fraunces 72px score)
affects:
  - 04-02 (ColorWheel can reuse hslToCss convention if needed — already in place here)
  - 04-03 (AntrekkView mounts OutfitCard + MissingCategoryHint; wiring only, no primitive changes)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Display-only pure helper module (format.ts) separate from components — TDD lives here, not in Svelte files"
    - "Typed tuple row cast ([Row, Row, Row] in $derived) as the idiomatic shape for Outfit contract guarantees under noUncheckedIndexedAccess"
    - "Whole-card <button type='button'> with aria-pressed as the single interactive surface (UI-07); nested interactive elements forbidden"
    - "Tabular-nums on score headlines so tied outfits stack with aligned digits"

key-files:
  created:
    - src/lib/ui/antrekk/format.ts
    - src/lib/ui/antrekk/format.test.ts
    - src/lib/ui/antrekk/ProportionBar.svelte
    - src/lib/ui/antrekk/MissingCategoryHint.svelte
    - src/lib/ui/antrekk/PlaggDotRow.svelte
    - src/lib/ui/antrekk/HarmonyBreakdown.svelte
    - src/lib/ui/antrekk/OutfitCard.svelte
  modified:
    - src/lib/i18n/nb.ts

key-decisions:
  - "format.ts is pure TS (no Svelte runtime) — TDD lives here, components are thin consumers so their testing burden shifts to manual/human verification in Plan 04-03"
  - "ruleLabel reads nb.antrekk.regler at call time (no module-level cache) — i18n hot-reload works and the nb type system guarantees exhaustive coverage for every HarmonyRule"
  - "formatScore / formatPairScore use Math.round (integer string output) — Fraunces score must be stable digit-count across ties; OutfitCard applies font-variant-numeric: tabular-nums for pixel-stable column widths on the 72px headline"
  - "hslToCss emits modern space-separated syntax 'hsl(H S% L%)' — matches existing PlaggCard.svelte convention; jsdom normalises to rgb() on read-back but that's only a component-test concern (no component tests in this plan)"
  - "missingCategories ignores ytterplagg + tilbehor — ANTR-07 gates only the Phase 1 outfit triple (overdel/underdel/sko); Phase 1 generator never considers ytterplagg/tilbehor in auto-combinations"
  - "antrekk.placeholder key retained (not removed) — Plan 04-03 is the only caller that removes it when AntrekkView mounts; removing here would leave App.svelte's current <p>{nb.antrekk.placeholder}</p> broken until 04-03 lands"
  - "HarmonyBreakdown trusts the outfit.pairHits contract order [top-bot, top-sho, bot-sho] — never re-derives from kategori; cast via 'as HarmonyHit' + 'as Plagg' satisfies noUncheckedIndexedAccess without runtime cost on the render path"
  - "PlaggDotRow prop is a strict tuple [Plagg, Plagg, Plagg] — makes the [top, bot, sho] order compile-time enforced and eliminates the need for bounds-check asserts inside the component"
  - "OutfitCard whole-card <button type='button' aria-pressed={active}> — one tap target per card satisfies UI-07 cleanly; any nested interactive elements (remove, favourite, etc.) would fragment the tap-target hierarchy"
  - "Single :hover rule on OutfitCard wrapped in @media (hover: hover) — touch devices never retain hover background (Pitfall 3); primitives (ProportionBar/PlaggDotRow/HarmonyBreakdown/MissingCategoryHint) have zero hover rules"

patterns-established:
  - "Pattern: Display-helper TDD — pure helpers in .ts with full vitest coverage, Svelte components as thin composition layers (reusable template for ColorWheel's wheel.ts in Plan 04-02)"
  - "Pattern: Exhaustive HarmonyRule labelling — nb.antrekk.regler is typed via 'as const' so adding an 8th HarmonyRule would fail compilation at ruleLabel's lookup site"
  - "Pattern: Contract-cast in $derived — when TypeScript strict mode (noUncheckedIndexedAccess) flags tuple indexing, cast explicitly via 'as T' with a comment pointing at the upstream contract (Outfit generator, Phase 1 SC-3) rather than runtime asserts"
  - "Pattern: Locked spine in composite components — OutfitCard renders score/bar/dots/breakdown in a fixed order enforced by JSX layout; no conditional ordering, no slot reshuffling"

requirements-completed: [ANTR-04, ANTR-05, ANTR-07]

# Metrics
duration: 4min
completed: 2026-04-14
---

# Phase 4 Plan 01: Antrekk-card primitives Summary

**Seven new files ship the RENDER side of Phase 4 Antrekk-fanen — pure format helpers with 12 TDD assertions, five Svelte 5 components (ProportionBar, PlaggDotRow, HarmonyBreakdown, MissingCategoryHint, OutfitCard) composing the editorial outfit card, and extended nb.antrekk dictionary covering all seven HarmonyRule labels.**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-04-14T16:18:31Z
- **Completed:** 2026-04-14T16:22:51Z
- **Tasks:** 3 (4 commits: 1 RED + 3 GREEN feat)
- **Files created:** 7
- **Files modified:** 1 (nb.ts)

## Accomplishments

- **ANTR-05 (60-30-10 bar) at primitive level:** ProportionBar renders three sharp-edged flex segments in the locked underdel→overdel→sko order, colours bound via hslToCss from raw plagg HSL, zero border-radius, decorative (aria-hidden).
- **ANTR-07 (missing-category copy) at primitive level:** missingCategories([]) returns ['overdel','underdel','sko'] stable order, ignores ytterplagg/tilbehor; MissingCategoryHint component renders the locked Norwegian copy from nb.antrekk.emptyForCategory.
- **ANTR-04 (card anatomy) fully composed:** OutfitCard renders Fraunces 72px tabular-nums score → ProportionBar → PlaggDotRow (3× 56px dots with 1px hairline for near-black visibility) → HarmonyBreakdown (● ● Rule · Score per pair in pairHits contract order [top-bot, top-sho, bot-sho]).
- **TDD format helpers:** 12 assertions covering all 7 HarmonyRule → nb label mappings, formatScore rounding at boundaries (0, 92.4, 92.6, 100), formatPairScore half-value rounding (87.5 → '88'), hslToCss modern-syntax emission, and all 4 missingCategories permutations including ytterplagg/tilbehor ignore-case.
- **Zero deviation from editorial discipline:** grep confirms no hex literals in any antrekk/*.svelte style block, Norwegian strings route exclusively through nb.*, palette colours exclusively through var(--color-*), the single :hover rule (OutfitCard inactive-hover background) is gated behind @media (hover: hover).

## Task Commits

Each task committed atomically (TDD splits Task 1 into RED + GREEN):

1. **Task 1 RED: failing tests for format helpers + nb antrekk keys** — `8b85ac6` (test)
2. **Task 1 GREEN: format helpers + extend nb antrekk dictionary** — `dd938c0` (feat)
3. **Task 2: Antrekk-card primitives (ProportionBar, PlaggDotRow, HarmonyBreakdown, MissingCategoryHint)** — `b48d9ae` (feat)
4. **Task 3: OutfitCard composition** — `9827657` (feat)

_Note: Commits `01dbd19`, `9f079b9`, `0cdb4aa` interleaved with my session belong to Plan 04-02 (ColorWheel) from a parallel context — they do not affect Plan 04-01's deliverables._

## Files Created/Modified

- `src/lib/ui/antrekk/format.ts` — Pure display helpers (ruleLabel, formatScore, formatPairScore, hslToCss, missingCategories)
- `src/lib/ui/antrekk/format.test.ts` — 12 vitest assertions covering every HarmonyRule variant + all missingCategories permutations
- `src/lib/ui/antrekk/ProportionBar.svelte` — 60-30-10 sharp-edged bar (ANTR-05)
- `src/lib/ui/antrekk/MissingCategoryHint.svelte` — Per-kategori Norwegian hint (ANTR-07)
- `src/lib/ui/antrekk/PlaggDotRow.svelte` — Three-column dot+name+kategori row
- `src/lib/ui/antrekk/HarmonyBreakdown.svelte` — Three-row pair breakdown (● ● Rule · Score)
- `src/lib/ui/antrekk/OutfitCard.svelte` — Composed card with Fraunces score + active-state outline
- `src/lib/i18n/nb.ts` — Extended antrekk block (regler, emptyForCategory, score, hjul); placeholder retained for 04-03 handoff

## Decisions Made

- **hslToCss modern syntax** — 'hsl(H S% L%)' (space-separated) chosen over legacy 'hsl(H, S%, L%)' to match PlaggCard.svelte's existing pattern; only relevant concern (jsdom rgb() normalisation) is a component-test artefact and Plan 04-01 has no component tests, so no mitigation needed.
- **formatScore outputs integer string via Math.round** — plan draft asked for simple toString; integer rounding chosen because the editorial Fraunces headline must display as two-or-three-digit whole number (e.g. "92", "100"), not "92.4"; tabular-nums on OutfitCard's .score class pins pixel-stable digit columns for ranked ties.
- **HarmonyBreakdown Row cast pattern** — discovered noUncheckedIndexedAccess flagged outfit.plagg[i] + outfit.pairHits[i] as possibly undefined; chose explicit 'as HarmonyHit' / 'as Plagg' inline cast (not a runtime assert, not a type guard wrapper) because the Outfit contract (Phase 1 generator, SC-3) guarantees exactly 3 entries and this is a hot render path in the planned 10-12-card list.
- **PlaggDotRow plagg prop as [Plagg, Plagg, Plagg] tuple** — not Plagg[] — makes the [top, bot, sho] order compile-time enforced from OutfitCard's call site; no runtime bounds-check needed inside PlaggDotRow.
- **OutfitCard whole-card button** — stateless 'active + onclick' props; selection state lives in AntrekkView (Plan 04-03); avoids re-authoring this component when selection wiring arrives.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] noUncheckedIndexedAccess flagged outfit.pairHits[i] / outfit.plagg[i] in HarmonyBreakdown**
- **Found during:** Task 2 (HarmonyBreakdown authoring)
- **Issue:** svelte-check reported 4 "'row.a' / 'row.b' / 'row.hit' is possibly 'undefined'" errors because TypeScript strict mode does not know the Outfit contract guarantees exactly 3 plagg + 3 pairHits
- **Fix:** Introduced a typed Row interface + $derived<readonly [Row, Row, Row]> tuple with explicit `as HarmonyHit` / `as Plagg` casts on each indexed read, pointing at the Outfit generator contract (Phase 1 SC-3) as justification
- **Files modified:** src/lib/ui/antrekk/HarmonyBreakdown.svelte
- **Verification:** npm run check → 0 errors
- **Committed in:** b48d9ae (Task 2 commit)

**2. [Rule 1 - Bug] OutfitCard used `{sko}` shorthand where local variable is named `sho`**
- **Found during:** Task 3 (OutfitCard composition)
- **Issue:** svelte-check + eslint both flagged "'sko' is not defined" on `<ProportionBar overdel={top} underdel={bot} {sko} />` — I destructured `const sho = outfit.plagg[2]` but wrote the shorthand as `{sko}` matching the prop name rather than the variable name
- **Fix:** Changed `{sko}` to explicit `sko={sho}` binding
- **Files modified:** src/lib/ui/antrekk/OutfitCard.svelte
- **Verification:** npm run check → 0 errors; npm run lint → 0 errors
- **Committed in:** 9827657 (Task 3 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking TS strictness, 1 self-introduced typo bug)
**Impact on plan:** Both auto-fixes were local mechanical corrections. No scope creep; no architectural change. The typed Row tuple cast in HarmonyBreakdown is a pattern worth re-using in any future component that renders `outfit.plagg[i]` / `outfit.pairHits[i]` under strict mode.

## Issues Encountered

- **Transient svelte-check cache miss on first run** — After authoring format.ts the first `npm run check` reported `Cannot find module './wheel'` in wheel.test.ts (a Plan 04-02 file from a parallel session); a subsequent re-run resolved cleanly. Not a bug in this plan's code; svelte-check occasionally needs a second pass to pick up newly-created sibling modules.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Plan 04-02 (ColorWheel)** can proceed independently — my components do not touch wheel.ts / ColorWheel.svelte; both Plan 04-01 and Plan 04-02 converge only at AntrekkView in Plan 04-03.
- **Plan 04-03 (AntrekkView wiring)** has everything it needs at the primitive level: `suggestedOutfits` selector (Phase 2), OutfitCard + MissingCategoryHint (this plan), ColorWheel (Plan 04-02 in parallel); 04-03 is strictly composition + nb.antrekk.placeholder removal + UI-07 tap-target audit.
- **No blockers.** All three ANTR requirements completed at primitive level; final observable-in-app verification happens in 04-03's human editorial checkpoint.

---
*Phase: 04-antrekk-fargehjul-polish*
*Completed: 2026-04-14*

## Self-Check: PASSED

Verified:
- [x] src/lib/ui/antrekk/format.ts — FOUND
- [x] src/lib/ui/antrekk/format.test.ts — FOUND
- [x] src/lib/ui/antrekk/ProportionBar.svelte — FOUND
- [x] src/lib/ui/antrekk/MissingCategoryHint.svelte — FOUND
- [x] src/lib/ui/antrekk/PlaggDotRow.svelte — FOUND
- [x] src/lib/ui/antrekk/HarmonyBreakdown.svelte — FOUND
- [x] src/lib/ui/antrekk/OutfitCard.svelte — FOUND
- [x] src/lib/i18n/nb.ts — MODIFIED (antrekk.regler, antrekk.emptyForCategory, antrekk.score, antrekk.hjul added; placeholder retained)
- [x] Commit 8b85ac6 (Task 1 RED) — FOUND
- [x] Commit dd938c0 (Task 1 GREEN) — FOUND
- [x] Commit b48d9ae (Task 2 primitives) — FOUND
- [x] Commit 9827657 (Task 3 OutfitCard) — FOUND
- [x] Full test suite: 221/221 green (baseline 191 → +12 format.test + Plan 04-02's 18 wheel tests from parallel session)
- [x] svelte-check: 0 errors
- [x] eslint: 0 errors
