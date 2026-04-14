---
phase: 01-fargemotor
plan: 01
subsystem: infra
tags: [vite, svelte, typescript, tailwind, vitest, culori, eslint]

requires: []
provides:
  - Vite 6 + Svelte 5 + TypeScript 5.7 scaffold with Tailwind v4 (CSS-first) and Vitest 4
  - Single-source-of-truth constants.ts (all angular tolerances, pair scores, neutral bands, phantom-hue thresholds, category weights, 60-30-10 target)
  - Public color type contracts (HSL, OKLCH, NeutralKind, HarmonyRule, 7-variant HarmonyHit discriminated union)
  - Public outfit type contracts (Kategori, Plagg, Outfit)
  - Barrel exports for $lib/domain/color and $lib/domain/outfit
  - Demo fixture wardrobe (14 plagg, deterministic createdAt = BASE + i)
  - Test fixtures: neutrals.json (31 entries, 5 bands + null controls), seam-crossing.json (13 hue pairs, oracle-verified)
  - ESLint flat-config domain-purity guard (FARGE-08) — Svelte/store/component imports forbidden under src/lib/domain/**
affects: [01-02-fargemotor, 01-03-fargemotor, 01-04-fargemotor, 02-tilstandslag, 03-garderobe-shell, 04-antrekk]

tech-stack:
  added:
    - vite@^6.4.0
    - svelte@^5.55.1
    - typescript@^5.7.2
    - "@sveltejs/vite-plugin-svelte@^5.1.1"
    - tailwindcss@^4.1.15
    - "@tailwindcss/vite@^4.1.15"
    - vitest@^4.1.0
    - culori@^4.0.2
    - eslint@^9.17.0
    - eslint-plugin-svelte@^2.46.1
    - typescript-eslint@^8 (added to make flat config parse .svelte files under TS)
    - svelte-check@^4.4.6
    - prettier@^3.4.2
    - prettier-plugin-svelte@^3.3.2
    - tsx@^4.19.2
  patterns:
    - "Constants-first tuning: every magic number re-exported by name from src/lib/domain/color/constants.ts — Phase 4 tuning touches only this file."
    - "Public types separated from implementation: color/types.ts + outfit/types.ts exist so constants & types can be imported without pulling in algorithms (prevents circular imports in Plan 03)."
    - "Barrel exports: $lib/domain/color and $lib/domain/outfit re-export from ./constants and ./types so callers import from the folder, not a file path."
    - "Domain purity via ESLint (not convention): no-restricted-imports blocks svelte, svelte/*, $app/*, $lib/stores/*, $lib/state/*, *.svelte under src/lib/domain/** — provable fail, not wishful thinking (FARGE-08)."
    - "JSON test fixtures (not TS) so non-developers can review color-band and seam values during Phase 4 tuning."
    - "Deterministic createdAt (BASE + i) in demo wardrobe — no Date.now(), no Math.random() anywhere."

key-files:
  created:
    - src/lib/domain/color/constants.ts
    - src/lib/domain/color/types.ts
    - src/lib/domain/color/index.ts
    - src/lib/domain/outfit/types.ts
    - src/lib/domain/outfit/index.ts
    - src/lib/demo/fixtures.ts
    - tests/fixtures/neutrals.json
    - tests/fixtures/seam-crossing.json
    - eslint.config.js
    - .prettierrc
    - .nvmrc
  modified:
    - package.json (scripts + pinned stable versions)
    - tsconfig.json (strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes + $lib/*)
    - vite.config.ts (svelte + tailwindcss plugins + inline Vitest block, environment node)
    - .gitignore (added coverage/, node_modules/, dist/)

key-decisions:
  - "Pinned Vite 6.4 + @sveltejs/vite-plugin-svelte 5.x (scaffold shipped Vite 8 / plugin-svelte 7; STACK.md and plan explicitly avoid the bleeding edge until Rolldown stabilizes)."
  - "Replaced scaffold's split tsconfig.app.json/tsconfig.json with a single unified tsconfig.json (kept tsconfig.node.json for vite.config.ts). svelte-check runs against the unified config; strict flags apply everywhere."
  - "Added typescript-eslint to eslint.config.js because eslint-plugin-svelte 2.x flat/recommended does not configure the TS parser for <script lang=\"ts\"> blocks on its own (Rule 3 blocking-issue fix)."
  - "vite.config.ts imports defineConfig from 'vitest/config' instead of 'vite' so the inline test: block type-checks without a triple-slash directive (simpler than adding vitest to global types)."
  - "passWithNoTests: true in the inline Vitest config so npm test -- --run exits 0 while no tests exist yet (plan explicitly allows 0 tests in this task)."
  - "svelte-check scope limited to src/**/*.ts, src/**/*.svelte, tests/**/*.ts (not vite.config.ts) — vite.config.ts is covered by tsconfig.node.json."

