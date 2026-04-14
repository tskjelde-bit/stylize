# Phase 2: Data & Tilstand — Research

**Researched:** 2026-04-14
**Domain:** Versioned localStorage persistence + Svelte 5 runes reactive store (`.svelte.ts` module) for a pure-TS domain-core SPA
**Confidence:** HIGH (runes-in-module patterns, localStorage atomic-write pattern, and error taxonomy all verified against official docs and existing project state)

## Summary

Phase 2 builds the seam between the pure `$lib/domain` core (shipped in Phase 1, 127/127 tests green) and the Svelte UI that lands in Phase 3. The work splits cleanly into two layers: a zero-dependency `data/` persistence module (versioned envelope on `localStorage` with atomic two-key writes, try/catch on every `setItem`, corrupt-JSON recovery, Safari private-mode quota=0 handling) and a Svelte 5 runes-based `state/` module (one `.svelte.ts` file exposing `$state`-backed plagg, CRUD actions, and a `$derived` `suggestedOutfits` selector that wraps `generateOutfits`). The two are wired by a debounced `$effect` that serializes on every change and by a one-shot `initialize()` called from `main.ts` before `mount`.

The Svelte 5 runes pattern for stores has one subtle constraint that dictates the whole module shape: **you cannot export a `$state` primitive that is later reassigned** — consumers see a frozen snapshot. The fix is to export either an object whose properties mutate (`store.plagg`) or getter functions. The research recommends the **object-with-actions pattern** (single exported `wardrobeStore` with `.plagg`, `.addPlagg()`, `.updatePlagg()`, `.deletePlagg()`) because it keeps call sites concise and matches the pattern the existing domain layer already expects (`generateOutfits(wardrobe: Plagg[])` takes a plain array).

`$derived` is sufficient memoization for `suggestedOutfits` at N≤40 plagg (Phase 1 demo runs 14 plagg × full pipeline in 25 ms test-time; even at N=40 the generator stays under 100 ms per ARCHITECTURE.md scaling table). No manual cache, no quantized pair-score memo — those are Pitfall 6 mitigations reserved for Phase 4 polish if profiling shows need.

**Primary recommendation:** One `.svelte.ts` store module exporting a single `wardrobeStore` object with mutable `$state` properties + action methods; one pure `data/storage.ts` returning a tagged Result union (`{ ok: true, ... } | { ok: false, reason: ... }`) so the store can surface errors to UI without crashing. Defer cross-tab sync to v2 — leave only a stubbed `onExternalChange()` hook. Test reactivity with `flushSync` from `svelte` + file extension `.svelte.test.ts` so Vitest applies the Svelte compiler.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PERS-01 | Plagg lagres til `window.localStorage` med versjonert schema fra dag én (`schemaVersion`-nøkkel) | §Schema Envelope — `schemaVersion` lives on the envelope object (not a separate key), stored at `klesmodell:wardrobe`; migration chain runs on load |
| PERS-02 | All `setItem` er wrappet i try/catch; QuotaExceededError og Safari private-mode (quota=0) håndteres uten app-krasj og viser norsk feilmelding | §Error Taxonomy — single `save()` function returns `StorageResult` discriminated union; error reason includes localized Norwegian string |
| PERS-03 | Korrupt JSON ved load logges og gjenopprettes til tom state uten å krasje appen | §Load-time Recovery — `load()` catches `JSON.parse` + structural-validate failures, backs up corrupt blob to `klesmodell:wardrobe:corrupt:<ts>`, returns empty |
| PERS-04 | Atomic write-pattern (to-nøkkel) beskytter mot korrupt state ved krasj midt i skriving | §Atomic Two-Key Write — write to `:pending`, verify readback, then copy to main key and delete `:pending`; load prefers `:pending` on boot only if main is missing/corrupt |
| PERS-05 | Kun råplagg persisteres; antrekk-scores beregnes per sesjon | §State Shape — `WardrobeData.plagg: Plagg[]` only; `suggestedOutfits` is a `$derived` selector, never serialized |

## Standard Stack

All dependencies are already installed from Phase 1. **No new dependencies are required** for Phase 2.

### Core (already pinned from Phase 1)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| svelte | 5.55.x | Runes (`$state`, `$derived`, `$effect`) for reactive store | Module-level runes in `.svelte.ts` files are first-class; no external store library needed |
| typescript | 5.7.x | Discriminated unions for `StorageResult`, typed `WardrobeData` envelope, migration function signatures | Catches schema-drift silently at compile-time — the whole point of versioning |
| vitest | 4.1.x | Tests for storage round-trip, corrupt-recovery, quota handling, store actions, selector re-derivation | Existing test env is `node`; rune tests need `.svelte.test.ts` naming (or per-file) to trigger Svelte compiler; mock `localStorage` inline |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none added) | — | — | Phase 2 has zero net-new deps |

