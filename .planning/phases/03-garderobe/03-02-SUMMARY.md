---
phase: 03-garderobe
plan: 02
subsystem: ui

tags:
  - svelte5-runes
  - bindable
  - derived
  - reactive-read-path
  - wardrobe-display
  - editorial
  - i18n

# Dependency graph
requires:
  - phase: 03-garderobe
    plan: 01
    provides: DeviceFrame + Header + primitives (Button/Chip) + nb dictionary + CSS tokens (--color-ink/bone/hairline/text* + --font-display/body)
  - phase: 02-data-tilstand
    plan: 02
    provides: wardrobeStore singleton (reactive plagg array, addPlagg/updatePlagg/deletePlagg actions — mutation actions not consumed in this plan)
provides:
  - $lib/ui/wardrobe/WardrobeView.svelte — composition root for the garderobe tab (owns selectedKategori + formMode $state, $derived visiblePlagg and isEmpty)
  - $lib/ui/wardrobe/WardrobeGrid.svelte — 2-col grid of PlaggCards at 393px inner width, list/listitem roles
  - $lib/ui/wardrobe/PlaggCard.svelte — editorial hero-dot card (aspect-ratio:1 circle, 1px hairline border, Inter navn, uppercase kategori label); onclick fires onEdit(plagg.id)
  - $lib/ui/wardrobe/CategoryFilter.svelte — horizontal flex-wrap Chip row with $bindable Kategori|'alle', single-select toggle-to-alle
  - $lib/ui/wardrobe/EmptyState.svelte — Fraunces title + Inter hint + bone CTA; onAdd callback prop
  - App.svelte renders WardrobeView inside the garderobe tab branch
affects:
  - 03-03 PlaggForm + ColorPicker — WardrobeView already owns formMode state and openAdd/openEdit handlers; 03-03 adds the PlaggForm render inside WardrobeView gated by `{#if formMode !== 'closed'}` and routes submit/cancel/delete back to wardrobeStore.{add,update,delete}Plagg
  - 03-04 polish + component tests — PlaggCard and CategoryFilter get targeted component tests; editorial aesthetic human checkpoint

# Tech tracking
tech-stack:
  added: []  # No new deps — pure composition on Plan 03-01 foundation
  patterns:
    - "Reactive read path: wardrobeStore.plagg (runes $state) → $derived visiblePlagg (filter by selectedKategori) → WardrobeGrid (#each by p.id) → PlaggCard (style:background-color=hsl(...))"
    - "$bindable<Selected>('alle') on CategoryFilter.selected — two-way parent binding without callback prop-drilling, mirrors Header.active pattern from 03-01"
    - "Editorial hero-dot card: aspect-ratio: 1 + border-radius: 9999px + 1px hairline border (Pitfall 16, near-black visibility); no filled card chrome; typography alone carries hierarchy"
    - "isEmpty gated on unfiltered plagg.length (NOT visible/filtered length) — a zero-match filter is filter-empty UX, not onboarding-empty UX (GARD-07 semantics)"
    - "Empty-block reactive reference ({#if formMode !== 'closed'}{/if}) — keeps a Svelte 5 $state 'used' without rendering anything and without triggering state_referenced_locally; idiomatic placeholder for Plan 03-03 to replace"
    - "flex-wrap over overflow-x for chip rows — Norwegian strings + 6 chips don't fit a single row at 361px; wrapping is editorial, horizontal-scroll shelves are SaaS (Pitfall 14 + Pattern 6)"
    - "Modern CSS hsl() syntax (space-separated, no commas) — `hsl(${h} ${s}% ${l}%)` — handles the full H [0,360) seam without special-casing"
    - "Stacked toolbar (filter row + CTA row) — Norwegian labels + bone CTA side-by-side would overflow 361px inner width; vertical rhythm over horizontal cram"