patterns-established:
  - "Phase-4 tuning surface: src/lib/domain/color/constants.ts is the sole location of angular tolerances, pair-score curves, neutral-band thresholds, phantom-hue values, and category weights."
  - "HarmonyHit 7-variant discriminated union: exhaustive-matching contract between Plan 02 (classifier) and Plan 04 (forklaringsstreng)."
  - "Deterministic demo data: BASE = new Date('2026-01-01T00:00:00Z').getTime(), createdAt = BASE + i — Plan 04 sort-stability tests depend on this."

requirements-completed: [FARGE-08]

duration: 6m
completed: 2026-04-14
---

# Phase 01 Plan 01: Fargemotor Foundation Summary

**Vite 6 + Svelte 5 + TS 5.7 + Tailwind v4 + Vitest 4 + culori scaffold with domain-purity ESLint guard (FARGE-08), single-source-of-truth constants.ts, public color + outfit type contracts, and frozen test fixtures (31 neutrals + 13 seam-crossing hue pairs).**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-04-14T03:23:47Z
- **Completed:** 2026-04-14T03:30:00Z (approx)
- **Tasks:** 3
- **Files modified:** 22 (15 scaffold + 7 hand-authored) plus 3 patches

## Accomplishments

- Full pipeline green: `npm install`, `npm run check`, `npm test -- --run`, `npm run lint`, `npm run build` all exit 0.
- ESLint domain-purity rule proven to fire: probe with `import 'svelte'` under `src/lib/domain/_test/` triggered the `no-restricted-imports` error (FARGE-08 structural guardrail is enforceable, not wishful).
- Thresholds audit clean: `grep -rn "180\|120\|150" src/lib/domain/` matches only `constants.ts` (COMP_CENTER, TRIAD_CENTER, SPLIT_CENTER).
- Fixture wardrobe spans all 5 neutral bands plus chromatic items with >60° hue spread (enables every Plan 02 harmony-rule positive case without extending fixtures).
- Seam-crossing oracle matches `min(|a-b|, 360-|a-b|)` for all 13 pairs; neutrals fixture has ≥2-unit slack inside each band edge to avoid flaky boundary cases.

## Exact Thresholds Written Into constants.ts

```ts
// Angular thresholds
export const ANALOG_RANGE = { min: 10, max: 50 } as const;  // center 30, tol 20
export const TRIAD_CENTER = 120;
export const TRIAD_TOLERANCE = 25;
export const SPLIT_CENTER = 150;
export const SPLIT_TOLERANCE = 20;
export const COMP_CENTER = 180;
export const COMP_TOLERANCE = 25;
export const MONO_MAX_HUE_DELTA = 10;
export const MONO_MIN_SL_DELTA = 15;

// Pair-score per rule
export const COMP_MAX = 95;  export const COMP_EDGE = 70;
export const TRIAD_MAX = 90; export const TRIAD_EDGE = 65;
export const SPLIT_MAX = 85; export const SPLIT_EDGE = 65;
export const ANALOG_MAX = 80; export const ANALOG_EDGE = 55;
export const MONO_SCORE = 85;
export const NEUTRAL_BOTH_SCORE = 90;
export const NEUTRAL_ONE_SCORE = 80;
export const DISSONANCE_SCORE = 40;

// Neutral bands
export const NEAR_BLACK_MAX_L = 10;
export const OFF_WHITE_MIN_L = 95;
export const OFF_WHITE_L_S_BAND = { minL: 90, maxS: 20 } as const;
export const GRAY_MAX_S = 8;
export const WARM_EARTH = { minS: 8, maxS: 25, minH: 20, maxH: 50, minL: 25, maxL: 80 } as const;
export const COOL_EARTH = { minS: 8, maxS: 25, minH: 200, maxH: 240, maxL: 40 } as const;

// Phantom-hue normalization (FARGE-07)
export const PHANTOM_NEAR_BLACK_L = 10;
export const PHANTOM_OFF_WHITE_L = 95;
export const PHANTOM_LOW_S = 5;

// 60-30-10
export const CATEGORY_VISUAL_WEIGHT = {
  overdel: 0.35, underdel: 0.4, sko: 0.1, ytterplagg: 0.5, tilbehor: 0.05,
} as const;
export const SIXTY_THIRTY_TEN_TARGET = [0.6, 0.3, 0.1] as const;
export const MAX_BONUS = 15;
```

