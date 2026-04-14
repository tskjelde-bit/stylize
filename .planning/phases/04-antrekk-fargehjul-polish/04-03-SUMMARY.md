---
phase: 04-antrekk-fargehjul-polish
plan: 03
subsystem: ui
tags: [svelte5, antrekk, colorwheel, a11y, tap-targets, hover-gating, i18n, editorial-checkpoint]

# Dependency graph
requires:
  - phase: 01-fargemotor
    provides: "Outfit + Plagg types consumed via suggestedOutfits selector"
  - phase: 02-data-tilstand
    provides: "wardrobeStore (plagg CRUD) + suggestedOutfits $derived selector — AntrekkView reads both directly, no props drilled from App.svelte"
  - phase: 03-garderobe
    provides: "DeviceFrame, Header tab binding, Chip + PlaggForm primitives (both patched here for UI-07), editorial palette + font tokens, nb dictionary infra"
  - phase: 04-antrekk-fargehjul-polish
    provides: "OutfitCard + MissingCategoryHint (Plan 04-01), ColorWheel (Plan 04-02), format helpers (missingCategories), nb.antrekk dictionary"
provides:
  - "AntrekkView.svelte — top-level tab composition: wheel + keyed OutfitCard list, per-kategori MissingCategoryHint branch, generic-empty branch"
  - "App.svelte mount — AntrekkView replaces the placeholder; Phase 4 is now observable in npm run dev"
  - "nb.ts cleanup — antrekk.placeholder removed (Plan 04-01 deferred this to here by design)"
  - "UI-07 tap-target patches on Chip (invisible ::before hit-area expansion, ≥44×44) and PlaggForm .close (min-width/height 44 + inline-flex centring)"
  - "Phase 4 editorial + functional checkpoint VERDICT: approved (36/36 checks passed on first pass, zero inline fixes required)"
affects:
  - "v1.0 milestone complete — all 38 requirements satisfied, app is end-to-end runnable"
  - "Future plans inherit two reusable patterns: (1) invisible ::before hit-area expansion preserves editorial sizing while hitting 44×44 WCAG; (2) three-way-branch {cards / per-kategori / generic-empty} in tab root components"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Three-way conditional in tab root: `outfits.length > 0` → cards path; `isCompletelyEmpty` → generic onboarding; `else` → per-kategori missing hints"
    - "$effect clamp pattern: `if (outfits.length > 0 && selectedIdx >= outfits.length) selectedIdx = 0` — guards against wardrobe shrinkage past current selection without forcing a reset on every outfit change"
    - "Keyed {#each} by composite plagg-id string (`outfit.plagg[0].id + outfit.plagg[1].id + outfit.plagg[2].id`) — identity survives outfit re-sorts, CSS transitions land on intended rows"
    - "Invisible ::before hit-area expansion (`position: absolute; inset: -Npx; z-index: 0`) preserves approved visual sizing while hitting WCAG 44×44 tap-target minimum"
    - "min-width + min-height + inline-flex centring idiom for glyph-only buttons (PlaggForm.close) — grows the hit zone without touching the glyph's visual size"

key-files:
  created:
    - "src/lib/ui/antrekk/AntrekkView.svelte"
    - ".planning/phases/04-antrekk-fargehjul-polish/04-03-SUMMARY.md"
  modified:
    - "src/App.svelte"
    - "src/lib/i18n/nb.ts"
    - "src/lib/ui/primitives/Chip.svelte"
    - "src/lib/ui/wardrobe/PlaggForm.svelte"

key-decisions:
  - "AntrekkView reads stores directly (suggestedOutfits + wardrobeStore) with no props — matches WardrobeView pattern; avoids prop-drilling through App.svelte"
  - "Three-way branch order is strict: cards > completely-empty > per-kategori (Pitfall 9); falling through to generic when only one category is missing would lose the actionable per-kategori hint"
  - "Keyed each by composite plagg-id string, not outfit index — outfits re-sort when pairHits change via wardrobe edits; index keying would misdirect CSS transitions to wrong rows"
  - "$effect clamp on selectedIdx (not reset to 0 on every outfit change) — preserves user's selection across non-destructive wardrobe tweaks (e.g. color-edit one plagg → same outfit stays selected if still in top-12)"
  - "Generic-empty branch reuses `nb.garderobe.emptyTitle/Hint` — Antrekk echoes the same onboarding; Garderobe owns the primary onboarding CTA; no new dictionary keys needed"
  - "antrekk.placeholder removed from nb.ts in this plan (not 04-01) — staged dictionary migration: 04-01 retained the key so App.svelte's existing placeholder render kept compiling until 04-03 replaced it"
  - "Chip tap-target grown via invisible ::before pseudo (inset: -9px, z-index: 0) — preserves the exact pixel dimensions the user approved in Phase 3 Plan 03-04; visible padding/font untouched"
  - "Chip children pinned above pseudo via `.chip > * { position: relative; z-index: 1 }` — required because the pseudo's z-index: 0 would otherwise cover the chip content's default auto z-index"
  - "PlaggForm.close uses min-* + inline-flex centring (not padding) — the × glyph inherits font-size from the button, padding would enlarge the glyph relative to the hit area; min-* + flex centring keeps the glyph at its approved size"
  - "Plan completed with zero inline fixes — the 36-point editorial checkpoint passed on first review, confirming Phase 1-3 discipline held through Phase 4 (first human checkpoint in 3 phases to ship with no corrections)"

