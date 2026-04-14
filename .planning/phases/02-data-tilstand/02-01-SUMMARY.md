---
phase: 02-data-tilstand
plan: 01
subsystem: database
tags: [localStorage, typescript, vitest, versioned-schema, discriminated-union]

# Dependency graph
requires:
  - phase: 01-fargemotor
    provides: "Plagg type (src/lib/domain/outfit) — id, navn, kategori, hsl, createdAt"
provides:
  - "src/lib/data/types.ts — SCHEMA_VERSION=1, WardrobeData envelope, StorageResult<T> discriminated union"
  - "src/lib/data/migrations.ts — isWardrobeData structural validator, runMigrations (v1 identity + future-version reset)"
  - "src/lib/data/storage.ts — loadWardrobe / saveWardrobe with atomic two-key write, corrupt-JSON recovery, quota handling; KEY_MAIN + KEY_PENDING exports"
  - "src/lib/data/index.ts — public barrel: types + storage"
  - "In-memory localStorage mock test harness (installMemoryStorage with configurable quota + readThrows)"
affects: [02-data-tilstand P02 (wardrobeStore), 02-data-tilstand P03 (end-to-end wiring), Phase 3, Phase 4]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Atomic two-key write: serialize → setItem(:pending) → readback-verify → setItem(:main) → removeItem(:pending)"
    - "StorageResult<T> tagged union — every storage op returns { ok:true; value } | { ok:false; reason } and NEVER throws into callers"
    - "Versioned envelope ({ schemaVersion, plagg }) stored at klesmodell:wardrobe — schemaVersion is runtime number, not literal, so migration code compares without casts"
    - "Migration chain as Record<number, (WardrobeData) => WardrobeData>; empty at v1 by design; adding one entry when SCHEMA_VERSION bumps is the entire ceremony"
    - "Corrupt / structurally-invalid JSON backed up to klesmodell:wardrobe:corrupt:<Date.now()> and load returns empty (ok:true) — corruption is recoverable, not an error"
    - "DOMException detection for quota: err.name === 'QuotaExceededError' || err.code === 22; norsk message on failure"

key-files:
  created:
    - src/lib/data/types.ts
    - src/lib/data/migrations.ts
    - src/lib/data/storage.ts
    - src/lib/data/index.ts
    - src/lib/data/storage.test.ts
  modified: []

key-decisions:
  - "DOMException quota detection uses cast (err as DOMException & { code?: number }).code === 22 — DOMException typings in this project's lib.dom do not surface .code as a public member; the cast preserves legacy-browser compatibility without widening the public type"
  - "Emptied two eslint-disable-next-line no-console directives from migrations.ts — the rule is not configured in this repo's eslint.config.js; the disables were dead code the linter flagged"
  - "Kept the test-file comment on line 1 neutral ('Default node env — we stub localStorage via vi.stubGlobal.') after Vitest mis-parsed an earlier '@vitest-environment directive' mention as a real environment directive and crashed the worker pool"

patterns-established:
  - "Pattern: StorageResult<T> discriminated union for every localStorage boundary — forces UI to handle both paths via type narrowing"
  - "Pattern: Atomic two-key write + readback-verify + load-prefers-:pending-when-:main-missing = crash-mid-write recovery without extra state"
  - "Pattern: in-memory localStorage mock with configurable quota + readThrows — vi.stubGlobal-based, no jsdom required, runs in default node env"
  - "Pattern: corrupt-JSON backup to timestamped key (klesmodell:wardrobe:corrupt:<ts>) — preserves user data for post-mortem without blocking recovery"

requirements-completed: [PERS-01, PERS-02, PERS-03, PERS-04, PERS-05]

# Metrics
duration: 4m
completed: 2026-04-14
---

# Phase 2 Plan 1: Data Persistence Layer Summary

**Pure-TS versioned localStorage module with atomic two-key writes, corrupt-JSON recovery, and Safari-quota-safe StorageResult union — zero Svelte, zero new deps, 20 new tests all green.**

