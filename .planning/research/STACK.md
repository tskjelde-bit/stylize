# Stack Research

**Domain:** Client-side-only, mobile-first SPA with interactive SVG, HSL color math, localStorage persistence, Norwegian UI, "editorial/magazine" dark aesthetic, presented inside an iPhone device-frame on desktop.
**Researched:** 2026-04-14
**Confidence:** HIGH (core choices verified against official docs and current npm registry; one MEDIUM where the decision is subjective/aesthetic)

## TL;DR Recommendation

**Svelte 5 + Vite 6 + Tailwind v4 + culori + vanilla TypeScript + hand-crafted CSS iPhone frame, no state library, no i18n library, Vitest for pure-function color tests.**

This app is a small (< ~30 components), client-only SPA where the interesting code is (a) HSL color math, (b) SVG color wheel rendering, and (c) an editorial visual treatment. The stack should minimize boilerplate and maximize control over markup/CSS so the "not-generic" aesthetic actually comes through. Svelte 5 gives reactive SVG without JSX ceremony; Tailwind v4 gives a token system without forcing a utility-class look; culori gives modern HSL/OKLCH math; plain `$state`/localStorage beats a state library for this scope.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **Svelte** | 5.55.x | UI framework (compiler) | Compile-time framework → 2–10 kB runtime vs React's ~45 kB. Native `<svg>` + reactive attributes make the interactive color wheel trivial (no JSX `xmlns` friction, no `dangerouslySetInnerHTML` for animated arcs, no memo churn). Runes (`$state`, `$derived`, `$effect`) give signal-like granular updates, ideal for redrawing the wheel when an outfit changes. Scoped styles per `.svelte` file support the editorial aesthetic without naming gymnastics. |
| **Vite** | 6.4.x (stable) | Dev server + build | De-facto standard 2026; instant HMR; first-class Svelte 5 plugin via `@sveltejs/vite-plugin-svelte`; produces tiny static bundles perfect for a client-only app deployed as static files. Vite 8 exists but still stabilizing Rolldown — stay on 6.x for this project. |
| **TypeScript** | 5.7.x | Type safety | HSL math (`{h: number, s: number, l: number}`), harmony-rule discriminated unions, and outfit data shapes benefit enormously from types. Svelte 5's type inference with runes is excellent. Scope is small enough that the overhead is trivial; refactor cost later without types is not. |
| **Tailwind CSS** | 4.1.x | Styling system / design tokens | v4's CSS-first `@theme` lets you define the editorial palette (bone, ink, oxblood, etc.) as CSS variables that double as Tailwind utilities. Tree-shakes aggressively, Oxide engine is fast. The trick to avoiding "generic AI-app look" is to **use Tailwind for spacing/layout/tokens only** and write bespoke CSS for typography, rules, and decorative details — more on this in the styling section. |
| **culori** | 4.x | HSL / OKLCH color math | Tree-shakeable (`culori/fn`) so you ship only what you use (~3–5 kB for HSL + OKLCH + interpolation). CSS Color Level 4 compliant. Provides proper gamut-mapped interpolation, `differenceEuclidean` in any space, and hue-delta helpers needed for harmony scoring (complementary = |Δh - 180| small; triadic = |Δh - 120| small; analogous = |Δh| < 30). Active maintenance by Dan Burzo. |
| **Vitest** | 4.1.x | Unit test runner | Zero-config with Vite; same transforms as the app. Use it to lock down HSL harmony scoring (pure functions, easy to test). Not for UI — the UI is the user's eye. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **@sveltejs/vite-plugin-svelte** | 5.x | Svelte integration for Vite | Always — this is how Svelte 5 is consumed in a non-SvelteKit Vite app. |
| **svelte-check** | 4.x | Type-check `.svelte` files | CI / pre-commit; `tsc` alone does not understand `.svelte`. |
| **@fontsource/...** (e.g. `@fontsource/fraunces`, `@fontsource/inter`) | latest | Self-host editorial fonts | Editorial aesthetic lives and dies by typography. Self-host a serif display face (Fraunces, PP Editorial New, or similar) + a clean sans for body. Avoid Google Fonts CDN for privacy/polish. |