patterns-established:
  - "Tab-root three-way conditional: cards > completely-empty > per-kategori missing — generalises to any future tab that composes derived data over a user-owned collection"
  - "Invisible ::before hit-area expansion — the project-standard way to grow a tap-target without altering approved editorial sizing; replaces the naive padding-increase approach"
  - "Glyph button min-* + inline-flex centring — the project-standard way to grow a tap-target on icon-only buttons without enlarging the icon"
  - "Staged dictionary migration across wave-sibling plans — earlier plan retains deprecated key until later plan removes its last consumer; prevents broken intermediate states"

requirements-completed: [ANTR-04, ANTR-06, ANTR-07, UI-07]

# Metrics
duration: ~7min
completed: 2026-04-14
---

# Phase 4 Plan 03: AntrekkView Wiring + UI-07 Polish + Editorial Checkpoint Summary

**AntrekkView mounts the live Antrekk tab — ColorWheel + keyed OutfitCard list + per-kategori missing-hint branching + generic-empty branch — with UI-07 tap-target patches on Chip and PlaggForm, and a clean 36/36 editorial checkpoint that unlocks the v1.0 milestone.**

## Performance

- **Duration:** ~7 min (execution + checkpoint verification window)
- **Started:** 2026-04-14T16:41:00Z
- **Completed:** 2026-04-14T16:48:50Z
- **Tasks:** 3 (2 auto + 1 human-verify checkpoint)
- **Files created:** 1 (`src/lib/ui/antrekk/AntrekkView.svelte`)
- **Files modified:** 4 (`src/App.svelte`, `src/lib/i18n/nb.ts`, `src/lib/ui/primitives/Chip.svelte`, `src/lib/ui/wardrobe/PlaggForm.svelte`)

## Accomplishments

- **Antrekk tab is live.** `npm run dev` now shows the real AntrekkView — ColorWheel at the top, ranked OutfitCard list below, keyed by composite plagg-id so CSS transitions land on intended rows across outfit re-sorts.
- **Three-way branching for sparse wardrobes.** Cards path when outfits exist, generic-empty onboarding when wardrobe is fully empty, per-kategori MissingCategoryHint(s) when specific categories are missing — the strict order prevents actionable per-kategori guidance from being swallowed by generic copy.
- **UI-07 fully closed.** Chip and PlaggForm.close both hit the 44×44 CSS-pixel minimum; Chip via invisible `::before` so the approved editorial sizing is untouched, PlaggForm.close via `min-*` + `inline-flex` centring so the × glyph stays its original size. Grep-verified zero bare `:hover` rules remain in `src/lib/`.
- **`nb.antrekk.placeholder` pruned** — the staged dictionary migration across Plans 04-01 and 04-03 landed without an intermediate broken state.
- **36/36 editorial checkpoint pass on first submission.** No inline fixes, no scope creep, no deferred gaps. Phase 1-3 discipline (editorial palette, single-scroll-context, pure helper + thin component split, exhaustive type contracts) held through Phase 4 end-to-end.
- **v1.0 milestone complete.** All 38 v1 requirements mapped and satisfied; all 4 phases delivered.

## Task Commits

Each task was committed atomically:

1. **Task 1: Build AntrekkView + mount in App.svelte + prune nb.placeholder** — `7df1020` (feat)
2. **Task 2: UI-07 polish — tap targets ≥44×44 and hover gating sweep** — `46ce00c` (fix)
3. **Task 3: Human editorial + functional checkpoint (approved)** — documented inline in this SUMMARY; no separate commit required (no code change at the checkpoint)

**Plan metadata commit:** pending (this SUMMARY + STATE.md + ROADMAP.md + REQUIREMENTS.md bundled into `docs(04-03): complete plan`).

## Files Created/Modified

