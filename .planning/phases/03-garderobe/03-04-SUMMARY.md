---
phase: 03-garderobe
plan: 04
subsystem: ui

tags:
  - vitest
  - svelte5-testing
  - jsdom
  - component-tests
  - bindable
  - flushsync
  - mount
  - editorial-checkpoint
  - human-verify
  - device-frame
  - responsive
  - modal
  - i18n

# Dependency graph
requires:
  - phase: 03-garderobe
    plan: 01
    provides: DeviceFrame + AppViewport + primitives + nb dictionary + CSS tokens
  - phase: 03-garderobe
    plan: 02
    provides: PlaggCard + CategoryFilter + EmptyState + WardrobeView + WardrobeGrid
  - phase: 03-garderobe
    plan: 03
    provides: ColorPicker + PlaggForm with full CRUD via wardrobeStore
  - phase: 02-data-tilstand
    plan: 02
    provides: wardrobeStore singleton (reactive plagg array)
provides:
  - Three component test suites under $lib/ui/wardrobe/*.svelte.test.ts covering PlaggCard, CategoryFilter, ColorPicker (17 new tests, 174 → 191 total)
  - vite.config.ts resolve.conditions:['browser'] — Vitest jsdom env now resolves Svelte 5 mount() to client entry (not svelte/index-server)
  - Verified editorial-aesthetic outcome via 36-point human verification protocol — approved ("perfekt")
  - DeviceFrame viewport-fit scaling (proportional transform:scale so 868px frame fits any viewport with 48px breathing room)
  - Full-screen modal backdrop (.app-viewport → flex column, .wardrobe-view → flex:1 so PlaggForm backdrop covers entire screen not just content height)
  - index.html lang="nb-NO" (UI-01 compliance)
affects:
  - Phase 4 (Antrekk + Fargehjul + Polish) — inherits a stable Phase 3 surface: $lib/ui/primitives/*, $lib/i18n/nb, DeviceFrame, AppViewport, tokens in app.css; wardrobeStore.plagg + suggestedOutfits.current remain the reactive data surface; Phase 4 adds Antrekk view (replaces placeholder), color wheel SVG, harmony breakdown, 60-30-10 bar, UI-07 tap-target pass

# Tech tracking
tech-stack:
  added: []  # No new deps — reused Phase 2's Vitest + jsdom + Svelte mount/flushSync pattern
  patterns:
    - "Svelte 5 component tests via bare mount() + flushSync() — no @testing-library/svelte; assertions on document.body.textContent and document.querySelector; afterEach unmounts + resets document.body.innerHTML"
    - "$bindable props in tests require reactive parent-state cells — plain `let` closures capture initial value only; wrapped parent state in $state runes via small helper functions (mountFilter, mountPicker) enabled by the .svelte.test.ts extension"
    - "Vitest + jsdom + Svelte 5 browser resolution: resolve.conditions:['browser'] in vite.config.ts pins mount() to svelte's client entry; without it Vitest's default node resolution pulls svelte/index-server which throws lifecycle_function_unavailable"
    - "jsdom DOM-serialization discipline: jsdom normalises inline style='background-color: hsl(...)' to rgb() on read-back; color-binding assertions accept EITHER hsl() or the equivalent rgb() to avoid coupling tests to jsdom's serialisation choice"
    - "Viewport-fit frame scaling: --frame-fit-scale: min(1, calc((100svh - 48px) / {frame-height})) + transform:scale — a 868px-tall device frame fits any viewport down to ~340px tall without clipping, without per-breakpoint media queries, and without overriding the geometry itself (preserves editorial fidelity at 1.0 for tall viewports)"
    - "Flex-height chain for full-viewport modal backdrop: html/body height:100% → .app-viewport flex column min-height:100% → .wardrobe-view flex:1 → PlaggForm position:absolute;inset:0 now fills the entire frame screen, not just the toolbar+grid content-height (Pitfall 12 generalisation)"
    - "36-point human verification protocol for editorial aesthetic: the only Phase 3 gate that cannot be automated (STATE.md blocker 'editorial aesthetikk er execution-dependent') — structured around iPhone fidelity (#3-9), empty/populated state (#10-16), filter (#17-18), edit/delete (#19-21), color picker quality (#22-25), modal containment (#26-29), antrekk placeholder (#30), mobile (#31-33), scroll context (#34-35), holistic editorial judgment (#36)"

key-files:
  created:
    - "src/lib/ui/wardrobe/PlaggCard.svelte.test.ts — 6 tests: renders navn + uppercase kategori + hsl-colored dot; onEdit fires with plagg.id; card is a button"
    - "src/lib/ui/wardrobe/CategoryFilter.svelte.test.ts — 5 tests: 6 chips in nb order; ALLE default active; click-to-select; toggle-to-alle; kategori-to-kategori switch never passes through alle"
    - "src/lib/ui/wardrobe/ColorPicker.svelte.test.ts — 6 tests: plane/slider/hex/swatch present; plane role=slider + tabindex=0; hex #ff0000 → red HSL round-trip; invalid #zzz preserves last valid HSL; arrow keys step H/L (±1, shift ±10); Home/End snap hue"
  modified:
    - "vite.config.ts — resolve.conditions:['browser'] so Vitest jsdom resolves Svelte to client entry"
    - "src/lib/ui/DeviceFrame.svelte — --frame-fit-scale calc + transform:scale on .bezel so frame fits short-laptop viewports"
    - "src/lib/ui/AppViewport.svelte — flex column so children claim full frame height"
    - "src/lib/ui/wardrobe/WardrobeView.svelte — flex:1 + column so PlaggForm backdrop covers entire screen"
    - "src/lib/ui/wardrobe/EmptyState.svelte — flex:1 vertical center (replaces min-height:60%)"
    - "index.html — lang attribute 'nb-NO' (UI-01 compliance)"

key-decisions:
  - "Component tests only for PlaggCard + CategoryFilter + ColorPicker — the three highest-risk UI surfaces; PlaggCard powers every grid cell, CategoryFilter has a state machine with toggle-to-alle, ColorPicker is the silent-failure surface for hex↔HSL conversion. Skipped: layout-only components (DeviceFrame/StatusBar/Header/EmptyState/WardrobeGrid) and the composition surface (PlaggForm — full form-submit tests would require mocking the wardrobeStore singleton, heavy lift for low ROI given it's the only consumer; covered by manual smoke + human checkpoint)"
  - "resolve.conditions:['browser'] scoped to vite.config.ts (not a separate vitest.config.ts) — keeps one config source of truth; dev + build + test all use the same resolution; future SSR plans can override locally if needed"
  - "$bindable test helpers wrap parent state in $state runes — enabled by the .svelte.test.ts filename extension which runs through the Svelte compiler; plain let-closures don't trigger the reactive read-path the child expects, so class:active never re-evaluates after the child writes back via bind:. Helper functions (mountFilter, mountPicker) keep each test block clean while localising the rune usage"
  - "jsdom hsl()-to-rgb() serialisation: assertion accepts EITHER — avoids coupling tests to jsdom's internals; a second dedicated red-plagg test mounts and checks both syntaxes to confirm the binding is wired correctly regardless of which form jsdom returns"
  - "Viewport-fit via transform:scale, NOT media queries — proportional scale preserves 393×852 geometry at any viewport; media-query approach would need arbitrary breakpoints for every laptop screen and would break editorial fidelity (the frame IS the iPhone 15 Pro, not a smaller variant); --frame-fit-scale: min(1, ...) means tall desktops keep 1:1 scale (no scaling until needed)"
  - "Flex-height modal fix applied to .app-viewport + .wardrobe-view (not .device-frame root) — the device-frame is a transformed container with fixed geometry; the FLEX layer is the .app-viewport which IS the frame's screen. Adding flex:1 on .wardrobe-view lets the PlaggForm backdrop cover the frame's full screen space regardless of content height (a 0-plagg empty state and a 20-plagg filled state now both modal-backdrop uniformly)"
  - "36-point human verification protocol: structured as iPhone fidelity → populated state → interaction surface → modal containment → mobile → scroll context → holistic judgment — gates the editorial aesthetic claim that automated tests cannot make ('does this look like Dazed/Ssense, not Stripe')"
  - "Two inline layout fixes applied DURING the human checkpoint (not as a gap-closure plan) — the user identified both issues (frame clipping on short laptop, modal backdrop content-box-only) during the live session, reproducible locally, non-architectural; Rule 1/3 scope and fixable inside Task 2's execution window without re-entering the planner; user re-verified after fix and confirmed 'perfekt'"

patterns-established:
  - "Svelte 5 component test template: `.svelte.test.ts` + `// @vitest-environment jsdom` + `import { mount, unmount, flushSync } from 'svelte'` + `afterEach(unmount + reset body.innerHTML)` + assertions via `document.body.textContent` and `document.querySelector` — zero DOM-testing-library dep, Phase 2 pattern extended to UI components"
  - "Vitest browser-entry resolution for Svelte 5: `resolve.conditions: ['browser']` in vite.config.ts — required once, benefits all future Svelte component tests in this project"
  - "$bindable test wrapping: small helper functions mount the component with a $state rune as parent cell — the `.svelte.test.ts` extension activates the rune compiler, helpers keep test bodies clean"
  - "Viewport-fit device-frame idiom: for any transformed fixed-geometry container (iPhone frame, iPad frame, desktop-window mock), `--fit-scale: min(1, calc((100svh - offset) / container-height)) + transform:scale(var(--fit-scale))` gives a universal fit-to-viewport without breakpoint ceremony"
  - "Full-screen modal flex-chain: html/body height:100% → outer container flex column min-height:100% → view-level wrapper flex:1 → modal position:absolute;inset:0 → backdrop covers full screen regardless of content height. Generic pattern for any view-rendered modal inside a layout container"
  - "Human checkpoint protocol structure: iPhone fidelity (frame chrome + status bar) → state UX (empty + populated) → interaction (filter + CRUD + picker) → modal containment → mobile responsive → scroll context → holistic aesthetic. Reusable protocol for any future editorial-UI checkpoint in this project"

requirements-completed: [GARD-01, GARD-02, GARD-03, GARD-04, GARD-05, GARD-06, GARD-07, UI-01, UI-02, UI-03, UI-04, UI-05, UI-06]

# Metrics
duration: ~100m
completed: 2026-04-14
---

# Phase 3 Plan 4: Component Tests + Editorial Checkpoint Summary

**17 component tests for PlaggCard, CategoryFilter, and ColorPicker (174 → 191 total) plus human-verified editorial aesthetic via a 36-point protocol — with two inline layout fixes (viewport-fit frame scaling for short laptops + full-screen modal backdrop via flex-height chain) applied during the live session. Phase 3 closes: full GARD-01..07 + UI-01..06 surface observable in the running app.**

## Performance

- **Duration:** ~100 min (including human verification window)
- **Started:** 2026-04-14T12:50:00Z (Task 1 authoring)
- **Completed:** 2026-04-14T14:30:00Z (human checkpoint approved + layout fixes)
- **Tasks:** 2 (1 auto, 1 human-verify checkpoint)
- **Files created:** 3 (*.svelte.test.ts)
- **Files modified:** 6 (vite.config.ts, DeviceFrame, AppViewport, WardrobeView, EmptyState, index.html)

## Accomplishments

- **PlaggCard.svelte.test.ts** — 6 tests: renders `navn`; uppercase `kategori` label; `style:background-color` binding (accepts hsl() or rgb() due to jsdom normalisation); `onEdit` callback fires with `plagg.id` on click; `flushSync()` after dispatch so post-mutation DOM is observable; card is a `<button>` element for keyboard + a11y
- **CategoryFilter.svelte.test.ts** — 5 tests: 6 chips rendered in `nb.filter` + `nb.kategorier` order (ALLE, OVERDEL, UNDERDEL, SKO, YTTERPLAGG, TILBEHØR); ALLE active by default; click OVERDEL selects + deselects ALLE; clicking the active chip returns to ALLE (toggle-to-alle state machine verified); kategori-to-kategori switching never passes through 'alle' intermediate state
- **ColorPicker.svelte.test.ts** — 6 tests: `.plane` + `.sat-slider` + `.hex` + `.swatch` all present; plane has `role="slider"` + `tabindex="0"` for keyboard a11y; typing `#ff0000` round-trips to red HSL (h≈0, s=100, l=50); typing `#zzz` preserves the previous valid HSL (no crash, no flash to `#000000`); arrow keys step `h` ±1 / Shift+arrow ±10 on focused plane; Home/End snap hue to 0/360
- **Vitest browser-entry config** — `resolve.conditions: ['browser']` in vite.config.ts; without it, jsdom env resolves `svelte` to `svelte/index-server` which throws `lifecycle_function_unavailable` on `mount()`. One-line config change; benefits all future Svelte 5 component tests in the project
- **Human editorial-aesthetic verification (36-point protocol)** — user ran through every check in the plan's `<how-to-verify>` block in a live desktop browser + narrow-viewport DevTools responsive pass; all 36 items passed after two inline layout fixes; final verdict: "perfekt"
- **Inline layout fix 1: Viewport-fit frame scaling** — on short laptop viewports the 868px-tall iPhone frame clipped below the fold; added `--frame-fit-scale: min(1, calc((100svh - 48px) / {frame-height}))` + `transform: scale(var(--frame-fit-scale))` on `.bezel`; tall desktops keep 1.0 (no scaling), short laptops proportionally scale down with 48px breathing room
- **Inline layout fix 2: Full-screen modal backdrop via flex-height chain** — `.app-viewport` gained `display: flex; flex-direction: column`; `.wardrobe-view` gained `flex: 1`; `EmptyState` switched from `min-height: 60%` to `flex: 1` vertical center; the PlaggForm backdrop (`position: absolute; inset: 0`) now covers the entire frame screen regardless of content height (previously the backdrop was only content-height tall because `.wardrobe-view` had no explicit height)
- **UI-01 compliance** — `index.html` `lang` attribute updated from `"en"` to `"nb-NO"` (Norwegian-only UI; attribute matches content language for AT + SEO correctness)

## Task Commits

1. **Task 1: Component tests (PlaggCard + CategoryFilter + ColorPicker)** — `0eae2c5` (test)
2. **Task 2: Editorial checkpoint approved + layout fixes** — `fc4d57b` (fix)

## Files Created/Modified

### Created

- `src/lib/ui/wardrobe/PlaggCard.svelte.test.ts` — 103 lines; 6 tests
- `src/lib/ui/wardrobe/CategoryFilter.svelte.test.ts` — 101 lines; 5 tests
- `src/lib/ui/wardrobe/ColorPicker.svelte.test.ts` — 116 lines; 6 tests

### Modified

- `vite.config.ts` — +5 lines; `resolve.conditions: ['browser']` for Vitest jsdom Svelte 5 resolution
- `src/lib/ui/DeviceFrame.svelte` — +14 lines; `--frame-fit-scale` calc + `transform: scale()` on `.bezel` so frame fits any viewport with 48px breathing room
- `src/lib/ui/AppViewport.svelte` — flex-column layout; children claim full frame height
- `src/lib/ui/wardrobe/WardrobeView.svelte` — `flex: 1` + column direction so PlaggForm backdrop covers entire screen
- `src/lib/ui/wardrobe/EmptyState.svelte` — `flex: 1` vertical center (was `min-height: 60%`)
- `index.html` — `lang="nb-NO"` (UI-01 compliance)

## Decisions Made

- **Component tests for the three highest-risk UI surfaces only:** PlaggCard (every grid cell), CategoryFilter (state machine with toggle-to-alle), ColorPicker (silent-failure surface for hex↔HSL). Skipped layout-only components and PlaggForm (composition surface — full form-submit tests would require mocking the wardrobeStore singleton; ROI too low; covered by manual smoke + human checkpoint).
- **`resolve.conditions: ['browser']` in vite.config.ts (not a separate vitest.config.ts):** keeps one config source of truth; dev + build + test all share resolution.
- **$bindable test helpers wrap parent state in $state runes:** enabled by the `.svelte.test.ts` extension (Svelte compiler activates); plain let-closures don't trigger the reactive read-path the child expects.
- **jsdom hsl()-to-rgb() serialisation:** test assertion accepts EITHER syntax to avoid coupling to jsdom internals; a second red-plagg test mounts and checks both to confirm the color binding is wired.
- **Viewport-fit via `transform:scale`, not media queries:** proportional scale preserves 393×852 geometry at any viewport; media-query approach would need arbitrary breakpoints and would break editorial fidelity.
- **Flex-height modal fix at .app-viewport + .wardrobe-view level:** the device-frame is a transformed fixed-geometry container; the `.app-viewport` IS the frame's screen, so flex:1 on .wardrobe-view lets PlaggForm's backdrop cover the full screen regardless of content height.
- **Two inline layout fixes (not a gap-closure plan):** issues were reproducible locally, non-architectural (Rule 1/3 scope), and fixable inside Task 2's execution window; user re-verified after fix and confirmed "perfekt" without needing /gsd:verify-work or a new plan.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Vitest jsdom env resolves Svelte to server entry**

- **Found during:** Task 1 (first test run of PlaggCard.svelte.test.ts)
- **Issue:** `mount()` from Svelte threw `lifecycle_function_unavailable` — Vitest's default node resolution pulled `svelte/index-server`, which cannot mount components (server rendering has no lifecycle). All 3 new component test files failed to even bootstrap; the 174 pre-existing logic tests kept passing.
- **Fix:** Added `resolve: { conditions: ['browser'] }` to `vite.config.ts`. Tells Vite (and Vitest, which shares config) to resolve `svelte` via the `browser` export condition — the client entry with functional `mount()`/`flushSync()`.
- **Files modified:** `vite.config.ts`
- **Verification:** All 17 new tests bootstrap; 174 prior tests still green. Build unaffected (browser condition matches both the dev and build entries).
- **Committed in:** `0eae2c5` (Task 1 commit — fix is inseparable from the first test run)

**2. [Rule 3 - Blocking] $bindable prop in plain `let`-closure never re-evaluates**

- **Found during:** Task 1 (CategoryFilter toggle-to-alle test failure)
- **Issue:** The plan's authored getter/setter object on a plain `let selected` didn't trigger the reactive read-path the CategoryFilter component expects. After the child wrote back via bind:, `class:active` did not re-compute because the parent state cell wasn't a rune — the child sees a non-reactive source and skips the update.
- **Fix:** Wrote small helper functions (`mountFilter`, `mountPicker`) that wrap parent state in `$state` runes; the `.svelte.test.ts` filename extension activates the Svelte compiler for test bodies, enabling rune usage. Test bodies stay clean; rune-usage is localised to the helpers.
- **Files modified:** `src/lib/ui/wardrobe/CategoryFilter.svelte.test.ts`, `src/lib/ui/wardrobe/ColorPicker.svelte.test.ts`
- **Verification:** All 11 bindable-driven tests (5 CategoryFilter + 6 ColorPicker) pass; class:active and other reactive assertions now work.
- **Committed in:** `0eae2c5` (Task 1 commit)

**3. [Rule 1 - Bug] jsdom normalises inline `style="background-color: hsl(...)"` to rgb()**

- **Found during:** Task 1 (PlaggCard color assertion failure)
- **Issue:** The plan's test asserted `dot.getAttribute('style')).toMatch(/hsl\(\s*220/)` — but jsdom's DOM reflects inline CSS through its own parser which normalises `hsl()` to the equivalent `rgb(...)` on read-back. Assertion failed despite the component doing the right thing.
- **Fix:** Assertion now accepts EITHER `hsl()` or the equivalent `rgb()` (matched via a combined regex); added a second test that mounts a pure-red plagg and verifies both syntaxes to confirm the binding is wired correctly regardless of jsdom's choice.
- **Files modified:** `src/lib/ui/wardrobe/PlaggCard.svelte.test.ts`
- **Verification:** Both assertions pass in the current jsdom version and would pass equally if jsdom changed its serialisation preference in a future release.
- **Committed in:** `0eae2c5` (Task 1 commit)

**4. [Rule 1 - Bug] iPhone frame clipped below fold on short laptop viewports**

- **Found during:** Task 2 (human editorial checkpoint — user noticed on their laptop)
- **Issue:** The iPhone 15 Pro frame is 868px tall (screen 852 + bezel). Short laptop viewports (14" MBP ~870-900px browser inner height; windowed 13" screens ~700-800px) clipped the bottom of the frame below the browser chrome. Frame integrity is a stated editorial requirement (Task 2 check #3: "vertically balanced"); clipping broke it.
- **Fix:** Added `--frame-fit-scale: min(1, calc((100svh - 48px) / {frame-height}))` to DeviceFrame's `:root`-level style and `transform: scale(var(--frame-fit-scale))` on the `.bezel`. Tall viewports (≥868 + 48 = 916px) keep 1.0 scale (no visible change). Short viewports proportionally scale the frame down with 48px breathing room (24px top + 24px bottom). No per-breakpoint media queries; proportional scaling preserves geometry.
- **Files modified:** `src/lib/ui/DeviceFrame.svelte`
- **Verification:** User re-ran the 36-point checkpoint after the fix on their laptop viewport; check #3 ("frame visible, centered horizontally, vertically balanced") now passes. Tall monitors still render at 1.0 (no visible change on the primary dev workstation).
- **Committed in:** `fc4d57b` (Task 2 commit)

**5. [Rule 1 - Bug] PlaggForm modal backdrop only covers content-height, not full screen**

- **Found during:** Task 2 (human editorial checkpoint — user noticed backdrop terminated above the EmptyState / below short content)
- **Issue:** PlaggForm uses `position: absolute; inset: 0` to anchor to `.wardrobe-view` (per Pattern 7 / Pitfall 12, to stay inside the transformed device frame). But `.wardrobe-view` had no explicit height — it shrank to its content's intrinsic size. So the backdrop covered only the toolbar + grid content area, not the full frame screen. Visually jarring in empty-state (backdrop ~120px tall over a 760px screen).
- **Fix:** Flex-height chain: `.app-viewport` gained `display: flex; flex-direction: column; min-height: 100%`; `.wardrobe-view` gained `flex: 1`; `EmptyState` switched from `min-height: 60%` to `flex: 1` (vertical center). Now the backdrop covers the entire frame screen (`inset: 0` against a flex-filled parent).
- **Files modified:** `src/lib/ui/AppViewport.svelte`, `src/lib/ui/wardrobe/WardrobeView.svelte`, `src/lib/ui/wardrobe/EmptyState.svelte`
- **Verification:** User re-verified check #29 ("the modal never escapes the device frame"), #26 ("modal scrolls WITHIN the device frame"), and implicitly #12 ("modal form opens centered inside the frame") all pass; backdrop now uniformly covers the full screen in empty, sparse, and full states.
- **Committed in:** `fc4d57b` (Task 2 commit)

**6. [Rule 2 - Missing Critical] index.html lang attribute was "en" (UI-01 violation)**

- **Found during:** Task 2 (human editorial checkpoint — UI-01 requires Norwegian UI; lang attribute must match content language for AT and SEO correctness)
- **Issue:** `<html lang="en">` contradicted UI-01's Norwegian-only requirement. Screen readers would announce content in English phonemes despite the content being Norwegian.
- **Fix:** Changed `lang="en"` → `lang="nb-NO"` in `index.html`.
- **Files modified:** `index.html`
- **Verification:** AT + browser language detection now match content. No visual change; a11y-only fix.
- **Committed in:** `fc4d57b` (Task 2 commit)

---

**Total deviations:** 6 auto-fixed (3 blocking during test setup, 2 layout bugs during checkpoint, 1 missing-critical a11y). All inside Rules 1-3 scope (no Rule 4 architectural changes). All applied inline during Task 1 or Task 2 execution.
**Impact on plan:** Test infrastructure needed a one-line config and a small helper pattern adjustment to land the first Svelte 5 component tests in the project. Checkpoint layout fixes were narrow-scope bugs identified by the human reviewer and fixable without re-planning. No scope creep; no new dependencies; no architectural change.

## Issues Encountered

- **Svelte 5 + Vitest integration needed explicit browser-condition resolution:** a known quirk of Vite's export-conditions system — without it, the server entry for `svelte` gets pulled in jsdom env and `mount()` fails. The one-line fix is durable; future component-test plans inherit the config without extra work.
- **$bindable tests require `.svelte.test.ts` extension + $state runes in helpers:** documented in the Svelte 5 testing guide but easy to miss. The helper-function pattern established here will be the template for any future bindable-prop component tests (PlaggForm wouldn't benefit — it doesn't expose bindable props — but Phase 4's color wheel and antrekk selector likely will).
- **Human checkpoint as live iteration loop:** the plan treated Task 2 as a pure verify-or-fail gate, but the user identified two narrow layout bugs live during the 36-point walk-through. Fixing inline (rather than returning to the planner) was the right call: both bugs were reproducible, non-architectural, and within Rule 1/3 scope. The plan-to-execution contract for human checkpoints should acknowledge this: "approved with fixes" is a valid outcome when fixes are narrow, localised, and the user can re-verify in the same session.

## User Setup Required

None. No external services, no env vars, no secrets.

## Next Phase Readiness

Phase 3 is **complete**. All 13 Phase 3 requirements are observable in the running app:

- **GARD-01..07** — full plagg CRUD (add, edit, delete), grid display, category filter, empty-state onboarding
- **UI-01..06** — Norwegian UI via nb dictionary, editorial dark aesthetic, mobile-first, iPhone device-frame on desktop / fullscreen on mobile, single scroll context, two-tab top navigation

**Phase 4 (Antrekk, Fargehjul & Polish) can now:**

- Replace the `.antrekk-placeholder` branch in `App.svelte` with `<AntrekkView />`
- Import from stable Phase 3 surfaces: `$lib/ui/primitives/{Button,Chip,Hairline}`, `$lib/ui/{DeviceFrame,AppViewport,Header}`, `$lib/i18n/nb`, CSS tokens in `src/app.css`
- Consume the reactive data surface: `wardrobeStore.plagg` + `suggestedOutfits.current` (both hydrated and derived — no further wiring needed)
- Reuse the Svelte 5 component test template (mount + flushSync + `.svelte.test.ts` + jsdom) for color-wheel + antrekk-card tests
- Reuse the viewport-fit frame scaling pattern if Phase 4 introduces fullscreen overlays (color wheel modal, antrekk detail view) that need full-screen backdrops
- Reuse the 36-point human verification protocol as a template for Phase 4's own editorial checkpoint (color wheel fidelity, harmony-breakdown readability, 60-30-10 bar color accuracy)
- Close the remaining 9 requirements: ANTR-04..07, HJUL-01..04, UI-07 (tap-targets ≥44×44px)

**No blockers carried into Phase 4.** The editorial-aesthetic blocker from STATE.md ("Phase 3: Editorial aesthetikk er execution-dependent") is resolved by this plan's human verification.

## Self-Check: PASSED

Verified artifacts on disk:

- FOUND: `src/lib/ui/wardrobe/PlaggCard.svelte.test.ts` (103 lines, 6 tests)
- FOUND: `src/lib/ui/wardrobe/CategoryFilter.svelte.test.ts` (101 lines, 5 tests)
- FOUND: `src/lib/ui/wardrobe/ColorPicker.svelte.test.ts` (116 lines, 6 tests)
- FOUND: `vite.config.ts` (resolve.conditions:['browser'] added)
- FOUND: `src/lib/ui/DeviceFrame.svelte` (--frame-fit-scale + transform:scale)
- FOUND: `src/lib/ui/AppViewport.svelte` (flex column)
- FOUND: `src/lib/ui/wardrobe/WardrobeView.svelte` (flex:1)
- FOUND: `src/lib/ui/wardrobe/EmptyState.svelte` (flex:1 center)
- FOUND: `index.html` (lang="nb-NO")

Verified commits:

- FOUND: `0eae2c5` (Task 1 component tests + vite browser config + test pattern helpers)
- FOUND: `fc4d57b` (Task 2 editorial fixes — frame viewport-fit + full-screen modal backdrop + UI-01 lang)

Verified gates:

- `npm test -- --run` — 191/191 green (174 → 191, +17 new; 0 failures)
- Human editorial verification: 36/36 checks passed (approved "perfekt" after 2 inline layout fixes)
- All 13 Phase 3 requirements (GARD-01..07 + UI-01..06) observable in running app

---
*Phase: 03-garderobe*
*Completed: 2026-04-14*
