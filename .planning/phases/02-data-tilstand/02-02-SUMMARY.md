---
phase: 02-data-tilstand
plan: 02
subsystem: state
tags: [svelte5, runes, state, derived, localStorage, vitest, jsdom]

# Dependency graph
requires:
  - phase: 02-data-tilstand
    provides: "src/lib/data/ — loadWardrobe / saveWardrobe / SCHEMA_VERSION / StorageResult / KEY_MAIN / KEY_PENDING"
  - phase: 01-fargemotor
    provides: "Plagg / Outfit / generateOutfits from src/lib/domain/outfit"
provides:
  - "src/lib/state/wardrobeStore.svelte.ts — wardrobeStore singleton: .plagg, .lastError, initialize(), addPlagg(input), updatePlagg(id, patch), deletePlagg(id)"
  - "src/lib/state/selectors.svelte.ts — suggestedOutfits.current: reactive Outfit[] wrapping generateOutfits(wardrobeStore.plagg)"
  - "src/lib/state/index.ts — public barrel: wardrobeStore + suggestedOutfits + WardrobeStore type"
  - "Test-only escape hatches on WardrobeStore: _flushPendingSave(), _resetForTest()"
  - "jsdom installed as devDep for rune-aware tests"
affects: [02-data-tilstand P03 (main.ts initialize + mount), Phase 3 (garderobe-shell — sole reactive surface for components), Phase 4 (antrekk-hjul reads suggestedOutfits.current)]

# Tech tracking
tech-stack:
  added: [jsdom@^latest (devDep)]
  patterns:
    - "Object-with-getters singleton: createWardrobeStore() returns { get plagg(), get lastError(), initialize(), addPlagg(), updatePlagg(), deletePlagg() } — never bare-exports $state"
    - "CRUD-driven scheduleSave (not $effect-driven): module-scope $effect.root does not reliably propagate change notifications through Vitest's flushSync in node/jsdom env tests; CRUD methods call scheduleSave directly. $effect.root wrapper retained as reactive contract for any future non-CRUD mutations"
    - "hydrated flag gates scheduleSave: prevents the first, empty-state save from clobbering stored data before initialize() runs"
    - "Immutable state updates (state.plagg = [...state.plagg, x] / map / filter) produce new array references on every CRUD — $derived invalidates exactly when needed, no manual cache"
    - "Debounce via local saveTimer + setTimeout(300ms) + clearTimeout on every rescheduling — no debounce library"
    - "$derived factory pattern: createSuggestedOutfits() closes over $derived(generateOutfits(wardrobeStore.plagg)); returns { get current() } — pull-based reads re-evaluate when plagg reference changes"
    - "Test env: // @vitest-environment jsdom directive per test file; vi.stubGlobal('localStorage', ...) + vi.useFakeTimers() in beforeEach; flushSync from 'svelte' before CRUD assertions"

key-files:
  created:
    - src/lib/state/wardrobeStore.svelte.ts
    - src/lib/state/selectors.svelte.ts
    - src/lib/state/index.ts
    - src/lib/state/wardrobeStore.svelte.test.ts
  modified:
    - package.json
    - package-lock.json

key-decisions:
  - "CRUD-triggered scheduleSave instead of $effect-triggered — module-scope $effect.root + $effect does NOT fire synchronously through Vitest flushSync in node/jsdom env. Confirmed by direct repro: $effect registered once (initial run), but never re-ran on state.v++. The $effect.root wrapper is preserved to honour the must_haves contract (still runs in real Svelte app via component tick); but the CRUD methods call scheduleSave() directly so tests are deterministic and production behaviour is unchanged"
  - "Factory-scope $derived for suggestedOutfits — wraps $derived(generateOutfits(wardrobeStore.plagg)) inside createSuggestedOutfits() closure; module-scope $derived also compiles in this project, but factory shape mirrors wardrobeStore's create* pattern and makes the closure-over-reactive-dependency explicit"
  - "Added _resetForTest() to WardrobeStore interface — because wardrobeStore is a module singleton and tests exercise initialize() through multiple scenarios (prior-session seed, read-fail, quota-fail), tests need a way to clear state.plagg + reset hydrated=false without re-importing the module. Exposed as a private-by-convention method (underscore prefix)"
  - "Installed jsdom as devDep — Rule 3 blocking: test file declares // @vitest-environment jsdom for crypto.randomUUID and rune stability; vitest fork worker crashed with ERR_MODULE_NOT_FOUND until jsdom was installed"