**Intentionally excluded supporting libraries** (see "What NOT to Use"):
- No state management library (Zustand, Jotai, etc.)
- No i18n library (i18next, Paraglide, etc.)
- No component/UI library (shadcn, Flowbite, DaisyUI, etc.)
- No device-frame library (`react-device-frameset`, etc.)
- No routing library (single view)

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| **Vite** | Dev server, build | `npm create vite@latest klesmodell -- --template svelte-ts` as starting point. |
| **Vitest** | Unit tests for color math | Colocate tests next to pure modules (`harmony.ts` + `harmony.test.ts`). Do not try to test Svelte components — not worth it for personal-use scope. |
| **Prettier** + `prettier-plugin-svelte` | Formatting | Single-file config, consistent style. |
| **ESLint 9** + `eslint-plugin-svelte` | Linting | Flat config; keep ruleset minimal — catch real bugs, don't bikeshed. |
| **svelte-check** | `.svelte` type check | Run in CI. |

## Installation

```bash
# Scaffold
npm create vite@latest klesmodell -- --template svelte-ts
cd klesmodell

# Core runtime deps
npm install culori

# Styling
npm install -D tailwindcss@^4.1.0 @tailwindcss/vite
npm install -D @fontsource/fraunces @fontsource/inter

# Tooling
npm install -D vitest @vitest/ui svelte-check
npm install -D prettier prettier-plugin-svelte eslint eslint-plugin-svelte
```

Register Tailwind v4 via the Vite plugin in `vite.config.ts`; v4 no longer needs a `tailwind.config.js` file — theme tokens live in CSS.

## Decision Rationale by Question

### 1. Framework choice — Svelte 5

**Decision: Svelte 5.**

| Option | Verdict | Reasoning |
|--------|---------|-----------|
| **Svelte 5** | CHOSEN | Smallest bundle (compile-time), best SVG ergonomics (`<circle cx={x} cy={y} />` with runes is direct reactive SVG), scoped `<style>` keeps editorial CSS co-located. Personal-scope = no team onboarding concern. |
| React 19 | Rejected | ~45 kB runtime, JSX friction for SVG (camelCase + string-coerced attrs), memoization overhead for an animated wheel, and it pushes toward the "generic AI-app look" via shadcn/Tailwind defaults. Compiler helps but doesn't eliminate the cost. |
| Solid 1.9 | Close second | Best raw perf, JSX + signals. Loses to Svelte on built-in scoped styles + transitions (needed for outfit-card animations). Smaller ecosystem; harder to find editorial-leaning examples. |
| Vue 3.5 | Rejected | Excellent but larger than Svelte/Solid, SFC story is Svelte's lesser twin, nothing it does better here. |
| Vanilla JS | Rejected | For ~20 components with reactive outfit ranking + SVG updates, hand-rolled reactivity becomes its own mini-framework. You'd reinvent `$state`. |

**Confidence: HIGH** — bundle-size claims verified against Svelte 5 release notes and npm trends; the SVG argument is structural to JSX vs. template syntax.

### 2. Build tool — Vite 6

**Decision: Vite 6.x (stable), not 8.x (too new), not Next/Parcel/static.**

- **Next.js:** Rejected — SSR/RSC solves problems this app does not have (no backend, no SEO need, client-only by spec).
- **Parcel:** Rejected — smaller ecosystem, worse Svelte 5 support, no reason to prefer it over Vite.
- **Pure static (no bundler):** Rejected — you want a module graph, TypeScript, Tailwind, and an `npm run build` that emits hashed assets.
- **Vite 8 / rolldown-vite:** Avoid for now — Rolldown is stabilizing; community plugins not fully compatible. Revisit after Vite 8 has a few patch releases.

**Confidence: HIGH.**

### 3. Styling — Tailwind v4 as token layer + handwritten CSS for editorial details

**Decision: Tailwind v4 for layout/spacing/color tokens, plus Svelte scoped CSS for typography and editorial details.**

This is the hardest decision because the constraint is "must not look generic." Pure Tailwind utility soup reliably produces the 2024-era SaaS look; pure vanilla CSS requires more discipline but produces more distinctive results.