key-files:
  created:
    - "src/lib/ui/wardrobe/PlaggCard.svelte — hero-dot card; aria-label {editPlagg}: {navn}; onEdit(id) callback"
    - "src/lib/ui/wardrobe/WardrobeGrid.svelte — 2-col grid, list/listitem roles"
    - "src/lib/ui/wardrobe/CategoryFilter.svelte — $bindable selected: Kategori | 'alle'; 6 chips (ALLE + 5 kategorier)"
    - "src/lib/ui/wardrobe/EmptyState.svelte — onboarding title + hint + bone primary CTA"
    - "src/lib/ui/wardrobe/WardrobeView.svelte — composition + reactive derivations"
  modified:
    - "src/App.svelte — imports WardrobeView; replaces .garderobe-placeholder with <WardrobeView />; retains .antrekk-placeholder for inactive tab"

key-decisions:
  - "CategoryFilter single-select with toggle-to-alle (NOT multi-select) — RESEARCH Pattern 6 recommendation; 'alle' is the semantic default and clicking the active chip returns to it (intuitive 'clear' without a separate button)"
  - "Grid locked to 2 columns (no responsive breakpoints inside the frame) — 393px iPhone 15 Pro inner width makes 2 cols work at both desktop frame and mobile fullscreen ≤640px; adding breakpoints inside the frame would duplicate the device's own responsiveness (editorial single-width discipline)"
  - "PlaggCard uses a transparent button background with no card chrome — dot + typography carry the hierarchy; hover lifts only the dot's border colour (subtle, editorial)"
  - "isEmpty reads unfiltered plagg.length — filter-empty and onboarding-empty are different UX (GARD-07); a user who filters to 'sko' with no sko should see an empty grid with the filter still visible, not the onboarding CTA takeover"
  - "formMode $state lives in WardrobeView (not App.svelte) — Plan 03-03 renders PlaggForm as a sibling of WardrobeGrid inside this view, and co-locating the state with its consumer avoids re-authoring WardrobeView in 03-03 to extract state back up"
  - "Empty `{#if formMode !== 'closed'}{/if}` placeholder block — cleanest idiom to keep $state reactively read (satisfies Svelte compiler + TS noUnusedLocals + ESLint) without rendering anything; 03-03 replaces the empty block with the PlaggForm content"
  - "No illustration in EmptyState — CONTEXT.md Claude's Discretion 'tom-state onboarding-hint-illustrasjon (om noen)' resolved to NONE for minimal editorial feel; typography alone is the hero"
  - "Toolbar stacked (column flex) — Norwegian chip labels (YTTERPLAGG + TILBEHØR) + bone CTA would overflow single row at 361px inner-content width; vertical stack is editorial discipline, and the hairline border under the toolbar clearly separates filter-zone from grid-zone"

patterns-established:
  - "Reactive read path: store ($state) → $derived filter/flag → child component props — idiomatic Svelte 5 consumer pattern; Plan 03-03 and all Phase 4 views will follow this"
  - "$bindable prop for single-select filter state — CategoryFilter.selected mirrors Header.active (both $bindable) — when a component OWNS a piece of parent-composable state, $bindable is the communication contract"
  - "Reactive placeholder idiom: {#if someState !== 'closed'}{/if}  — any time a future plan needs to own state now-but-render-later, the empty-block read satisfies every static checker"
  - "Editorial component CSS discipline: var(--color-*) / var(--font-*) paths in <style> blocks (not @apply or Tailwind utilities) — continues Plan 03-01's precedent that component <style> uses CSS vars, utilities stay available for ad-hoc polish"

requirements-completed: [GARD-05, GARD-06, GARD-07]

# Metrics
duration: ~3m
completed: 2026-04-14
---

# Phase 3 Plan 2: Wardrobe Display Summary