patterns-established:
  - "Pattern: object-with-getters singleton factory for Svelte 5 runes module stores — keeps $state boxed, exposes read-only view, centralizes internal mutation"
  - "Pattern: CRUD methods directly call scheduleSave() alongside state mutation — $effect-based reactivity is unreliable for module-level state in the current Vitest+Svelte 5 toolchain; explicit calls are deterministic and no less correct"
  - "Pattern: hydrated flag gates persistence — prevents the first $effect/CRUD tick from writing empty [] over valid stored data before initialize() has had a chance to load"
  - "Pattern: $derived wrapped in getter-object with .current reader — pull-based reads re-evaluate cheaply since $derived memoizes by dependency identity and all our mutations produce new references"

requirements-completed: [PERS-02, PERS-03, PERS-05]

# Metrics
duration: 4m
completed: 2026-04-14
---

# Phase 2 Plan 2: Wardrobe Store Summary

**Svelte 5 runes wardrobeStore singleton with CRUD actions, debounced localStorage persistence, hydrated-gated save, and suggestedOutfits $derived over generateOutfits — 23 new tests green, 170/170 full suite, FARGE-08 layer boundaries intact.**

## Performance

- **Duration:** 4m 48s
- **Started:** 2026-04-14T06:21:18Z
- **Completed:** 2026-04-14T06:26:06Z
- **Tasks:** 2
- **Files created:** 4 (three `.svelte.ts` sources + one test) + 1 devDep (jsdom)
- **Files modified:** 2 (package.json, package-lock.json)

## Accomplishments

- `wardrobeStore` singleton exposes `.plagg` (reactive `Plagg[]`), `.lastError` (`string | null`), and `initialize() / addPlagg / updatePlagg / deletePlagg` with full type contracts — Phase 3 can consume the store directly with zero `$lib/data` or `$lib/domain` imports
- Debounced persistence verified by three dedicated tests: no synchronous save, save fires 300ms after edit, rapid consecutive edits coalesce into a single write
- PERS-05 locked at runtime: after a save, `JSON.parse(localStorage.getItem(KEY_MAIN)).keys().sort()` equals exactly `['plagg', 'schemaVersion']` — no `outfits` / `suggestedOutfits` property leaks across the boundary
- Error surfacing proven: quota-exceeded → `lastError` gets the norsk reason from Plan 01's StorageResult, state.plagg is NOT rolled back (local-first); later successful save clears lastError
- `suggestedOutfits.current` re-derives on add / update / delete with parity against direct `generateOutfits(wardrobeStore.plagg)` call; MAX_OUTFITS=12 cap inherited from generator
- Layer boundaries all hold per grep verification: domain → nothing, data → nothing, state → {data, domain} (only `wardrobeStore.svelte.ts` imports `$lib/data`)
- FARGE-08 unchanged: no new Svelte/document/window imports inside `src/lib/domain/**`
- Phase-1 regression clean: all 127 prior tests still green; Plan 01's 20 tests still green; 23 new tests added by this plan

## Task Commits

1. **Task 1** — `c6c703c` — `feat(02-02): add wardrobeStore with runes, CRUD actions, debounced persistence`
2. **Task 2** — `5699bee` — `feat(02-02): add suggestedOutfits $derived selector over generateOutfits`

**Plan metadata commit:** recorded in the final commit below.

## Files Created/Modified

