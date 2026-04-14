# Phase 1: Fargemotor — Research

**Researched:** 2026-04-14
**Domain:** Pure TypeScript HSL color-harmony engine + deterministic outfit generator (+ Vite/Svelte/Vitest project scaffold)
**Confidence:** HIGH for stack versions, scaffold, hue math, and storage-free engine layering. MEDIUM for specific angular/neutral thresholds and the 60-30-10 bonus combiner (documented as tunable constants — no single "correct" answer in color theory).

## Summary

Phase 1 delivers the product's only moat — a pure, framework-free HSL harmony + outfit engine — plus the Vite 6 + Svelte 5 + Tailwind v4 + Vitest scaffold that every later phase builds on. The scaffold is unavoidable here: starting Phase 2 (persistence) or Phase 3 (UI) against an empty repository would block work, so Phase 1 must ship the full ground (package.json, vite.config.ts, tsconfig.json, tailwind + svelte plugin wiring, folder layout, test runner) alongside the engine itself. The engine itself is pure TypeScript in `src/lib/domain/` with **zero imports from Svelte, Vite, or the DOM**, enforced by an ESLint `no-restricted-imports` rule. The engine runs headless from a `npm run demo` TSX script (invoked via `tsx` or Vite's Node API) that loads a fixture wardrobe and prints ranked outfits to stdout — meaning the entire phase is verifiable without a browser.

The bulk of the non-obvious work is in three places: (1) the **multi-band neutral classifier** (Pitfall 3) — must be a typed enum not a boolean, and its thresholds need a committed fixture file of ~30 human-labeled real-garment colors so later regressions are visible; (2) **phantom-hue normalization** at L≤10% and L≥95% (Pitfall 4) — near-blacks and near-whites must collapse to neutral-kind with hue ignored in scoring but preserved for display; (3) the **60-30-10 bonus combiner** — the decision is *how* the bonus blends with the average pair-score (additive cap vs multiplicative vs weighted blend). This research recommends additive-with-cap (`score = clamp(avgPair + bonus, 0, 100)` with bonus ≤ +15) because it's explainable in the breakdown UI later and can be tuned without changing test shapes.

The engine should be deterministic, small (~400 LOC pure TS + ~600 LOC tests), and completely stable before Phase 2 is planned. Combinatorial performance is a non-issue at realistic wardrobe sizes (brute-force O(top × bottom × shoe) at N=10 is <5ms — see ARCHITECTURE.md scaling table). Do not add pair-score memoization in this phase.

**Primary recommendation:** Scaffold with `npm create vite@latest . -- --template svelte-ts` in a first task, then build the engine top-down from `types.ts → hue.ts → neutral.ts → harmony.ts → scoring.ts → generator.ts`. Write Vitest specs alongside each module (co-located `*.test.ts`). Expose the demo via `"scripts": {"demo": "tsx src/lib/demo/run.ts"}`. Lock thresholds as named exported constants in a single `domain/color/constants.ts` so later tuning passes touch one file.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FARGE-01 | `hueDistance(a, b)` handles 0°/360°-seam correctly, returns 0–180 | Pitfall 1 + canonical formula in Code Examples below. Seam-crossing fixture list provided. |
| FARGE-02 | Multi-band neutral classifier (not just saturation threshold) | Pitfall 3 + neutral band table in Thresholds section. Returns typed enum `NeutralKind \| null`. |
| FARGE-03 | Pair matches one harmony rule (komplementær 180°±25°, triadisk 120°±25°, split-komplementær 150°±20°, analog 30°±20°, monokromatisk same-hue/diff-SL, nøytral) | Angular thresholds from REQUIREMENTS.md; rule-matching priority order defined in Algorithm Design section. |
| FARGE-04 | Pair score per rule; rule that fired stored as attribution | Score-per-rule table in Thresholds section. Attribution via discriminated union `HarmonyHit`. |
| FARGE-05 | Outfit score 0–100 as mean of all pair scores | Trivial arithmetic; covered in Algorithm Design. |
| FARGE-06 | 60-30-10 bonus with category weights and OKLCH L for perceived weight | Pitfall 2 + Pitfall 5. Category weight table + bonus formula in Algorithm Design. |
| FARGE-07 | Near-black (L≤10%) and near-white (L≥95%) treated as neutral regardless of hue | Pitfall 4 + normalization step defined in Algorithm Design. |
| FARGE-08 | Pure TypeScript, no framework, full Vitest coverage with seam-crossing fixtures | Architecture layering (`src/lib/domain/` with lint rule) + test plan in Validation Architecture. |
| ANTR-01 | Generator produces all overdel × underdel combinations | Cartesian product; ~N²M cost at wardrobe sizes supported. |
| ANTR-02 | Auto-pick best shoe per overdel+underdel pair | `argmax_shoe scoreOutfit([top, bottom, shoe])` per pair. |
| ANTR-03 | Returns top 10–12 ranked; tiebreak on `createdAt` desc | Sort stable by score desc, then by `createdAt` desc. |
</phase_requirements>

## Standard Stack