**Hybrid recipe:**
1. Define the palette and type scale as CSS variables in `app.css` using Tailwind v4's `@theme`:
   ```css
   @theme {
     --color-ink: oklch(0.15 0.02 270);
     --color-bone: oklch(0.96 0.015 80);
     --color-oxblood: oklch(0.40 0.15 20);
     --font-display: "Fraunces", serif;
     --font-body: "Inter", sans-serif;
   }
   ```
2. Use Tailwind utilities for **layout only** (`grid`, `gap-*`, `p-*`, `flex`).
3. Write **bespoke CSS in each component's `<style>` block** for typography (serif display face with tight tracking, generous leading, italic metadata labels), rules (`border-top: 1px solid var(--color-bone); opacity: 0.2;`), numbers (tabular-nums, hairline rules between score columns), and the SVG color wheel.
4. Ban Tailwind's default shadow/rounded-lg tokens from component-level styling — those are the "generic" tells.

**Why not each alternative alone:**
- **Tailwind alone:** Will drift toward the generic look unless heavily disciplined. Even then, the utility-class aesthetic bleeds through.
- **CSS Modules:** Fine, but Svelte's scoped `<style>` blocks are strictly better — no separate file, no className indirection.
- **Vanilla CSS only:** Viable, but you lose the token system. You'd end up reinventing `@theme`.
- **CSS-in-JS (styled-components, emotion, vanilla-extract):** Rejected — runtime cost, awkward in Svelte, and vanilla-extract's build-time model duplicates what Svelte scoped styles + Tailwind variables already do.

**Confidence: MEDIUM** — the aesthetic outcome depends on execution, not library choice. The hybrid approach is the lowest-risk path to a non-generic result.

### 4. Color library — culori (with HSL + OKLCH)

**Decision: culori.**

| Library | Verdict | Reasoning |
|---------|---------|-----------|
| **culori** | CHOSEN | Tree-shakeable (`culori/fn` ships ~3–5 kB for what this app needs), CSS Color 4 compliant, native HSL + OKLCH + Lab, excellent interpolation for the color wheel's visual gradients, active maintenance. |
| colorjs.io | Overkill | ~30 kB, gamut-mapped with multiple deltaE methods — beautiful but aimed at color-science apps. You don't need `deltaE2000` for a harmony scorer. |
| chroma-js | Aging | Large (~40 kB), no tree-shaking, API predates OKLCH maturity, no modern ESM story. Fine, but culori is strictly better in 2026. |
| Native HSL math | Rejected as sole solution | You can compute harmony scores on raw HSL numbers (subtract hues mod 360), and you should for the harmony *rules*. But you'll still want a real library for (a) parsing user color-picker input (`#a83c41` → HSL), (b) interpolating colors smoothly along the wheel arc, (c) OKLCH conversion if you upgrade from HSL harmony to OKLCH-perceptual harmony later. Use culori for I/O, plain math for rules. |

**Important note:** HSL is acceptable for v1 because the spec says so, but OKLCH is perceptually more accurate for harmony. Keep culori in the stack so the algorithm can swap color spaces without rewriting I/O.

**Confidence: HIGH.**

### 5. iPhone device-frame — Hand-crafted CSS frame (reject libraries)

**Decision: Write your own CSS+SVG iPhone frame.** ~150 lines of CSS, one file.