## Exact HarmonyHit Discriminated Union (for Plan 03 reference)

```ts
export type HarmonyHit =
  | { rule: 'komplementer';        delta: number; score: number }
  | { rule: 'triadisk';            delta: number; score: number }
  | { rule: 'split-komplementer';  delta: number; score: number }
  | { rule: 'analog';              delta: number; score: number }
  | { rule: 'monokromatisk';       deltaH: number; deltaL: number; score: number }
  | { rule: 'noytral';             kinds: [NeutralKind | null, NeutralKind | null]; score: number }
  | { rule: 'dissonans';           delta: number; score: number };
```

## Fixture Wardrobe Contents

| id    | navn                  | kategori | hsl                    | createdAt offset |
| ----- | --------------------- | -------- | ---------------------- | ---------------- |
| top-1 | Hvit skjorte          | overdel  | H=0,  S=0,  L=96       | BASE + 1         |
| top-2 | Navy genser           | overdel  | H=220, S=35, L=25      | BASE + 2         |
| top-3 | Kamel blazer          | overdel  | H=30, S=40, L=55       | BASE + 3         |
| top-4 | Burgunder t-skjorte   | overdel  | H=350, S=55, L=35      | BASE + 4         |
| top-5 | Lysegrå hettegenser   | overdel  | H=0,  S=3,  L=75       | BASE + 5         |
| bot-1 | Sort chinos           | underdel | H=0,  S=0,  L=8        | BASE + 6         |
| bot-2 | Kakibuks              | underdel | H=35, S=20, L=55       | BASE + 7         |
| bot-3 | Marineblå dongeri     | underdel | H=220, S=40, L=30      | BASE + 8         |
| bot-4 | Beige cargo           | underdel | H=40, S=15, L=70       | BASE + 9         |
| bot-5 | Mørk oliven           | underdel | H=75, S=25, L=30       | BASE + 10        |
| sho-1 | Hvite sneakers        | sko      | H=0,  S=0,  L=95       | BASE + 11        |
| sho-2 | Brune chelseas        | sko      | H=25, S=45, L=30       | BASE + 12        |
| sho-3 | Sort derby            | sko      | H=0,  S=0,  L=5        | BASE + 13        |
| sho-4 | Grå runners           | sko      | H=0,  S=2,  L=45       | BASE + 14        |

`BASE = new Date('2026-01-01T00:00:00Z').getTime() = 1767225600000`.

## Installed Versions (Resolved)

- svelte 5.55.1, @sveltejs/vite-plugin-svelte 5.1.1
- vite 6.4.x, vitest 4.1.x, @vitest/ui 4.1.x
- typescript 5.7.x, svelte-check 4.4.x
- tailwindcss 4.1.x, @tailwindcss/vite 4.1.x
- culori 4.x
- eslint 9.17+, eslint-plugin-svelte 2.46.x, typescript-eslint 8.x
- prettier 3.4.x, prettier-plugin-svelte 3.3.x, tsx 4.19.x

## Task Commits

