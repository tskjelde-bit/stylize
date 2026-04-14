---
phase: 02-data-tilstand
plan: 03
subsystem: state
tags: [boot, main-ts, e2e, vitest, jsdom, localStorage, persistence]

# Dependency graph
requires:
  - phase: 02-data-tilstand
    provides: "src/lib/data/ — loadWardrobe / saveWardrobe / KEY_MAIN / KEY_PENDING / SCHEMA_VERSION"
  - phase: 02-data-tilstand
    provides: "src/lib/state/ — wardrobeStore singleton (plagg / lastError / initialize / CRUD) + suggestedOutfits"
  - phase: 01-fargemotor
    provides: "Plagg / Outfit / generateOutfits — used implicitly through suggestedOutfits in the round-trip assertion"
provides:
  - "Wired boot sequence: src/main.ts calls wardrobeStore.initialize() synchronously before mount(App, ...) — components never see flash of empty state"
  - "tests/e2e-persistence.svelte.test.ts — 4-scenario end-to-end smoke proving the full data + state + domain stack round-trips PERS-01..05"
  - "Phase 2 closure: data, state, and boot wiring all green; UI consumers in Phase 3+ can rely on wardrobeStore + suggestedOutfits as the sole reactive surface"
affects: [03-garderobe (App.svelte rewrite consumes wardrobeStore from $lib/state), 04-antrekk-fargehjul-polish (suggestedOutfits.current feeds Antrekk tab)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Synchronous hydration before mount: wardrobeStore.initialize() runs SYNC at the Vite entry point, before mount(App, ...) — no top-level await, no self-init-on-first-access"
    - "End-to-end smoke pattern: install in-memory localStorage mock with configurable quota → drive wardrobeStore CRUD → advance fake debounce timer → assert raw envelope in storage → re-call initialize() to simulate page reload → assert deep-equal restoration"
    - "PERS test boundary: one suite covers all five PERS surfaces (round-trip, crash-recovery, quota-failure, corrupt-recovery, suggestedOutfits re-derivation against rehydrated state) — single source of truth for Phase 2 closure"

key-files:
  created:
    - tests/e2e-persistence.svelte.test.ts
  modified:
    - src/main.ts

key-decisions:
  - "main.ts hydrates SYNCHRONOUSLY before mount(App, ...) — no await, no self-init-on-first-access; loadWardrobe is sync because localStorage is sync, so this is a 1-line addition with zero async surface"
  - "App.svelte was NOT touched in this plan — Phase 3 rewrites it entirely; the existing scaffold-template App.svelte mounts over the hydrated store with no consumers, which is fine and proves initialize() doesn't crash boot"
  - "End-to-end test is a true reload simulation — uses the SAME in-memory storageMap across both initialize() calls so the second init reads what the first session wrote (rather than re-installing a fresh mock and copying bytes manually)"
  - "Used flushSync from 'svelte' (not the Vitest tick) before timer advancement — Svelte 5 runes mutations are batched, and flushSync drains the rune scheduler so the subsequent advanceTimersByTime(300) fires the debounce against the actual final state"
  - "Human dev-boot checkpoint approved with screenshot evidence — Svelte scaffold rendered cleanly at http://localhost:5173 with the 'Get started' heading and working counter, no console errors; localStorage initialization confirmed silent (key absent for fresh session, as expected for an untouched scaffold)"

patterns-established:
  - "Pattern: hydrate-before-mount in main.ts — `import { wardrobeStore } from '$lib/state'; wardrobeStore.initialize();` placed between imports and mount() — applies to any future reactive root state"
  - "Pattern: e2e PERS smoke as the cross-layer regression net — when data, state, or boot changes, this one file proves the round-trip still works end-to-end without re-mounting components"
  - "Pattern: in-memory localStorage mock supports configurable quota (default Infinity, per-test override) — re-used from Plan 02-01's harness, evolved here to support both seed-then-fresh-init AND seed-mid-session-then-replay"

requirements-completed: [PERS-01, PERS-02, PERS-03, PERS-04, PERS-05]

# Metrics
duration: 1m 4s
completed: 2026-04-14
---

# Phase 2 Plan 3: Boot Wiring + End-to-End Smoke Summary

**Wired wardrobeStore.initialize() into Vite entry point + 4-scenario e2e smoke proves the full PERS-01..05 cycle round-trips through data + state + domain layers; human-verified dev boot at http://localhost:5173 with clean console — Phase 2 closed.**

## Performance

- **Duration:** 1m 4s (Task 1 → Task 2 commits; human checkpoint not counted)
- **Started:** 2026-04-14T08:31:06+02:00 (Task 1 commit)
- **Completed:** 2026-04-14T08:32:10+02:00 (Task 2 commit)
- **Tasks:** 3 (2 automated + 1 human verification checkpoint)
- **Files created:** 1 (tests/e2e-persistence.svelte.test.ts, 161 lines)
- **Files modified:** 1 (src/main.ts, +6 / -0 effective new lines)

## Accomplishments

- `src/main.ts` now imports `wardrobeStore` from `$lib/state` and calls `wardrobeStore.initialize()` synchronously before `mount(App, ...)` — the Phase 2 success-criterion #5 boot guarantee is in place
- `tests/e2e-persistence.svelte.test.ts` exercises the entire data + state + domain stack in 4 cross-layer scenarios (round-trip, crash-recovery, quota, corrupt-recovery) — total suite is now 174 / 174 green (170 prior + 4 new)
- Round-trip scenario captures a 3-plagg session-1 snapshot, lets the debounce flush, asserts the raw envelope at `KEY_MAIN` matches byte-for-byte (including `schemaVersion` and PERS-05's `Object.keys === ['plagg', 'schemaVersion']`), then re-runs `initialize()` against the SAME storage and asserts deep-equal restoration plus `suggestedOutfits.current.length > 0` against the rehydrated wardrobe
- Crash-recovery scenario seeds storage with ONLY `KEY_PENDING` (no `KEY_MAIN`) and proves `initialize()` promotes the pending blob — closes the PERS-04 atomic-write failure mode at the e2e boundary
- Quota scenario proves PERS-02's local-first contract: with `quota = 0` (Safari private mode), `addPlagg` succeeds in memory, `lastError` carries the norsk "Garderoben er full" reason, and `KEY_MAIN` is never written
- Corrupt-JSON scenario proves transparent PERS-03 recovery: invalid JSON in `KEY_MAIN` at boot → empty state, `lastError === null`, backup key created at `klesmodell:wardrobe:corrupt:<ts>`, AND a subsequent `addPlagg` succeeds and writes a clean envelope on top
- Human checkpoint passed: `npm run dev` boots cleanly at http://localhost:5173, scaffold page renders ("Get started" heading + counter), no console errors observed

## Task Commits

1. **Task 1: Wire wardrobeStore.initialize() into src/main.ts** — `a58c2d4` — `feat(02-03): wire wardrobeStore.initialize() into main.ts before mount`
2. **Task 2: End-to-end persistence round-trip test** — `7f9bf76` — `test(02-03): add end-to-end PERS-01..05 round-trip smoke`
3. **Task 3: Human verifies `npm run dev` boots with no console errors** — no commit (human verification only); user approved via screenshot showing scaffold page rendering at http://localhost:5173 with clean DevTools console

**Plan metadata commit:** to be recorded after this SUMMARY + STATE + ROADMAP are written.

## Files Created/Modified

### `src/main.ts` (modified)

```diff
-import { mount } from 'svelte'
-import './app.css'
-import App from './App.svelte'
+import { mount } from 'svelte';
+import './app.css';
+import App from './App.svelte';
+import { wardrobeStore } from '$lib/state';
+
+// Hydrate from localStorage BEFORE mounting so components never see
+// a flash of empty state (PERS-01..05 boot guarantee). loadWardrobe is
+// synchronous (localStorage is sync), so no await is needed.
+wardrobeStore.initialize();

 const app = mount(App, {
   target: document.getElementById('app')!,
-})
+});

 export default app;
```

### `tests/e2e-persistence.svelte.test.ts` (created, 161 lines)

4 describe-block scenarios in `describe('E2E PERS-01..05: full load → action → save → reload cycle')`:

| Scenario | PERS IDs covered | What it locks down |
|---|---|---|
| `round-trips a complete 3-plagg wardrobe across a simulated page reload` | PERS-01, PERS-04, PERS-05 | Empty boot → 3 adds → flushSync → advanceTimers(300) → raw envelope at KEY_MAIN matches snapshot, schemaVersion=1, KEY_PENDING cleaned, envelope keys exactly `['plagg', 'schemaVersion']`. Re-`initialize()` against SAME storage → state.plagg deep-equals snapshot (id + createdAt preserved); `suggestedOutfits.current` re-derives ≥1 outfit on the rehydrated wardrobe |
| `PERS-03 + PERS-04: recovers from crash-mid-write (only :pending, no :main)` | PERS-03, PERS-04 | Seed `KEY_PENDING` only → `initialize()` promotes it → state.plagg.length === 1, plagg.navn === 'Partial skjorte', lastError === null |
| `PERS-02: quota failure does not crash the cycle; user edits survive in memory` | PERS-02 | quota=0 mock → `initialize()` (empty, no write) succeeds → `addPlagg` → flushSync + advanceTimers(300) → lastError matches `/Garderoben er full/i`, in-memory plagg.length === 1, KEY_MAIN never written |
| `PERS-03: corrupt JSON in storage at boot → recovers to empty, app continues` | PERS-03 | Seed `KEY_MAIN` with `'{this is not valid json'` → `initialize()` → state.plagg === [], lastError === null (transparent recovery), backup key matching `klesmodell:wardrobe:corrupt:<ts>` exists, post-recovery `addPlagg` writes a clean envelope |

## Test Suite Counts (per-file)

| File | Tests | Origin |
|---|---|---|
| Phase 1 fixtures + harmony + scoring + generator + hue + neutral + outfit + demo | 127 | Phase 1 (preserved) |
| `src/lib/data/storage.test.ts` | 20 | Plan 02-01 |
| `src/lib/state/wardrobeStore.svelte.test.ts` | 23 | Plan 02-02 |
| `tests/e2e-persistence.svelte.test.ts` | 4 | Plan 02-03 (this plan) |
| **Total** | **174** | **all green** |

## Decisions Made

- **Hydrate-before-mount instead of self-init-on-first-access** — `wardrobeStore.initialize()` is called explicitly in `main.ts` (the Vite entry point), one line before `mount(App, ...)`. Alternative was lazy init inside `wardrobeStore` itself (e.g., on first `.plagg` getter access), which would have implicit ordering and surprise newcomers. Explicit boot sequence is grep-able (`grep -n 'wardrobeStore.initialize' src/main.ts`) and easy to reason about.
- **App.svelte left untouched** — Phase 3 rewrites it entirely. The existing scaffold-template App.svelte (Svelte + Vite logos, Counter component, "Get started" text) mounts over the hydrated store with zero consumers, which is the desired behaviour for this plan: prove `initialize()` doesn't crash boot without entangling Phase 3 work.
- **Round-trip test re-uses the same `storageMap` across both `initialize()` calls** — instead of capturing the raw envelope, installing a fresh mock, and re-seeding it, the test keeps the same in-memory map across simulated session boundaries. This is more faithful to real browser behaviour (the localStorage instance survives a page reload — the JS heap doesn't) and removes a class of mock-fidelity bugs.
- **`flushSync` from `'svelte'` (not Vitest tick) before `advanceTimersByTime(300)`** — Svelte 5 runes mutations are batched. `flushSync` drains the rune scheduler so the debounce fires against the final post-mutation state. Mixing `await tick()` with `vi.useFakeTimers()` is fragile (Plan 02-02 hit this), so `flushSync` is the safer pattern for fake-timer + rune tests.
- **Human dev-boot checkpoint = ONE check, no follow-up** — Task 3 is the ONLY human gate in Phase 2. Everything else (build, check, lint, tests) is automated. User confirmed via screenshot that the scaffold page rendered cleanly at http://localhost:5173 with a working counter; the dev server was stopped after verification. No issues observed; localStorage state was as expected (key absent because the scaffold App.svelte doesn't trigger any saves).

## Deviations from Plan

None - plan executed exactly as written.

The plan's research decisions and test scaffolding were precise enough that both Task 1 (1-line import + 1-line call into `main.ts`) and Task 2 (verbatim 161-line test file from the plan) ran without issue. No auto-fixes, no Rule 1/2/3 interventions, no Rule 4 architectural decisions needed.

**Total deviations:** 0 (none).
**Impact on plan:** Plan executed exactly as specified. The locked research decisions in `<research_decisions_locked>` (sync init before mount, e2e file in `tests/`, `.svelte.test.ts` extension, `// @vitest-environment jsdom`, true round-trip with same storage, single human checkpoint) all held under execution.

## Issues Encountered

None. The two automated tasks compiled and tested cleanly on first run. The human dev-boot checkpoint passed without diagnostic issues.

## User Setup Required

None — no external service configuration required. Phase 2 is entirely self-contained within `window.localStorage`.

## Phase 2 Closure

**Phase 2 complete — Phase 3 can now consume `wardrobeStore` + `suggestedOutfits` from `$lib/state`.**

All five PERS requirements have at least one end-to-end test witness in `tests/e2e-persistence.svelte.test.ts` plus their per-layer unit tests in `src/lib/data/storage.test.ts` (Plan 02-01) and `src/lib/state/wardrobeStore.svelte.test.ts` (Plan 02-02). The phase success criterion #5 ("Store-til-storage-wiring (load på boot, debounced save ved endring) fungerer end-to-end i en smoke-test") is satisfied by the round-trip scenario.

### Handoff to Phase 3 (Garderobe)

UI components in Phase 3 will consume the following stable contract from `$lib/state`:

```ts
import { wardrobeStore, suggestedOutfits } from '$lib/state';
import type { WardrobeStore } from '$lib/state';

// Read reactive state
wardrobeStore.plagg;          // Plagg[]   — full wardrobe
wardrobeStore.lastError;      // string | null  — surface as toast in UI
suggestedOutfits.current;     // Outfit[]  — top-12 ranked outfits, MAX_OUTFITS cap

// Write actions (debounced persist + lastError surfacing happen automatically)
wardrobeStore.addPlagg({ navn, kategori, hsl });
wardrobeStore.updatePlagg(id, patch);
wardrobeStore.deletePlagg(id);
```

UI shape contracts ready for Phase 3:
- **wardrobeStore CRUD** → garderobe-tab forms (add/edit/delete)
- **wardrobeStore.lastError** → toast / inline error surface (norsk strings already from data layer)
- **suggestedOutfits.current** → antrekk-tab list (12 ranked Outfit objects, each with plagg + score + breakdown)

No new test infrastructure needed for Phase 3; jsdom + Svelte 5 runes test pattern is established.

## Self-Check: PASSED

- `tests/e2e-persistence.svelte.test.ts` exists (161 lines) ✓
- `src/main.ts` contains `wardrobeStore.initialize()` before `mount(App, ...)` ✓ (line 9 vs line 11)
- Task 1 commit `a58c2d4` present in git log ✓
- Task 2 commit `7f9bf76` present in git log ✓
- `npm test -- --run` = 174 / 174 passed ✓
- Human verification approved (screenshot-confirmed dev boot at http://localhost:5173) ✓

---
*Phase: 02-data-tilstand*
*Completed: 2026-04-14*