| Option | Verdict | Reasoning |
|--------|---------|-----------|
| **Bespoke CSS frame** | CHOSEN | Full aesthetic control (the frame is part of the editorial aesthetic — matte black, subtle bezel, titanium edge, Dynamic Island as a design element). Zero dependency. Trivial to responsive-disable on narrow viewports. |
| react-device-frameset | Rejected | React-only (and you're on Svelte), ships device CSS you'd then override anyway, last meaningful update 2022. |
| react-device-mockup / react-framify | Rejected | Same issues + React coupling. |
| Magic UI iPhone component | Rejected | React-only; the library aesthetic fights the editorial aesthetic. |
| Pure SVG mockup | Viable alternative | If you want photorealistic bezel with specular highlights, SVG is better. For a flatter editorial look, CSS with `border-radius` + `box-shadow` + a notch `::before` wins. |

**Implementation sketch:** A `.device-frame` wrapper with `aspect-ratio: 19.5 / 9`, generous `border-radius` (~48px outer, 40px inner), matte dark fill (`oklch(0.16 0.005 260)`), subtle inner ring for the "titanium" edge, Dynamic Island as a centered pill positioned absolutely. Hide the frame under `@media (max-width: 480px)` and let the app take the full viewport.

**Confidence: HIGH.**

### 6. State management — None (runes + localStorage)

**Decision: No state library. Use Svelte 5 runes (`$state`, `$derived`) + a thin localStorage sync module.**

```typescript
// src/lib/stores/wardrobe.svelte.ts
import { browser } from '$app/environment'; // or custom check

const KEY = 'klesmodell:v1';
export const wardrobe = $state({
  items: browser ? JSON.parse(localStorage.getItem(KEY) ?? '{"items":[]}').items : []
});

$effect.root(() => {
  $effect(() => {
    localStorage.setItem(KEY, JSON.stringify({ items: wardrobe.items }));
  });
});
```

Derived state (outfit rankings) is a `$derived` computation over `wardrobe.items`. Total code: ~30 lines.

**Why reject the libraries:**
- **Zustand / Jotai:** Both are React-first. In Svelte 5, runes already give you granular reactivity; adding Zustand duplicates functionality.
- **Svelte stores (legacy `writable`):** Works but runes supersede them in Svelte 5 and are easier.
- **useReducer pattern:** Not applicable (Svelte), and the ceremony is unwarranted here.

**Confidence: HIGH.**

### 7. TypeScript vs JavaScript — TypeScript

**Decision: TypeScript.**

The app has three type-heavy domains:
- **Color types:** `type HSL = { h: number; s: number; l: number }` — catches unit-mix bugs (0–360 vs 0–1 vs 0–100).
- **Harmony rules (discriminated union):**
  ```typescript
  type HarmonyHit =
    | { rule: 'complementary'; delta: number; score: number }
    | { rule: 'triadic'; delta: number; score: number }
    | { rule: 'analogous'; delta: number; score: number }
    | { rule: 'monochromatic'; delta: number; score: number }
    | { rule: 'neutral'; score: number };
  ```
- **Persisted shape:** localStorage serialization version bumps benefit enormously from types.

Svelte 5 + Vite 6 have flawless TS support; `svelte-check` runs in watch mode. The setup cost is 0 beyond the `--template svelte-ts` flag.

**Confidence: HIGH.**

### 8. Testing — Vitest, scoped to color math only

**Decision: Vitest. Test pure functions (HSL parsing, harmony scoring, outfit ranking) exclusively. Skip component tests.**

- The harmony algorithm is the product's credibility — if `complementary` misfires on hues 179° vs 181°, every outfit ranking is wrong. Unit tests are cheap insurance.
- Personal-use scope means UI regressions are caught by using the app. Don't build out `@testing-library/svelte` infrastructure.
- Vitest reuses Vite's config and transforms — zero extra setup.

**What to test:**
- `scoreHarmony(pair: HSL[]): HarmonyHit[]`
- `rankOutfits(items: WardrobeItem[]): Outfit[]` (top-N deterministic output for a fixed seed wardrobe)
- `sixtyThirtyTenBonus(...)` proportion scoring
- localStorage serialization round-trip

**Confidence: HIGH.**

### 9. Norwegian i18n — Single dictionary object, no library

**Decision: One `src/lib/i18n/nb.ts` file exporting a typed string dictionary. No i18next, no Paraglide.**

```typescript
export const t = {
  empty: {
    title: 'Ingen plagg ennå',
    hint: 'Legg til ditt første plagg for å komme i gang',
  },
  wardrobe: {
    addItem: 'Legg til plagg',
    categories: {
      top: 'Overdel',
      bottom: 'Underdel',
      shoes: 'Sko',
      outerwear: 'Ytterplagg',
      accessory: 'Tilbehør',
    },
  },
  // ...
} as const;
```

Consume as `{t.wardrobe.addItem}` in components. Benefits: type-checked key access, zero runtime dependency, zero build tooling, trivial to grep.

**Why reject the libraries:**
- **i18next:** Massive overkill for one language. ~20 kB + plugins + resource loading.
- **Paraglide:** Actually compelling for Svelte (tree-shakable compiled messages), but only pays off at ≥ 2 locales. Spec is Norwegian-only and explicitly out-of-scope for multi-language.
- **Hardcoded inline strings:** Rejected because centralizing them in one file is nearly free and makes copy review possible without hunting through components.

**If multi-locale is ever added:** Swap to Paraglide — its compiled output and typed keys are a small migration.

**Confidence: HIGH.**

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Svelte 5 | SolidJS 1.9 | Prefer JSX, want absolute peak runtime perf, OK with smaller component library ecosystem. |
| Svelte 5 | Vanilla TS + template literals | Want zero dependencies and are willing to hand-roll reactive SVG updates. |
| Vite 6 | Astro 5 | Later if you add a marketing landing page; Astro islands could host the Svelte app. |
| Tailwind v4 hybrid | Pure vanilla CSS | Prefer one paradigm, willing to hand-build the token system. Valid if you're a confident CSS author. |
| culori | Native HSL math only | Are willing to write HSL↔hex parsing yourself and never plan to upgrade to OKLCH. |
| Bespoke device frame | `react-device-frameset` | You were on React (you're not). |
| No state library | Zustand-style store abstraction | The app grows to ≥5 stores with cross-cutting concerns. |
| TypeScript | JavaScript + JSDoc | Strong allergy to TS. For this scope, JSDoc + `// @ts-check` gets you 80% of the benefit. |
| Vitest | No tests | True "throwaway" scope. But HSL math errors are silent and corrosive — worth the 30 min setup. |
| Dictionary i18n | Paraglide | Adding a second locale (English, Swedish, etc.). |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| **Next.js / Remix / SvelteKit** | SSR/routing/server primitives for an app with no backend and one route. Deployment complexity + cold-start thinking for zero benefit. | Plain Vite + Svelte SPA. |
| **React** (for this project) | Larger bundle, JSX friction with SVG attributes, pulls the project toward the generic shadcn/Tailwind aesthetic by default, more boilerplate for reactive updates. | Svelte 5. |
| **shadcn/ui, DaisyUI, Flowbite, any UI kit** | These are exactly what "editorial magazine, not generic AI-app" means to avoid. Using them guarantees the generic look. | Hand-roll components (they're small — an item card, a color picker, a score bar). |
| **styled-components / emotion** | Runtime CSS-in-JS with React coupling; defeated by Svelte's scoped `<style>` for free. | Svelte scoped styles + Tailwind v4 CSS variables. |
| **chroma-js** | No tree-shaking, old API, no first-class OKLCH, larger than culori. | culori. |
| **colorjs.io** | Color-science-grade library; ~30 kB + APIs you won't use (gamut mapping, chromatic adaptation). | culori — same feature set for this use case at ~1/5 the size. |
| **Redux Toolkit, MobX** | Enterprise scale tools for a single-user single-store app. | Runes + localStorage. |
| **Zustand, Jotai** | React-centric; duplicates Svelte 5 runes. | Runes + localStorage. |
| **i18next** | 20 kB+ + resource loaders for one language. | Plain TS dictionary. |
| **react-device-frameset (or any framework device library)** | React-coupled + aesthetic you'll override anyway + unmaintained. | Hand-crafted CSS frame. |
| **IndexedDB / Dexie** | Spec says localStorage; wardrobe size is tiny (< 1 MB). | `localStorage` wrapped in a typed helper. |
| **Framer Motion / Motion One (heavy)** | If you only need ease-in on outfit card swap, Svelte's built-in `transition:fade` / `transition:fly` is enough. | Svelte transitions. Reach for Motion One only if you need spring physics. |
| **Vite 8.x (current bleeding edge)** | Rolldown is stabilizing; plugin compat is still settling. | Vite 6.x stable. |
| **Google Fonts CDN** | Third-party font loads hurt the editorial polish (FOUT, tracking, privacy). | `@fontsource/*` self-hosting with subset. |

## Stack Patterns by Variant

**If the editorial aesthetic doesn't come through after first implementation pass:**
- Drop Tailwind entirely, go pure CSS with `@theme` moved to a plain `:root { --color-ink: ...; }` block.
- Invest in a single distinctive display serif (PP Editorial New, Fraunces, Reckless) — typography is 70% of the editorial look.
- Add hairline rules, generous whitespace, italic labels, tabular-nums for scores.

**If performance on low-end mobile becomes an issue:**
- Already minimal — Svelte 5 + culori tree-shaken is ~15 kB total runtime. Unlikely to matter.
- If the SVG color wheel is a bottleneck, memoize arc paths with `$derived` and avoid redrawing on each hover.

**If the project grows beyond personal use (2+ users, sync):**
- Add a Cloudflare Worker or Supabase for persistence; keep Svelte + Vite frontend unchanged.
- At that point, reassess i18n (Paraglide) and add E2E tests (Playwright).

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| svelte@5.55.x | vite@6.4.x, @sveltejs/vite-plugin-svelte@5.x | Known-good combo as of 2026-04. Avoid vite@8 until plugin ecosystem catches up. |
| tailwindcss@4.1.x | vite@6.x via @tailwindcss/vite plugin | v4 is CSS-first; no JS config file needed. Requires Vite plugin (not PostCSS) for best performance. |
| culori@4.x | TS 5.x, all modern bundlers | Import from `culori/fn` for tree-shaking; default `culori` import pulls all color spaces. |
| vitest@4.1.x | vite@6.x | Reads the same vite.config; zero extra setup. |
| typescript@5.7.x | svelte@5, svelte-check@4 | Run `svelte-check` in CI — `tsc` alone can't validate `.svelte` files. |

## Sources

- [Svelte 5 npm — current version 5.55.x](https://www.npmjs.com/package/svelte) — verified stable Svelte 5 release (HIGH)
- [Svelte 5 is alive — svelte.dev](https://svelte.dev/blog/svelte-5-is-alive) — runes, SVG, compile-time reactivity (HIGH)
- [Vite 6 announcement — vite.dev](https://vite.dev/blog/announcing-vite6) — current stable line (HIGH)
- [Vite releases — vitejs/vite](https://github.com/vitejs/vite/releases) — version verification (HIGH)
- [Tailwind CSS v4 — dark mode & @theme](https://tailwindcss.com/docs/dark-mode) — CSS-first theming (HIGH)
- [Tailwind v4 Oxide engine overview](https://dev.to/dataformathub/tailwind-css-v40-why-the-oxide-engine-changes-everything-in-2026-59cj) — perf & migration (MEDIUM)
- [culori — Color functions for JavaScript](https://culorijs.org/) — feature set and CSS Color 4 compliance (HIGH)
- [culori tree-shaking guide](https://culorijs.org/guides/tree-shaking/) — `culori/fn` import pattern (HIGH)
- [npm trends: chroma-js vs color.js vs colorjs.io vs culori](https://npmtrends.com/chroma-js-vs-color.js-vs-colord-vs-colorjs.io-vs-culori) — bundle/popularity (MEDIUM)
- [Vitest 4 — vitest.dev](https://vitest.dev/blog/vitest-4) — current stable (HIGH)
- [Vitest npm — 4.1.x current](https://www.npmjs.com/package/vitest) — version verification (HIGH)
- [Svelte 5 vs React 19 vs Vue 4 comparison](https://usama.codes/blog/svelte-5-vs-react-19-vs-vue-4-comparison) — bundle size, perf claims (MEDIUM — secondary source)
- [Zustand vs Jotai comparison 2026](https://dev.to/jsgurujobs/state-management-in-2026-zustand-vs-jotai-vs-redux-toolkit-vs-signals-2gge) — state lib context (MEDIUM)
- [Paraglide JS — inlang](https://inlang.com/m/gerre34r/library-inlang-paraglideJs/sveltekit) — tree-shakable compiled i18n (HIGH)
- [react-device-frameset npm](https://www.npmjs.com/package/react-device-frameset) — confirmed React-only (HIGH)

---
*Stack research for: client-side SPA — digital wardrobe with HSL color harmony*
*Researched: 2026-04-14*
