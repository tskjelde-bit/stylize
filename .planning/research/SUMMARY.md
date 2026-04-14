# Project Research Summary

**Project:** Klesmodell — Digital Garderobe med Fargeharmoni
**Domain:** Client-side SPA — color-theory-first digital wardrobe with HSL harmony engine
**Researched:** 2026-04-14
**Confidence:** HIGH

## Executive Summary

Klesmodell occupies an unclaimed niche: a wardrobe app where color theory is the product, not a feature. Every competitor (Stylebook, Whering, Cladwell) centers photos and AI suggestions; none explains outfits in color-theory terms. The recommended approach is a lean client-only SPA built on Svelte 5 + Vite 6 + culori, with a rigorously pure domain core (HSL math as testable pure functions), reactive Svelte runes state, and localStorage persistence — no backend, no state library, no UI kit. The editorial dark-magazine aesthetic is achieved through a hybrid Tailwind v4 token layer plus hand-crafted component CSS, with typography doing most of the visual work.

The critical path is the harmony scoring engine, not the UI. Everything downstream — outfit generation, score breakdown, SVG color wheel, 60-30-10 proportional bar — depends on the engine being correct before any component is written. The architecture is three clean layers: a zero-dependency pure-TypeScript domain core, a thin reactive store, and a replaceable UI shell. This structure makes the engine fully unit-testable without a browser and lets the UI layer be swapped without touching business logic.

The primary risks are correctness risks, not scaling risks. Hue arithmetic on a circular scale, the mismatch between HSL values and perceived visual weight, and the definition of "neutral" garment colors are all silent failure modes that produce plausible-looking but wrong rankings. These must be solved with unit tests and documented thresholds before the first component is rendered. Performance is a non-issue at realistic wardrobe sizes (N <= 100): brute-force combinatorial generation completes in under 100ms and a pair-score cache eliminates any redundancy at larger N.

## Key Findings

### Recommended Stack