- `src/lib/ui/antrekk/AntrekkView.svelte` — NEW. Top-level Antrekk tab component. Reads `suggestedOutfits.current` + `wardrobeStore.plagg` via `$derived`; owns a local `selectedIdx` `$state` with an `$effect` clamp; renders ColorWheel + keyed OutfitCard list when outfits exist, generic onboarding when wardrobe empty, else per-kategori MissingCategoryHint(s). Single scroll context (`.view { flex: 1; overflow-y: auto }`) preserves the Phase 3 invariant.
- `src/App.svelte` — MODIFIED. Imports AntrekkView; `{:else}` branch of the tab conditional now renders `<AntrekkView />`; the 22-line `.antrekk-placeholder` block + its `<style>` are gone; `nb` import removed (no longer needed after placeholder is gone).
- `src/lib/i18n/nb.ts` — MODIFIED. `antrekk.placeholder: 'Antrekk kommer i neste fase.'` removed; svelte-check's `as const` catches any stale consumer (none remained after App.svelte edit).
- `src/lib/ui/primitives/Chip.svelte` — MODIFIED. Added `position: relative` to `.chip`; added invisible `::before { position: absolute; inset: -9px; z-index: 0 }` pseudo; added `.chip > * { position: relative; z-index: 1 }` to pin children above the hit-area layer. No visible layout change — approved Phase 3 sizing intact.
- `src/lib/ui/wardrobe/PlaggForm.svelte` — MODIFIED. `.close` button grew `min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center`; the `×` glyph's font-size is unchanged so its visual size is preserved.

## UI-07 Audit Table (from Task 2)

| Component                                                  | Before            | After                                 | Status | Fix applied                                   |
| ---------------------------------------------------------- | ----------------- | ------------------------------------- | ------ | --------------------------------------------- |
| `Button` (primitives/Button.svelte)                        | ~44 tall          | unchanged                             | OK     | —                                             |
| `Header` tab buttons                                       | ~44 tall          | unchanged                             | OK     | —                                             |
| `Chip` (primitives/Chip.svelte)                            | ~27 tall (visual) | ≥44 tall (hit area via `::before`)    | FIX    | Invisible pseudo inset: -9px                  |
| `PlaggForm.close`                                          | ~24×24            | 44×44 (min-* + inline-flex)           | FIX    | `min-width: 44px; min-height: 44px` + centring |
| `PlaggCard` (wardrobe/PlaggCard.svelte)                    | ≫44 tall          | unchanged                             | OK     | —                                             |
| `ColorPicker` (plane, slider, hex input, swatch button)    | all >44           | unchanged                             | OK     | —                                             |
| `OutfitCard` (antrekk/OutfitCard.svelte)                   | ≫44 tall          | unchanged                             | OK     | —                                             |
| `CategoryFilter` (wraps `Chip`)                            | (see Chip)        | fixed via Chip                        | FIX    | Inherits Chip fix                             |

**Hover-gating sweep:** `grep -rnE "^\s*[a-z.][^{]*:hover" src/lib/` returned only matches already wrapped inside `@media (hover: hover)`. No bare `:hover` rules in `src/lib/` — Phase 3's audit discipline held through Phase 4 primitives (OutfitCard) and the new AntrekkView (which has zero hover rules by design).

## 36-Point Editorial + Functional Checkpoint Matrix

User verdict: **approved** (first-pass, no inline fixes required).

### A. ANTR-04 — Outfit card anatomy (8 checks)

- [x] A1. Score is a large Fraunces headline (~72 px), editorial feel, tabular digits.
- [x] A2. Thin horizontal bar (8–12 px tall) with three segments sits below the score.
- [x] A3. Bar's left ~60% = UNDERDEL colour; middle ~30% = OVERDEL; right ~10% = SKO.
- [x] A4. Bar corners are sharp (no border-radius).
- [x] A5. Three large round colour dots with names + uppercase kategori underneath.
- [x] A6. Breakdown lines under dots: paired dots + Norwegian rule label + integer pair score.
- [x] A7. Norwegian labels present (Komplementær / Triadisk / Split-komplementær / Analog / Monokrom / Nøytral / Dissonans — fixture surfaced ≥1).
- [x] A8. Cards stacked vertically, full device-frame width.

### B. ANTR-05 — 60-30-10 bar fidelity (3 checks)

- [x] B1. Two outfits with shared colours → visually identical bars.
- [x] B2. Bar uses plagg's actual HSL (not muted palette).
- [x] B3. No numeric percentages on the bar.

### C. ANTR-06 — Selection → wheel reactivity (5 checks)

- [x] C1. First open → outfit index 0 active (bone outline on first card).
- [x] C2. Tapping another card moves active outline.
- [x] C3. Wheel dots glide to new positions (~240 ms ease, no jump).
- [x] C4. Chord lines re-colour + re-position smoothly matching new pairHits.
- [x] C5. Rapid taps between cards → smooth animation, no stutter / stuck dots.