1. **Task 1: Scaffold Vite + Svelte 5 + TS + Tailwind v4 + Vitest + culori with domain-purity lint rule** — `6b63cba` (chore)
2. **Task 2: Write constants.ts + color types.ts + outfit types.ts + barrel indexes** — `c90ffdc` (feat)
3. **Task 3: Write fixture wardrobe + neutrals.json + seam-crossing.json** — `e2acd0c` (feat)

Final metadata commit for SUMMARY + STATE + ROADMAP will follow.

## Decisions Made

- **Scaffold version override.** The scaffold command installed Vite 8 / plugin-svelte 7 / TS 6. Plan and STACK.md explicitly avoid those (Rolldown still stabilizing). Pinned to Vite 6.4 / plugin-svelte 5.1 / TS 5.7 per research. Reinstall succeeded cleanly.
- **Unified tsconfig.json.** Scaffold emitted a references-only root tsconfig that delegated to tsconfig.app.json. Consolidated to a single tsconfig.json with strict/noUncheckedIndexedAccess/exactOptionalPropertyTypes so svelte-check has one target and the plan's `"strict": true` contains check matches. Kept tsconfig.node.json for vite.config.ts (declared config-mode). Deleted tsconfig.app.json.
- **typescript-eslint added.** eslint-plugin-svelte 2.x flat/recommended needs an explicit TS parser wired through `parserOptions.parser` for `<script lang="ts">` blocks. Added `typescript-eslint` dev dep and a dedicated `{ files: ['**/*.svelte'], languageOptions: { parser: svelteParser, parserOptions: { parser: tseslint.parser } } }` block in `eslint.config.js`. Without this, the Counter.svelte scaffold file produced `Parsing error: Unexpected token :` on the TS type annotation.
- **Vitest config via `vitest/config`.** vite.config.ts imports defineConfig from `vitest/config` so the inline `test:` block type-checks in strict mode without a triple-slash reference directive.
- **passWithNoTests.** Added `passWithNoTests: true` to Vitest config so `npm test -- --run` exits 0 this plan (no tests authored yet — plan permits 0 tests here).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Scaffold shipped unstable versions (Vite 8, plugin-svelte 7, TS 6)**
- **Found during:** Task 1 (initial `npm install` after `npm create vite`)
- **Issue:** create-vite@9 pulled Vite 8 + @sveltejs/vite-plugin-svelte 7 + typescript 6.0.2. Plan and STACK.md explicitly avoid these until Rolldown stabilizes; plugin-svelte 7 also had not yet proven stable in the ecosystem.
- **Fix:** Rewrote package.json with plan-pinned versions (vite ^6.4.0, @sveltejs/vite-plugin-svelte ^5.1.1, typescript ^5.7.2), re-ran npm install.
- **Files modified:** package.json, package-lock.json
- **Verification:** `npm run build` → Vite 6.4.2 banner; all 5 pipeline steps pass.
- **Committed in:** 6b63cba (Task 1 commit)

**2. [Rule 3 - Blocking] eslint-plugin-svelte parser missing for TS script blocks**
- **Found during:** Task 1 (`npm run lint` during verification)
- **Issue:** `Parsing error: Unexpected token :` on `src/lib/Counter.svelte` line 2 (`let count: number = $state(0)`). eslint-plugin-svelte 2.x flat/recommended does not auto-wire a TS parser for `<script lang="ts">` blocks.
- **Fix:** Installed `typescript-eslint` dev dep; added a dedicated Svelte files block in `eslint.config.js` with `parser: svelteParser, parserOptions: { parser: tseslint.parser }`.
- **Files modified:** package.json, eslint.config.js
- **Verification:** `npm run lint` exits 0; domain-purity probe (temporary `import 'svelte'` under src/lib/domain/) correctly fires the `no-restricted-imports` error.
- **Committed in:** 6b63cba (Task 1 commit)

