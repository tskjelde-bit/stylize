# Architecture Research

**Domain:** Client-side SPA (digital wardrobe + color-harmony engine), localStorage-only, mobile-first in iPhone device frame
**Researched:** 2026-04-14
**Confidence:** HIGH for overall shape (standard "hexagonal-lite" SPA), MEDIUM for specific perf thresholds (depend on chosen framework)

## Standard Architecture

### System Overview

Three concentric layers. The innermost (color engine) has zero dependencies and is pure. The middle (domain state) orchestrates. The outermost (UI / persistence / device frame) is replaceable.

```
┌───────────────────────────────────────────────────────────────────┐
│                     PRESENTATION LAYER (UI)                        │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────┐  │
│  │ DeviceFrame  │ │ WardrobeView │ │ OutfitList   │ │ ColorWheel │  │
│  │ (iPhone CSS) │ │ (grid + CRUD)│ │ (ranked)     │ │ (SVG)      │  │
│  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘ └─────┬──────┘  │
│         │                │                │               │         │
│         └────────────────┴────────────────┴───────────────┘         │
│                                │                                    │
├────────────────────────────────┼────────────────────────────────────┤
│                     STATE / ORCHESTRATION LAYER                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │   WardrobeStore (reactive):                                   │   │
│  │     - plagg[]                                                 │   │
│  │     - selectors: byCategory, suggestedOutfits (memoized)      │   │
│  │     - actions: add/update/remove plagg                        │   │
│  └──────────────────────────────────────────────────────────────┘   │
│         │                        │                        │         │
├─────────┼────────────────────────┼────────────────────────┼─────────┤
│         ▼                        ▼                        ▼         │
│   DOMAIN CORE               PERSISTENCE             COMBINATORICS   │
│  ┌──────────────┐         ┌──────────────┐         ┌──────────────┐ │
│  │ ColorEngine  │         │ Storage      │         │ OutfitGen    │ │
│  │ (pure fns)   │         │ (localStorage│         │ (pure fns,   │ │
│  │   hsl math   │         │  + schema    │         │   uses       │ │
│  │   rules      │         │  versioning) │         │   ColorEng.) │ │
│  │   scoring    │         │              │         │              │ │
│  └──────────────┘         └──────────────┘         └──────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| `ColorEngine` | Pure HSL math, harmony-rule matchers, pair + outfit scoring, 60-30-10 bonus | Plain TS module, zero imports from framework/DOM |
| `OutfitGen` | Enumerate combos (top x bottom), pick best shoe per combo, rank by score | Pure TS module, depends only on ColorEngine + types |
| `WardrobeStore` | Hold plagg[], expose actions, derive memoized selectors (outfits) | Framework store (Pinia/Zustand/Svelte store/signals) |
| `Storage` | Serialize/deserialize wardrobe, schema version + migration, import/export JSON | Thin adapter around `localStorage`, no UI knowledge |
| `WardrobeView` | List/grid of plagg, add/edit/delete, category filter | Component tree, talks only to store |
| `OutfitList` | Render top 10–12 outfits, show breakdown, drive selected outfit state | Component, reads `suggestedOutfits` selector |
| `ColorWheel` | SVG wheel, plots selected outfit's colors, draws lines between them | Single reusable component with reactive props |
| `DeviceFrame` | iPhone mockup shell on desktop, passthrough on mobile | CSS-only wrapper with media query |

## Recommended Project Structure

```
src/
├── domain/                  # Pure logic. Zero framework/DOM imports. 100% unit-testable.
│   ├── color/
│   │   ├── hsl.ts           # hue distance, normalize, rotate, clamp
│   │   ├── rules.ts         # isComplementary, isTriadic, isAnalogous, ...
│   │   ├── score.ts         # scorePair, scoreOutfit, applyProportionBonus
│   │   └── index.ts         # public API
│   └── outfit/
│       ├── generate.ts      # cartesian product, best-shoe selection
│       └── rank.ts          # sort + top-N
├── data/                    # Types and persistence. No framework code.
│   ├── types.ts             # Plagg, Outfit, Kategori, HarmonyBreakdown
│   ├── storage.ts           # load()/save() + schema version
│   └── migrations.ts        # v1→v2 functions (future)
├── state/                   # Reactive store. Framework-specific.
│   ├── wardrobeStore.ts     # plagg[] + actions
│   └── selectors.ts         # memoized: outfitsByScore, byCategory
├── ui/                      # Components. Read store, never mutate domain directly.
│   ├── App.tsx|vue|svelte
│   ├── DeviceFrame.*        # iPhone shell (CSS-heavy)
│   ├── wardrobe/
│   │   ├── WardrobeView.*
│   │   ├── PlaggCard.*
│   │   └── PlaggForm.*      # add/edit, uses color picker
│   ├── outfits/
│   │   ├── OutfitList.*
│   │   ├── OutfitCard.*
│   │   └── HarmonyBreakdown.*
│   └── wheel/
│       └── ColorWheel.*     # SVG
├── styles/
│   ├── tokens.css           # dark theme, editorial type scale
│   └── global.css
└── main.ts                  # bootstrap
```

### Structure Rationale

- **`domain/` first, framework last.** Color engine is the product's moat. It must be buildable and testable without mounting the UI. Keeping it in a folder with a lint rule "no framework imports" enforces this.
- **`data/` is a thin boundary.** Types + storage adapter live together so the on-disk schema and the in-memory types are co-designed.
- **`state/` is the only place framework reactivity lives.** Swapping Zustand for Pinia or Svelte stores touches one folder.
- **`ui/` is feature-grouped, not component-type-grouped.** "wardrobe/", "outfits/", "wheel/" mirror user-visible concepts — easier to find, easier to delete.
- **`styles/tokens.css`** is where the editorial/magazine look is codified once (typography, spacing, dark-theme palette) so components stay structural.

## Architectural Patterns

### Pattern 1: Pure Core, Reactive Shell

**What:** All color math and outfit generation are pure functions of `(Plagg[]) => Outfit[]`. The store wraps this in a memoized selector. UI subscribes to the selector.

**When to use:** Always, for this app. It's the main architectural decision.

**Trade-offs:**
- Pro: Engine is unit-testable without a browser.
- Pro: Swapping UI framework is a rewrite of one layer, not three.
- Pro: Deterministic — easy to explain scores, easy to debug.
- Con: Requires discipline (no sneaking `document` into `domain/`). A single lint rule prevents this.

```ts
// domain/color/score.ts — pure, no framework
export function scorePair(a: HSL, b: HSL): PairScore { /* ... */ }
export function scoreOutfit(plagg: Plagg[]): OutfitScore { /* ... */ }

