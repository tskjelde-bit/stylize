# Phase 3: Garderobe — Research

**Researched:** 2026-04-14
**Domain:** Editorial dark app-shell (Svelte 5 + Tailwind v4 + @fontsource-variable), CSS iPhone 15 Pro device-frame, Norwegian UI dictionary, plagg CRUD with custom HSL 2D color picker
**Confidence:** HIGH for framework/typing/persistence surfaces (verified in code), MEDIUM for Dynamic Island exact pixel dimensions (community implementations vary; officially unpublished by Apple), MEDIUM for editorial aesthetic execution (depends on taste discipline, not library choice)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Editorial look**
- **Serif display: Fraunces** (variable, Google Fonts). Brukes for tab-labels, overskrifter, tall og brand-statement. Tunge vekter (600–800) for display; 400 opsz for overraskelses-elementer.
- **Sans body: Inter.** Self-hostet via `@fontsource-variable/inter` + `@fontsource-variable/fraunces`. Dekker body, input, knapper. Norske tegn (æ/ø/å) håndteres uten spesialbehandling.
- **Accent color: Varm krem/bone** — én off-white accent (f.eks. `#F2E8DA` eller tilsvarende krem) for CTA, aktiv tab, fokus-ring. Hele app-paletten er svart/grå/off-white; **fargeprikkene fra plaggene er det eneste fargepunktet i UI-en.**
- **Background: Off-black `#0E0E10`** (ikke ren `#000`). Brukes både innenfor og utenfor iPhone-frame (flat, sammenhengende).
- **Typografi-rytme: høy kontrast.** Display (Fraunces) 28–32px tung vekt for tab-nav og skjerm-titler; body 14–15px. Magasin-omslag-energi.
- **Editorial-detaljer: uppercase + tracking på labels.** Kategori-chips og metadata i uppercase 11px med +8% letter-spacing (`OVERDEL`, `UNDERDEL`, …).
- **Rule lines: 1px hairlines** i `rgba(255,255,255,0.08)` mellom seksjoner.
- **Plagg-kort-stil: stor fargeprikk som helten.** Fargesirkel tar 60–80% av kortet (sentrert); navn i Inter 14–15px under; kategori-label under navn i uppercase-tracking 10–11px.

**iPhone-frame stil**
- **Realistisk iPhone 15 Pro-ramme.** Smale titanium-bezels, pill-form Dynamic Island, subtil refleksjon/skinn på ytterkant. Ikke stilisert — den *er* en ekte mobil.
- **Statusbar-innhold: realistisk** — klokke (venstre, 9:41), Dynamic Island (midt), batteri + signal + wifi (høyre).
- **Presentasjon på desktop:** sentrert horisontalt + markant skygge/glow. Vertikalt balansert (litt over senter). Skygge løfter rammen fra bakgrunnen.
- **Bakgrunn utenfor frame:** flat off-black `#0E0E10` — samme som app-bakgrunn. Ingen gradient, ingen tekstur.
- **Breakpoint:** Frame vises på `≥641px`. På `≤640px` skjules frame og appen fyller viewport (Dynamic Island og statusbar-chrome skjules også).
- **Innhold i frame:** bruker `svh`/`%`/`rem` for høyde (aldri `vh`). Ett scroll-kontekst (ingen doble scrollbars). `overflow: hidden` på body på desktop-breakpoint.

### Claude's Discretion
- Color picker-layout (2D hue×lightness + saturation-slider + hex + live swatch) — side-by-side vs stablet vs annet
- Plagg-grid-detaljer: antall kolonner per breakpoint, spacing, hover-stil
- Kategori-filter-chip-oppførsel: toggle single-select vs multi-select vs "alle" som default
- Edit/slett-interaksjon: modal, side-sheet, inline, swipe, tap-and-hold
- Tom-state onboarding-hint-illustrasjon (om noen)
- CTA-knapp-stil (fyllt bone vs outline vs underline)
- Animasjoner/transitions
- Plassering av "legg til"-knapp (FAB, header-knapp, annet)
- Eksakt skygge-verdi på device-frame

### Deferred Ideas (OUT OF SCOPE)
- Film-grain / paper-tekstur overlay — vurdert men droppet for v1
- Gigantisk typografisk bakgrunn utenfor frame — v2-eksperiment
- Italic metadata — ikke valgt for v1
- Haptic-feel-overganger (iOS-style rubber-band scroll, spring-animations) — v2 polish
- Device-frame-alternativer (svart, hvit, titanium) — titanium/natural låst for v1
- Favoritter/notater/undo-delete (v2)
- Antrekk-liste eller fargehjul (Phase 4)
- Tap-target-pass UI-07 (Phase 4)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| GARD-01 | Bruker kan legge til plagg med navn, kategori, farge | PlaggForm component consuming `wardrobeStore.addPlagg({ navn, kategori, hsl })` — Plagg type already in `$lib/domain/outfit`; form writes via action, lastError surfaces norsk toast |
| GARD-02 | HSL color picker (2D hue×lightness + saturation-slider + hex-input + live swatch) — ikke native | Pattern 4 below: `<div>` + pointer events + `hsl(H S% L%)` CSS gradient backgrounds; touch via `pointer*` + `setPointerCapture`; `touch-action: none` on hue×lightness plane to win over vertical scroll (Pitfall 18) |
| GARD-03 | Redigere eksisterende plagg | Same PlaggForm, routed via `wardrobeStore.updatePlagg(id, patch)`; form reuses one component with `mode: 'add' \| 'edit'` prop |
| GARD-04 | Slette plagg | `wardrobeStore.deletePlagg(id)`; editorial UX favors delete-inside-edit-form (see Pattern 7) over swipe/long-press which feel iOS-native but non-editorial |
| GARD-05 | Grid visning: fargeprikk + navn + kategori | PlaggCard + WardrobeGrid reading `wardrobeStore.plagg` (reactive singleton). Pitfall 16: swatches need a hairline border in `rgba(255,255,255,0.08)` so near-black plagg don't disappear into off-black bg |
| GARD-06 | Filter på kategori (chip-basert) | CategoryFilter row above grid; local `$state` for selectedKategori; filtering derives via `$derived`. Claude's Discretion — recommendation: single-select with "Alle" default (see Pattern 6) |
| GARD-07 | Tom garderobe: onboarding-hint + CTA | EmptyState renders when `wardrobeStore.plagg.length === 0`; typography-only (editorial), CTA reuses add-plagg trigger |
| UI-01 | All UI-tekst på norsk, sentralisert typet dictionary | `src/lib/i18n/nb.ts` — flat `export const nb = {...} as const` with nested groups; typed via `typeof nb`; no i18n library (STACK.md Decision 9) |
| UI-02 | Editorial mørk tema: off-black, serif+sans, max én accent | Tokens in `@theme` block in `src/app.css`; per-component `<style>` for typography and hairlines (STACK.md Decision 3) |
| UI-03 | Mobile-first; ingen SaaS-kit | Hand-rolled components only — no shadcn/DaisyUI/Flowbite; all CRUD surfaces are bespoke |
| UI-04 | CSS iPhone device-frame desktop (≥641px), fullscreen mobile (≤640px) | DeviceFrame component wrapping AppViewport; CSS `@media (min-width: 641px)` toggles frame chrome on/off (Pattern 2) |
| UI-05 | `svh`/`%`/`rem` inne i frame; aldri `vh`; ett scroll-kontekst | body: `overflow: hidden` on desktop; `.app-viewport { height: 100%; overflow-y: auto; }`; children use `%`/`rem`. On mobile use `svh`, not `vh` or `dvh` (Pitfall 13) |
| UI-06 | Topp-nav: to tabs Garderobe \| Antrekk | Header component with nav; two tab buttons; Garderobe active → wardrobe view; Antrekk placeholder view for Phase 3 (see Decision H) |
</phase_requirements>

## Summary