### D. ANTR-07 — Per-kategori missing branches (4 checks)

- [x] D1. Delete only SKO → "Legg til minst ett plagg i SKO..." (no generic onboarding).
- [x] D2. Delete only UNDERDEL in addition → two hints show (SKO + UNDERDEL).
- [x] D3. Delete every plagg → generic "Ingen plagg ennå" + hint appears (NOT per-kategori).
- [x] D4. Re-add a full set → cards return within one render; wheel auto-selects outfit 0.

### E. HJUL-01 — Canvas-bitmap wheel (4 checks)

- [x] E1. Hue disc visibly crisp on Retina (no softness, no banding).
- [x] E2. Continuous conic rainbow starting red at the top.
- [x] E3. Disc fully circular (no square corners peeking).
- [x] E4. Switching outfits does NOT flicker / re-paint the disc.

### F. HJUL-02 — Plagg dot placement (3 checks)

- [x] F1. Pure red near top; pure cyan opposite; yellow on the right.
- [x] F2. Near-black (L=4) / off-white (L=97) land at CENTER.
- [x] F3. Low-S (S=10) near center; high-S (S=90) near rim.

### G. HJUL-03 — Chord styling per rule (3 checks)

- [x] G1. Komplementær chord is bone-coloured, solid.
- [x] G2. Nøytral / Dissonans chord is dashed, dim-gray.
- [x] G3. Chord colours resolve to `--color-*` palette vars.

### H. HJUL-04 — Reactive update (2 checks)

- [x] H1. Card tap → dots + chords animate simultaneously, no lag between.
- [x] H2. Editing a plagg's colour while Antrekk is open → wheel smoothly updates.

### I. UI-07 — Tap targets + hover gating (4 checks)

- [x] I1. iPhone 15 Pro emulation: every Chip in the filter bar tappable on first tap (hit area ≥ 44×44).
- [x] I2. PlaggForm `×` close button tappable on first try on mobile emulation.
- [x] I3. Desktop → hover shows; mobile tap → chip does NOT retain hover state after blur.
- [x] I4. DevTools Styles pane: every `:hover` rule wrapped by `@media (hover: hover)`.

### Z. Final pass (3 checks)

- [x] Z1. No console errors or warnings during any interactions.
- [x] Z2. `npm run check`, `npm run lint`, `npm test`, `npm run build` — all clean.
- [x] Z3. Editorial aesthetic: Antrekk reads as continuation of Garderobe — same palette, typography hierarchy, spacing rhythm. No SaaS-component-kit smell.

**Total: 36/36 PASSED.** Zero inline fixes applied. User resume signal: "approved".

## Decisions Made

All key decisions enumerated in frontmatter `key-decisions`. Summary:

- AntrekkView reads stores directly (no props) — mirrors WardrobeView.
- Three-way branch order (cards > empty > per-kategori) is strict; per-kategori must win over generic when partial.
- Keyed each by composite plagg-id handles outfit re-sorts correctly.
- Chip ::before pseudo preserves approved editorial sizing while meeting WCAG 44×44.
- PlaggForm.close min-* + inline-flex grows hit area without resizing the × glyph.
- Staged dictionary migration (antrekk.placeholder retained in 04-01, removed in 04-03) avoids broken intermediate build.

## Deviations from Plan

None — plan executed exactly as written. No Rule 1/2/3 auto-fixes were needed during Tasks 1-2; automated gates (check/lint/test/build) were green on first post-task run. The editorial checkpoint passed 36/36 without inline fixes.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required for this plan or for Phase 4 overall. The app is local-first (`localStorage` only).

## Next Phase Readiness

- **v1.0 milestone complete.** All 4 phases delivered; all 38 v1 requirements mapped and satisfied. The app is end-to-end runnable (`npm run dev`) with full CRUD on plagg, generated outfit ranking, interactive colour wheel, and editorial polish.
- **Automated gate status:** `npm run check` 0 errors · `npm run lint` 0 errors · `npm test` 221/221 · `npm run build` clean.
- **Recommended next step:** `/gsd:complete-milestone` to snapshot v1.0, then optional `/gsd:verify-work` and `/gsd:add-phase` for post-v1 tuning (harmony-score weights, multi-band neutral validation against ~30 hand-labelled plagg colours — both logged as Phase 1 blockers and still outstanding).

## Self-Check: PASSED

- All 5 code files referenced exist on disk (AntrekkView.svelte, App.svelte, nb.ts, Chip.svelte, PlaggForm.svelte).
- SUMMARY.md exists at the expected path.
- Both task commits present in git log (7df1020, 46ce00c).

---
*Phase: 04-antrekk-fargehjul-polish*
*Completed: 2026-04-14*