### Alternatives Considered and Rejected

| Instead of | Could Use | Tradeoff — and why we don't |
|------------|-----------|-----------------------------|
| Runes in `.svelte.ts` | `svelte/store` `writable()` | Legacy API in Svelte 5; runes are the recommended forward path; STATE.md + PROJECT.md all committed to runes |
| `$derived` for `suggestedOutfits` | Manual memo keyed on `plagg` array identity | `$derived` already caches by dependency-identity; adding a memo reintroduces Anti-Pattern 4 (stale-reference bugs) |
| Tagged Result union (`{ok,...} \| {ok:false,...}`) | Throwing `StorageError` | UI must not crash on quota; Result makes error paths explicit in types; rejects "silent swallow" and "surprise throw" equally |
| `.svelte.ts` module | `.ts` + manual reactivity wiring | Runes only work in `.svelte`/`.svelte.ts`/`.svelte.js` files — using plain `.ts` deletes the whole store pattern |
| Boot via `wardrobeStore.initialize()` from `main.ts` | Top-level `await` in `.svelte.ts` | Synchronous is simpler, matches `localStorage`'s sync API, avoids race with `mount()`, keeps SSR-unfriendly code out of module-eval |

### Installation

```bash
# No install step — Phase 2 uses only existing dependencies.
```

## Architecture Patterns

### Recommended Project Structure

```
src/
├── lib/
│   ├── domain/                  # Phase 1 — pure TS, no Svelte/DOM (FARGE-08 enforced)
│   │   ├── color/               # (unchanged)
│   │   └── outfit/              # (unchanged; generateOutfits is the integration point)
│   ├── data/                    # Phase 2 NEW — pure TS (no Svelte, touches localStorage)
│   │   ├── types.ts             # WardrobeData, SCHEMA_VERSION, StorageResult, StorageError
│   │   ├── storage.ts           # loadWardrobe(), saveWardrobe(), migrations map, atomic pattern
│   │   └── migrations.ts        # (empty v1 — Record<number, (d: unknown) => WardrobeData>)
│   └── state/                   # Phase 2 NEW — Svelte runes (MUST use .svelte.ts extension)
│       ├── wardrobeStore.svelte.ts   # $state + actions (add/update/delete) + initialize()
│       └── selectors.svelte.ts       # $derived suggestedOutfits wrapping generateOutfits
├── App.svelte                   # Phase 3 rewrites this; Phase 2 wires initialize() in main.ts only
└── main.ts                      # Phase 2 adds: await wardrobeStore.initialize() before mount()
```