// state/selectors.ts — memoized on plagg identity
export const suggestedOutfits = computed(() =>
  rankOutfits(generateOutfits(store.plagg)).slice(0, 12)
);
```

### Pattern 2: Selector-Driven UI (no manual recompute)

**What:** UI never calls `generateOutfits()` directly. It reads a memoized selector. The selector re-runs only when `plagg[]` identity changes.

**When to use:** Any time a derived list depends on a mutable collection.

**Trade-offs:**
- Pro: No "forgot to refresh the list" bugs.
- Pro: Change-driven recomputation is the default.
- Con: Memoization keys must be stable — use immutable updates (`plagg.map(p => p.id === id ? {...p, hue: x} : p)`), not in-place mutation.

### Pattern 3: Versioned Persistence with Pure Migrations

**What:** `localStorage` blob has `{ version: number, data: Wardrobe }`. On load, run migrations `v1 -> v2 -> vN`. Each migration is a pure function.

**When to use:** From day one. Cheap to add now, expensive to retrofit after users have data.

```ts
// data/storage.ts
const KEY = 'klesmodell.v1';
const CURRENT = 2;
const migrations: Record<number, (d: any) => any> = {
  1: (d) => ({ ...d, plagg: d.plagg.map(p => ({ ...p, createdAt: Date.now() })) }),
};
export function load(): Wardrobe {
  const raw = localStorage.getItem(KEY);
  if (!raw) return empty();
  let { version, data } = JSON.parse(raw);
  while (version < CURRENT) { data = migrations[version](data); version++; }
  return data;
}
```

### Pattern 4: Derived Data is Never Stored

**What:** `Outfit.score` and `breakdown` are **computed, not stored**. Only `Plagg[]` is persisted. Outfits are re-derived each session.

**When to use:** When the derivation is fast (<50ms for realistic N) and the source data fits in memory. Both true here.

**Trade-offs:**
- Pro: No "stale score" class of bugs. Change a plagg's hue → scores update automatically.
- Pro: Changing the scoring algorithm doesn't require a data migration.
- Con: N/A at this scale.

### Pattern 5: Memoized Pair Scores

**What:** `scorePair(a, b)` is the hot inner loop. Cache on `(plaggA.id, plaggB.id)` — or better, on `(rounded_hue_a, rounded_hue_b, sat_bucket, light_bucket)` so it's stable across plagg edits that don't change color.

**When to use:** If profiling shows `scorePair` is >20% of generation time (likely at 30+ items).

**Trade-offs:**
- Pro: Cuts O(NxM) pair evaluations to O(unique colors).
- Con: Extra code path. Don't add until measured.

### Pattern 6: SVG as Reusable Reactive Component (not regenerated string)

**What:** One `<ColorWheel>` component. Static wheel (hue ring) renders once. Dots and chord lines are `<circle>` / `<line>` bound to a prop `outfit: Plagg[]`.

**When to use:** When the wheel is always on-screen during outfit selection (our case).

**Trade-offs:**
- Pro: Browser diffs N dots, not the whole SVG. Smooth on selection change.
- Pro: Easy to animate transitions later.
- Con: Slightly more component code than `innerHTML = buildSvg(outfit)`. Worth it.

Anti-pattern here: regenerating the full SVG string per selection. Causes layout thrash and kills animation potential.

## Data Flow

### Request Flow (user edits a plagg color)

```
[User picks new color]
      ↓