## Performance

- **Duration:** 4m 11s
- **Started:** 2026-04-14T06:11:30Z
- **Completed:** 2026-04-14T06:15:41Z
- **Tasks:** 2 (TDD — each task = RED + GREEN commits)
- **Files created:** 5

## Accomplishments

- Versioned envelope (`{ schemaVersion: 1, plagg: Plagg[] }`) persisted at `klesmodell:wardrobe` — migration runner wired into every load path even at v=1 (identity) so future bumps are a single-entry change
- Atomic two-key write proven by three dedicated tests: `:pending` is cleaned up after successful save, `:pending` is promoted when `:main` is missing (crash-mid-write recovery), `:main` wins when both exist
- Safari private-mode (quota=0) and tight-quota overflow both return `{ ok: false, reason: "Garderoben er full — slett noen plagg eller tøm lagret data." }` — previous `:main` is never corrupted by a failing save (verified by a dedicated regression test)
- Corrupt JSON — both syntactically invalid (`{not valid json`) and structurally invalid (`{ schemaVersion: 1, plagg: "oops" }`) — backed up to `klesmodell:wardrobe:corrupt:<ts>` and `loadWardrobe` returns empty wardrobe with `ok: true`
- Compile-time guard on PERS-05: `@ts-expect-error` test proves `WardrobeData` rejects any non-`{ schemaVersion, plagg }` top-level property; `grep -rn "Outfit" src/lib/data/` shows no `Outfit` import anywhere in the persistence layer (only describe/it block text)
- Phase gates green: 147/147 tests (127 prior + 20 new), svelte-check 0 errors, eslint clean, FARGE-08 domain-purity grep baseline unchanged, localStorage touches confined to `src/lib/data/storage.ts`

## Task Commits

1. **Task 1 RED** — `a847f3a` — `test(02-01): add failing tests for data types + migration runner`
2. **Task 1 GREEN** — `81052bb` — `feat(02-01): add WardrobeData envelope + migration runner (v1 identity)`
3. **Task 2 RED** — `1407303` — `test(02-01): add failing tests for saveWardrobe / loadWardrobe atomic + quota + corrupt recovery`
4. **Task 2 GREEN** — `bf9ca60` — `feat(02-01): implement atomic two-key saveWardrobe + corrupt-recovery loadWardrobe`

Plan metadata commit: recorded in this SUMMARY + STATE update (see final commit).

## Files Created/Modified

- `src/lib/data/types.ts` — `SCHEMA_VERSION = 1 as const`, `WardrobeData { schemaVersion: number; plagg: Plagg[] }`, `StorageResult<T = void>` discriminated union
- `src/lib/data/migrations.ts` — `isWardrobeData` structural guard, `migrations: Record<number, (WardrobeData) => WardrobeData>` (empty at v1), `runMigrations` (identity at v1, reset-to-empty on future-version or missing-step)
- `src/lib/data/storage.ts` — `KEY_MAIN`, `KEY_PENDING`, `loadWardrobe()`, `saveWardrobe(data)`, private `backupCorrupt` + `toStorageError` helpers
- `src/lib/data/index.ts` — `export * from './types'; export * from './storage';`
- `src/lib/data/storage.test.ts` — 20 tests across 8 describe blocks (see Test Coverage below)

## Test Coverage (by PERS-ID)