**Editorial garderobe display surface: 5 new components under `$lib/ui/wardrobe/` wiring the reactive read path `wardrobeStore.plagg → $derived visiblePlagg → WardrobeGrid → PlaggCard`, with category filter chips, hero-dot cards, and a Norwegian onboarding empty state — all gated into App.svelte's garderobe tab and composed so Plan 03-03's PlaggForm drops into WardrobeView without re-authoring.**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-04-14T12:25:18Z
- **Completed:** 2026-04-14T12:28:40Z
- **Tasks:** 2
- **Files created:** 5 (wardrobe/*)
- **Files modified:** 1 (App.svelte)

## Accomplishments

- **PlaggCard** — hero HSL color dot (`aspect-ratio: 1`, `border-radius: 9999px`, `width: 100%`) with a 1px `var(--color-hairline)` border so near-black plagg don't vanish into off-black bg (Pitfall 16); Inter 14px 500-weight `navn` with 2-line `-webkit-line-clamp` + standard `line-clamp` (Norwegian string-length discipline, Pitfall 14); uppercase 11px +8% tracking `kategori` label; `aria-label` routes both the action (`nb.garderobe.editPlagg`) and the plagg name; click fires `onEdit(plagg.id)`; hover gated, lifts only the dot border
- **WardrobeGrid** — 2-col grid at 393px inner width (RESEARCH Open Q5 recommendation); `role="list"` + `role="listitem"` semantics; no responsive breakpoints inside the frame (editorial single-width discipline)
- **CategoryFilter** — 6 chips (ALLE + 5 kategorier keys in fixed order); `$bindable<Kategori | 'alle'>('alle')`; single-select with toggle-to-alle (RESEARCH Pattern 6); flex-wrap (not overflow-x) so Norwegian labels wrap cleanly at 361px; labels source from `nb.filter.alle` + `nb.kategorier[k]`
- **EmptyState** — Fraunces 24px 600-weight `opsz 96` title (`nb.garderobe.emptyTitle`) + Inter 15px hint (`nb.garderobe.emptyHint`) + bone primary CTA (`nb.garderobe.addPlagg`); no illustration (editorial typography-only)
- **WardrobeView** — owns `selectedKategori` and `formMode` `$state`; `$derived visiblePlagg` (filters by kategori; 'alle' returns unfiltered array); `$derived isEmpty` (gated on unfiltered plagg.length — distinguishes first-time-empty from filter-empty per GARD-07 semantics); stacked toolbar (filter row + bone CTA row) with hairline bottom border
- **App.svelte** — imports and renders `<WardrobeView />` in the garderobe tab branch; antrekk-placeholder retained for the inactive tab; `.garderobe-placeholder` CSS removed

## Task Commits

Each task committed atomically:

1. **Task 1: PlaggCard + WardrobeGrid + CategoryFilter + EmptyState** — `20f7be4` (feat)
2. **Task 2: WardrobeView + App.svelte wiring** — `19ba5f4` (feat)

## Files Created/Modified

### Created

- `src/lib/ui/wardrobe/PlaggCard.svelte` — single hero-dot card, onEdit(id) callback
- `src/lib/ui/wardrobe/WardrobeGrid.svelte` — 2-col grid of PlaggCard
- `src/lib/ui/wardrobe/CategoryFilter.svelte` — $bindable chip row
- `src/lib/ui/wardrobe/EmptyState.svelte` — onboarding hint + bone CTA
- `src/lib/ui/wardrobe/WardrobeView.svelte` — composition + reactive derivations

### Modified

- `src/App.svelte` — renders WardrobeView in garderobe tab; removes .garderobe-placeholder

## Decisions Made

- **CategoryFilter = single-select toggle-to-alle** (not multi-select): RESEARCH Pattern 6; clicking the active chip returns to 'alle' — intuitive "clear" without a separate button; matches editorial discipline (one primary decision at a time, not a faceted browse experience)
- **Grid locked to 2 columns at 393px inner width**: no responsive breakpoints inside the frame; editorial single-width means the device frame is the only responsive layer, and ≤640px mobile fullscreen is close enough to 393px that 2 cols still reads correctly
- **PlaggCard uses transparent background + no card chrome**: dot + typography carry the hierarchy; hover only lifts the dot's hairline border (`var(--color-text-quiet)`); zero filled surfaces, zero shadows — aligns with CONTEXT.md "plagg-kort-stil: stor fargeprikk som helten"
- **isEmpty reads `wardrobeStore.plagg.length === 0` (not `visiblePlagg.length`)**: GARD-07 semantics distinguish first-time-user empty (onboarding CTA takeover) from filter-empty (grid stays visible with filter + add CTA still reachable) — a user filtering to 'sko' with no sko in their garderobe should NOT see the first-launch onboarding screen
- **formMode $state lives in WardrobeView, not App.svelte**: Plan 03-03 renders PlaggForm as a sibling of WardrobeGrid inside this view; co-locating state with its consumer avoids re-authoring WardrobeView in 03-03
- **Empty `{#if formMode !== 'closed'}{/if}` placeholder block**: cleanest idiom to keep a Svelte 5 `$state` reactively referenced (satisfies both svelte-check's `state_referenced_locally` and TypeScript's `noUnusedLocals`) without rendering anything; Plan 03-03 will replace the empty block body with `<PlaggForm ... />`
- **No EmptyState illustration**: CONTEXT.md left "tom-state onboarding-hint-illustrasjon (om noen)" to Claude's discretion; chose none — typography alone for minimal editorial feel, no graphic competing with the hero-dot plagg cards
- **Toolbar stacked column (filter row + CTA row)**: Norwegian chip labels + bone CTA side-by-side overflow 361px inner width; hairline bottom border clearly separates toolbar zone from grid zone; vertical rhythm is editorial discipline

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `void formMode` top-level expression triggered Svelte 5 `state_referenced_locally` warning**

- **Found during:** Task 2 (WardrobeView after initial write)
- **Issue:** The plan's authored `void formMode;` statement at the end of the `<script>` block triggered a Svelte 5 warning (`state_referenced_locally`) because a bare top-level read captures only the initial value of a `$state`, not the reactive cell. This surfaced as a WARNING in svelte-check and an ERROR in eslint (svelte/valid-compile rule).
- **First fix attempted:** Removed the `void formMode` line — cleaner script body. But then TS strict mode flagged `'formMode' is declared but its value is never read` (noUnusedLocals) and ESLint flagged `@typescript-eslint/no-unused-vars` because the writes inside `openAdd`/`openEdit` don't count as reads.
- **Final fix:** Added a reactive placeholder block in the template: `{#if formMode !== 'closed'}{/if}` — empty body, but the condition reads the `$state` reactively, which satisfies Svelte, TypeScript, and ESLint simultaneously. Plan 03-03 will replace the empty body with `<PlaggForm ... />`. A short comment above the block documents the idiom for the next-plan author.
- **Files modified:** `src/lib/ui/wardrobe/WardrobeView.svelte`
- **Verification:** svelte-check 0 errors / 0 warnings; lint 0; build OK; 174/174 tests pass
- **Committed in:** `19ba5f4` (Task 2 commit — fix is inseparable from the WardrobeView that triggered it)

**2. [Rule 1 - Bug] Missing standard `line-clamp` alongside `-webkit-line-clamp` in PlaggCard**

- **Found during:** Task 1 (after initial PlaggCard write, svelte-check surfaced a compatibility WARNING)
- **Issue:** `-webkit-line-clamp: 2` without the standard `line-clamp: 2` companion fires a compatibility warning from Svelte's CSS processor (modern browsers support the un-prefixed property; shipping only the vendor-prefix is half-done).
- **Fix:** Added `line-clamp: 2;` immediately after `-webkit-line-clamp: 2;` to cover both the legacy and standard property paths (the standard property gained broad support in all evergreen browsers during 2024).
- **Files modified:** `src/lib/ui/wardrobe/PlaggCard.svelte`
- **Verification:** svelte-check 0 errors / 0 warnings after the fix
- **Committed in:** `20f7be4` (Task 1 commit — fix landed before first Task 1 commit)

---

**Total deviations:** 2 auto-fixed (1 blocking compile error, 1 bug / CSS compat)
**Impact on plan:** Minor implementation detail adjustments. No scope creep, no architectural change. The plan's `void formMode` line was a reasonable attempt to anticipate noUnusedLocals; it just predated Svelte 5's `state_referenced_locally` rule. The replacement pattern (`{#if state !== sentinel}{/if}`) is cleaner and sets a precedent the rest of Phase 3 can reuse.

## Issues Encountered

- **No server startup needed for verification:** Plan 03-02 verification is fully static (svelte-check + build + lint + test). Runtime human visual check is deferred to Plan 03-04's editorial-aesthetic checkpoint (per the phase's verification plan). `npm run dev` was NOT booted in this plan to respect that boundary.

## User Setup Required

None. No external services, no env vars, no secrets.

## Next Plan Readiness

Plan 03-03 (PlaggForm + ColorPicker mutation surface) can now:

- Add `<PlaggForm ... />` inside the existing `{#if formMode !== 'closed'}{/if}` block in `WardrobeView.svelte` — no need to restructure the view
- Consume `formMode` (which is already either `'add'`, `{ edit: id }`, or `'closed'`) to drive form-mode discrimination
- Wire `onSubmit` / `onCancel` / `onDelete` handlers inside WardrobeView that route to `wardrobeStore.addPlagg` / `updatePlagg` / `deletePlagg` and then set `formMode = 'closed'`
- Rely on PlaggCard's `onEdit(id)` callback (already wired through `WardrobeGrid` → `WardrobeView.openEdit`) to open edit-mode form
- Rely on EmptyState's `onAdd` and toolbar's add-CTA `onclick={openAdd}` (both already wired) to open add-mode form
- Import `Button` + `Chip` primitives from `$lib/ui/primitives/*`
- Source all form strings from `nb.plaggForm.*` (already shipped in Plan 03-01)

Plan 03-04 (polish + tests) can:

- Unit-test `PlaggCard` (onEdit callback fires with plagg.id; `style:background-color` = `hsl(h s% l%)`; 1px hairline border present)
- Unit-test `CategoryFilter` ($bindable round-trip; single-select toggle-to-alle; 'alle' default; chip labels route through `nb.filter.alle` + `nb.kategorier[k]`)
- Add editorial-aesthetic human checkpoint (dot-proportions, typography rhythm, toolbar/grid spacing)

## Self-Check: PASSED

Verified artifacts on disk:

- FOUND: `src/lib/ui/wardrobe/PlaggCard.svelte`
- FOUND: `src/lib/ui/wardrobe/WardrobeGrid.svelte`
- FOUND: `src/lib/ui/wardrobe/CategoryFilter.svelte`
- FOUND: `src/lib/ui/wardrobe/EmptyState.svelte`
- FOUND: `src/lib/ui/wardrobe/WardrobeView.svelte`
- FOUND: `src/App.svelte` (renders `<WardrobeView />`)

Verified commits:

- FOUND: `20f7be4` (Task 1)
- FOUND: `19ba5f4` (Task 2)

Verified gates:

- `npx svelte-check --tsconfig ./tsconfig.json` — 0 errors, 0 warnings
- `npm run build` — 0 errors (built in ~350ms)
- `npm run lint` — 0 errors
- `npm test -- --run` — 174/174 green (no regressions; this plan adds no tests per the plan contract)
- `grep -rn '\bvh\b' src/lib/ui/wardrobe/` — empty (Pitfall 13)
- `grep -rE '(Garderobe|OVERDEL|Legg til|ALLE|Ingen plagg)' src/lib/ui/wardrobe/` — empty outside `nb.*` paths (zero hardcoded Norwegian)
- `grep -l 'wardrobeStore.plagg' src/lib/ui/wardrobe/WardrobeView.svelte` — matched (reactive read path present)
- `grep -l 'WardrobeView' src/App.svelte` — matched (view wired into garderobe tab)
- `grep -l 'border: 1px solid var(--color-hairline)' src/lib/ui/wardrobe/PlaggCard.svelte` — matched (Pitfall 16 hairline present)
- `grep -c 'nb\.' src/lib/ui/wardrobe/{PlaggCard,CategoryFilter,EmptyState}.svelte` — 2+2+3 = 7 total (i18n discipline upheld)

---
*Phase: 03-garderobe*
*Completed: 2026-04-14*