[PlaggForm onSubmit]
      ↓
[store.updatePlagg(id, {hue, sat, light})]
      ↓  (immutable update → new plagg[] reference)
[Storage.save(plagg[])]  ← side effect, debounced
      ↓
[selector `suggestedOutfits` invalidates]
      ↓
[OutfitList re-renders with new ranking]
      ↓
[If selected outfit changed, ColorWheel re-renders dots/lines]
```

### State Management

```
  localStorage
      ↑ save (debounced 250ms)
      │
  WardrobeStore ── actions ──► mutations ──► plagg[]
      │                                        │
      │                                        ▼
      │                               memoized selectors
      │                               (outfits, byCategory)
      │                                        │
      ▼                                        ▼
  UI components ◄──── subscriptions ──────────┘
```

### Key Data Flows

1. **Boot:** `main.ts` → `Storage.load()` → hydrate `WardrobeStore` → first render. If storage empty, show onboarding hint.
2. **CRUD plagg:** UI action → store mutation → debounced `Storage.save()` → selectors recompute → UI updates.
3. **Outfit suggestion:** Selector reads `plagg[]` → `generateOutfits()` → for each (top, bottom) pair, iterate shoes, pick best by `scoreOutfit` → sort desc → slice top 12.
4. **Outfit selection:** User clicks card → `selectedOutfitId` in store → `ColorWheel` reads selected outfit's plagg colors → renders dots + chord lines.
5. **Import/Export:** Export = `JSON.stringify({version, data})` → download blob. Import = validate schema version → run migrations → replace store.

## Scaling Considerations

For this app "scale" means wardrobe size N, not users. User count is 1.

| Scale (N items) | Combos (T×B×S) | Generation Approach |
|-----------------|---------------|---------------------|
| 10 items (~4/4/2) | ~32 | Brute-force everything. <5ms. |
| 20 items (~8/8/4) | ~256 | Still brute-force. <20ms. |
| 30 items (~12/12/6) | ~864 | Brute-force OK. Consider pair-score memoization. <50ms. |
| 40 items (~16/16/8) | ~2,048 | Pair memoization pays off. <100ms. |
| 100 items (~40/40/20) | ~32,000 | Still tractable. Consider early-pruning: skip combos whose top+bottom pair score < threshold. <300ms. |
| 200+ items | ~large | Now worth Web Worker so main thread stays responsive during regeneration. |

### Scaling Priorities

1. **First bottleneck:** Recomputing outfits on every tiny store change. **Fix:** memoized selector keyed on `plagg[]` reference identity. Immutable updates.
2. **Second bottleneck:** `scorePair` called redundantly for identical color pairs. **Fix:** memoize on quantized HSL tuple (not plagg id) so it survives edits that don't change color.
3. **Third bottleneck:** UI jank when regenerating on slow phones at N > 60. **Fix:** move generation to a Web Worker; post `plagg[]` in, receive ranked `Outfit[]` out. Only needed if/when measured.

Crucially: **do not do 2 or 3 up front.** Ship with brute force, measure, optimize once.

## iPhone Device Frame Strategy

Pure CSS, no library. The frame is a presentational wrapper — the app inside must not "know" it's framed.

```
┌─────────────────────────────── <body> ─────────────────────────────┐
│                                                                     │
│   @media (min-width: 768px)   →  DeviceFrame visible                │
│   ┌──────────── .device-frame (375x812 + bezel art) ───────────┐    │
│   │  ┌──────────── .app-viewport (375x812) ────────────────┐    │   │
│   │  │                                                      │    │   │
│   │  │           <App />  (mobile-first layout)             │    │   │
│   │  │                                                      │    │   │
│   │  └──────────────────────────────────────────────────────┘    │   │
│   └──────────────────────────────────────────────────────────────┘    │
│                                                                     │
│   @media (max-width: 767px)   →  DeviceFrame is pass-through        │
│   .app-viewport { width: 100vw; height: 100vh; }                    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