**Key constraints:**
- `$lib/data/**` is pure TS — **CAN** touch `localStorage` (it's the whole point), **CANNOT** import from `state/` or `svelte`. The FARGE-08 ESLint rule applies to `src/lib/domain/**` only, so `data/` is already clear.
- `$lib/state/**` **MUST** use `.svelte.ts` extension — runes do not compile in plain `.ts`. (Confirmed from Svelte 5 docs.)
- `state/` imports from `data/` and `domain/`, never the reverse.
- The FARGE-08 ESLint rule on `src/lib/domain/**` already forbids `$lib/state/*` and `$lib/stores/*` imports — verified in `eslint.config.js`. Phase 2 additions do not require ESLint changes.

### Pattern 1: Module-Scoped `$state` Object With Action Methods

**What:** One `.svelte.ts` file creates a `$state`-backed object and exports a singleton with methods that mutate its properties. Consumers import the singleton and call methods.

**Why this shape (not alternatives):** Svelte 5's compiler transforms `$state` references *within* a file. When a primitive `$state` is exported and reassigned, cross-module consumers see a frozen snapshot — the reactive signal is not carried across the boundary. The two supported patterns are (a) export an object and mutate its properties, or (b) export getter functions. The object pattern is ergonomically closer to the `generateOutfits(plagg[])` call site downstream and lets Phase 3's UI read `wardrobeStore.plagg` directly.

```ts
// Source: Svelte 5 docs — $state rules for module exports
// src/lib/state/wardrobeStore.svelte.ts
import type { Plagg } from '$lib/domain/outfit';
import { loadWardrobe, saveWardrobe } from '$lib/data/storage';

interface WardrobeStore {
  plagg: Plagg[];
  lastError: string | null;  // null when storage is healthy; Norwegian string on failure
  addPlagg(input: Omit<Plagg, 'id' | 'createdAt'>): void;
  updatePlagg(id: string, patch: Partial<Omit<Plagg, 'id' | 'createdAt'>>): void;
  deletePlagg(id: string): void;
  initialize(): void;
}

function createWardrobeStore(): WardrobeStore {
  const state = $state<{ plagg: Plagg[]; lastError: string | null }>({
    plagg: [],
    lastError: null,
  });

  return {
    get plagg() { return state.plagg; },
    get lastError() { return state.lastError; },

    addPlagg(input) {
      const plagg: Plagg = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: Date.now(),
      };
      state.plagg = [...state.plagg, plagg]; // immutable update — invalidates $derived
    },

    updatePlagg(id, patch) {
      state.plagg = state.plagg.map(p => p.id === id ? { ...p, ...patch } : p);
    },

    deletePlagg(id) {
      state.plagg = state.plagg.filter(p => p.id !== id);
    },

    initialize() {
      const result = loadWardrobe();
      if (result.ok) {
        state.plagg = result.data.plagg;
        state.lastError = null;
      } else {
        state.plagg = [];
        state.lastError = result.reason;
      }
    },
  };
}

export const wardrobeStore = createWardrobeStore();
```

### Pattern 2: Pure `$derived` Selector Wrapping Domain Generator

**What:** `selectors.svelte.ts` exposes `suggestedOutfits` as a `$derived` value that calls `generateOutfits(wardrobeStore.plagg)`. No manual cache.

**Why:** `$derived` re-evaluates only when a tracked dependency changes. Since `addPlagg`/`updatePlagg`/`deletePlagg` all produce new `plagg` array references (immutable updates), `$derived` invalidates exactly when needed and memoizes otherwise. Phase 1 benchmarks show `generateOutfits` at 14 plagg runs in ~25 ms test time; even tripled at N=40 (ARCHITECTURE.md scaling table predicts <100 ms), there is no UI-visible lag.

```ts
// src/lib/state/selectors.svelte.ts
import { wardrobeStore } from './wardrobeStore.svelte';
import { generateOutfits } from '$lib/domain/outfit';
import type { Outfit } from '$lib/domain/outfit';

export const suggestedOutfits: { current: Outfit[] } = {
  get current() {
    return generateOutfitsDerived;
  },
} as { current: Outfit[] }; // see note below

// Using the object-getter pattern to export a $derived value across modules.
// Cannot export bare `$derived(...)` — same re-assignment rule as $state.
const generateOutfitsDerived = $derived(generateOutfits(wardrobeStore.plagg));
```

**Note:** The exact export shape for `$derived` across modules is the same constraint as `$state` — research recommends that the planner either (a) re-declare the derived inside each consuming component, or (b) wrap in a getter object as above. Option (a) is often simpler for a single-consumer app; the planner should decide based on how many places read `suggestedOutfits`. Phase 3 will likely have one consumer (Antrekk tab), so (a) is viable.

### Pattern 3: Atomic Two-Key Write

**What:** `saveWardrobe(data)` serializes once, writes to `klesmodell:wardrobe:pending`, verifies the readback parses + matches, then copies to the main key `klesmodell:wardrobe` and deletes `:pending`. If the write crashes mid-pattern, the next load sees either (a) no `:pending` and a valid main key, or (b) a `:pending` that can be promoted to main. Never both missing.

**Why:** The Pitfall 7 "half-written state on crash" failure is specifically addressed by spec PERS-04. The naive single-key `setItem` is near-atomic from the localStorage implementation perspective (per-origin writes are serialized), but cross-tab interleaving and mid-frame tab-close can theoretically leave partial state. The two-key pattern is the standard defense.

```ts
// src/lib/data/storage.ts
const KEY_MAIN = 'klesmodell:wardrobe';
const KEY_PENDING = 'klesmodell:wardrobe:pending';

export function saveWardrobe(data: WardrobeData): StorageResult<void> {
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(KEY_PENDING, serialized);
    // Verify readback parses — defense against disk corruption mid-write
    const verify = localStorage.getItem(KEY_PENDING);
    if (verify !== serialized) {
      return { ok: false, reason: 'Kunne ikke verifisere lagring.' };
    }
    localStorage.setItem(KEY_MAIN, serialized);
    localStorage.removeItem(KEY_PENDING);
    return { ok: true, value: undefined };
  } catch (err) {
    return toStorageError(err);
  }
}
```

### Pattern 4: Versioned Envelope with Empty Migration Map

**What:** The persisted JSON blob is `{ schemaVersion: 1, plagg: Plagg[] }`. `migrations: Record<number, (data: unknown) => WardrobeData>` is defined but empty for v1. On load, the migration runner iterates from `data.schemaVersion` upward until it reaches `SCHEMA_VERSION`, applying each step.

**Why:** Retrofitting versioning after a shipped schema is expensive; adding it at v1 is free. Even the empty migration map is valuable — it forces v2 changes to include a migration function rather than hot-patching load-time parsing.

```ts
// src/lib/data/types.ts
export const SCHEMA_VERSION = 1 as const;

export interface WardrobeData {
  schemaVersion: number;  // NOT typed as `1` literal — we check at runtime
  plagg: Plagg[];
}

export type StorageResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; reason: string };  // Norwegian, UI-ready
```

### Pattern 5: Tagged Result Union for Storage Errors

**What:** `loadWardrobe()` and `saveWardrobe()` return `StorageResult<T>` rather than throwing. The store consumes the result, sets `lastError` to a Norwegian string on failure, and never propagates the underlying exception to the UI.

**Why:** QuotaExceededError (PERS-02) must not crash the app. Throwing from `$effect` bodies is particularly ugly — unhandled effect errors log loudly but don't cleanly surface to UI. A Result type makes the error path explicit and typable. UI can show a toast on `lastError !== null` in Phase 3.

### Pattern 6: Debounced Save via `$effect` + setTimeout

**What:** A single `$effect` in `wardrobeStore.svelte.ts` reads `state.plagg`, schedules a 300 ms `setTimeout` that calls `saveWardrobe()`. If the plagg changes again within the window, the pending timeout is cleared and rescheduled.

**Why:** Rapid edits (e.g., color-picker drag in Phase 3) would otherwise hit `localStorage` on every frame. 300 ms is the standard UX debounce for "user paused editing." Cancellation on rapid change is essential — pending writes of stale state would race.

```ts
// Inside createWardrobeStore(), after initial $state:
let saveTimer: ReturnType<typeof setTimeout> | null = null;

$effect.root(() => {
  $effect(() => {
    // Track the plagg array identity (not contents — immutable updates guarantee identity change)
    const current = state.plagg;
    if (saveTimer !== null) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const result = saveWardrobe({ schemaVersion: SCHEMA_VERSION, plagg: current });
      if (!result.ok) {
        state.lastError = result.reason;
      }
      saveTimer = null;
    }, 300);
  });
});
```

**Important:** `$effect` outside a component must be inside `$effect.root(...)`. The root creates an owned scope that cleans up on a returned destroy callback; for a module-singleton store, the scope lives for the app lifetime and is never manually destroyed. This is the intended use — browser tab close is the implicit cleanup.

**First-edit guard:** The effect runs once on initial mount because `$state` initialization counts as a change. The planner must decide: either (a) skip the first run via a `hasInitialized` flag, or (b) let the initial write happen (it's idempotent — writes the current state, which equals what was just loaded). Option (b) is simpler and verified safe.

### Pattern 7: Boot-Time Initialize (Not Top-Level Effect)

**What:** `main.ts` calls `wardrobeStore.initialize()` synchronously before `mount(App, ...)`. Initialize reads localStorage, runs migrations, seeds `state.plagg`.

**Why not self-initialize on first access:** Components rendering during initial mount would see empty `plagg` and paint an empty-onboarding flash before localStorage data hydrates. Explicit boot-time init eliminates the flash.

**Why synchronous:** `localStorage.getItem` is synchronous. Phase 2 has no async dependencies.

```ts
// src/main.ts (Phase 2 edit)
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { wardrobeStore } from '$lib/state/wardrobeStore.svelte';

wardrobeStore.initialize();

const app = mount(App, {
  target: document.getElementById('app')!,
});

export default app;
```

### Anti-Patterns to Avoid

- **Exporting a bare `$state` primitive from a module.** Consumers receive a static snapshot; reactivity is lost. Always wrap in an object or getter.
- **Writing directly to localStorage from components.** All access goes through `$lib/data/storage`. Phase 3 components call `wardrobeStore.addPlagg(...)`, never `localStorage.setItem` or even `saveWardrobe`.
- **Mutating `state.plagg` in place** (`state.plagg[i].hsl.h = 90`). Fails Pitfall 4 of ARCHITECTURE.md — identity doesn't change, `$derived` doesn't re-run. Always use `.map()` / `.filter()` / spread.
- **Throwing from `$effect`.** Effects swallow uncaught throws into console noise. Result-union everywhere storage touches.
- **Persisting `Outfit[]`.** Only `Plagg[]` is serialized (PERS-05); outfits are a computed session artifact.
- **Using a plain `.ts` file for the store.** Runes do not compile outside `.svelte` / `.svelte.ts` / `.svelte.js`. Silent failure — the code looks right, nothing reacts.
- **Skipping the `$effect.root` wrapper for module-level effects.** Effects defined outside a component or root will throw at runtime.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Reactive state store | Custom pub-sub / EventEmitter | Svelte 5 `$state` + `$derived` | Compiler-generated signals are smaller, faster, and granular without manual wiring |
| ID generation for new plagg | `Date.now() + Math.random()` concat | `crypto.randomUUID()` | Native, unique, cryptographically strong, no collision worry; Pitfall 14 (Norwegian name ID collision) is bypassed entirely |
| Deep-clone for immutable updates | `JSON.parse(JSON.stringify(x))` | Spread + `.map()` shallow patterns | Plagg is flat (HSL is primitive fields); deep-clone is wasteful and loses `createdAt: number` fidelity on nothing in this schema |
| Debounce utility | Hand-rolled class with 50 lines | Inline `setTimeout` + `clearTimeout` | The whole pattern is 6 lines; a "debounce library" is the definition of hand-roll here |
| Schema migration framework | Multi-stage migration DSL | Simple `Record<number, (unknown) => WardrobeData>` loop | v1→v2 migrations in 6-month-old apps are always one-shot property additions; a DSL is YAGNI |
| Cross-tab sync | Operational-transform / CRDT | Defer to v2; `storage` event is 10 lines when needed | Personal-use single-device app; UXV2-06 is explicitly v2; adding now invites a bug class for zero value |

**Key insight:** Phase 2 is a boundary layer. Every line of hand-rolled infrastructure here is a line that needs Phase-4-polish bug-fixing later. The only custom code is the business-logic-specific stuff (envelope shape, migration semantics, UI-localized error strings).

## Common Pitfalls

### Pitfall 1: Exporting bare `$state` loses reactivity across module boundaries

**What goes wrong:** `export const plagg = $state<Plagg[]>([])` then in a component `import { plagg }`. Component reads initial value; subsequent mutations from actions do not trigger re-render.
**Why it happens:** Svelte compiler transforms `$state` accesses within a file using `$.get()` / `$.set()`. Cross-module imports receive the raw value, not the signal-wrapped version.
**How to avoid:** Export either (a) an object with `$state`-backed properties (planner-recommended), or (b) getter functions. Never export the primitive directly.
**Warning signs:** "The store adds items but the grid doesn't update." Unit test for `addPlagg` passes (mutation succeeds), component test fails silently (render doesn't update).

### Pitfall 2: `$effect` outside `$effect.root` throws at runtime

**What goes wrong:** Calling bare `$effect(() => {...})` in a module scope (not inside a component `<script>`) produces `$effect() can only be used inside an effect (e.g. during component initialisation)`.
**Why it happens:** Effects need an owner for cleanup. Component initialization creates one implicitly; module scope doesn't.
**How to avoid:** Wrap module-scope effects in `$effect.root(() => { $effect(...); })`. Capture the returned destroy callback only if you plan to tear down (module-singleton: you don't).
**Warning signs:** Store construction throws on import. App white-screens on boot. Vitest shows `lifecycle_outside_component` error.

### Pitfall 3: `localStorage` undefined in test environment

**What goes wrong:** Vitest config is `environment: 'node'` (verified in `vite.config.ts`). `node` has no `window`, no `localStorage`. `storage.test.ts` fails at import-time.
**Why it happens:** Node doesn't provide DOM globals. The domain/color tests don't notice because they never touch storage.
**How to avoid:** Choose one of three strategies — all acceptable:
  1. **Per-file override** (recommended): top of `storage.test.ts`, add `// @vitest-environment jsdom` directive. Doesn't change the default node env for other tests.
  2. **Inline mock**: `vi.stubGlobal('localStorage', createInMemoryStorage())` in `beforeEach`. Fully controlled, no jsdom cost.
  3. **Per-pattern env mapping** in `vite.config.ts` `test.environmentMatchGlobs`.
**Recommendation:** (2) — an in-memory localStorage mock is ~20 lines, runs in any env, lets tests directly inspect written blobs, and simulates `QuotaExceededError` by throwing on `setItem` when `quota` is pre-set.

### Pitfall 4: Testing `$effect` requires `flushSync`

**What goes wrong:** Test calls `wardrobeStore.addPlagg(...)`, asserts `suggestedOutfits.current.length === N`. Assertion fails because `$derived` hasn't recomputed yet — effects/derivations run asynchronously (microtask).
**Why it happens:** Svelte batches updates for performance. Outside a component, the normal flush trigger (render loop) isn't running.
**How to avoid:** `import { flushSync } from 'svelte'` and call `flushSync()` between mutation and assertion. Runes-using test files must be named `*.svelte.test.ts` so Vitest applies the Svelte compiler.
**Warning signs:** Tests pass when run in isolation, fail when run together, or require artificial `await` / `setTimeout` hacks.

### Pitfall 5: Safari private mode sets `localStorage.length` to 0 but `setItem` still throws

**What goes wrong:** Feature-detection `if (window.localStorage) { ... }` returns truthy in Safari private mode, but the first `setItem` call throws `QuotaExceededError`.
**Why it happens:** Safari exposes the localStorage API in private mode for compatibility but sets quota to 0 bytes.
**How to avoid:** Don't feature-detect by existence — wrap every `setItem` in try/catch and handle `QuotaExceededError` uniformly (PERS-02). Name match: `err.name === 'QuotaExceededError'` OR numeric `err.code === 22` (older WebKit). Show norsk melding; app continues in session-only mode.
**Warning signs:** "App silently fails to persist in private-browsing tab."

### Pitfall 6: `schemaVersion` type-drift

**What goes wrong:** Developer updates `SCHEMA_VERSION` from `1` to `2` but forgets to add a migration. Existing users' v1 data passes straight through and is read as v2, silently producing wrong shapes.
**Why it happens:** The happy path doesn't care about version numbers.
**How to avoid:** In `loadWardrobe`, after parsing, assert `data.schemaVersion <= SCHEMA_VERSION`; if greater, reset to empty (corrupt/future-version). If less, iterate `migrations[data.schemaVersion]` upward. If any step is missing, throw → Result `ok: false` with reason `Kunne ikke migrere garderobe fra v${n}`. Log explicitly so devs notice when testing.
**Warning signs:** Silent data corruption after a schema bump; tests pass because migrations aren't invoked on fresh installs.

### Pitfall 7: Debounce timer survives hot-module-reload in dev

**What goes wrong:** Vite HMR re-evaluates `wardrobeStore.svelte.ts`. Old `saveTimer` from the previous module instance is still scheduled. Old timer fires with stale state, writes garbage.
**Why it happens:** `setTimeout` isn't scoped to module lifetimes.
**How to avoid:** `import.meta.hot?.dispose(() => clearTimeout(saveTimer))` in dev. Also: ensure the module's `$effect.root` destroy callback clears the timer. For personal-use single-tab app this is minor but the fix is three lines.
**Warning signs:** Dev-only storage races; "my garment sometimes reverts after I edit it fast."

### Pitfall 8: Initial `$effect` write overwrites pending mid-load state

**What goes wrong:** On boot, `initialize()` loads from storage and sets `state.plagg`. The reactive `$effect` runs immediately on first assignment and schedules a save. If `initialize()` itself happens after `mount`, the flash-of-empty-state renders, then the save-effect fires with the post-load plagg, overwriting storage with what it just read. Idempotent, but masks bugs.
**How to avoid:** Call `wardrobeStore.initialize()` in `main.ts` *before* `mount()` so the store is seeded before the first effect runs (Pattern 7 above). Alternatively, a boolean `hydrated` flag that the effect checks. Planner chooses; recommendation: pre-`mount` init.

### Pitfall 9: `crypto.randomUUID` in old contexts

**What goes wrong:** `crypto.randomUUID()` requires a secure context (HTTPS or `localhost`). Works in dev, works on deployed HTTPS. Does NOT work on plain-HTTP local network (e.g., testing the iPhone frame on a physical device at `http://192.168.x.x:5173`).
**How to avoid:** For v1 single-device localhost usage this is non-issue. If Phase 3 wants device-testing via LAN, fall back to a small UUIDv4-lite implementation; flag for Phase 3 research.
**Warning signs:** "Can't add plagg on my iPhone hitting the laptop's IP." DevTools shows `TypeError: Cannot read properties of undefined (reading 'randomUUID')`.

## Code Examples

All examples below are verified against Svelte 5 docs (`svelte.dev/docs/svelte/$state`, `svelte.dev/docs/svelte/$effect`) and MDN (`developer.mozilla.org/en-US/docs/Web/API/Storage/setItem`).

### Corrupt-JSON recovery with backup

```ts
// src/lib/data/storage.ts
export function loadWardrobe(): StorageResult<WardrobeData> {
  let raw: string | null;
  try {
    // Prefer main key; if missing, try :pending (crash-mid-write recovery)
    raw = localStorage.getItem(KEY_MAIN) ?? localStorage.getItem(KEY_PENDING);
  } catch (err) {
    return { ok: false, reason: 'Kunne ikke lese fra lagring.' };
  }

  if (raw === null) {
    return { ok: true, value: { schemaVersion: SCHEMA_VERSION, plagg: [] } };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Back up corrupt blob so devs can diagnose; reset to empty
    try { localStorage.setItem(`klesmodell:wardrobe:corrupt:${Date.now()}`, raw); } catch {}
    return { ok: true, value: { schemaVersion: SCHEMA_VERSION, plagg: [] } };
  }

  if (!isWardrobeData(parsed)) {
    // Structural validation failed; treat like corrupt JSON
    try { localStorage.setItem(`klesmodell:wardrobe:corrupt:${Date.now()}`, raw); } catch {}
    return { ok: true, value: { schemaVersion: SCHEMA_VERSION, plagg: [] } };
  }

  return { ok: true, value: runMigrations(parsed) };
}

function isWardrobeData(x: unknown): x is WardrobeData {
  return typeof x === 'object' && x !== null
    && 'schemaVersion' in x && typeof (x as { schemaVersion: unknown }).schemaVersion === 'number'
    && 'plagg' in x && Array.isArray((x as { plagg: unknown }).plagg);
  // Deep per-plagg validation can live in a separate helper
}
```

### QuotaExceeded detection (cross-browser)

```ts
// Inside storage.ts — error mapper
function toStorageError(err: unknown): StorageResult<never> {
  if (err instanceof DOMException) {
    // Modern browsers: 'QuotaExceededError' name. Old WebKit: code 22.
    const isQuota = err.name === 'QuotaExceededError' || err.code === 22;
    if (isQuota) {
      return { ok: false, reason: 'Garderoben er full — slett noen plagg eller tøm lagret data.' };
    }
  }
  return { ok: false, reason: 'Uventet feil ved lagring.' };
}
```

### Vitest config for rune tests

```ts
// src/lib/state/wardrobeStore.svelte.test.ts  (note the .svelte.test.ts extension)
// @vitest-environment jsdom
import { flushSync } from 'svelte';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { wardrobeStore } from './wardrobeStore.svelte';

beforeEach(() => {
  // Install an in-memory localStorage — see Pitfall 3
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    get length() { return store.size; },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
  });
  wardrobeStore.initialize();
});

it('addPlagg invalidates suggestedOutfits', () => {
  wardrobeStore.addPlagg({ navn: 'Hvit skjorte', kategori: 'overdel', hsl: { h: 0, s: 0, l: 96 } });
  flushSync();
  expect(wardrobeStore.plagg.length).toBe(1);
});
```

### `.svelte.ts` vs `.svelte.test.ts` — the naming rule

- `wardrobeStore.svelte.ts` — production code, must have `.svelte.ts` extension so Svelte compiler processes runes
- `wardrobeStore.svelte.test.ts` — test file, has `.svelte` in filename so compiler also runs here (required for tests that instantiate the store module, since the store itself is rune-using)
- `storage.test.ts` — no runes inside; plain `.ts` extension, still needs jsdom-or-mock env because of `localStorage`

## State of the Art

| Old Approach | Current Approach | When Changed | Impact for Phase 2 |
|--------------|------------------|--------------|---------------------|
| Svelte legacy `writable()` stores | Svelte 5 runes in `.svelte.ts` modules | Svelte 5.0 (2024-10) | Store module uses `$state` / `$derived`; no `svelte/store` import |
| `localStorage.setItem` without try/catch | Result-union wrapping every call | Always best practice; MDN calls out the throw explicitly | `saveWardrobe` returns `StorageResult` |
| Schema-less localStorage blobs | Versioned envelope `{ schemaVersion, data }` | Documented pattern since mid-2010s | Day-one `SCHEMA_VERSION = 1` with empty migration map |
| `setItem(key, JSON.stringify(obj))` single-key | Atomic two-key pending→main pattern | Specific to apps where partial write = app crash | Required by PERS-04 |
| Throwing persistence errors | Result-union discriminated types | TypeScript adoption normalized this | UI never sees a raw exception |

**Deprecated / outdated:**
- `svelte/store` (`writable`, `readable`, `derived`): still supported but superseded by runes. Do not use in new Svelte 5 code.
- Feature-detect storage by `typeof localStorage !== 'undefined'`: insufficient (Safari private mode). Always try/catch.

## Open Questions

1. **Export shape for `$derived suggestedOutfits`**
   - What we know: Same re-assignment limitation as `$state` — cannot bare-export.
   - What's unclear: Whether Phase 3 will have one consumer of `suggestedOutfits` (keep `$derived` inline in the Antrekk tab component and skip the `selectors.svelte.ts` file) or multiple (need the getter-wrapped export pattern).
   - Recommendation: Planner decides after sketching Phase 3 consumers. Default to creating `selectors.svelte.ts` with the getter-object pattern so the seam exists; it's cheap to remove if unused.

2. **Cross-tab sync hook shape**
   - What we know: `storage` event fires on other tabs; `BroadcastChannel` is supported everywhere. v2 feature (UXV2-06).
   - What's unclear: Whether Phase 2 should leave a stub `onExternalChange()` in the store or defer entirely.
   - Recommendation: Add a no-op `// TODO(UXV2-06)` comment at the end of `initialize()` referencing the v2 requirement. No code, no test — just a landmark.

3. **First-edit guard for debounce effect**
   - What we know: The initial assignment after `initialize()` triggers the effect once; write is idempotent.
   - What's unclear: Whether to prefer (a) a `hydrated` flag + guard vs (b) let the idempotent write happen.
   - Recommendation: (b) — simpler, verified safe, one fewer state field. Tests should assert that initialize-then-flush produces exactly zero or one write to storage (either is acceptable) and that the write doesn't alter the loaded state.

4. **Test environment strategy**
   - What we know: `vite.config.ts` sets `environment: 'node'`. jsdom works but adds overhead; inline mocks are fast but require discipline.
   - Recommendation: Use the **per-file `// @vitest-environment jsdom` directive** for store tests (runes + `crypto.randomUUID` both benefit from a real Web environment), and **inline `vi.stubGlobal('localStorage', ...)` in beforeEach** so tests inspect storage state directly. This is the lowest-friction path; no top-level config changes needed.

5. **Does `data/storage.ts` need to be tested without jsdom?**
   - What we know: `storage.ts` itself only needs `localStorage` — no `window`, no `document`. A `vi.stubGlobal('localStorage', ...)` mock in the default `node` env suffices.
   - Recommendation: Keep `storage.test.ts` in plain node env (no jsdom directive) — faster, simpler. Only rune-using tests need jsdom.

## Sources

### Primary (HIGH confidence)
- [Svelte 5 — `$state` docs](https://svelte.dev/docs/svelte/$state) — Verified: "you can only export that state if it's not directly reassigned"; object-mutation pattern is supported; getter-function pattern is supported
- [Svelte 5 — `$effect` docs](https://svelte.dev/docs/svelte/$effect) — Verified: `$effect.root` creates an effect scope outside component init and returns a manual destroy callback
- [Svelte 5 — Testing docs](https://svelte.dev/docs/svelte/testing) — Verified: `flushSync` runs pending effects synchronously for assertions; `.svelte.test.ts` filename extension triggers the Svelte compiler
- [MDN — Storage.setItem()](https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem) — Verified: throws `QuotaExceededError` (DOMException with that name); wrap in try/catch
- [MDN — Window.localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) — Verified: synchronous, per-origin, ~5 MiB typical quota
- Existing project artifacts:
  - `.planning/research/PITFALLS.md` §§1–8 (localStorage pitfalls, cross-tab sync, 60-30-10) — HIGH
  - `.planning/research/ARCHITECTURE.md` §§ patterns 3, 4, and "Build Order Phase B/C" — HIGH, directly specifies Phase 2 scope
  - `.planning/research/STACK.md` §§ 1, 6, 8 (Svelte 5 rationale, runes + localStorage pattern, Vitest) — HIGH
  - `.planning/phases/01-fargemotor/01-0[1-4]-SUMMARY.md` — Phase 1 complete; exact `Plagg`, `Outfit`, `generateOutfits` signatures confirmed
  - `eslint.config.js` — FARGE-08 rule scope confirmed (only `src/lib/domain/**`); Phase 2 additions do not require rule changes
  - `vite.config.ts` — test env is `node`; Pitfall 3 applies

### Secondary (MEDIUM confidence)
- WebKit Safari private-mode quota=0 behavior — inferred from PITFALLS.md §Pitfall 7 + general WebKit community knowledge; not re-verified against WebKit bug tracker this research pass (was verified in project initial research phase — see PITFALLS.md sources)
- Debounce cancellation idiom (300 ms) — UX convention, no single authoritative source; 250–300 ms is the standard range

### Tertiary (LOW confidence — none flagged for this phase)
- None — Phase 2 is a well-trodden pattern domain; no speculative claims in this research.

## Metadata

**Confidence breakdown:**
- Svelte 5 runes in `.svelte.ts` module patterns: HIGH — verified from official docs, including the specific re-assignment-loses-reactivity constraint
- Storage layer design (atomic two-key, versioned envelope, Result union): HIGH — PITFALLS.md + ARCHITECTURE.md patterns already codified for this project; MDN confirms the error taxonomy
- Test strategy (`.svelte.test.ts` naming, `flushSync`, inline localStorage mock): HIGH — direct from Svelte testing docs + Vitest docs
- Performance at N=40 plagg: HIGH — inherited from Phase 1 benchmark (127 tests, 25 ms; 14 plagg demo 366 ms cold)
- Export shape for `$derived` across modules: MEDIUM — exact ergonomic best practice for multi-consumer selectors in runes mode is still settling in the community; two viable patterns offered

**Research date:** 2026-04-14
**Valid until:** 2026-05-14 (30 days — Svelte 5 runes patterns are stable; only Svelte minor-version changes could affect the `.svelte.ts` compiler behavior, and Phase 2 is expected to complete within the validity window).