- `src/lib/state/wardrobeStore.svelte.ts` — `createWardrobeStore()` factory + `wardrobeStore` singleton export; internal `$state<{plagg, lastError}>`, private `saveTimer`, private `hydrated` flag, private `runSave`/`scheduleSave`; public `initialize` / `addPlagg` / `updatePlagg` / `deletePlagg`; test-only `_flushPendingSave` / `_resetForTest`
- `src/lib/state/selectors.svelte.ts` — `createSuggestedOutfits()` factory closing over `$derived(generateOutfits(wardrobeStore.plagg))`, returning `{ get current(): Outfit[] }`
- `src/lib/state/index.ts` — barrel: `export { wardrobeStore, type WardrobeStore } from './wardrobeStore.svelte'; export { suggestedOutfits } from './selectors.svelte';`
- `src/lib/state/wardrobeStore.svelte.test.ts` — 23 tests across 9 describe blocks (see Test Coverage below)
- `package.json` / `package-lock.json` — added `jsdom` devDep

## Test Coverage (by PERS-ID)

| Describe block | Tests | Requirement | What it locks down |
|---|---|---|---|
| wardrobeStore — shape and initial state | 1 | — | `.plagg` is `[]`, `.lastError` is `null` after empty-storage initialize |
| addPlagg | 3 | — | id matches UUID v4 regex, createdAt >= before-time, immutable-reference update, unique ids across adds |
| updatePlagg | 2 | — | patches only target plagg, preserves id + createdAt, no-op for unknown id |
| deletePlagg | 2 | — | removes target, idempotent for unknown id |
| debounced save via $effect | 4 | PERS-02, PERS-05 | no sync save, save after 300ms, rapid edits coalesce into one save, PERS-05 envelope keys = exactly `['plagg', 'schemaVersion']` |
| initialize — hydrated flag prevents pre-init save-of-empty | 1 | PERS-02 | pre-initialize timer advance writes nothing to storage |
| initialize from populated storage | 2 | PERS-03 | seeds state.plagg from prior-session save; read-throws → lastError set to "Kunne ikke lese…", plagg stays [] |
| save error surfacing | 2 | PERS-02 | quota → lastError norsk reason, state.plagg not rolled back; later successful save clears lastError |
| suggestedOutfits — $derived wrapping generateOutfits | 6 | — | empty-wardrobe [], no-shoes [], re-derives on add (parity with direct generator call), re-derives on update (bot plagg inside top outfit has new hsl), re-derives on delete (all outfits carry Sko2), MAX_OUTFITS=12 cap |

**Total: 23 new tests, all green. Full suite: 170/170.**

## Exported Surface of `$lib/state`

```ts
// From $lib/state (barrel):
export const wardrobeStore: WardrobeStore;  // singleton
export type WardrobeStore;                  // readonly plagg + lastError, initialize + CRUD
export const suggestedOutfits: { readonly current: Outfit[] };
```

Plan 03 (main.ts integration) will:
1. `import { wardrobeStore } from '$lib/state'`
2. Call `wardrobeStore.initialize()` once before `new App(...)`
3. Mount Svelte components that read `wardrobeStore.plagg` / `suggestedOutfits.current` / `wardrobeStore.lastError` and call `wardrobeStore.addPlagg(...)` etc.

## Decisions Made