The stack is kept deliberately minimal to avoid the "generic AI-app look" that comes from reaching for standard toolkits. Svelte 5 is chosen over React because its compile-time framework (2-10 kB runtime vs React's 45 kB) produces smaller bundles, its native template syntax handles reactive SVG without JSX friction, and its scoped `<style>` blocks keep editorial CSS co-located. Tailwind v4's CSS-first `@theme` block defines editorial design tokens (color names like `--color-ink`, `--color-bone`), but utility classes are restricted to layout only — all typography and decorative detail lives in per-component `<style>` blocks. This is the critical discipline that prevents the generic SaaS look.

**Core technologies:**
- **Svelte 5 (5.55.x):** UI framework — compile-time reactivity, native SVG, scoped styles, runes for signal-like state
- **Vite 6 (6.4.x):** Build tool — instant HMR, first-class Svelte plugin, tiny static output; stay on 6.x (Vite 8/Rolldown not yet stable)
- **TypeScript (5.7.x):** Type safety — HSL types, harmony discriminated unions, localStorage schema versioning catch silent bugs early
- **Tailwind CSS (4.1.x):** Token layer only — `@theme` for palette and scale; utility classes for layout, never for typography or decoration
- **culori (4.x):** Color math — tree-shakeable (`culori/fn`), CSS Color Level 4 compliant, HSL + OKLCH, ~3-5 kB shipped
- **Vitest (4.1.x):** Unit tests scoped to pure color math and outfit ranking functions only
- **No state library, no i18n library, no UI component kit** — all actively excluded; a single `nb.ts` typed dictionary handles Norwegian strings; runes + localStorage handle state

### Expected Features

**Must have (table stakes):**
- Plagg CRUD with name, category (5 fixed types), and HSL color picker (sliders + live swatch + hex fallback; not native `<input type="color">`)
- Wardrobe grid with color-dot tiles and category filter chips
- HSL harmony scoring engine (komplementar, triadisk, split-komplementar, analog, monokromatisk, noytralt + 60-30-10 bonus)
- Outfit generator: top x bottom combos, auto-select best shoe per pair, top 10-12 ranked
- Outfit card with total score and per-pair rule attribution
- Interactive SVG color wheel plotting outfit colors with harmony chord lines
- 60-30-10 proportional horizontal bar per outfit (colored by actual garment colors)
- localStorage persistence with error handling (QuotaExceededError, corrupt JSON recovery)
- Dark editorial theme with Norwegian UI
- Mobile-first layout + CSS iPhone device-frame on desktop (hidden on real mobile)
- Empty state onboarding hint

**Should have (differentiators, v1.x):**
- Favorite/bookmark on generated outfits — add after observing repeated re-generation
- JSON export/import of wardrobe — add when single-device assumption becomes a concern
- Plagg notes field — add once users have multiple garments of similar color
- Color-blindness simulation toggle (CSS filter) — low cost, meaningful accessibility win
- Undo delete (toast + restore) — add after first accidental-delete complaint

**Defer to v2+:**
- Ytterplagg/tilbehor in combinator (combinatorial explosion, muddies 60-30-10)
- Custom categories (breaks fixed-slot combinator logic)
- Photo upload, AI suggestions, cloud sync, weather filters, social sharing — all explicitly anti-features for this positioning

### Architecture Approach

The architecture is three concentric layers enforced by folder structure and a lint rule. The innermost `domain/` folder contains pure TypeScript functions for HSL math and outfit generation — no framework imports, 100% unit-testable. The middle `state/` layer wraps domain functions in Svelte reactive state (`$state`, `$derived`) with immutable updates. The outermost `ui/` layer contains components that read selectors and dispatch actions but never import from `domain/` directly. `data/` contains types and the `storage.ts` adapter (localStorage with schema versioning). Derived data — outfit scores, rankings — is never persisted; only `Plagg[]` is stored and outfits re-derived each session.

**Major components:**
1. `domain/color/` — hue arithmetic, harmony-rule matchers, pair + outfit scoring, 60-30-10 bonus (pure TS, zero deps)
2. `domain/outfit/` — Cartesian product enumeration, auto-best-shoe selection, top-N ranking (pure TS)
3. `data/storage.ts` — versioned localStorage load/save with atomic write pattern and migration map
4. `state/wardrobeStore.ts` + `state/selectors.ts` — reactive `plagg[]` with memoized `suggestedOutfits` selector
5. `ui/wardrobe/` — WardrobeGrid, PlaggCard, PlaggForm with HSL color picker
6. `ui/outfits/` — OutfitList, OutfitCard, HarmonyBreakdown
7. `ui/wheel/ColorWheel` — single SVG component: canvas-rendered wheel bitmap as `<image>`, reactive `<circle>` dots and `<line>` chords bound to props
8. `DeviceFrame` — CSS-only iPhone shell, transparent to the app, hidden via media query on mobile

### Critical Pitfalls

1. **Hue distance computed with plain subtraction** — `Math.abs(h1 - h2)` breaks at the 0/360 degree seam; use a single canonical `hueDistance(a, b)` helper returning 0-180 that wraps correctly. Add seam-crossing fixtures to the test suite from day one.

2. **HSL treated as perceptually uniform** — HSL lightness is not perceived lightness. For v1: use HSL hue-delta for rule matching (rule-based semantics survive HSL's flaws), but use OKLCH L for 60-30-10 visual weight calculation. culori provides the conversion.

3. **Neutral detection by saturation alone** — `s < 10%` misses beige, taupe, navy, charcoal. Define a typed multi-band classifier (`'gray' | 'off-white' | 'near-black' | 'warm-earth' | 'cool-earth' | null`) validated with a fixture file of ~30 real garment colors labeled by eye.

4. **Near-black / near-white phantom hues** — At L <= 10% or L >= 95%, hue is numerically present but visually meaningless. Coerce to neutral-kind on save; ignore hue in scoring. Store raw hue for display only.

5. **localStorage writes without try/catch** — `setItem` throws synchronously on quota exceeded and crashes in Safari private mode (quota = 0). Wrap all persistence in a single module with try/catch, atomic two-key write pattern, corrupt-JSON recovery, and a localized Norwegian error message.

6. **SVG wheel banding in Safari** — Pure CSS conic-gradient renders with visible stripes in Safari. Render the wheel once to `<canvas>` at devicePixelRatio, use as a `<image>` inside the SVG. Only dots and lines change per outfit selection — the bitmap is reused.

7. **Viewport units inside the device frame** — `100vh` inside the CSS iPhone frame references the browser window, not the 812px frame. Use `%` and `rem` inside the frame; let `.app-viewport` establish the sizing context. Set `overflow: hidden` on `body` on desktop breakpoint to eliminate double scrollbars.

## Implications for Roadmap

Based on the dependency graph in FEATURES.md and the build order in ARCHITECTURE.md, a 7-phase structure is recommended. The first three phases produce a shippable, testable engine with zero UI — the single biggest de-risking move available.

### Phase 1: Domain Core (Color Engine)
**Rationale:** The harmony scoring engine is the product's only moat and everything else depends on it. Building it first with tests means UI phases never rest on unverified math.
**Delivers:** Pure TypeScript modules for hue arithmetic, harmony rule matchers, pair + outfit scoring, 60-30-10 bonus, auto-shoe selection, top-N ranking. Runnable from the console with a fixture wardrobe.
**Addresses:** Table-stakes harmony scoring, outfit generation, rule attribution
**Avoids:** Pitfalls 1-4 (hue wrap, perceptual uniform, neutral detection, phantom hues) — all caught by unit tests before UI exists
**Research flag:** NONE — well-documented domain; HSL harmony rules are established color theory

### Phase 2: Data Layer and Persistence
**Rationale:** Storage schema and types must be fixed before state and UI are built. Retrofitting versioned persistence and atomic writes after the fact is expensive.
**Delivers:** `data/types.ts` (Plagg, Outfit, Kategori, HSL, HarmonyBreakdown), `data/storage.ts` (versioned load/save, atomic write pattern, error handling), round-trip tests.
**Addresses:** localStorage persistence, error handling, future-proofing for schema migrations
**Avoids:** Pitfall 5 (QuotaExceededError crash), Pitfall 8 (cross-tab stale state via storage event)
**Research flag:** NONE — localStorage patterns are well-established

### Phase 3: Reactive State
**Rationale:** The reactive store wraps the pure domain core and provides the computed selectors every UI component consumes. Building it before UI keeps the boundary clean.
**Delivers:** `state/wardrobeStore.ts` (actions, immutable updates), `state/selectors.ts` (memoized `suggestedOutfits`), store-to-storage wiring (load on boot, debounced save).
**Uses:** Svelte 5 runes (`$state`, `$derived`, `$effect`)
**Implements:** Selector-driven architecture — no UI component ever calls `generateOutfits()` directly
**Research flag:** NONE — Svelte 5 runes are well-documented; pattern is standard

### Phase 4: UI Shell and Design System
**Rationale:** Lock the editorial aesthetic before building feature components. Typography and token decisions propagate everywhere; retrofitting later is expensive.
**Delivers:** `styles/tokens.css` (dark editorial palette, type scale), `DeviceFrame` + `AppViewport` (CSS iPhone frame, desktop/mobile responsive), `Header` with tab navigation (Garderobe | Antrekk), self-hosted fonts (Fraunces + Inter via @fontsource).
**Avoids:** Generic SaaS look — Tailwind utilities restricted to layout only; bespoke CSS for typography and decoration
**Avoids:** Pitfall 7 (device frame viewport units, double scrollbars)
**Research flag:** MEDIUM — the hybrid Tailwind-plus-bespoke-CSS discipline requires design judgment; aesthetic outcome depends on execution more than library choice. A design prototype or mood board review before building components reduces rework risk.

### Phase 5: Wardrobe CRUD
**Rationale:** The wardrobe grid and add/edit form are the data-entry surface. The outfit generator is useless without real garment data. HSL color picker quality gates all downstream data quality.
**Delivers:** WardrobeGrid, PlaggCard, PlaggForm with HSL slider picker (2D hue x lightness area + saturation slider + hex input + live swatch preview), CategoryFilter chips, AddPlaggFab, empty-state onboarding hint.
**Addresses:** All CRUD table stakes, color input strategy, empty state
**Avoids:** Pitfall 10 (HSL sliders opaque to non-designers) — 2D picker with live swatch at garment dot size; starter swatches for common clothing colors
**Research flag:** NONE — mobile CRUD patterns are standard; custom HSL picker is straightforward with culori for I/O

### Phase 6: Outfit Surface and Color Wheel
**Rationale:** Outfit generation and visualization are the payoff that justifies the entire wardrobe-input effort. The color wheel is the signature visual and must be polished.
**Delivers:** OutfitList (horizontal carousel with snap), OutfitCard with score badge and HarmonyBreakdown (per-pair rule attribution in Norwegian), ColorWheel (canvas-bitmap wheel + reactive SVG dots and lines), 60-30-10 proportional bar.
**Addresses:** Outfit generator, rule attribution, interactive color wheel, 60-30-10 visualization — all differentiators
**Avoids:** Pitfall 6 (pair-score matrix to prevent combinatorial cost on larger wardrobes), Pitfall 11 (canvas-bitmap wheel to prevent Safari banding and mobile frame perf cliff)
**Research flag:** NONE — SVG/canvas hybrid for the wheel is a known pattern; harmony chord animation is straightforward once the static wheel works

### Phase 7: Polish and Hardening
**Rationale:** The app is functionally complete after Phase 6. This phase closes UX gaps, adds resilience, and prepares for real daily use.
**Delivers:** Svelte transitions on outfit-card selection, color-scheme meta tag and sRGB consistency declaration, cross-tab sync via `storage` event or `BroadcastChannel`, Norwegian error messages for storage failures, performance pass (measure pair-score memoization need), v1.x candidates (color-blind simulation toggle, undo delete).
**Avoids:** Pitfall 9 (display gamma / color profile mismatch), Pitfall 8 (cross-tab stale state)
**Research flag:** NONE — standard polish and hardening patterns

### Phase Ordering Rationale

- Phases 1-3 are strictly dependency-ordered: domain logic must exist before persistence types are designed to match it, and the reactive store must exist before UI components can subscribe to it.
- Phase 4 (design system) precedes feature components because typography and token decisions propagate to every component; doing it last means retroactive restyling across all components.
- Phase 5 (CRUD) precedes Phase 6 (outfit surface) because the generator needs wardrobe data to be demonstrable and testable against real colors.
- Auto-shoe-selection logic (implemented in Phase 1) must be in place before the ranking cut in Phase 6, or duplicate combos dominate the top-10.
- Phase 7 is deliberately last: polish is only meaningful once the full feature surface exists and the app has been used with a real wardrobe.

### Research Flags

Phases needing deeper research during planning:
- **Phase 4 (UI Shell / Design System):** Aesthetic outcome is execution-dependent. If the editorial look does not come through on the first pass, the documented fallback is dropping Tailwind entirely in favor of pure CSS with `:root` custom properties. A design prototype or visual reference review before implementation reduces this risk.

Phases with standard patterns (skip research-phase):
- **Phase 1:** HSL harmony rules are established color theory with published angular thresholds.
- **Phase 2:** localStorage versioning and atomic-write patterns are documented across the ecosystem.
- **Phase 3:** Svelte 5 runes with memoized derived state are covered in official documentation.
- **Phase 5:** Mobile CRUD and HSL color picker patterns are well-established.
- **Phase 6:** Canvas-inside-SVG wheel pattern is documented; Cartesian product outfit generation is straightforward.
- **Phase 7:** Standard hardening patterns.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Core choices (Svelte 5, Vite 6, culori, Tailwind v4) verified against official docs and current npm registry. One MEDIUM note: aesthetic outcome of the Tailwind hybrid approach depends on execution discipline, not library choice. |
| Features | HIGH | Competitor landscape is well-documented; PROJECT.md scope is tightly defined; feature prioritization aligns clearly with the color-theory-first positioning. |
| Architecture | HIGH | Three-layer pure-core architecture is a classic hexagonal pattern applied at small scale. MEDIUM for combinatorial performance thresholds: estimates are order-of-magnitude only, not benchmarked on target hardware. Measure before optimizing. |
| Pitfalls | HIGH for math/storage/platform, MEDIUM for aesthetic | HSL math traps (seam bug, perceptual non-uniformity, neutral definition) verified against color-science documentation and MDN. Aesthetic pitfalls (editorial discipline) are based on ecosystem practice. |

**Overall confidence:** HIGH

### Gaps to Address

- **Harmony score weighting:** The relative contribution of 60-30-10 bonus vs. harmony rule match score is undefined. Plan for a tuning pass in Phase 7 after the engine has been exercised with a real wardrobe.
- **Neutral detection thresholds:** The multi-band neutral classifier should be validated with a fixture file of ~30 real garment colors labeled by a human before the scoring function is written. A wrong threshold silently under-rewards classic neutral-heavy wardrobes (beige + navy is the canonical Norwegian-winter case).
- **Score tiebreaking:** When multiple outfits produce identical scores, the tiebreak rule is unspecified. Decide before the ranking function is built. Suggested: sort by `plagg.createdAt` descending for deterministic ordering across sessions.
- **Generator behavior with incomplete wardrobe:** The outfit view needs a targeted Norwegian message per missing category (not just the generic onboarding hint) when the user has fewer than 1 overdel + 1 underdel + 1 sko populated.
- **60-30-10 category weight coefficients:** The fixed visual-weight table (underdel ~0.40, overdel ~0.35, sko ~0.10) is an assumption, not a measurement. Document explicitly in code and surface in the score-breakdown tooltip so users understand why a dark-trouser outfit scores differently than a dark-top outfit.

## Sources

### Primary (HIGH confidence)
- [Svelte 5 npm — 5.55.x](https://www.npmjs.com/package/svelte) + [svelte.dev/blog/svelte-5-is-alive](https://svelte.dev/blog/svelte-5-is-alive) — runes, SVG ergonomics, bundle size
- [Vite 6 announcement — vite.dev](https://vite.dev/blog/announcing-vite6) + [vitejs/vite releases](https://github.com/vitejs/vite/releases) — stable version line
- [culori — culorijs.org](https://culorijs.org/) + [tree-shaking guide](https://culorijs.org/guides/tree-shaking/) — feature set, `culori/fn` import pattern
- [Tailwind CSS v4 — tailwindcss.com/docs/dark-mode](https://tailwindcss.com/docs/dark-mode) — CSS-first `@theme` theming
- [Vitest 4 — vitest.dev/blog/vitest-4](https://vitest.dev/blog/vitest-4) — current stable
- [MDN Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) — quota limits, QuotaExceededError behavior
- [Adobe Color Wheel](https://color.adobe.com/create/color-wheel), [Paletton](https://paletton.com/), [Coolors](https://coolors.co/) — reference UX for harmony-rule visualization
- [redux.js.org — deriving data selectors](https://redux.js.org/usage/deriving-data-selectors) — selector-driven architecture rationale
- Competitor product offerings: Stylebook, Whering, Cladwell, Indyx, Smart Closet, Acloset — confirmed feature sets

### Secondary (MEDIUM confidence)
- [Tailwind v4 Oxide engine overview — dev.to](https://dev.to/dataformathub/tailwind-css-v40-why-the-oxide-engine-changes-everything-in-2026-59cj) — performance and migration notes
- [Svelte 5 vs React 19 vs Vue 4 — usama.codes](https://usama.codes/blog/svelte-5-vs-react-19-vs-vue-4-comparison) — bundle size and perf claims (secondary source)
- [npm trends: culori vs chroma-js vs colorjs.io](https://npmtrends.com/chroma-js-vs-color.js-vs-colord-vs-colorjs.io-vs-culori) — popularity and maintenance signals
- [60/30/10 Color Rule in Fashion — Modaside](https://modaside.com/60-30-10-color-rule-fashion) + [Inside Out Style](https://insideoutstyleblog.com/2019/03/using-the-60-30-10-rule-to-create-fabulous-colour-combinations-in-your-outfits.html) + [Lookiero](https://lookiero.co.uk/blog/3-colour-rule-fashion) — proportional rule application in fashion context
- Combinatorial performance estimates — order-of-magnitude only, not benchmarked on target hardware

---
*Research completed: 2026-04-14*
*Ready for roadmap: yes*