- Fix the inner viewport at `375 x 812` (iPhone 13/14/15 logical) in desktop mode. Use `transform: scale()` if you want it to grow on very large screens.
- Do **not** use `vh`/`vw` units inside the app when framed — they'd reference the window, not the frame. Use `%` and `rem` inside, and let `.app-viewport` establish the sizing context.
- iPhone bezel art: SVG or CSS (rounded corners + notch pseudo-element). No library needed; this is 60 lines of CSS.

## Component Tree (suggested)

```
<App>
├── <DeviceFrame>                   (desktop-only shell; CSS)
│   └── <AppViewport>
│       ├── <Header>                (tabs: Garderobe | Antrekk)
│       ├── <Route: Garderobe>
│       │   ├── <CategoryFilter>
│       │   ├── <WardrobeGrid>
│       │   │   └── <PlaggCard> xN  (color dot + name + category)
│       │   └── <AddPlaggFab> → <PlaggForm> (modal, uses color picker)
│       └── <Route: Antrekk>
│           ├── <OutfitList>
│           │   └── <OutfitCard> x10-12
│           │       ├── <OutfitThumb>  (3 color dots)
│           │       ├── <ScoreBadge>
│           │       └── <HarmonyBreakdown>  (rule that hit per pair)
│           └── <ColorWheel>        (SVG, reactive to selected outfit)
└── <OnboardingHint>                (shown when plagg[] is empty)
```

## Build Order (dependency-driven)

**Phase A — Pure core (no UI yet).** Build and test with a CLI or unit tests only.
1. `data/types.ts` — `Plagg`, `Outfit`, `Kategori`, `HSL`, `HarmonyBreakdown`.
2. `domain/color/hsl.ts` — hue arithmetic primitives.
3. `domain/color/rules.ts` — one matcher per harmony rule.
4. `domain/color/score.ts` — pair score, outfit score, 60-30-10 bonus.
5. `domain/outfit/generate.ts` + `rank.ts` — combo enumeration + ranking.
6. Unit tests for all of the above. Engine must be "done" before UI starts.

**Phase B — Persistence.**
7. `data/storage.ts` with version number + empty migration map.
8. Round-trip test: save → reload → equal.

**Phase C — Reactive state.**
9. `state/wardrobeStore.ts` — actions + immutable updates.
10. `state/selectors.ts` — memoized `suggestedOutfits`.
11. Hook store to storage (load on boot, debounced save on change).

**Phase D — UI shell.**
12. `styles/tokens.css` — dark editorial palette + type scale. Lock the look.
13. `DeviceFrame` + `AppViewport` — confirm desktop/mobile responsive behavior.
14. `Header` + routing (hash or tiny router).

**Phase E — Wardrobe CRUD.**
15. `WardrobeGrid` + `PlaggCard` (read-only from store).
16. `PlaggForm` with color picker — full add/edit/delete.
17. `CategoryFilter`.
18. Onboarding empty state.

**Phase F — Outfit surface.**
19. `OutfitList` + `OutfitCard` + `HarmonyBreakdown` — reads selector.
20. `ColorWheel` SVG — static wheel first, then dots, then chord lines.
21. Wire selection state.

**Phase G — Polish / export.**
22. Import/export JSON.
23. Micro-interactions, transitions on wheel.
24. Perf pass (measure first; memoize pair scores only if needed).

The critical insight: **phases A–C produce a shippable engine with zero UI**. You can demo outfit rankings in the console before writing a single component. This is the biggest de-risking move available.

## Anti-Patterns

### Anti-Pattern 1: Storing Computed Scores