**3. [Rule 3 - Blocking] svelte-check couldn't type-check vite.config.ts's inline test: block**
- **Found during:** Task 1 (`npm run check`)
- **Issue:** `Object literal may only specify known properties, and 'test' does not exist in type 'UserConfigExport'` — the vite defineConfig type doesn't know about Vitest's test field. A triple-slash `/// <reference types="vitest" />` worked under older setups but didn't resolve here.
- **Fix:** Changed vite.config.ts to `import { defineConfig } from 'vitest/config'` (preferred vitest-aware API); also removed vite.config.ts from the svelte-check include list since it's a Node-context file that tsconfig.node.json already covers.
- **Files modified:** vite.config.ts, tsconfig.json
- **Verification:** `npm run check` completes with 0 errors, 0 warnings.
- **Committed in:** 6b63cba (Task 1 commit)

**4. [Rule 3 - Blocking] Vitest exit-1 on zero tests**
- **Found during:** Task 1 (`npm test -- --run`)
- **Issue:** Vitest default behavior is exit 1 when no test files match include globs; plan explicitly allows "0 tests OK" in this task.
- **Fix:** Added `passWithNoTests: true` to the inline Vitest config.
- **Files modified:** vite.config.ts
- **Verification:** `npm test -- --run` → `No test files found, exiting with code 0`.
- **Committed in:** 6b63cba (Task 1 commit)

**5. [Rule 3 - Blocking] Scaffold tsconfig split (app/node) vs plan's single tsconfig.json**
- **Found during:** Task 1 (applying Step 6 patches)
- **Issue:** Scaffold emitted a references-only root tsconfig.json plus tsconfig.app.json holding the real options. Plan Step 6 references a unified tsconfig.json. Patching only tsconfig.app.json would not satisfy the artifact contains check (`"strict": true` in tsconfig.json).
- **Fix:** Consolidated into a single strict tsconfig.json (kept tsconfig.node.json as plan's file list requires); deleted the now-redundant tsconfig.app.json.
- **Files modified:** tsconfig.json (authored), tsconfig.app.json (deleted), tsconfig.node.json (tightened)
- **Verification:** `npm run check` passes with strict settings applied; $lib alias resolves.
- **Committed in:** 6b63cba (Task 1 commit)

---

**Total deviations:** 5 auto-fixed (all Rule 3 blocking issues introduced by the current scaffold surface).
**Impact on plan:** No scope creep. All fixes enable the five verification commands required by the plan. No architectural or algorithmic decisions were changed; no constants were added or altered. typescript-eslint is the one dev dep added beyond the plan's named list — plan's `<output>` section explicitly anticipates this possibility ("Any deviations from this plan (e.g. if typescript-eslint was added or not)").

## Issues Encountered

- The `--overwrite` path in `create-vite` briefly removed the working tree's tracked `.planning/` files before scaffold started. Restored immediately via `git checkout HEAD -- .planning/`; no commits made against the wiped state.

## User Setup Required

None — all tooling is committed and runs locally via `npm install`.

## Next Phase Readiness

- Plans 02-04 can `import type { HSL, HarmonyHit, NeutralKind } from '$lib/domain/color'` and `import type { Plagg, Outfit } from '$lib/domain/outfit'` without creating any files.
- Plans 02-04 can import any threshold by name from `$lib/domain/color` (all re-exported via barrel).
- FARGE-08 domain-purity guard is enforceable: subsequent plans attempting `import 'svelte'` under `src/lib/domain/**` will fail `npm run lint`.
- `npm run demo` is wired but the target script (`src/lib/demo/run.ts`) is Plan 04's deliverable and does not exist yet — this is expected per plan's success_criteria.

## Self-Check: PASSED

- All 15 expected files found on disk (scaffold patches + 7 hand-authored + SUMMARY).
- All 3 task commits found in git history: 6b63cba, c90ffdc, e2acd0c.
- Pipeline snapshot at end of plan: `npm run check` 0 errors, `npm test -- --run` exit 0, `npm run lint` clean, `npm run build` 113 modules transformed.
- Domain-purity probe: temporary `import 'svelte'` under src/lib/domain/ correctly triggers `no-restricted-imports`.
- Thresholds audit: `grep -rn "180\|120\|150" src/lib/domain/` matches constants.ts only.
- Fixtures verified: neutrals.json=31 entries, seam-crossing.json=13 entries, all 5 bands + null present, seam values match `min(|a-b|, 360-|a-b|)` oracle.

---
*Phase: 01-fargemotor*
*Completed: 2026-04-14*