### Core (versions pinned as of 2026-04-14)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| svelte | 5.55.3 | UI framework (compile-time) | STACK.md decision; only needed for scaffold in this phase — engine is pure TS |
| vite | 6.4.2 | Build tool + dev server | STACK.md decision; Vite 8 exists but plugin-svelte 7 requires it and Rolldown is still stabilizing — stay on 6.4 |
| @sveltejs/vite-plugin-svelte | 5.1.1 | Svelte integration for Vite | Verified peerDependency `vite: ^6.0.0` — matches Vite 6.4 |
| typescript | 5.7.x | Type safety for engine | HSL types, discriminated unions for HarmonyHit; TS 6.0.2 is out but Svelte 5.55 docs still reference 5.x — keep 5.7 for now |
| culori | 4.0.2 | HSL↔OKLCH conversion only (I/O) | Tree-shakeable via `culori/fn`; used ONLY for `oklch()` conversion in scoring — hue math is done on raw HSL numbers |
| vitest | 4.1.4 | Unit test runner | Reuses Vite config; zero extra setup |
| @vitest/ui | 4.1.4 | Optional test UI | Useful during fixture tuning |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| svelte-check | 4.x | `.svelte` type-check in CI | Only matters from Phase 3 onward; install now so scaffold is consistent |
| tailwindcss | 4.1.x | Design tokens (CSS-first `@theme`) | Scaffold only in this phase; no tokens needed yet. Install so Phase 3 has the plumbing |
| @tailwindcss/vite | 4.1.x | Vite integration for Tailwind v4 | Required partner for Tailwind v4 |
| tsx | 4.x | Run TS files directly from Node for the `npm run demo` script | Alternative: `tsc --noEmit` + compiled JS output — but `tsx` is zero-config and matches ecosystem practice |
| prettier + prettier-plugin-svelte | latest | Formatting | Lock style early |
| eslint@9 + eslint-plugin-svelte | latest | Linting + no-restricted-imports rule that guards `domain/` purity | Flat config; minimal ruleset |

### Alternatives Considered

| Instead of | Could Use | Tradeoff / Why Not |
|------------|-----------|---------------------|
| culori | chroma-js | No tree-shaking, older API, no first-class OKLCH; culori is strictly better per STACK.md |
| culori | Hand-rolled HSL↔OKLCH conversion | ~30 LOC but error-prone; culori verified against CSS Color 4 spec. Use culori for I/O only, raw math for hue distance |
| tsx | Compile with `tsc` then `node dist/demo.js` | Extra build step; `tsx` runs `.ts` directly which matches a "demo runnable from console" success criterion better |
| Vite 6 | Vite 8 + plugin-svelte 7 | Bleeding edge; Rolldown still stabilizing; STACK.md explicitly rejects Vite 8 |
| Vitest | node:test (native) | Would require manual TS transform; Vitest reuses Vite's pipeline for free |
| `src/domain/` path | `src/lib/domain/` path | SvelteKit convention is `$lib` but this is non-SvelteKit. However `$lib` alias via tsconfig `paths` is still useful for Phase 3+. Decision: use `src/lib/domain/` anyway so later `$lib/domain/color` imports match the final layout without a move. |

**Installation (single command block for the scaffold task):**

```bash
# Scaffold from scratch (project dir is empty except .git and .planning)
npm create vite@latest . -- --template svelte-ts

# Runtime deps
npm install culori@^4.0.2

# Dev tools
npm install -D vitest@^4.1.4 @vitest/ui@^4.1.4 tsx@^4
npm install -D tailwindcss@^4.1 @tailwindcss/vite@^4.1
npm install -D svelte-check@^4
npm install -D prettier prettier-plugin-svelte
npm install -D eslint@^9 eslint-plugin-svelte
```