Phase 3 is the first UI surface and owns four orthogonal concerns: (1) the editorial visual system (fonts, tokens, hairlines, typography rhythm), (2) a pixel-accurate CSS iPhone 15 Pro device frame with Dynamic Island and realistic statusbar, (3) a centralized Norwegian dictionary, and (4) the full plagg CRUD flow including a custom HSL 2D color picker. All of these rest on the already-shipped `wardrobeStore` reactive singleton (174/174 tests green, `addPlagg`/`updatePlagg`/`deletePlagg` + `lastError` available).

The high-confidence decisions are: **@fontsource-variable/fraunces + @fontsource-variable/inter** self-hosted (variable axes include opsz, wght, SOFT, WONK for Fraunces; opsz + wght for Inter), **Tailwind v4 `@theme` block in src/app.css** for design tokens (Fraunces/Inter + bone/off-black palette) with per-component `<style>` blocks for typography/hairlines (`@apply` works inside Svelte 5 `<style>` in Tailwind v4 — confirmed), **Svelte 5 rune components** with `$props()`/`$bindable()` and `{@render children()}` for composition, and a **pointer-capture-based 2D picker** (HSL square + saturation slider + hex input + live swatch) with `touch-action: none` to defeat vertical scroll on mobile. The iPhone 15 Pro inner screen is **393×852 logical points** with a Dynamic Island pill ~126×37px at ~11px from top — these dimensions are MEDIUM confidence (Apple does not publish exact Dynamic Island measurements; community implementations cluster around these values).

The critical "don't ship generic" risk is managed by the editorial discipline already locked in CONTEXT.md: bone as the only non-garment color, hairlines in rgba(255,255,255,0.08), Fraunces display + Inter body at high contrast sizes, uppercase+tracking labels. Planner should resist generic SaaS reflexes (card shadows, colored buttons, rounded-lg chrome).

**Primary recommendation:** Wave 0 nails tokens + fonts + device frame + app shell + `nb.ts` dictionary as a pure scaffolding pass (no feature components yet); Wave 1 builds display-only grid + filter against existing `wardrobeStore.plagg`; Wave 2 adds mutation (form + picker + delete); Wave 3 handles empty state, polish, component tests. The suggested wave structure in the additional_context is correct — adopt with one refinement (see Open Question 2).

## Standard Stack

### Core (all already installed — see `package.json`)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `svelte` | ^5.55.1 | UI framework | Already locked phase 1-2; runes + scoped styles + native reactive SVG |
| `vite` | ^6.4.0 | Dev/build | Already locked; see STACK.md on Vite 8 instability |
| `typescript` | ^5.7.2 | Types | Already locked; strict mode on |
| `tailwindcss` | ^4.1.15 | Token layer | Already locked; `@theme` CSS-first, Vite plugin registered |
| `@tailwindcss/vite` | ^4.1.15 | Tailwind Vite plugin | Already registered in `vite.config.ts` |
| `vitest` | ^4.1.0 | Unit + component tests | Already locked; Phase 2 established jsdom env pattern |
| `jsdom` | ^29.0.2 | Component test env | Already installed by Plan 02-02 |

### New for Phase 3

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@fontsource-variable/fraunces` | latest (^5.x) | Self-host Fraunces variable (wght/opsz axes) | Fontsource is the standard self-hosted-fonts pipeline; `-variable` package ships the variable font file(s) |
| `@fontsource-variable/inter` | latest (^5.x) | Self-host Inter variable (wght/opsz axes) | Same — Inter variable ships opsz (14-32) + wght (100-900) |
| `@testing-library/svelte` | latest (^5.x) | Component test ergonomics (optional) | See Decision L — the Svelte 5 official `mount()` + `flushSync()` pattern is sufficient for this phase; `@testing-library/svelte` is optional sugar only |

**Installation:**

```bash
npm install -D @fontsource-variable/fraunces @fontsource-variable/inter
# Optional: npm install -D @testing-library/svelte @testing-library/jest-dom
```

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@fontsource-variable/*` self-host | Google Fonts CDN `<link>` | Rejected: network FOUT ruins editorial polish; privacy; offline dev; Pitfall section of research |
| Tailwind `@theme` + per-component `<style>` | Pure CSS with `:root` custom properties | Valid fallback if Tailwind discipline fails (STACK.md Variant); keep tokens as CSS custom properties so migration is rename-only |
| Svelte 5 `mount()` + `flushSync()` | `@testing-library/svelte` | Lib adds friendly queries but Phase 2 already proves bare `mount()` + DOM assertions work; saves a dep |
| Custom 2D HSL picker | `react-colorful` / `@shoelace-style/shoelace` | Both React-bound or full kits; spec (UI-03) forbids SaaS kits; hand-roll is ~150 LoC |
| `<input type="color">` | Browser-native picker | GARD-02 explicitly forbids native; browsers render inconsistent chrome that breaks editorial look |

## Architecture Patterns

### Recommended Project Structure

```
src/
├── app.css                      # Tailwind v4 @theme block + global resets + font @import
├── main.ts                      # Already wires wardrobeStore.initialize() before mount
├── App.svelte                   # Rewritten this phase: DeviceFrame > AppViewport > Header + view
├── lib/
│   ├── domain/                  # Unchanged (Phase 1)
│   ├── data/                    # Unchanged (Phase 2)
│   ├── state/                   # Unchanged (Phase 2) — consumed by ui/
│   ├── i18n/
│   │   ├── nb.ts                # NEW: flat/nested typed dictionary
│   │   └── index.ts             # re-exports `nb` as default, with `type Nb = typeof nb`
│   └── ui/
│       ├── DeviceFrame.svelte   # NEW: iPhone 15 Pro shell (desktop only)
│       ├── StatusBar.svelte     # NEW: 9:41 + DynamicIsland + battery/signal/wifi
│       ├── AppViewport.svelte   # NEW: inner scrollable 393×852 area
│       ├── Header.svelte        # NEW: Garderobe | Antrekk tab nav
│       ├── wardrobe/
│       │   ├── WardrobeView.svelte      # Composition: CategoryFilter + grid + CTA
│       │   ├── WardrobeGrid.svelte      # Grid of PlaggCard
│       │   ├── PlaggCard.svelte         # Color dot hero + navn + kategori
│       │   ├── CategoryFilter.svelte    # Chip row
│       │   ├── EmptyState.svelte        # GARD-07 onboarding hint
│       │   ├── PlaggForm.svelte         # Add/edit (modal or sheet, TBD by planner)
│       │   └── ColorPicker.svelte       # 2D plane + slider + hex + swatch
│       └── primitives/
│           ├── Button.svelte            # Bone/outline/ghost variants
│           ├── Chip.svelte              # Uppercase+tracking 11px
│           └── Hairline.svelte          # 1px rgba(255,255,255,0.08) rule
└── (tests colocated as *.svelte.test.ts for rune/component files)
```

**Why this shape:**
- `ui/primitives/` isolates reusable design-system atoms from feature components — keeps editorial tokens in one testable place
- `ui/wardrobe/` is feature-grouped, not component-type-grouped (ARCHITECTURE.md Rule)
- `DeviceFrame`, `StatusBar`, `AppViewport`, `Header` live at the top level of `ui/` because they're shell-scope, not feature-scope
- `i18n/` is a sibling of `domain/`, not nested — strings are app-wide, not domain-scope

### Pattern 1: Tailwind v4 `@theme` for tokens + Svelte scoped `<style>` for typography

**What:** Editorial design tokens (palette, fonts) live in `@theme` in `src/app.css` so they become Tailwind utilities (`bg-ink`, `text-bone`, `font-display`, `font-body`) AND CSS variables (`var(--color-ink)`). Typography details, hairlines, and editorial nuance live in per-component `<style>` blocks using `@apply` or direct CSS.

**When to use:** Always — this is the editorial-discipline recipe. Tailwind utilities for layout (grid/flex/gap/padding), bespoke CSS in `<style>` for everything else.

**Example — src/app.css:**