**What people do:** Save `Outfit.score` to localStorage alongside plagg.
**Why it's wrong:** The moment the scoring algorithm is tweaked (which will happen — rule weights are the kind of thing you tune), every stored score becomes a lie. Also: editing a plagg's hue silently invalidates scores you didn't invalidate.
**Do this instead:** Persist only `Plagg[]`. Compute outfits on load and on every change.

### Anti-Pattern 2: Framework-Reactive Color Engine

**What people do:** Put `scorePair` inside a Vue composable or a React hook so it "auto-updates."
**Why it's wrong:** Ties the engine to the framework, breaks unit testing, makes it impossible to move to a Web Worker later, and mixes pure with impure.
**Do this instead:** Engine is plain TS. The store wraps it in reactivity at the boundary.

### Anti-Pattern 3: Regenerating SVG Markup per Selection

**What people do:** `wheel.innerHTML = buildSvgString(outfit)` on every outfit click.
**Why it's wrong:** Destroys and rebuilds DOM nodes — no transitions, layout thrash on mobile, screen-reader state lost.
**Do this instead:** One component, static wheel elements, reactive `<circle>`/`<line>` bound to props.

### Anti-Pattern 4: Mutating `plagg[]` in place

**What people do:** `store.plagg[i].hue = newHue`.
**Why it's wrong:** Reference identity doesn't change. Memoized selectors never invalidate. "Why isn't the outfit list updating?" debugging session follows.
**Do this instead:** `store.plagg = store.plagg.map(p => p.id === id ? { ...p, hue } : p)`.

### Anti-Pattern 5: Conflating Viewport Units with Device-Frame Sizing

**What people do:** Inside the framed app, use `height: 100vh`.
**Why it's wrong:** `vh` refers to the browser window (huge on desktop), not the 812px device frame. App overflows the frame.
**Do this instead:** `.app-viewport` establishes a fixed-size box in desktop mode. Children use `%` / `rem` / `flex`.

### Anti-Pattern 6: Premature Web Worker

**What people do:** Set up a Worker for combinatorial generation on day one.
**Why it's wrong:** At realistic N (20–40) the main thread finishes in <100ms. Worker adds serialization overhead, message-passing complexity, and a whole build-config chapter.
**Do this instead:** Measure. Add a worker only if/when a user reports jank.

### Anti-Pattern 7: Monolithic App Component

**What people do:** One big `App` that holds `plagg[]`, handles the form, renders the grid, computes outfits, and draws the wheel.
**Why it's wrong:** Untestable, unrefactorable, and guarantees you'll re-derive outfits inside render.
**Do this instead:** Store owns data. Components are thin views. Domain owns logic.

## Integration Points

### External Services

None. Client-side only. This is a feature, not a limitation.

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|--------------|-------|
| UI ↔ Store | Reactive subscriptions + action calls | UI never imports from `domain/` directly |
| Store ↔ Domain | Direct function calls (pure) | Store passes `plagg[]` in, gets `Outfit[]` back |
| Store ↔ Storage | Load once at boot, debounced save on change | Storage knows nothing about reactivity |
| Domain ↔ Domain | Composition (outfit uses color) | One-way: `outfit/` imports from `color/`, never reverse |
| DeviceFrame ↔ App | CSS containment only | App renders identically with or without frame |

A useful guard: add an ESLint rule `no-restricted-imports` that forbids `domain/**` from importing from `ui/**`, `state/**`, or `data/storage.ts`. Enforces the one-way dependency at build time.

## Sources

- Redux "derived data should be computed" guidance — [redux.js.org/usage/deriving-data-selectors](https://redux.js.org/usage/deriving-data-selectors) (HIGH, directly supports Pattern 4 and selector pattern).
- Hexagonal / ports-and-adapters architecture (Cockburn) — applied in miniature here (HIGH, classic reference for pure-core / replaceable-shell).
- MDN Web Storage — schema design and size limits [developer.mozilla.org/en-US/docs/Web/API/Window/localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) (HIGH).
- Svelte/Vue/React store patterns — memoized derived state is idiomatic in all three; framework choice doesn't change the architecture (MEDIUM, training-data synthesis).
- Combinatorial performance estimates are order-of-magnitude, not benchmarked on target hardware (LOW — re-measure once stack is chosen).

---
*Architecture research for: client-side digital-wardrobe SPA with deterministic color-harmony engine*
*Researched: 2026-04-14*