Note: `npm create vite` requires the directory to be empty OR interactively confirmed. If `.git` or `.planning` blocks it, use `--force` and manually merge (the scaffold doesn't touch `.planning/` or `.git/`).

## Architecture Patterns

### Recommended Project Structure

```
klesmodell/
├── src/
│   ├── lib/
│   │   ├── domain/                    # PURE TS — zero framework imports
│   │   │   ├── color/
│   │   │   │   ├── constants.ts       # all thresholds + category weights (single tuning surface)
│   │   │   │   ├── types.ts           # HSL, OKLCH, HarmonyRule, HarmonyHit, NeutralKind
│   │   │   │   ├── hue.ts             # hueDistance, normalizeHue
│   │   │   │   ├── neutral.ts         # classifyNeutral(hsl) → NeutralKind | null
│   │   │   │   ├── normalize.ts       # coerce near-black/near-white → neutral view (Pitfall 4)
│   │   │   │   ├── harmony.ts         # matchPair(a, b) → HarmonyHit (rule + score)
│   │   │   │   ├── scoring.ts         # scoreOutfit, proportionBonus (60-30-10)
│   │   │   │   └── index.ts           # public API barrel
│   │   │   └── outfit/
│   │   │       ├── types.ts           # Plagg, Kategori, Outfit
│   │   │       ├── generator.ts       # generateOutfits(wardrobe) → Outfit[]
│   │   │       └── index.ts
│   │   └── demo/
│   │       ├── fixtures.ts            # hand-picked wardrobe (12–16 plagg across categories)
│   │       └── run.ts                 # loads fixtures, prints top-10 outfits with breakdown
│   ├── app.css                        # empty / minimal for now
│   ├── App.svelte                     # default scaffold; untouched this phase
│   └── main.ts
├── tests/
│   └── fixtures/
│       ├── neutrals.json              # ~30 labeled real-garment colors
│       └── seam-crossing.json         # hue pairs near 0°/360° seam
├── package.json
├── vite.config.ts                     # Svelte plugin + Tailwind plugin
├── tsconfig.json                      # strict mode ON; paths: $lib → src/lib
├── eslint.config.js                   # flat config + no-restricted-imports for domain/
├── .prettierrc
└── vitest.config.ts                   # (or inline in vite.config.ts via `test` field)
```

**Structural notes:**
- `src/lib/domain/` is the enforcement boundary. An ESLint `no-restricted-imports` rule forbids it from importing `svelte`, `$app/*`, `$lib/stores/*`, or any UI code.
- Tests co-located as `*.test.ts` next to modules (Vitest convention). Cross-cutting fixtures live in `/tests/fixtures/` so they're reusable.
- `src/lib/demo/` is phase-1-specific. It's technically domain-adjacent (uses only `domain/` code) but kept separate so it can be deleted or replaced in Phase 2 without touching `domain/`.
- `src/lib/demo/run.ts` uses `console.log` — acceptable because it's a CLI entry point, not a library module.

### Pattern 1: Pure Core with Lint-Enforced Purity

**What:** Every file under `src/lib/domain/` must be purely referentially transparent. No imports from `svelte`, `$app`, `$lib/stores`, `browser`-only globals, `document`, or `window`.

**When to use:** Always for the engine. This is the central architecture decision from ARCHITECTURE.md.

**Enforcement:**
```js
// eslint.config.js excerpt
{
  files: ['src/lib/domain/**/*.ts'],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [
        { group: ['svelte', 'svelte/*'], message: 'domain/ must not import Svelte' },
        { group: ['$app/*', '$lib/stores/*'], message: 'domain/ must not import runtime state' }
      ]
    }]
  }
}
```

### Pattern 2: Thresholds as Named Constants in One File

**What:** All numeric thresholds (angular tolerances, neutral band cutoffs, category weights, score values per rule) exported from `domain/color/constants.ts`. Never inlined in rule-matching code.

**When to use:** Always. Tuning is expected (STATE.md flags this).

**Example:**
```ts
// domain/color/constants.ts
export const COMPLEMENTARY_CENTER = 180;
export const COMPLEMENTARY_TOLERANCE = 25;
export const COMPLEMENTARY_MAX_SCORE = 100;

export const NEUTRAL_BANDS = {
  grayMaxSaturation: 8,
  offWhiteMinLightness: 90,
  offWhiteMaxSaturation: 20,
  // ...
} as const;

export const CATEGORY_VISUAL_WEIGHT = {
  underdel: 0.40,
  overdel: 0.35,
  sko: 0.10,
  ytterplagg: 0.50,
  tilbehor: 0.05
} as const;
```

### Pattern 3: Discriminated Union for Rule Attribution

**What:** The result of `matchPair(a, b)` is a tagged union, not a plain object with nullable fields. Every rule has exactly the data it needs.

```ts
export type HarmonyHit =
  | { rule: 'komplementer'; delta: number; score: number }
  | { rule: 'triadisk'; delta: number; score: number }
  | { rule: 'split-komplementer'; delta: number; score: number }
  | { rule: 'analog'; delta: number; score: number }
  | { rule: 'monokromatisk'; deltaH: number; deltaL: number; score: number }
  | { rule: 'noytral'; kinds: [NeutralKind | null, NeutralKind | null]; score: number }
  | { rule: 'dissonans'; delta: number; score: number };  // fallback when no rule matches well
```

Dissonans ("no rule applies well") is also a hit with a low score — makes the engine total, never undefined.

### Pattern 4: Deterministic Sort with Stable Tiebreak

**What:** Use `Array.prototype.sort` with a compound comparator. JavaScript's sort is guaranteed stable since ES2019 — no need for an index-preserving workaround.

```ts
outfits.sort((a, b) => {
  if (b.score !== a.score) return b.score - a.score;
  // tiebreak: newest plagg-average-createdAt first
  return b.newestCreatedAt - a.newestCreatedAt;
});
```

Each `Outfit` carries a precomputed `newestCreatedAt = max(top.createdAt, bottom.createdAt, shoe.createdAt)` to make the tiebreak O(1).

### Anti-Patterns to Avoid

- **Inline magic numbers in rule matchers:** `if (Math.abs(d - 180) < 25)` instead of `if (Math.abs(d - COMPLEMENTARY_CENTER) < COMPLEMENTARY_TOLERANCE)`. Tuning passes require grepping the whole codebase.
- **`culori` in hot paths:** Converting HSL→OKLCH for every pair score allocates objects per call. Convert once at outfit ingress and cache perceived-L on the `Plagg` in-memory (not persisted).
- **Mutating input plagg arrays:** Every generator step works on snapshots. Immutability survives into Phase 2's memoization.
- **Testing through the demo script:** Vitest tests must hit engine modules directly, not invoke the CLI. The demo is a smoke test, not a test surface.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HSL ↔ OKLCH conversion | Hand-rolled matrix math | `culori/fn` `converter('oklch')` | CSS Color 4 compliance; culori has gamut-mapping handled |
| Hex color parsing (future phases) | Custom regex | `culori/fn` `parse()` | Handles #RGB, #RRGGBB, #RGBA, named colors |
| Cartesian product | Hand-rolled `flatMap` chain for N-category case | Keep it hand-rolled — only 3 categories, flatMap is simpler than a lib | N/A — don't pull in a lodash/rambda dependency for 3 lines |
| Deep-equal in tests | Custom equality | Vitest's `expect().toEqual()` | Handles floats (use `toBeCloseTo` for angular math where appropriate) |
| Deterministic random IDs for fixtures | Custom PRNG | `crypto.randomUUID()` or hardcode UUIDs in fixture JSON | Fixtures need stable IDs for snapshot tests; hardcode |
| Combinatorial optimization | Early-pruning heuristics | Brute force | At N<100, brute force is <100ms per ARCHITECTURE.md scaling table. YAGNI. |

**Key insight:** The only external dependency the engine itself needs is `culori/fn` — and only for OKLCH conversion used in the 60-30-10 bonus. All hue-distance math, neutral classification, and rule matching run on plain HSL numbers. This keeps the engine's bundle contribution at ~3-5 kB when tree-shaken later.

## Algorithm Design (CORE PRESCRIPTIVE SECTION)

This section resolves the eight "specific decisions to make" from the phase briefing.

### Decision 1: Angular thresholds and pair-score-per-rule

Start with requirement-mandated tolerances plus a **linear falloff from max score at center to threshold score at the edge of tolerance**. Step-function scoring creates discontinuities that confuse tuning; linear falloff is explainable in the UI breakdown.

| Rule | Center (°) | Tolerance (±°) | Max score (at center) | Edge score (at tolerance) | Outside |
|------|-----------:|---------------:|----------------------:|---------------------------:|--------|
| komplementer | 180 | 25 | 95 | 70 | fall through |
| triadisk | 120 | 25 | 90 | 65 | fall through |
| split-komplementer | 150 | 20 | 85 | 65 | fall through |
| analog | 30 (midpoint of [0, 30]) | 20 (distance from center) — so range [10, 50] | 80 | 55 | fall through |
| monokromatisk | hueDistance ≤ 10 AND (ΔS ≥ 15 OR ΔL ≥ 15) | — | 85 | — | fall through |
| noytral (≥1 side neutral) | — | — | 90 (both neutral) / 80 (one neutral + one non-neutral) | — | — |
| dissonans (no other rule fires) | — | — | 40 (default floor) | — | — |

**Pair-score formula for threshold-bounded rules:**
```
deviation = |hueDistance(a,b) - center|
t = deviation / tolerance            // 0 at center, 1 at edge
score = max_score - t * (max_score - edge_score)
```

**Rule match priority (when multiple rules could theoretically fire — e.g. analog also partially overlaps monochromatic at ΔH=10):**
```
1. If either side is neutral → noytral
2. If hueDistance ≤ 10 AND (|ΔS| ≥ 15 OR |ΔL| ≥ 15) → monokromatisk
3. If hueDistance ∈ [10, 50] → analog   (range derived from center 30 ± 20)
4. If |hueDistance - 120| ≤ 25 → triadisk
5. If |hueDistance - 150| ≤ 20 → split-komplementer
6. If |hueDistance - 180| ≤ 25 → komplementer
7. Else → dissonans (score 40)
```

Rules checked top-down; first match wins. Order chosen so the more-specific classification (neutral > monochromatic > analog) is preferred, matching how a human describes the outfit.

**Confidence:** MEDIUM — thresholds follow published color-theory conventions (Itten, Adobe Color Wheel) but exact score values per rule are project-defined. Document them as TUNING_CONSTANTS and expect a tuning pass in Phase 4 after the demo reveals ranking feel.

### Decision 2: Neutral band cutoffs

Multi-band classifier per PITFALLS.md Pitfall 3, adjusted slightly to avoid over-catching:

| Band | Detection (input is HSL with h∈[0,360], s,l ∈ [0,100]) | Examples |
|------|-------------------------------------------------------|----------|
| `near-black` | L ≤ 10 | pure black, charcoal near-black |
| `off-white` | L ≥ 95 OR (L ≥ 90 AND S ≤ 20) | white, cream, ivory |
| `gray` | S ≤ 8 AND L ∈ (10, 95) | pure grays across all lightnesses |
| `warm-earth` | S ∈ (8, 25] AND H ∈ [20, 50] AND L ∈ [25, 80] | beige, camel, taupe, sand |
| `cool-earth` | S ∈ (8, 25] AND H ∈ [200, 240] AND L ≤ 40 | navy, slate |
| `null` (non-neutral) | otherwise | all colored garments |

**Order of checks:** near-black → off-white → gray → warm-earth → cool-earth → null. First match returns.

**Phantom-hue normalization (FARGE-07):** Before neutral classification OR rule matching, a preprocessing step creates a "scoring view" of each plagg:
```ts
function normalizeForScoring(hsl: HSL): { neutralKind: NeutralKind | null; effectiveHue: number } {
  if (hsl.l <= 10) return { neutralKind: 'near-black', effectiveHue: 0 };
  if (hsl.l >= 95) return { neutralKind: 'off-white', effectiveHue: 0 };
  if (hsl.s <= 5) return { neutralKind: 'gray', effectiveHue: 0 };
  const kind = classifyNeutral(hsl);
  return { neutralKind: kind, effectiveHue: hsl.h };
}
```
`matchPair` then uses `effectiveHue` for hue distance and `neutralKind` to route into the neutral rule when ≥1 side is non-null. Raw `hsl.h` is preserved on the plagg for display.

**Confidence:** MEDIUM — thresholds are proposed starting values. The fixture file `tests/fixtures/neutrals.json` must contain ~30 real-garment colors hand-labeled by a human, and unit tests must assert `classifyNeutral(fixture.hsl) === fixture.expectedKind` for each row. Tuning is expected.

### Decision 3: 60-30-10 category weight coefficients

STATE.md proposes `underdel=0.40, overdel=0.35, sko=0.10`. Research validates these are reasonable but incomplete — they don't sum to 1.0 (they sum to 0.85). Two paths:

**Path A (recommended):** Accept that weights don't sum to 1.0 because ytterplagg (0.50) and tilbehor (0.05) exist for Phase v2 but aren't in v1 outfits. For v1 scoring, **normalize**:
```
normalized_weight(kategori) = CATEGORY_VISUAL_WEIGHT[kategori] / (0.40 + 0.35 + 0.10)
                            = underdel: 0.471, overdel: 0.412, sko: 0.118
```

**Path B:** Redefine v1-only weights that sum to 1.0 directly: `{underdel: 0.47, overdel: 0.41, sko: 0.12}`.

**Recommendation:** Path A. Keeps the full category table intact for Phase v2 extension.

**Confidence:** LOW on exact values (no published table for garment visual weights — fashion sources cite 60-30-10 as a *ratio* not per-category weights). HIGH on the relative ordering: underdel > overdel > sko. Surface these numbers in the score breakdown UI later so users understand the math.

### Decision 4: How the 60-30-10 bonus combines with average pair-score

**Recommendation: additive-with-cap.**

```ts
function scoreOutfit(plagg: Plagg[]): OutfitScore {
  const pairs = allPairs(plagg);                           // 3 pairs for 3-item outfit
  const pairHits = pairs.map(([a, b]) => matchPair(a, b));
  const avgPair = mean(pairHits.map(h => h.score));         // 0–100
  const bonus = proportionBonus(plagg);                     // 0–15
  const total = Math.min(100, avgPair + bonus);
  return { total, avgPair, bonus, pairHits };
}
```

**Bonus calculation (`proportionBonus`):**
```
1. For each plagg, compute perceived_weight = CATEGORY_VISUAL_WEIGHT[kategori] * perceivedLightness(oklch(hsl).l)
2. Sort descending.
3. Normalize to sum=1.
4. Compute closeness to [0.6, 0.3, 0.1] as: 1 - 0.5 * sum(|actual[i] - target[i]|) for i in 0..2
5. bonus = closeness * MAX_BONUS     // MAX_BONUS = 15
```

`perceivedLightness` uses OKLCH L (not HSL L) per Pitfall 2. culori `converter('oklch')(hsl).l` returns 0–1.

**Why additive-with-cap, not multiplicative or blend:**
- **Explainable in UI:** "Harmoni 82 + proporsjon 11 = 93" is immediately readable. Multiplicative "82 × 1.13" is not.
- **Bounded tuning:** MAX_BONUS is one knob. Multiplicative requires adjusting an exponent.
- **Preserves rule-attribution meaning:** If every pair is komplementær and the outfit scores 93, the user knows 82 came from harmony and 11 from proportions.
- **Avoids collapsing:** Multiplicative bonuses can push weak outfits above strong ones if the bonus is large. Capped addition can't.

**Confidence:** MEDIUM — combining rule is a project decision. This is a defensible starting point. Phase 4 tuning pass may adjust MAX_BONUS up or down after observing real outfits.

### Decision 5: Tiebreak

**Confirmed: `createdAt` desc.** Use `newestCreatedAt = max(plagg.createdAt)` across the three plagg in the outfit. Tiebreak is deterministic because `createdAt` timestamps are unique-enough (millisecond precision) for realistic add-a-plagg cadence, and if users manually set equal timestamps in fixtures, fall back to stable sort order (JS `.sort()` is stable since ES2019).

Implementation is a compound comparator — trivial, covered above.

### Decision 6: Fixture wardrobe spec

For a "meaningful demo" with rankings that aren't all max-score or all-dissonance, aim for diversity across:
- Hues spread around the wheel (not all in the red-orange arc)
- Mix of saturations (high, medium, low)
- Mix of lightnesses (near-black, near-white, mid)
- ≥1 item per neutral kind (gray, off-white, near-black, warm-earth, cool-earth)

**Recommended count:** 5 overdeler, 5 underdeler, 4 sko = 100 combos before auto-shoe-selection, 25 top×bottom pairs, top-10 cut. This is enough to show ranking diversity without overwhelming console output.

Specific fixture seeds (suggestions — final values set in plan):
- Overdel: hvit skjorte, navy genser, kamel blazer, burgunder t-skjorte, lysegrå hettegenser
- Underdel: sort chinos, kakibuks, marineblå dongeri, beige cargo, mørk oliven
- Sko: hvite sneakers, brune chelseas, sort derby, grå runners

IDs hardcoded as short strings (`"top-1"`, `"bot-1"`, etc.) with fixed `createdAt` timestamps (`new Date('2026-01-01T00:00:00Z').getTime() + i`) for deterministic ordering in tests.

**Confidence:** HIGH for structure (count + diversity). LOW for exact fixture colors — planner/implementer can choose within the diversity constraint.

### Decision 7: Project scaffold specifics

| Topic | Decision |
|-------|----------|
| `package.json` `"type"` | `"module"` (Vite 6 default) |
| `package.json` scripts | `dev`, `build`, `preview`, `check` (svelte-check), `test` (vitest run), `test:watch` (vitest), `demo` (tsx src/lib/demo/run.ts), `lint` (eslint .) |
| `tsconfig.json` strictness | `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`. The engine is small enough to handle strict settings; they catch real bugs in neutral/harmony branches |
| Path aliases | `"paths": { "$lib/*": ["src/lib/*"] }` — matches SvelteKit convention; makes Phase 3 imports identical |
| Vitest config | Inline under `test:` in `vite.config.ts`. `environment: 'node'` (engine doesn't need jsdom). `include: ['src/**/*.test.ts', 'tests/**/*.test.ts']` |
| Node version | ≥20 (Vite 6 requirement); document in `.nvmrc` or `engines` |
| Svelte runes mode | Default (Svelte 5 uses runes by default); no compatibility flags needed |

### Decision 8: Folder layout — `src/lib/domain/` vs `src/domain/`

**Recommendation: `src/lib/domain/`** with `$lib` tsconfig path alias.

Rationale:
- This is a non-SvelteKit Vite+Svelte project but STACK.md targets the editorial-magazine aesthetic, and the `$lib` convention is common across the Svelte ecosystem. Using it now means Phase 3+ imports (`import { matchPair } from '$lib/domain/color'`) match SvelteKit convention without a future rename.
- If the project ever migrates to SvelteKit, zero code changes needed.
- ARCHITECTURE.md's folder tree uses `src/domain/` but that document was written before the `$lib` alias decision. This phase's RESEARCH resolves the ambiguity: use `src/lib/domain/`.

## Common Pitfalls (Phase 1 specific)

### Pitfall 1: Hue wrap-around at 0°/360° seam
**What goes wrong:** `Math.abs(h1 - h2)` says 5° and 355° are 350° apart.
**Why it happens:** Hue is circular, not linear.
**How to avoid:** Canonical `hueDistance(a, b)` returning 0–180 (see Code Examples). Every hue comparison goes through it.
**Warning signs:** Seam-crossing test (h=5, h=355) expects distance 10 but gets 350. Complementary pair (h=10, h=190) scores differently from (h=190, h=10).
**Mitigation in this phase:** Seam-crossing fixtures in `tests/fixtures/seam-crossing.json` from day one.

### Pitfall 2: HSL lightness ≠ perceived lightness (affects 60-30-10 only)
**What goes wrong:** Yellow at L=50 looks near-white; blue at L=50 looks dark. Using HSL L for visual weight in the 60-30-10 bonus produces rankings that feel wrong.
**Why it happens:** HSL is a presentation model, not perceptual.
**How to avoid:** Use `culori` to convert HSL→OKLCH and use OKLCH L for perceived weight. Hue-rule matching stays on raw HSL hue (rule semantics survive).
**Warning signs:** A "yellow-dominant" outfit scores the same as a "navy-dominant" outfit at identical HSL lightness.
**Mitigation in this phase:** `proportionBonus` uses `oklch(plagg.hsl).l`, not `plagg.hsl.l`. Test asserts this.

### Pitfall 3: Neutral defined by saturation alone
**What goes wrong:** `s < 10` misses beige, navy, charcoal. Neutral-harmony rule under-rewards the canonical Norwegian-winter wardrobe.
**How to avoid:** Multi-band classifier (table above). Fixture file of 30 real colors committed to repo.
**Warning signs:** `classifyNeutral({h:35, s:20, l:75}) === null` (beige treated as colored).
**Mitigation in this phase:** `tests/fixtures/neutrals.json` + exhaustive unit test iterating it.

### Pitfall 4: Phantom hues at extreme L or low S
**What goes wrong:** Two visually-black garments with stored H=0 vs H=240 score differently.
**How to avoid:** `normalizeForScoring` (see Algorithm Design) coerces extreme L / low S to neutral-kind and zeros hue for scoring; raw hue preserved separately.
**Warning signs:** Fixture test with two plagg at (h=0, l=5) and (h=240, l=5) produces different harmony hits vs a third plagg.

### Pitfall 5: 60-30-10 interpreted as three-item recipe
**What goes wrong:** Scoring awards the bonus for *any* 3-item outfit regardless of actual visual proportions.
**How to avoid:** Score by area-weighted closeness to [0.6, 0.3, 0.1]; see Decision 4. Monochrome outfits with dominant-dominant-accent should score comparably to three-color harmonies.

### Pitfall 6: Mutation of input arrays
**What goes wrong:** `generateOutfits` sorts its input in place; later calls see reordered wardrobe.
**How to avoid:** Every generator function returns new arrays. Use `.slice()` before sort, `.map()` for updates.
**Mitigation:** Vitest assertion `expect(wardrobe).toEqual(originalWardrobe)` after every generator call.

### Pitfall 7: Test fixtures with drifting timestamps
**What goes wrong:** Fixtures use `Date.now()` for `createdAt`; tiebreak tests become flaky.
**How to avoid:** Hardcode fixture timestamps. `BASE + i` pattern where `BASE = new Date('2026-01-01').getTime()`.

### Pitfall 8: Scaffold `npm create vite` refusing non-empty directory
**What goes wrong:** `.git` and `.planning/` block `npm create vite@latest .`.
**How to avoid:** Use the `--force` flag or the "target directory has files, proceed? (y)" prompt. Vite's template doesn't write to `.git/` or `.planning/`, so no conflict.

## Code Examples

### Canonical hueDistance (FARGE-01)

```ts
// src/lib/domain/color/hue.ts
// Returns 0..180 — the shorter arc between two hues on the wheel.
// Handles 0°/360° seam correctly.
export function hueDistance(a: number, b: number): number {
  const d = Math.abs(((a - b) % 360 + 360) % 360);
  return d > 180 ? 360 - d : d;
}

export function normalizeHue(h: number): number {
  return ((h % 360) + 360) % 360;
}
```

### Phantom-hue normalization (FARGE-07)

```ts
// src/lib/domain/color/normalize.ts
import type { HSL, NeutralKind } from './types';
import { classifyNeutral } from './neutral';

export interface ScoringView {
  neutralKind: NeutralKind | null;
  effectiveHue: number;  // zeroed for neutrals; hsl.h otherwise
  hsl: HSL;               // raw, preserved for display
}

export function normalizeForScoring(hsl: HSL): ScoringView {
  if (hsl.l <= 10) return { neutralKind: 'near-black', effectiveHue: 0, hsl };
  if (hsl.l >= 95) return { neutralKind: 'off-white', effectiveHue: 0, hsl };
  if (hsl.s <= 5)  return { neutralKind: 'gray', effectiveHue: 0, hsl };
  const kind = classifyNeutral(hsl);
  return { neutralKind: kind, effectiveHue: hsl.h, hsl };
}
```

### Pair matching with priority order (FARGE-03, FARGE-04)

```ts
// src/lib/domain/color/harmony.ts
import { hueDistance } from './hue';
import { normalizeForScoring } from './normalize';
import * as K from './constants';
import type { HSL, HarmonyHit } from './types';

export function matchPair(a: HSL, b: HSL): HarmonyHit {
  const va = normalizeForScoring(a);
  const vb = normalizeForScoring(b);

  // 1. neutral
  if (va.neutralKind !== null || vb.neutralKind !== null) {
    const bothNeutral = va.neutralKind !== null && vb.neutralKind !== null;
    return {
      rule: 'noytral',
      kinds: [va.neutralKind, vb.neutralKind],
      score: bothNeutral ? K.NEUTRAL_BOTH_SCORE : K.NEUTRAL_ONE_SCORE
    };
  }

  const d = hueDistance(va.effectiveHue, vb.effectiveHue);
  const dS = Math.abs(a.s - b.s);
  const dL = Math.abs(a.l - b.l);

  // 2. monokromatisk
  if (d <= K.MONO_MAX_HUE_DELTA && (dS >= K.MONO_MIN_SL_DELTA || dL >= K.MONO_MIN_SL_DELTA)) {
    return { rule: 'monokromatisk', deltaH: d, deltaL: dL, score: K.MONO_SCORE };
  }

  // 3. analog (range [10, 50] — center 30, tol 20)
  if (d >= 10 && d <= 50) {
    return { rule: 'analog', delta: d, score: falloff(d, 30, 20, K.ANALOG_MAX, K.ANALOG_EDGE) };
  }

  // 4. triadisk
  if (Math.abs(d - 120) <= 25) {
    return { rule: 'triadisk', delta: d, score: falloff(d, 120, 25, K.TRIAD_MAX, K.TRIAD_EDGE) };
  }

  // 5. split-komplementer
  if (Math.abs(d - 150) <= 20) {
    return { rule: 'split-komplementer', delta: d, score: falloff(d, 150, 20, K.SPLIT_MAX, K.SPLIT_EDGE) };
  }

  // 6. komplementer
  if (Math.abs(d - 180) <= 25) {
    return { rule: 'komplementer', delta: d, score: falloff(d, 180, 25, K.COMP_MAX, K.COMP_EDGE) };
  }

  // 7. dissonans
  return { rule: 'dissonans', delta: d, score: K.DISSONANCE_SCORE };
}

function falloff(val: number, center: number, tol: number, maxScore: number, edgeScore: number): number {
  const t = Math.abs(val - center) / tol;
  return maxScore - t * (maxScore - edgeScore);
}
```

### Generator with auto-shoe and top-N (ANTR-01 / ANTR-02 / ANTR-03)

```ts
// src/lib/domain/outfit/generator.ts
import type { Plagg, Outfit } from './types';
import { scoreOutfit } from '../color/scoring';

export function generateOutfits(wardrobe: Plagg[]): Outfit[] {
  const tops    = wardrobe.filter(p => p.kategori === 'overdel');
  const bottoms = wardrobe.filter(p => p.kategori === 'underdel');
  const shoes   = wardrobe.filter(p => p.kategori === 'sko');

  const outfits: Outfit[] = [];
  for (const top of tops) {
    for (const bottom of bottoms) {
      // auto-best-shoe per (top, bottom)
      let best: Outfit | null = null;
      for (const shoe of shoes) {
        const scored = scoreOutfit([top, bottom, shoe]);
        const outfit: Outfit = {
          plagg: [top, bottom, shoe],
          score: scored.total,
          avgPair: scored.avgPair,
          bonus: scored.bonus,
          pairHits: scored.pairHits,
          newestCreatedAt: Math.max(top.createdAt, bottom.createdAt, shoe.createdAt)
        };
        if (best === null || outfit.score > best.score) best = outfit;
      }
      if (best !== null) outfits.push(best);
    }
  }

  // sort score desc, tiebreak createdAt desc (stable sort per ES2019)
  outfits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.newestCreatedAt - a.newestCreatedAt;
  });

  return outfits.slice(0, 12);
}
```

### Demo entry point

```ts
// src/lib/demo/run.ts
import { generateOutfits } from '$lib/domain/outfit/generator';
import { fixtureWardrobe } from './fixtures';

const top10 = generateOutfits(fixtureWardrobe);

for (const [i, outfit] of top10.entries()) {
  const names = outfit.plagg.map(p => p.navn).join(' + ');
  console.log(`${(i+1).toString().padStart(2)}. ${outfit.score.toFixed(1)}  ${names}`);
  for (const hit of outfit.pairHits) {
    console.log(`     ${hit.rule.padEnd(22)} ${hit.score.toFixed(1)}`);
  }
  console.log(`     bonus 60-30-10: +${outfit.bonus.toFixed(1)}`);
  console.log();
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| chroma-js as default color lib | culori (tree-shakable, CSS Color 4) | 2023–2024 | Smaller bundle, native OKLCH support |
| Vitest 1.x/2.x with separate config | Vitest 4.x inlined under `test:` in vite.config | 2025–2026 | Zero extra config file |
| Node built-in test runner (node:test) | Vitest reused Vite's pipeline | ongoing | Vitest still wins for Vite-based projects |
| TS `esModuleInterop: true` required | Native ESM + `type: module` | 2024+ | One less config ceremony |
| Writing custom seam-handling for hue | Single canonical helper | foundational | Bugs caught once, fixed everywhere |

**Deprecated/outdated:**
- `tailwind.config.js` — Tailwind v4 is CSS-first via `@theme`; no JS config file
- Separate `vitest.config.ts` — unnecessary; inline under `test:` key in vite.config.ts
- Native `<input type="color">` for v1 picker — explicitly rejected in REQUIREMENTS.md GARD-02 (not this phase, but relevant to scaffold)

## Open Questions

1. **Exact edge-score values per rule (e.g. COMP_EDGE = 70 vs 65 vs 75)**
   - What we know: Center scores should favor more-specific rules (neutral=90 both-sides > complementary=95 at perfect 180°); that's slightly inconsistent in the proposed table.
   - What's unclear: Should `komplementer` at perfect 180° outrank `noytral` (both neutrals)? Fashion intuition says neutrals are safer; complementary is the bolder harmony.
   - Recommendation: Start with table above. Add a small subjective ranking test where 5–10 human-labeled outfits vote: "this 85-scoring outfit feels better than this 82-scoring one." Adjust scores to match. Defer to Phase 4 tuning pass.

2. **Should `split-komplementer` be one rule or two directional rules?**
   - In color theory, split-complement is (base hue) + (two hues flanking the opposite). The current single-rule approach (hueDistance ≈ 150°) treats the pair alone, which is correct for pairwise scoring. No action needed.

3. **`newestCreatedAt` tiebreak: max or mean across the 3 plagg?**
   - Spec says `createdAt desc` but doesn't define which plagg's createdAt for the outfit.
   - Recommendation: `max` (newest-plagg-in-outfit-first) — means a newly-added plagg immediately surfaces the outfits that use it. Confirm with user if needed.

4. **Neutral-vs-neutral pair: is `(warm-earth, cool-earth)` higher-scoring than `(gray, gray)`?**
   - Spec says neutral rule fires when ≥1 side is neutral but doesn't discriminate by kind.
   - Recommendation: Single `NEUTRAL_BOTH_SCORE = 90`, don't sub-classify. Can add kind-pair bonuses later if the demo reveals beige+navy needs special recognition.

5. **Running `tsx` as a dev dependency — is there a leaner alternative?**
   - Node 22+ supports `--experimental-strip-types`. Could replace `tsx` with `node --experimental-strip-types src/lib/demo/run.ts`.
   - Recommendation: Use `tsx` for stability — the experimental flag changes behavior across Node versions.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.4 |
| Config file | Inline in `vite.config.ts` under `test:` key (no separate vitest.config.ts) |
| Quick run command | `npm test -- --run src/lib/domain/color/hue.test.ts` (single file) |
| Full suite command | `npm test -- --run` |
| Watch mode | `npm run test:watch` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FARGE-01 | `hueDistance` returns 0–180 across seam | unit | `npm test -- --run src/lib/domain/color/hue.test.ts` | ❌ Wave 0 |
| FARGE-02 | Multi-band neutral classifier | unit | `npm test -- --run src/lib/domain/color/neutral.test.ts` | ❌ Wave 0 |
| FARGE-03 | Pair matches one rule (all 6 rules covered) | unit | `npm test -- --run src/lib/domain/color/harmony.test.ts` | ❌ Wave 0 |
| FARGE-04 | Rule attribution on `HarmonyHit.rule` | unit | `npm test -- --run src/lib/domain/color/harmony.test.ts` | ❌ Wave 0 |
| FARGE-05 | Outfit score = mean(pair scores) + bonus | unit | `npm test -- --run src/lib/domain/color/scoring.test.ts` | ❌ Wave 0 |
| FARGE-06 | 60-30-10 bonus with OKLCH weights | unit | `npm test -- --run src/lib/domain/color/scoring.test.ts` | ❌ Wave 0 |
| FARGE-07 | Near-black/near-white → neutral | unit | `npm test -- --run src/lib/domain/color/normalize.test.ts` | ❌ Wave 0 |
| FARGE-08 | Zero framework deps in domain/ | lint + smoke | `npm run lint` (ESLint no-restricted-imports rule) | ❌ Wave 0 |
| ANTR-01 | Generator produces all top × bottom combos | unit | `npm test -- --run src/lib/domain/outfit/generator.test.ts` | ❌ Wave 0 |
| ANTR-02 | Auto-pick best shoe per pair | unit | `npm test -- --run src/lib/domain/outfit/generator.test.ts` | ❌ Wave 0 |
| ANTR-03 | Top 10–12 ranked, `createdAt` desc tiebreak | unit | `npm test -- --run src/lib/domain/outfit/generator.test.ts` | ❌ Wave 0 |
| (smoke) | Console demo prints top-10 with breakdown | smoke | `npm run demo` (output visually inspected once; CI checks exit code 0) | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test -- --run <changed-module-test>` (single file, <2s)
- **Per wave merge:** `npm test -- --run` + `npm run lint` + `npm run check` (full suite + lint + svelte-check; ~5s)
- **Phase gate:** Full suite green + `npm run demo` exits 0 + manual visual review of demo output

### Wave 0 Gaps
- [ ] `package.json` — scaffold (Vite + Svelte + TS template) with scripts listed above
- [ ] `vite.config.ts` — Svelte plugin + Tailwind plugin + inline `test:` block
- [ ] `tsconfig.json` — strict mode + `$lib` path alias + `noUncheckedIndexedAccess`
- [ ] `eslint.config.js` — flat config with `no-restricted-imports` rule for `src/lib/domain/**`
- [ ] `.prettierrc` + `prettier-plugin-svelte`
- [ ] `tests/fixtures/neutrals.json` — ~30 hand-labeled real-garment colors
- [ ] `tests/fixtures/seam-crossing.json` — hue pairs near 0°/360° (e.g. [5, 355], [10, 350], [179, 181])
- [ ] Framework install: see Installation section above

*(All test files are gaps — this phase starts from an empty repo.)*

## Sources

### Primary (HIGH confidence)
- `.planning/research/STACK.md` — stack choices verified against official docs (HIGH)
- `.planning/research/PITFALLS.md` — Pitfalls 1–7 (math, storage, platform) directly informed engine design (HIGH)
- `.planning/research/ARCHITECTURE.md` — three-layer architecture, build order A–C maps to Phase 1 (HIGH)
- `.planning/research/SUMMARY.md` — gaps identified there (tiebreak, neutral thresholds, 60-30-10 coefficients) resolved in this RESEARCH (HIGH)
- `.planning/REQUIREMENTS.md` — FARGE-01..08, ANTR-01..03 angular thresholds are spec-mandated (HIGH)
- npm registry (verified 2026-04-14) — Vite 6.4.2, Svelte 5.55.3, plugin-svelte 5.1.1 peer-dep `vite: ^6.0.0`, culori 4.0.2, Vitest 4.1.4 (HIGH)
- [culori docs — tree-shaking guide](https://culorijs.org/guides/tree-shaking/) — `culori/fn` import pattern for OKLCH converter (HIGH)
- [Vitest 4 docs](https://vitest.dev/) — inline config under `test:` key in vite.config (HIGH)
- ES2019 spec — `Array.prototype.sort` stability guarantee (HIGH)

### Secondary (MEDIUM confidence)
- Published color-theory conventions (Itten color wheel, Adobe Color wheel) for angular thresholds — referenced in SUMMARY.md but not re-verified here (MEDIUM)
- Fashion 60-30-10 rule (Modaside, Inside Out Style, Lookiero) — informs bonus structure but per-category visual weights are interpretation (MEDIUM)

### Tertiary (LOW confidence)
- Specific pair-score values per rule (e.g. COMP_MAX = 95) — defensible starting point, requires tuning. Flagged for Phase 4 review (LOW)
- Exact fixture wardrobe colors — ranges suggested, specific picks left to implementer within diversity constraint (LOW)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — versions and compatibility verified on npm registry today
- Scaffold approach: HIGH — `npm create vite` + standard installs; no custom tooling
- Architecture layering: HIGH — directly from ARCHITECTURE.md Pattern 1
- Hue math: HIGH — canonical formula from PITFALLS.md Pitfall 1
- Neutral classifier: MEDIUM — thresholds proposed from PITFALLS.md but need fixture-validation; flagged as tunable
- Harmony rule priority + scores: MEDIUM — order is principled, specific score values are starting points
- 60-30-10 bonus combiner: MEDIUM — additive-with-cap is defensible, other combiners viable
- Testing strategy: HIGH — Vitest is industry-standard for Vite projects

**Research date:** 2026-04-14
**Valid until:** 2026-05-14 (stable stack, but verify npm versions before scaffold task if >30 days out)