```css
@import 'tailwindcss';

/* Load variable fonts (both axes) */
@import '@fontsource-variable/fraunces';
@import '@fontsource-variable/inter';

@theme {
  /* Palette — only non-plagg colors in the entire UI */
  --color-ink: #0E0E10;           /* off-black — body + inside + outside frame */
  --color-ink-raised: #141418;    /* subtle lift for cards if ever needed */
  --color-bone: #F2E8DA;          /* single accent — CTA, active tab, focus ring */
  --color-bone-dim: #F2E8DA99;    /* 60% bone for secondary on bone */
  --color-hairline: rgba(255, 255, 255, 0.08);
  --color-text: #F5F2ED;          /* near-white body text */
  --color-text-dim: #F5F2ED99;    /* 60% for metadata */
  --color-text-quiet: #F5F2ED66;  /* 40% for tertiary */

  /* Fonts */
  --font-display: 'Fraunces Variable', Georgia, serif;
  --font-body: 'Inter Variable', 'Helvetica Neue', sans-serif;
  --default-font-family: var(--font-body);

  /* Breakpoint token (for documentation — Tailwind has its own) */
  --breakpoint-device-frame: 641px;
}

/* Global resets scoped to the app */
html {
  background: var(--color-ink);
  color: var(--color-text);
  color-scheme: dark;
}
html, body { margin: 0; }
body {
  font-family: var(--font-body);
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Desktop: single scroll context lives inside .app-viewport */
@media (min-width: 641px) {
  html, body { overflow: hidden; height: 100svh; }
}
```

**Example — in a component:**

```svelte
<!-- PlaggCard.svelte -->
<article class="card">
  <div class="dot" style:background-color={hslCss}></div>
  <p class="name">{plagg.navn}</p>
  <p class="kategori">{nb.kategorier[plagg.kategori]}</p>
</article>

<style>
  .card {
    display: grid;
    grid-template-rows: 1fr auto auto;
    gap: 0.5rem;
    padding: 1rem;
  }
  .dot {
    aspect-ratio: 1;
    width: 100%;
    border-radius: 9999px;
    border: 1px solid var(--color-hairline);
  }
  .name {
    font-family: var(--font-body);
    font-size: 14px;
    font-weight: 500;
    margin: 0;
  }
  .kategori {
    font-family: var(--font-body);
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text-dim);
    margin: 0;
  }
</style>
```