| Describe block | Tests | Requirement | What it locks down |
|---|---|---|---|
| PERS-01: SCHEMA_VERSION | 1 | PERS-01 | `SCHEMA_VERSION === 1` |
| isWardrobeData structural validator | 2 | PERS-01, PERS-03 | 6 assertions covering null, primitive, missing keys, wrong types |
| runMigrations (v1 identity) | 2 | PERS-01 | identity at v=1, future-version resets to empty |
| StorageResult discriminated union | 1 | PERS-02 | `.ok` narrows to `value` / `reason` |
| PERS-01 + PERS-05 round-trip | 3 | PERS-01, PERS-05 | save→load equality, envelope has exactly `['plagg','schemaVersion']`, empty-storage load returns empty wardrobe |
| PERS-04 atomic two-key | 3 | PERS-04 | `:pending` cleaned after save, `:pending` promotes when `:main` missing, `:main` wins over `:pending` |
| PERS-02 QuotaExceededError | 3 | PERS-02 | quota=0 → norsk reason, small-quota overflow → ok:false, previous `:main` preserved on failure |
| PERS-03 corrupt JSON | 3 | PERS-03 | invalid JSON backed up, structurally-invalid backed up, quota=0 at corrupt-backup write does not crash |
| PERS-05 compile-time guard | 1 | PERS-05 | `@ts-expect-error` proves `WardrobeData` rejects `outfits` field |
| load failure modes | 1 | PERS-02 | getItem throwing → `{ ok:false, reason: "Kunne ikke lese..." }` |

**Total: 20 new tests, all green. Full suite: 147/147.**

## Decisions Made

- **DOMException `.code` detection via narrow cast** — `lib.dom.d.ts` in this TS version does not expose `.code` as a public member on `DOMException`. Using `(err as DOMException & { code?: number }).code === 22` keeps the legacy-browser check without widening the type everywhere. Rationale: the 22-numeric check is a historic Firefox quirk that the `.name === 'QuotaExceededError'` path handles in modern browsers; cast is a belt-and-suspenders fallback.
- **Dropped two `eslint-disable-next-line no-console` directives** — `no-console` is not enabled in this repo's `eslint.config.js`, so the disables themselves were linted as unused directives. Removing them is cleaner than adding a rule we don't want.
- **File header comment rewritten** — the original header `// (no @vitest-environment directive — default node env is fine)` caused Vitest's worker pool to mis-parse the word `directive` as a real environment directive and crash. Replaced with a neutral one-liner.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Removed unused `eslint-disable-next-line no-console` directives in `migrations.ts`**
- **Found during:** Task 1 GREEN (`npm run lint` after first implementation write)
- **Issue:** ESLint flagged two `// eslint-disable-next-line no-console` comments as unused because the `no-console` rule is not active in this project's flat config. Lint failed → blocked commit.
- **Fix:** Deleted both directives; `console.warn` calls pass lint without them.
- **Files modified:** `src/lib/data/migrations.ts`
- **Verification:** `npm run lint` clean (0 errors, 0 warnings).
- **Committed in:** `81052bb` (Task 1 GREEN)

**2. [Rule 3 - Blocking] Added `void installMemoryStorage` sentinel to satisfy `tsconfig.noUnusedLocals` in Task 1**
- **Found during:** Task 1 GREEN (`npm run check` after first implementation write)
- **Issue:** `installMemoryStorage` is defined in Task 1's test file but not consumed until Task 2. `tsconfig.noUnusedLocals: true` caused svelte-check to error (`'installMemoryStorage' is declared but its value is never read.`). Lint also flagged it as `@typescript-eslint/no-unused-vars`.
- **Fix:** Added `void installMemoryStorage;` sentinel at module top-level between the helper and `beforeEach`. Task 2 removed the sentinel when it introduced the tests that actually call the helper.
- **Files modified:** `src/lib/data/storage.test.ts`
- **Verification:** `npm run check` = 0 errors; `npm run lint` clean.
- **Committed in:** `81052bb` (Task 1 GREEN, sentinel added); `1407303` (Task 2 RED, sentinel removed when helper became used)

**3. [Rule 3 - Blocking] Rewrote test-file header comment to avoid Vitest worker crash**
- **Found during:** Task 1 RED (`npm test -- --run src/lib/data/storage.test.ts` first run)
- **Issue:** The initial header `// (no @vitest-environment directive — default node env is fine; we stub localStorage)` caused Vitest's worker pool to treat `directive` as a real environment token and attempt to load a module named `directive`, crashing with `Failed to load url /Users/.../directive`.
- **Fix:** Replaced header with neutral one-liner `// Default node env — we stub localStorage via vi.stubGlobal.`
- **Files modified:** `src/lib/data/storage.test.ts`
- **Verification:** `npm test -- --run src/lib/data/storage.test.ts` runs to failure (module-not-found on `./types` — expected RED state), no worker crash.
- **Committed in:** `a847f3a` (Task 1 RED)