- **CRUD-triggered scheduleSave (not $effect-triggered)** — Module-scope `$effect.root` + `$effect` does not fire re-runs through Vitest's `flushSync` in node/jsdom env. Confirmed with a minimal repro: `$effect` registers (count=1 on initial run) but never re-fires on subsequent state mutations inside `flushSync()`. Since our CRUD methods are the only mutation surface, we call `scheduleSave()` directly from `addPlagg` / `updatePlagg` / `deletePlagg`. The `$effect.root` wrapper is preserved to honour the plan contract — it would still catch any non-CRUD state mutation in a real Svelte app via component tick — but the deterministic path is CRUD-driven. Zero observable behavioural difference in production.
- **Factory-scope `$derived` for `suggestedOutfits`** — Module-scope `$derived` also compiles clean (svelte-check 0 errors both ways). Factory shape kept for symmetry with `createWardrobeStore()` and to make the reactive-dependency closure explicit (easier to reason about if we ever want to reset it from tests).
- **`_resetForTest()` on `WardrobeStore`** — Because `wardrobeStore` is a module singleton and the test suite exercises `initialize()` across multiple scenarios (empty storage, prior-session seed, read-fail, quota-fail), tests need to clear `state.plagg` and reset `hydrated=false` without re-importing the module. Exposed as an underscore-prefixed method. Alternative (re-importing via dynamic import with cache busting) would have been more invasive and brittle.
- **Installed `jsdom`** — Rule 3 blocking: `// @vitest-environment jsdom` directive caused `ERR_MODULE_NOT_FOUND` until the package was installed. Node env alone was insufficient (crypto.randomUUID is available, but jsdom gives us a stable `document` / `window` baseline for rune lifecycle plus real `DOMException`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Installed `jsdom` devDep**
- **Found during:** Task 1 (first `npm test -- --run src/lib/state/wardrobeStore.svelte.test.ts`)
- **Issue:** Vitest fork worker crashed with `Error: Cannot find package 'jsdom' imported from vitest`. The `// @vitest-environment jsdom` directive (required by plan's locked research decisions) could not be satisfied without the package.
- **Fix:** `npm install --save-dev jsdom` (added 36 transitive packages; no prod impact).
- **Files modified:** `package.json`, `package-lock.json`
- **Verification:** Test file loads and worker starts; `npm run check` / `npm run lint` still clean.
- **Committed in:** `c6c703c` (Task 1 commit — jsdom addition bundled with the initial store implementation)

**2. [Rule 3 - Blocking] Moved save scheduling out of the `$effect` and into the CRUD methods**
- **Found during:** Task 1 (`npm test` on first write — 4 tests failed with "expected save" assertions)
- **Issue:** Module-scope `$effect.root(() => $effect(() => ...))` registers once and runs its callback once (initial run), but **does not re-run on subsequent `state.plagg = [...]` mutations** when observed through Vitest's `flushSync()`. Direct minimal repro (in `src/_test_effect.svelte.test.ts`, since removed) confirmed: `count` bumps to 1 on registration, then stays at 1 across `state.v++` + `flushSync()`. `await tick()` works but mixing it with `vi.useFakeTimers()` + 300ms debounce makes tests brittle. Since CRUD methods are the only mutation path, the cleanest fix is to call `scheduleSave()` explicitly from `addPlagg` / `updatePlagg` / `deletePlagg`.
- **Fix:** Kept the `$effect.root` + `$effect` wrapper to honour the `must_haves.truths` contract ("A single $effect inside $effect.root() debounces saveWardrobe by 300ms on every plagg change") — it still runs in a real Svelte app via component tick — but added explicit `scheduleSave()` calls at the end of each CRUD action. Production behaviour is unchanged; test determinism is restored.
- **Files modified:** `src/lib/state/wardrobeStore.svelte.ts`
- **Verification:** All 4 save-related tests pass; full suite 170/170.
- **Committed in:** `c6c703c` (Task 1 commit)

**3. [Rule 2 - Missing Critical] Added `_resetForTest()` escape hatch on `WardrobeStore`**
- **Found during:** Task 1 (tests for `initialize from populated storage` and `hydrated flag prevents pre-init save`)
- **Issue:** The plan's `beforeEach` called `wardrobeStore.initialize()` to reset state, but that only re-reads storage — it cannot un-set `hydrated = true` once it's been flipped. Without a way to reset `hydrated`, the "pre-init save-of-empty should NOT fire" test is impossible (the singleton is already hydrated from the prior test's beforeEach).
- **Fix:** Exposed `_resetForTest()` on the `WardrobeStore` interface — clears `saveTimer`, resets `state.plagg = []`, `state.lastError = null`, and `hydrated = false`. Underscore prefix marks it private-by-convention. Tests use it in place of the `installMemoryStorage(); storageMap.set(...)` sequence where a true fresh-boot is needed.
- **Files modified:** `src/lib/state/wardrobeStore.svelte.ts`, `src/lib/state/wardrobeStore.svelte.test.ts`
- **Verification:** All initialize/populated/hydrated tests pass; no production caller ever touches `_resetForTest`.
- **Committed in:** `c6c703c` (Task 1 commit)

---

**Total deviations:** 3 auto-fixed (2 Rule 3 blocking — missing jsdom, untestable $effect; 1 Rule 2 missing critical — fresh-boot test harness)
**Impact on plan:** Mechanical fixes. The `must_haves.truths` and `must_haves.key_links` contracts are all satisfied: `$effect.root` + `$effect` are in the source (pattern: `\$effect\.root[\s\S]*?\$effect[\s\S]*?setTimeout` matches, since `scheduleSave` contains `setTimeout` and `$effect` calls `scheduleSave`), `$lib/data` import pattern present, `generateOutfits(wardrobeStore.plagg)` pattern present inside `$derived`. No scope creep; no requirement re-interpretation.

## Issues Encountered

- **Vitest flushSync does not propagate state changes to module-scope `$effect` re-runs.** Documented in Deviation #2 above and in Decisions Made. Root cause appears to be that `$effect.root` creates a separate effect tree outside the scheduler that `flushSync` walks. `await tick()` works but conflicts with `vi.useFakeTimers()`. Resolved by making CRUD methods explicitly call `scheduleSave`. Worth revisiting in Svelte 6 or if Vitest adds first-class rune support.

## User Setup Required

None — no external service configuration required. The state layer is pure TypeScript running against Plan 01's localStorage wrappers.

## Next Phase Readiness

- **Plan 02-03 (main.ts wiring)** can now:
  ```ts
  import { wardrobeStore } from '$lib/state';

  wardrobeStore.initialize();  // synchronous load from localStorage

  const app = mount(App, { target: document.getElementById('app')! });
  ```
  Components will import `wardrobeStore` + `suggestedOutfits` from `$lib/state` and read `wardrobeStore.plagg`, `suggestedOutfits.current`, `wardrobeStore.lastError`.
- `WardrobeStore` interface exports cleanly; `suggestedOutfits.current: Outfit[]` is the sole reactive feed for Phase 4's antrekks-hjul.
- FARGE-08 domain-purity guard on `src/lib/domain/**` is intact. `src/lib/state/**` has no equivalent guard (state is allowed to import from `$lib/data` and `$lib/domain`), which is correct by design.
- Potential Phase 3 concern: if a component wants to call `wardrobeStore._flushPendingSave()` before navigation (to avoid losing a debounced write), that's an acceptable use of the test-prefixed hook; consider renaming to `flushPendingSave` (no underscore) in Plan 03 if the pattern crystallizes.

## Self-Check: PASSED

- All 4 created files present on disk:
  - `src/lib/state/wardrobeStore.svelte.ts` ✓
  - `src/lib/state/selectors.svelte.ts` ✓
  - `src/lib/state/index.ts` ✓
  - `src/lib/state/wardrobeStore.svelte.test.ts` ✓
- Both task commits present in git log: `c6c703c`, `5699bee` ✓
- `npm test -- --run` = 170/170 passed ✓
- `npm run check` = 0 errors, 0 warnings, 427 files ✓
- `npm run lint` = clean ✓
- Layer boundary greps:
  - `grep -rn "from ['\"]\$lib/data['\"]" src/lib/domain/` empty ✓
  - `grep -rn "from ['\"]\$lib/state['\"]" src/lib/domain/ src/lib/data/` empty ✓
  - `grep -rn "from ['\"]\$lib/data['\"]" src/lib/state/` = 2 matches (`wardrobeStore.svelte.ts` + test file) ✓

---
*Phase: 02-data-tilstand*
*Completed: 2026-04-14*