Source: [Tailwind CSS v4 theme docs](https://tailwindcss.com/docs/theme), [Svelte docs — testing/styling](https://svelte.dev/docs/svelte/testing), [Svelte+Tailwind v4 discussion #14668](https://github.com/sveltejs/svelte/discussions/14668) (confirms `@apply` works inside Svelte 5 `<style>` blocks in Tailwind v4 via the Vite plugin's post-processing hook — NOT possible in Svelte 4).

**Confidence:** HIGH

### Pattern 2: CSS iPhone 15 Pro device frame (pure CSS, ~150 LoC)

**What:** A nested-viewport wrapper — desktop (≥641px) shows the iPhone silhouette; mobile (≤640px) collapses it to `.app-viewport { width: 100vw; height: 100svh; }`. The inner 393×852 area is the only scroll context.

**iPhone 15 Pro reference dimensions** (HIGH confidence for screen; MEDIUM for Dynamic Island):

| Element | Value | Source |
|---------|-------|--------|
| Logical screen (CSS points) | 393 × 852 | Apple specs + [useyourloaf.com](https://useyourloaf.com/blog/iphone-15-screen-sizes/) |
| Physical resolution | 1179 × 2556 @ 3x | Apple specs |
| Safe area top inset (portrait) | 59 points | useyourloaf.com |
| Safe area bottom inset | 34 points | useyourloaf.com |
| Status bar height | 54 points | useyourloaf.com |
| **Dynamic Island** width | ~126 px (varies: community uses 120–128px) | Community CSS implementations; Apple unpublished |
| **Dynamic Island** height | ~37 px (varies: 32–38px) | Community CSS implementations |
| **Dynamic Island** corner radius | ~19 px (half of height, pill shape) | Derived from pill geometry |
| **Dynamic Island** top offset from screen | ~11 px | Visual reference; Apple unpublished |
| Device outer corner radius | ~55 px | Titanium frame reference |
| Inner screen corner radius | ~47 px | Derived: outer minus bezel width |
| Bezel width | ~8 px on all 4 sides | "Thin uniform bezels" of iPhone 15 Pro |

**Dimensions for CSS — recommended constants (plan should pin these and never float):**

```css
/* In component <style> or app.css */
:root {
  --frame-screen-w: 393px;
  --frame-screen-h: 852px;
  --frame-bezel: 8px;
  --frame-outer-radius: 55px;
  --frame-inner-radius: 47px;
  --frame-island-w: 126px;
  --frame-island-h: 37px;
  --frame-island-top: 11px;
  --frame-statusbar-h: 54px;
  --frame-safe-bottom: 34px;
}
```

**Frame structure:**

```svelte
<!-- DeviceFrame.svelte -->
<div class="frame" aria-hidden="false">
  <div class="bezel">
    <div class="screen">
      <div class="dynamic-island" aria-hidden="true"></div>
      <div class="status-bar">
        <StatusBar />
      </div>
      <div class="app-viewport">
        {@render children()}
      </div>
    </div>
  </div>
</div>

<style>
  .frame {
    /* Desktop only — hide on mobile via media query */
    display: none;
  }
  @media (min-width: 641px) {
    .frame {
      display: grid;
      place-items: center;
      width: 100vw;
      height: 100svh;
      background: var(--color-ink);
      overflow: hidden;
    }
  }
  .bezel {
    width: calc(var(--frame-screen-w) + 2 * var(--frame-bezel));
    height: calc(var(--frame-screen-h) + 2 * var(--frame-bezel));
    border-radius: var(--frame-outer-radius);
    background: linear-gradient(135deg, #2a2a2e 0%, #1a1a1d 50%, #2a2a2e 100%);
    padding: var(--frame-bezel);
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.04),
      0 40px 80px -20px rgba(0, 0, 0, 0.8),
      0 20px 40px -10px rgba(0, 0, 0, 0.6);
  }
  .screen {
    position: relative;
    width: var(--frame-screen-w);
    height: var(--frame-screen-h);
    border-radius: var(--frame-inner-radius);
    background: var(--color-ink);
    overflow: hidden;
    /* Establish sizing context so children use % and svh safely */
  }
  .dynamic-island {
    position: absolute;
    top: var(--frame-island-top);
    left: 50%;
    transform: translateX(-50%);
    width: var(--frame-island-w);
    height: var(--frame-island-h);
    border-radius: calc(var(--frame-island-h) / 2);
    background: #000;
    z-index: 3;
  }
  .status-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: var(--frame-statusbar-h);
    padding: 0 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    z-index: 2;
    pointer-events: none;
  }
  .app-viewport {
    position: absolute;
    top: var(--frame-statusbar-h);
    left: 0;
    right: 0;
    bottom: 0;
    overflow-y: auto;
    overflow-x: hidden;
    /* Single scroll context — children use % / rem / svh */
  }

  /* Mobile fallback — device-frame collapses */
  @media (max-width: 640px) {
    .screen {
      width: 100vw;
      height: 100svh;
      border-radius: 0;
    }
    .bezel {
      width: 100vw;
      height: 100svh;
      border-radius: 0;
      padding: 0;
      box-shadow: none;
    }
    .dynamic-island, .status-bar { display: none; }
    .app-viewport {
      top: 0;
      /* Real iOS Safari: respect safe area insets */
      padding-top: env(safe-area-inset-top);
      padding-bottom: env(safe-area-inset-bottom);
    }
  }
</style>
```

**Source:** [Apple iPhone 15 Pro specs](https://support.apple.com/en-us/111829), [useyourloaf.com iPhone 15 screen sizes](https://useyourloaf.com/blog/iphone-15-screen-sizes/), [jhaemin/dynamic-island GitHub](https://github.com/jhaemin/dynamic-island) (community pixel-accurate reference, MEDIUM — source inspection blocked by WebFetch but confirmed as "most accurate web implementation" by title).

**Confidence:** HIGH for 393×852 + safe area insets + 54pt status bar; MEDIUM for Dynamic Island exact pixels (Apple does not publish; community implementations cluster around 120-128×32-38). Planner should pin values above and treat them as one-number-per-CSS-variable (never float).

### Pattern 3: Self-hosted Fraunces + Inter via @fontsource-variable

**What:** Install both variable font packages, import their CSS from `src/app.css`, reference as `Fraunces Variable` and `Inter Variable` in `--font-display` / `--font-body` CSS custom properties.

**Fraunces axes (all HIGH confidence — verified on [Fontsource Fraunces page](https://fontsource.org/fonts/fraunces)):**
- `wght` 100–900 (primary editorial lever — display at 600–800, body at 400)
- `opsz` 9–144 (optical sizing — use `144` for display-size, `24` for body-display, `9` for fine metadata)
- `SOFT` 0–100 (softness — keep at 0 for crisp editorial)
- `WONK` 0–1 (wonky/expressive glyphs — keep at 0 for v1; could be surprise element)
- `ital` 0–1 (italic — deferred per CONTEXT.md)

**Inter axes:**
- `wght` 100–900
- `opsz` 14–32 (newer Inter variable builds include optical size axis)

**Import pattern (recommended — ship entire variable file, tree-shaking is file-level not axis-level):**

```css
/* src/app.css — top */
@import '@fontsource-variable/fraunces';
@import '@fontsource-variable/inter';
```

This registers `@font-face` rules with family names `Fraunces Variable` and `Inter Variable`. Then:

```css
@theme {
  --font-display: 'Fraunces Variable', Georgia, serif;
  --font-body: 'Inter Variable', 'Helvetica Neue', sans-serif;
}
```

**Usage in component CSS (exercising variable axes):**

```css
.display-xxl {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 700;       /* wght axis */
  font-variation-settings: 'opsz' 144;  /* optical size for display */
  letter-spacing: -0.02em;
  line-height: 1.05;
}
.label-metadata {
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
```

**font-display strategy:** Do NOT set `font-display: swap` — FOUT is visible and kills editorial polish. Use `font-display: block` or `optional`. Since variable fonts are self-hosted and small, `block` with a short timeout (default 3s) is acceptable; `optional` is safer if any network delay is possible but may skip the font on slow first-load. **Recommendation: `font-display: block`** — font ships with the bundle, no network, so block is effectively instant.

Unfortunately `@fontsource-variable/*` CSS does not expose a `font-display` override directly; the package uses `swap` by default. To override, the plan should emit one custom `@font-face` override block AFTER the package import, OR import the specific CSS file variant (`@fontsource-variable/fraunces/400.css` etc.) which some packages expose. Alternatively, import the `.woff2` file path directly and write `@font-face` with the desired `font-display`.

**Simplest override pattern (recommended):**

```css
@import '@fontsource-variable/fraunces';
@import '@fontsource-variable/inter';

/* Override font-display from swap → block */
@font-face {
  font-family: 'Fraunces Variable';
  font-display: block;
}
@font-face {
  font-family: 'Inter Variable';
  font-display: block;
}
```

Note: CSS spec treats duplicate `@font-face` with same family/weight as a separate definition; verify in browser DevTools that block is winning. If not, fall back to writing explicit `@font-face` from `.woff2` URLs shipped by the package (examine `node_modules/@fontsource-variable/fraunces/` to find the right file).

**Source:** [Fontsource Fraunces page](https://fontsource.org/fonts/fraunces), [@fontsource-variable/inter npm](https://www.npmjs.com/package/@fontsource-variable/inter), [Fontsource variable fonts docs](https://fontsource.org/docs/getting-started/variable).

**Confidence:** HIGH for axes and package structure; MEDIUM for `font-display` override (depends on package internals — verify during implementation).

### Pattern 4: Custom HSL 2D color picker (pointer events + touch-action + hex input)

**What:** A fully custom color picker — no native `<input type="color">`, no library. Three coordinated controls + feedback:
1. **2D plane:** `hue × lightness` (X = hue 0–360°, Y = lightness 100% → 0%). Tapping/dragging sets both hue and lightness. Background is a stack of two linear gradients (horizontal hue rainbow + vertical white/transparent/black).
2. **Saturation slider:** horizontal range, 0% → 100%. Background: `hsl(currentHue, 0%, currentL) → hsl(currentHue, 100%, currentL)`.
3. **Hex input:** text input validating `^#[0-9a-fA-F]{6}$`; on valid change, converts via culori to HSL and updates the picker state.
4. **Live swatch:** circle at the exact size used in PlaggCard (~120px in the grid) showing the current selection. Pitfall 10 — swatch at real display size prevents L-too-low drift.

**Pointer interaction (key to reliable touch):**

```svelte
<script lang="ts">
  import { parse, converter } from 'culori/fn';
  import type { HSL } from '$lib/domain/color/types';

  let { value = $bindable<HSL>() }: { value: HSL } = $props();

  let planeEl: HTMLDivElement;
  let dragging = $state(false);

  const toHsl = converter('hsl');

  function handlePointer(e: PointerEvent) {
    if (!planeEl) return;
    const rect = planeEl.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    value = {
      h: (x / rect.width) * 360,
      s: value.s,              // saturation unchanged by 2D plane
      l: 100 - (y / rect.height) * 100,
    };
  }

  function onPointerDown(e: PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    handlePointer(e);
  }
  function onPointerMove(e: PointerEvent) {
    if (dragging) handlePointer(e);
  }
  function onPointerUp(e: PointerEvent) {
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    dragging = false;
  }
</script>

<div class="picker">
  <div
    class="plane"
    bind:this={planeEl}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    role="slider"
    aria-label="Fargetone og lyshet"
    aria-valuemin={0}
    aria-valuemax={360}
    aria-valuenow={Math.round(value.h)}
    tabindex="0"
  >
    <div class="cursor" style="left: {(value.h / 360) * 100}%; top: {(100 - value.l)}%;"></div>
  </div>

  <label class="sat-label">
    <span>{nb.picker.saturation}</span>
    <input
      type="range"
      min="0" max="100" step="1"
      bind:value={value.s}
      class="sat-slider"
      style="--track: linear-gradient(to right, hsl({value.h} 0% {value.l}%), hsl({value.h} 100% {value.l}%));"
    />
  </label>

  <div class="swatch-row">
    <div class="swatch" style="background: hsl({value.h} {value.s}% {value.l}%);"></div>
    <input
      type="text"
      class="hex"
      value={hslToHex(value)}
      oninput={onHexInput}
      pattern="#[0-9a-fA-F]{'{6}'}"
      inputmode="text"
      autocapitalize="none"
      autocomplete="off"
      spellcheck="false"
    />
  </div>
</div>

<style>
  .plane {
    position: relative;
    aspect-ratio: 1.4;        /* planner tunes; ~1.4:1 is a pragmatic editorial ratio */
    background:
      linear-gradient(to bottom, transparent, black),
      linear-gradient(to bottom, white, transparent 50%, transparent),
      linear-gradient(to right,
        hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%),
        hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%));
    border-radius: 8px;
    border: 1px solid var(--color-hairline);
    touch-action: none;       /* CRITICAL — Pitfall 18, prevents scroll capture */
    cursor: crosshair;
  }
  .cursor {
    position: absolute;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid white;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5);
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .sat-slider {
    width: 100%;
    height: 28px;
    -webkit-appearance: none;
    background: var(--track);
    border-radius: 14px;
    touch-action: none;
    outline: none;
  }
  .sat-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--color-bone);
    border: 2px solid white;
    cursor: pointer;
  }
  /* Similar ::-moz-range-thumb */
</style>
```

**Key decisions locked by this pattern:**
- **Pointer events + `setPointerCapture`** — unifies mouse + touch + stylus with a single API; pointer capture ensures drag continues even if cursor leaves plane
- **`touch-action: none`** on both plane and slider — defeats iOS scroll-on-vertical-swipe that would otherwise steal drag gestures (Pitfall 18)
- **Hex field is secondary input, not primary** — GARD-02 spec; most users interact via plane + slider
- **culori `parse` + `converter('hsl')`** for hex↔HSL conversion — already in dependency tree, zero additional cost
- **`role="slider"` + `aria-valuenow`** on plane — minimum accessibility; not full 2D a11y (which is hard), but readable
- **Keyboard navigation** (Claude's Discretion): plan should add arrow-key handling on focused plane (Up/Down = L, Left/Right = H, step 1% or 5%)

**Tap-target note:** The UI-07 `≥44×44px` target is deferred to Phase 4, but the cursor indicator (16px visible) should already have a hit-area of the full plane; the slider thumb (20px visible) sits on a 28px-tall track which is close enough for now.

**Confidence:** HIGH for pointer-events + touch-action pattern; MEDIUM for layout ratio (1.4:1) — planner's call.

### Pattern 5: `nb.ts` typed dictionary (nested, `as const`)

**What:** One file, flat imports, typed via `as const`. Nested groups for readability; autocomplete works because TS infers the literal shape.

```typescript
// src/lib/i18n/nb.ts
export const nb = {
  app: {
    title: 'Klesmodell',
    tabs: {
      garderobe: 'Garderobe',
      antrekk: 'Antrekk',
    },
  },
  kategorier: {
    overdel: 'OVERDEL',
    underdel: 'UNDERDEL',
    sko: 'SKO',
    ytterplagg: 'YTTERPLAGG',
    tilbehor: 'TILBEHØR',
  },
  filter: {
    alle: 'ALLE',
  },
  garderobe: {
    emptyTitle: 'Ingen plagg ennå',
    emptyHint: 'Legg til ditt første plagg for å komme i gang',
    addPlagg: 'Legg til plagg',
    editPlagg: 'Rediger plagg',
  },
  plaggForm: {
    navn: {
      label: 'Navn',
      placeholder: 'f.eks. Marineblå ullskjorte',
    },
    kategori: {
      label: 'Kategori',
    },
    farge: {
      label: 'Farge',
    },
    save: 'Lagre',
    cancel: 'Avbryt',
    delete: 'Slett plagg',
    deleteConfirmTitle: 'Slett dette plagget?',
    deleteConfirmBody: 'Handlingen kan ikke angres.',
  },
  picker: {
    saturation: 'Metning',
    hex: 'HEX',
  },
  antrekk: {
    placeholder: 'Antrekk kommer i neste fase.',
  },
  feil: {
    generic: 'Noe gikk galt. Prøv igjen.',
    // `lastError` from wardrobeStore already contains norsk copy from data layer
  },
} as const;

export type Nb = typeof nb;
```

**Usage:**

```svelte
<script lang="ts">
  import { nb } from '$lib/i18n/nb';
</script>

<h1>{nb.app.title}</h1>
<button>{nb.garderobe.addPlagg}</button>
<p class="kategori">{nb.kategorier[plagg.kategori]}</p>  <!-- keyed by Kategori union -->
```

**Why nested, not flat:**
- Nested groups mirror component boundaries — easier to grep and refactor
- `nb.kategorier[plagg.kategori]` is type-safe: `Kategori` is `'overdel' | 'underdel' | ...` and the dictionary has exactly those keys. TS catches typos.
- Flat keys (`'garderobe.addPlagg'`) require a string-path lookup helper — unnecessary indirection

**Confidence:** HIGH — this is the STACK.md Decision 9 pattern, repeated here with concrete structure.

### Pattern 6: Single-select category filter with "Alle" default (recommendation, Claude's Discretion)

**What:** Chip row with 6 chips: `ALLE | OVERDEL | UNDERDEL | SKO | YTTERPLAGG | TILBEHØR`. Single-select (clicking one deselects previous). "Alle" is default; clicking the active chip goes back to "Alle".

**Why recommended over multi-select:**
- Editorial aesthetic favors restraint — multi-select badges feel SaaS-enterprise
- v1 wardrobe size (10–30 plagg typical) doesn't need intersection filtering
- Visual: active chip in bone fill (the app's one accent use per screen), inactive as outline in hairline color — this reinforces "bone is the accent" language

**Alternative considered:** Multi-select would be right if the wardrobe grew past 50 plagg or if users needed cross-category views (e.g., "overdel + sko"). For v1, single-select + "Alle" is cleaner.

**State shape:**

```typescript
// In WardrobeView or WardrobeGrid
let selectedKategori = $state<Kategori | 'alle'>('alle');
const visiblePlagg = $derived(
  selectedKategori === 'alle'
    ? wardrobeStore.plagg
    : wardrobeStore.plagg.filter(p => p.kategori === selectedKategori)
);
```

**Confidence:** MEDIUM (aesthetic judgment — planner can override if taste differs; single-select is the lower-risk default)

### Pattern 7: Edit/delete via modal form (recommendation, Claude's Discretion)

**What:** Tapping a PlaggCard opens PlaggForm in edit mode as a centered modal (or bottom sheet — see below). Delete button lives inside the form as a tertiary action (`slett plagg`, low-weight type, in `--color-text-quiet`). Confirmation: a single modal dialog with norsk copy, no toast-undo (deferred to v2).

**Why modal (centered overlay) over bottom sheet:**
- At 393×852 inner width, a bottom sheet covers ~60% of visible area anyway — same effective real estate
- Modal is more editorial (think: gallery zoom, not iOS native app)
- Bottom sheet implies swipe-down-to-dismiss iOS idiom which is Phase 4 polish territory
- Modal works identically on mobile and desktop frame — less responsive variance

**Alternative:** Bottom sheet with rubber-band drag-to-dismiss is more native-feeling but adds animation + gesture complexity. Planner can pick bottom sheet if they want to invest; modal is the lower-cost default.

**Structure:**

```svelte
<!-- PlaggForm.svelte — modal shell -->
<dialog class="modal" open={isOpen} onclose={handleClose}>
  <form method="dialog" onsubmit|preventDefault={handleSubmit}>
    <header class="modal-header">
      <h2 class="modal-title">
        {mode === 'edit' ? nb.garderobe.editPlagg : nb.garderobe.addPlagg}
      </h2>
      <button type="button" class="close" onclick={handleClose}>×</button>
    </header>

    <label class="field">
      <span class="field-label">{nb.plaggForm.navn.label}</span>
      <input type="text" bind:value={formState.navn} required />
    </label>

    <fieldset class="field">
      <legend class="field-label">{nb.plaggForm.kategori.label}</legend>
      <div class="kategori-chips">
        {#each (Object.keys(nb.kategorier) as Kategori[]) as k}
          <label class="chip" class:active={formState.kategori === k}>
            <input type="radio" bind:group={formState.kategori} value={k} />
            {nb.kategorier[k]}
          </label>
        {/each}
      </div>
    </fieldset>

    <section class="field">
      <span class="field-label">{nb.plaggForm.farge.label}</span>
      <ColorPicker bind:value={formState.hsl} />
    </section>

    <footer class="modal-footer">
      {#if mode === 'edit'}
        <button type="button" class="btn-delete" onclick={handleDelete}>
          {nb.plaggForm.delete}
        </button>
      {/if}
      <button type="button" class="btn-ghost" onclick={handleClose}>
        {nb.plaggForm.cancel}
      </button>
      <button type="submit" class="btn-primary">
        {nb.plaggForm.save}
      </button>
    </footer>
  </form>
</dialog>
```

**Use native `<dialog>`**: browser gives keyboard focus-trap, ESC-to-close, and backdrop for free. Pitfall 12 warning: `<dialog>` uses `position: fixed` relative to viewport, NOT the device-frame. For device-frame compatibility, render the modal as an absolutely-positioned overlay inside `.app-viewport` instead (fixed positioning inside transformed containers is broken). **Recommendation: use a plain `<div role="dialog">` absolutely positioned inside `.app-viewport`**, not native `<dialog>`, to avoid frame-escape.

**Confidence:** MEDIUM — multiple valid patterns, modal is the lowest-risk default

### Pattern 8: Svelte 5 rune component composition

**What:** New-style component with `$props()`, `$bindable()`, snippets via `{@render children()}`.

```svelte
<!-- Button.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'primary' | 'ghost' | 'danger';
    type?: 'button' | 'submit';
    onclick?: (e: MouseEvent) => void;
    disabled?: boolean;
    children: Snippet;
  }

  let {
    variant = 'primary',
    type = 'button',
    onclick,
    disabled = false,
    children,
  }: Props = $props();
</script>

<button {type} {onclick} {disabled} class="btn btn-{variant}">
  {@render children()}
</button>

<style>
  .btn {
    font-family: var(--font-body);
    font-size: 14px;
    font-weight: 500;
    padding: 10px 18px;
    border-radius: 4px;         /* editorial: small radius, NOT rounded-lg */
    border: none;
    cursor: pointer;
    letter-spacing: 0.02em;
  }
  .btn-primary {
    background: var(--color-bone);
    color: var(--color-ink);
  }
  .btn-primary:hover {
    opacity: 0.9;
  }
  .btn-ghost {
    background: transparent;
    color: var(--color-text-dim);
    border: 1px solid var(--color-hairline);
  }
  .btn-danger {
    background: transparent;
    color: var(--color-text-quiet);
    border: none;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  @media (hover: hover) {
    .btn:hover { /* hover only where it applies */ }
  }
</style>
```

**Bindable pattern — ColorPicker:**

```svelte
<!-- ColorPicker.svelte — two-way data binding for value -->
<script lang="ts">
  import type { HSL } from '$lib/domain/color/types';

  let { value = $bindable<HSL>({ h: 0, s: 0, l: 50 }) }: { value?: HSL } = $props();
  // Mutations to value (value = newHsl or value.h = 120) flow back to parent
</script>
```

**Parent consumes:**

```svelte
<ColorPicker bind:value={formState.hsl} />
```

**Source:** [Svelte $props docs](https://svelte.dev/docs/svelte/$props), [Svelte $bindable docs](https://svelte.dev/docs/svelte/$bindable), [Svelte v5 migration guide](https://svelte.dev/docs/svelte/v5-migration-guide).

**Confidence:** HIGH

### Anti-Patterns to Avoid

- **Tailwind-only styling for typography or decorative detail** → Pitfall 19, generic pastiche
- **`vh` units anywhere inside the device frame** → Pitfall 12 double-scroll, content clips
- **`<input type="color">`** → explicitly forbidden by GARD-02, also inconsistent chrome
- **Native `<dialog>` inside transformed device-frame** → fixed-position escape bug (Pitfall 12)
- **Name-derived plagg IDs** → already guarded in Phase 1 (UUIDs)
- **Generating SVG per selection** → not applicable here (no SVG in Phase 3; wheel is Phase 4)
- **Separate JS file for strings** as key-value lookups → nb.ts with `as const` keeps types; stringly-typed lookup loses type-safety
- **Google Fonts CDN** → FOUT + privacy; self-host via fontsource
- **Multi-family serif (e.g., Playfair + Fraunces)** → editorial uses strict hierarchy; one serif, one sans
- **Shadow-heavy cards** → Pitfall 16/19, generic SaaS look; hairlines only
- **`rounded-lg` / `rounded-2xl` everywhere** → same trap; editorial uses small radii (2-8px) or none

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Font loading | Custom `@font-face` + CDN URLs | `@fontsource-variable/*` | Packaged woff2 + CSS; tree-shaken variable axis file; offline dev |
| Hex ↔ HSL conversion | Hand-rolled parser | `culori`'s `parse()` + `converter('hsl')` | Already in deps (Phase 1); handles edge cases (phantom hue on near-black, see Pitfall 4) |
| Norwegian sort | `Array.sort()` default | `Intl.Collator('nb-NO')` | Pitfall 14 — æ/ø/å sort correctly only with locale |
| Modal focus-trap | Custom key handlers | Either `<dialog>` (if not in transformed container) or just `tabindex` on overlay + ESC listener | Native `<dialog>` gives focus trap + ESC free, but breaks inside device frame. Fallback: 10-line custom trap is OK |
| UUID generation | `Math.random()` strings | `crypto.randomUUID()` (already used in wardrobeStore) | Already established in Phase 2 |
| Debounce on store save | `setTimeout` chains | Already in `wardrobeStore` (DEBOUNCE_MS = 300) | Phase 2 shipped |
| Touch/mouse unification | Separate mousedown/touchstart handlers | Pointer events (`onpointerdown` / `setPointerCapture`) | One API, works on stylus + pen + mouse + touch; modern browser baseline |

**Key insight:** Phase 3 builds on a complete foundation. Every persistence/state/color-math problem has a solution already in `$lib`. The work is 100% UI shell, components, and layout.

## Common Pitfalls

### Pitfall 1: Viewport units inside device frame (Pitfall 12 from PITFALLS.md)

**What goes wrong:** `100vh` inside the framed `.screen` references the browser window, not the 852px frame. Content overflows, double scrollbars appear.

**Prevention:**
- Body-level: `@media (min-width: 641px) { html, body { overflow: hidden; height: 100svh; } }`
- Inside frame: `.app-viewport { height: 100%; overflow-y: auto; }` — this is the ONLY scroll context
- Feature components: use `%`, `rem`, `px` — never `vh` / `svh` / `dvh` inside frame
- On mobile (≤640px), `.app-viewport` becomes `width: 100vw; height: 100svh` (use `svh` not `vh` — Pitfall 13)

**Warning signs:** Two scrollbars, modal escapes frame, content cut at top/bottom.

### Pitfall 2: Fraunces at body size looks cluttered

**What goes wrong:** Fraunces is an opsz font; using it at 14px with opsz 144 looks crunched. Using it at 32px with opsz 24 looks anemic.

**Prevention:**
- 32px display → `font-variation-settings: 'opsz' 144`
- 24–28px subhead → `'opsz' 96`
- 18–20px large body → `'opsz' 24`
- Smaller than 18px → never Fraunces; use Inter

### Pitfall 3: Device-frame `box-shadow` too strong kills editorial

**What goes wrong:** Heavy drop shadow = Material/SaaS visual. Editorial shadows are subtle lift + slight ambient light.

**Prevention:** Stack two low-opacity shadows at different blur radii; no single aggressive shadow. Example in Pattern 2 uses `0 40px 80px -20px rgba(0,0,0,0.8), 0 20px 40px -10px rgba(0,0,0,0.6)` — two layers, both offset down, soft blur. Planner may tune further; avoid `box-shadow: 0 4px 32px rgba(0,0,0,0.5)` single-shot.

### Pitfall 4: HSL picker swatch at wrong display size

**What goes wrong:** Pitfall 10 from PITFALLS.md — picker shows a large swatch, user commits, then sees a tiny 16px dot in the grid and the color looks completely different.

**Prevention:** Picker's live swatch renders at the exact PlaggCard dot size (planner picks grid dot size; recommend 64-80px). Optionally show both (picker size + card size) side by side.

### Pitfall 5: Tailwind `@apply` in Svelte `<style>` breaking with `@reference`

**What goes wrong:** Svelte component `<style>` tries to use `@apply text-bone` but the utility isn't recognized — Tailwind v4's `@apply` requires `@reference` or the theme to be available in scope.

**Prevention:** Tailwind v4 + Svelte 5 + @tailwindcss/vite plugin works without `@reference` in component styles because the plugin post-processes each block (confirmed by Svelte GitHub discussion #14668). However, if issues arise, add `@reference './app.css';` at the top of component `<style>` blocks OR prefer writing raw CSS using `var(--color-bone)` directly — the bespoke path is more aligned with editorial discipline anyway.

**Recommendation:** Don't rely on `@apply` in component styles. Use `var(--color-*)` and `var(--font-*)` directly. Reserve Tailwind utilities for layout in the `class=` attribute. This also sidesteps Pitfall 5 entirely.

### Pitfall 6: Norwegian string length breaks fixed-width chrome

**What goes wrong:** Pitfall 14 — "YTTERPLAGG" (10) > "COATS" (5); button labels truncate.

**Prevention:**
- Chip row wraps on narrow widths — no `overflow: hidden` + ellipsis on chips
- Tab labels use fixed min-width; test with longest Norwegian string ("YTTERPLAGG", "TILBEHØR")
- Modal form fields have full inner-frame width

### Pitfall 7: Color picker swallows vertical scroll on mobile

**What goes wrong:** User drags in 2D plane vertically, but page scrolls instead (touch-action default).

**Prevention:** `touch-action: none` on plane + slider — confirmed in Pattern 4. Verify on real iOS Safari.

### Pitfall 8: Editorial typography without font preload → FOUT jump

**What goes wrong:** Page renders in fallback Georgia/Helvetica, then Fraunces/Inter arrive 200ms later, text jumps, device-frame scales awkwardly.

**Prevention:**
- `font-display: block` (see Pattern 3 override)
- Since fonts are self-hosted (shipped with bundle), network delay is near-zero — block works
- Test first-paint with Chrome DevTools "Disable cache" + "Slow 4G" throttle

### Pitfall 9: Rune-component tests fail because file isn't `.svelte.test.ts`

**What goes wrong:** Tests using `$state`/`$derived` in test body require the `.svelte.ts`/`.svelte.test.ts` filename suffix so the Svelte plugin processes them.

**Prevention:** All rune-using tests MUST be `*.svelte.test.ts` — Phase 2 Plan 02-02 already established this pattern (see `wardrobeStore.svelte.test.ts`). Planner enforces naming.

### Pitfall 10: Component test dependency on `jsdom` environment

**What goes wrong:** Default Vitest env is `node` (see `vite.config.ts`); component tests that touch DOM crash.

**Prevention:** Add `// @vitest-environment jsdom` directive at the top of component test files — Phase 2 pattern. `jsdom` is already installed (^29.0.2) from Plan 02-02.

## Code Examples

### Example 1: App.svelte — new shell

```svelte
<script lang="ts">
  import DeviceFrame from '$lib/ui/DeviceFrame.svelte';
  import Header from '$lib/ui/Header.svelte';
  import WardrobeView from '$lib/ui/wardrobe/WardrobeView.svelte';
  import { nb } from '$lib/i18n/nb';

  type Tab = 'garderobe' | 'antrekk';
  let activeTab = $state<Tab>('garderobe');
</script>

<DeviceFrame>
  <Header bind:active={activeTab} />

  {#if activeTab === 'garderobe'}
    <WardrobeView />
  {:else}
    <div class="antrekk-placeholder">
      <p>{nb.antrekk.placeholder}</p>
    </div>
  {/if}
</DeviceFrame>

<style>
  .antrekk-placeholder {
    display: grid;
    place-items: center;
    min-height: 60%;
    font-family: var(--font-display);
    font-size: 18px;
    color: var(--color-text-quiet);
    font-style: italic;
  }
</style>
```

### Example 2: StatusBar.svelte — realistic 9:41 bar

```svelte
<script lang="ts">
  // No props — time is frozen to 9:41 per CONTEXT.md
</script>

<div class="status-bar">
  <span class="time">9:41</span>
  <div class="right">
    <span class="signal" aria-hidden="true">
      <!-- 4 bars SVG -->
      <svg width="18" height="11" viewBox="0 0 18 11"><rect y="7" width="3" height="4" fill="currentColor"/><rect x="5" y="5" width="3" height="6" fill="currentColor"/><rect x="10" y="2" width="3" height="9" fill="currentColor"/><rect x="15" width="3" height="11" fill="currentColor"/></svg>
    </span>
    <span class="wifi" aria-hidden="true">
      <svg width="16" height="11" viewBox="0 0 16 11"><!-- wifi arcs --></svg>
    </span>
    <span class="battery" aria-hidden="true">
      <svg width="27" height="13" viewBox="0 0 27 13">
        <rect x="0.5" y="0.5" width="23" height="12" rx="3" stroke="currentColor" fill="none"/>
        <rect x="2" y="2" width="20" height="9" rx="1.5" fill="currentColor"/>
        <rect x="24" y="4" width="2" height="5" rx="1" fill="currentColor"/>
      </svg>
    </span>
  </div>
</div>

<style>
  .status-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 28px;
    height: 100%;
    color: var(--color-text);
    font-family: var(--font-body);
    font-size: 15px;
    font-weight: 600;
  }
  .time {
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.01em;
  }
  .right {
    display: flex;
    align-items: center;
    gap: 6px;
  }
</style>
```

### Example 3: WardrobeView with filter + grid + empty state

```svelte
<script lang="ts">
  import { wardrobeStore } from '$lib/state';
  import type { Kategori } from '$lib/domain/outfit';
  import { nb } from '$lib/i18n/nb';
  import CategoryFilter from './CategoryFilter.svelte';
  import WardrobeGrid from './WardrobeGrid.svelte';
  import EmptyState from './EmptyState.svelte';
  import PlaggForm from './PlaggForm.svelte';

  let selectedKategori = $state<Kategori | 'alle'>('alle');
  let formMode = $state<'closed' | 'add' | { edit: string }>('closed');

  const visiblePlagg = $derived(
    selectedKategori === 'alle'
      ? wardrobeStore.plagg
      : wardrobeStore.plagg.filter(p => p.kategori === selectedKategori)
  );

  const isEmpty = $derived(wardrobeStore.plagg.length === 0);
</script>

<section class="wardrobe-view">
  {#if isEmpty}
    <EmptyState onAdd={() => formMode = 'add'} />
  {:else}
    <div class="toolbar">
      <CategoryFilter bind:selected={selectedKategori} />
      <button class="btn-add" onclick={() => formMode = 'add'}>
        {nb.garderobe.addPlagg}
      </button>
    </div>
    <WardrobeGrid
      plagg={visiblePlagg}
      onEdit={(id) => formMode = { edit: id }}
    />
  {/if}

  {#if formMode !== 'closed'}
    <PlaggForm
      mode={formMode === 'add' ? 'add' : 'edit'}
      plaggId={typeof formMode === 'object' ? formMode.edit : undefined}
      onClose={() => formMode = 'closed'}
    />
  {/if}
</section>

<style>
  .wardrobe-view {
    padding: 16px;
  }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 16px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--color-hairline);
  }
</style>
```

### Example 4: Component test with mount + flushSync (no testing-library)

```typescript
// src/lib/ui/wardrobe/PlaggCard.svelte.test.ts
// @vitest-environment jsdom

import { describe, it, expect, afterEach } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import PlaggCard from './PlaggCard.svelte';
import type { Plagg } from '$lib/domain/outfit';

const samplePlagg: Plagg = {
  id: 'test-1',
  navn: 'Marineblå ullskjorte',
  kategori: 'overdel',
  hsl: { h: 220, s: 60, l: 25 },
  createdAt: 1700000000,
};

describe('PlaggCard', () => {
  let component: ReturnType<typeof mount>;

  afterEach(() => {
    if (component) unmount(component);
    document.body.innerHTML = '';
  });

  it('renders plagg name, category label in uppercase, and color dot', () => {
    component = mount(PlaggCard, {
      target: document.body,
      props: { plagg: samplePlagg, onEdit: () => {} },
    });
    expect(document.body.textContent).toContain('Marineblå ullskjorte');
    expect(document.body.textContent).toContain('OVERDEL');
    const dot = document.querySelector('.dot') as HTMLElement;
    expect(dot.style.backgroundColor).toMatch(/hsl/);
  });

  it('fires onEdit when clicked', () => {
    let editedId: string | null = null;
    component = mount(PlaggCard, {
      target: document.body,
      props: { plagg: samplePlagg, onEdit: (id: string) => { editedId = id; } },
    });
    (document.querySelector('article') as HTMLElement).click();
    flushSync();
    expect(editedId).toBe('test-1');
  });
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `<input type="color">` | Custom HSL 2D picker | Always (spec) | Better control, editorial consistency |
| Google Fonts CDN | `@fontsource-variable/*` self-host | 2023+ | FOUT gone, privacy, offline dev |
| `mousedown` + `touchstart` | Pointer events + `setPointerCapture` | 2020+ baseline | Single API, capture drag outside element |
| CSS-in-JS (styled-components) | Svelte scoped `<style>` + Tailwind `@theme` | Svelte 5 + Tailwind v4 (2024-25) | Zero runtime cost, editorial-friendly |
| Svelte stores (writable) | Svelte 5 runes (`$state`, `$bindable`) | Svelte 5 (2024) | Cleaner, already in use in Phase 2 |
| Svelte 4 slots | Svelte 5 snippets (`children`, `{@render}`) | Svelte 5 (2024) | More flexible, type-safe |
| @testing-library/svelte | `mount()` + `flushSync()` + jsdom | Svelte 5 native pattern | One less dep; Phase 2 already proves pattern |
| `100vh` on iOS | `100svh` | iOS 15.4+ (2022) | No layout jump; always-visible height |

**Deprecated/outdated:**
- Svelte 4 reactive `$:` statements → runes
- slots (`<slot />`) → snippets
- `bind:` without `$bindable()` in runes mode
- Tailwind v3 `tailwind.config.js` → v4 `@theme` in CSS

## Open Questions

1. **Dynamic Island exact pixel dimensions — MEDIUM confidence**
   - What we know: ~126×37px, ~19px corner radius (half height for pill), ~11px from top. iPhone 15 Pro screen is 393×852 logical.
   - What's unclear: Apple does not publish exact Dynamic Island hardware dimensions in HIG. Community implementations vary (120-128×32-38).
   - Recommendation: Pin values in Pattern 2 as CSS custom properties. If a reviewer says "doesn't look right", tune by 2-4px. Visual reference: cross-check against Apple's marketing photos at same scale.

2. **Wave structure — one refinement recommended**
   - Additional context suggests 4 waves (0: foundation; 1: display; 2: mutation; 3: polish + tests).
   - Refinement: Put `nb.ts` dictionary in Wave 0 alongside tokens/fonts/frame (already in the suggested structure — just confirming). No component shipped in Wave 0 should hardcode a Norwegian string; all must reference `nb.*`. This catches missing-dictionary-entry bugs early.
   - Recommendation: Keep the suggested 4-wave structure. Wave 0 is substantial (tokens + fonts + DeviceFrame + StatusBar + AppViewport + Header + nb.ts + primitives/Button/Chip/Hairline + empty App.svelte shell) — may justify 4-5 tasks on its own.

3. **Antrekk tab during Phase 3** (additional_context Question 13)
   - Options: (a) hide tab, (b) disable tab, (c) show tab with placeholder text
   - Recommendation: **show tab with placeholder text** — "Antrekk kommer i neste fase." in Fraunces italic, centered. Reasons: UI-06 requires both tabs; hiding breaks contract; disabled tab feels broken; placeholder preserves navigation shape and is truthful. `nb.antrekk.placeholder` is already in the Pattern 5 dictionary.

4. **Keyboard accessibility of 2D picker — Claude's Discretion**
   - Recommendation: Arrow keys with 1% step, Shift+Arrow with 10% step, Up/Down = L, Left/Right = H. Home = H=0, End = H=360. Not WCAG-perfect 2D input (hard problem) but covers keyboard users.

5. **Grid column count at 393px inner width**
   - At 393px - 32px padding = 361px content. With 12px gap:
     - 2 cols: (361 - 12) / 2 = 174px cards — comfortable, shows hero dot well
     - 3 cols: (361 - 24) / 3 = 112px cards — dense but still readable
   - Recommendation: **2 columns** at the fixed inner width (mobile and inside frame). On real mobile wider than 393 (rare — most iPhones hit 390+), stay 2 cols. This also aligns with editorial restraint (less is more).

6. **Delete confirmation copy**
   - Recommendation copy locked in `nb.plaggForm.deleteConfirmTitle` + `deleteConfirmBody`. Bone "Slett" button + ghost "Avbryt" button. No toast-undo — v2 feature per user CONTEXT.md deferred list.

## Validation Architecture

*(This project uses nyquist_validation per `.planning/config.json` — no config file exists; default is off. Confirm with planner. If enabled, expand this section; otherwise skip.)*

**Existing test infrastructure (from Phases 1-2):**
- Framework: Vitest 4.1.0 + jsdom 29.0.2
- Config: `vite.config.ts` (test.environment = 'node' default; component files override via `// @vitest-environment jsdom` directive)
- Rune-aware tests: `*.svelte.test.ts` filename pattern (Svelte plugin processes these)
- Quick run: `npx vitest run <path>`
- Full suite: `npm test -- --run` (currently 174/174 green)

**New test surfaces for Phase 3:**
- Component tests for PlaggCard (renders name+kategori+dot), CategoryFilter (single-select behavior), ColorPicker (pointer interaction + hex parse), EmptyState (renders onboarding + CTA), PlaggForm (submit → store action)
- Integration tests: WardrobeView filter + grid reaction to store updates
- Gate: all new tests must be colocated (`*.svelte.test.ts`) next to component

**Wave 0 gaps:** None for test infra — Phase 2 already installed jsdom. Optional: add `@testing-library/svelte` if planner wants friendlier assertions (not required).

## Sources

### Primary (HIGH confidence)

- [Svelte 5 $props docs](https://svelte.dev/docs/svelte/$props) — rune-based props pattern
- [Svelte 5 $bindable docs](https://svelte.dev/docs/svelte/$bindable) — two-way binding in runes mode
- [Svelte v5 migration guide](https://svelte.dev/docs/svelte/v5-migration-guide) — slots → snippets, state changes
- [Svelte testing docs](https://svelte.dev/docs/svelte/testing) — mount + flushSync + jsdom pattern
- [Tailwind CSS v4 theme docs](https://tailwindcss.com/docs/theme) — `@theme` block and CSS variables
- [Tailwind v4 font-family docs](https://tailwindcss.com/docs/font-family) — `--font-*` namespace
- [Apple iPhone 15 Pro tech specs](https://support.apple.com/en-us/111829) — physical/screen dimensions
- [useyourloaf.com — iPhone 15 screen sizes](https://useyourloaf.com/blog/iphone-15-screen-sizes/) — logical points 393×852, safe area insets, status bar height
- [Fontsource Fraunces page](https://fontsource.org/fonts/fraunces) — variable axes (wght, opsz, SOFT, WONK, ital)
- [Fontsource variable fonts getting started](https://fontsource.org/docs/getting-started/variable) — import pattern
- [Svelte + Tailwind v4 discussion #14668](https://github.com/sveltejs/svelte/discussions/14668) — confirms `@apply` works inside Svelte 5 `<style>` via Vite plugin post-processing

### Secondary (MEDIUM confidence)

- [jhaemin/dynamic-island GitHub](https://github.com/jhaemin/dynamic-island) — claimed "most accurate web implementation" (source not inspected; reputation-based)
- [uiuxtrend.com Dynamic Island design guide](https://uiuxtrend.com/how-to-design-for-apple-ios-dynamic-island/) — design reference (WebFetch blocked, not inspected)
- [Testing Library for Svelte](https://testing-library.com/docs/svelte-testing-library/) — optional component test ergonomics

### Tertiary (LOW confidence)

- Exact Dynamic Island pixel dimensions (126×37, 11px top) — community consensus; not published by Apple; planner should validate visually against reference photos during implementation

## Metadata

**Confidence breakdown:**
- Standard stack (Svelte 5 + Tailwind v4 + fontsource-variable): HIGH — already installed or verified by official docs
- Architecture patterns (tokens + scoped CSS + device frame): HIGH — pattern is proven; iPhone dimensions documented to screen level
- Dynamic Island dimensions: MEDIUM — community convergence, Apple undocumented
- Pitfalls (dark theme, iPhone frame, Norwegian, picker): HIGH — consolidated from existing PITFALLS.md + implementation research
- Editorial aesthetic execution: MEDIUM — depends on discipline, not library choice (STACK.md Decision 3 flag)

**Research date:** 2026-04-14
**Valid until:** 2026-05-14 (30 days — stack is stable; only Dynamic Island cosmetic tuning is expected to be iterated)

---

*Phase 3 research complete. Planner can proceed to create PLAN.md files against the 4-wave structure (foundation / display / mutation / polish). All user-locked decisions from CONTEXT.md are preserved in `<user_constraints>` and MUST propagate into plans verbatim. All 13 requirements (GARD-01..07, UI-01..06) have explicit research support in the `<phase_requirements>` table.*