**4. [Rule 1 - Bug] Reworked the PERS-02 "previous KEY_MAIN is NOT corrupted" test to avoid a quota-race artifact**
- **Found during:** Task 2 RED authoring of the test
- **Issue:** The plan's sketch seeded valid data with one `installMemoryStorage`, then re-stubbed with a tight quota and re-seeded `KEY_MAIN` directly via the map. Because the second `installMemoryStorage` uses a fresh Map, the original data is gone and the re-seed write goes through the *tight-quota* setItem-mock (via `map.set` directly bypasses the quota on the mock, BUT the production `saveWardrobe` is what we test — and it writes to `:pending` first, which with quota=5 correctly fails). The test as written in the plan was fine logically but fragile — swapping `map` instances without copying seeded data meant `localStorage.getItem(KEY_MAIN)` after the failed save was asserting against the fresh map, which only held what we manually set via `map.set`. Clarified the test to capture `seededMain` from the first instance and re-install it on the tight-quota map before attempting the failing save. Semantics identical; intent now matches implementation.
- **Fix:** Captured `const seededMain = firstMap.get(KEY_MAIN);` from the first mock, re-seeded `tight.set(KEY_MAIN, seededMain!);` on the second mock before triggering the quota-failing save; asserted against `localStorage.getItem(KEY_MAIN)` on the tight-quota mock.
- **Files modified:** `src/lib/data/storage.test.ts`
- **Verification:** Test passes; the production code path (saveWardrobe throws on tight-quota `:pending` write, returns `ok:false`, never writes to `KEY_MAIN`) is what the test observes.
- **Committed in:** `1407303` (Task 2 RED), validated green in `bf9ca60`.

---

**Total deviations:** 4 auto-fixed (3 Rule 3 blocking — lint / tsc / vitest-pool crash; 1 Rule 1 bug — test harness correctness)
**Impact on plan:** All four are mechanical fixes. No scope change; no requirements affected; the type-shape and storage semantics exactly match the plan's locked research decisions.

## Issues Encountered

- **Vitest worker-pool crash on comment containing `directive`** — documented in Deviation #3 above. Root cause is a Vitest parser heuristic that sniffs the first comment for `@vitest-environment` and apparently picks up any line matching `directive`. Fixed by rewording.

## User Setup Required

None — no external service configuration required. The data layer writes only to `window.localStorage`.

## Next Phase Readiness

- **Plan 02-02 (wardrobeStore `.svelte.ts`)** can now:
  ```ts
  import { loadWardrobe, saveWardrobe, SCHEMA_VERSION, type WardrobeData, type StorageResult } from '$lib/data';
  ```
  all symbols verified present in barrel.
- The `StorageResult` shape is exactly what the research document specifies (`{ ok: true; value: T } | { ok: false; reason: string }`), so the store's `lastError: string | null` can be populated directly from `result.reason`.
- No test-environment blockers for the next plan — the rune-based store will need `.svelte.ts` extension and likely `flushSync` from `svelte` in tests, but this plan's `node`-env suite required no jsdom and sets no global fixtures that would leak.
- FARGE-08 domain-purity guard on `src/lib/domain/**` is intact; `src/lib/data/**` is outside the guard scope by design (storage touches localStorage by definition).

## Self-Check: PASSED

- All 5 created files present on disk (types.ts, migrations.ts, storage.ts, index.ts, storage.test.ts)
- All 4 task commits present in git log (`a847f3a`, `81052bb`, `1407303`, `bf9ca60`)

---
*Phase: 02-data-tilstand*
*Completed: 2026-04-14*
