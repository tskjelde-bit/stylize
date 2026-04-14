# Phase 4: Antrekk, Fargehjul & Polish - Research

**Researched:** 2026-04-14
**Domain:** Svelte 5 runes + SVG/canvas color-wheel rendering + editorial outfit-card list + mobile tap-target polish
**Confidence:** HIGH (stack + patterns anchored in existing Phase 1-3 code; HJUL render strategy verified against decisions + MDN/CSS-Tricks sources)

## Summary

Phase 4 is almost entirely a **composition problem**, not a new-capability problem. The color engine (`$lib/domain/color` — `matchPair`, `scoreOutfit`, `normalizeForScoring.effectiveHue`, `HarmonyHit` discriminated union) and generator (`$lib/domain/outfit` — `generateOutfits()` returns pre-scored, pre-sorted `Outfit[]` with `pairHits[3]` in fixed `[top-bot, top-sho, bot-sho]` order) already deliver every number the UI needs. The reactive feed is in place: `suggestedOutfits.current` (`$lib/state/selectors.svelte.ts`) is a `$derived` that re-runs whenever `wardrobeStore.plagg` mutates. No new domain math is required — only one tiny selector for per-category empty detection (ANTR-07) and display-format helpers (score rounding, rule-label lookup).

The three UI surfaces Phase 4 ships are: (1) **AntrekkView** — a vertical scroll list of ranked `OutfitCard`s containing a Fraunces score headline, a thin 60-30-10 `ProportionBar`, three `PlaggDotRow` entries with inline-dot `HarmonyBreakdown` lines; (2) **ColorWheel** — an `<svg>` with a **once-rendered canvas-bitmap** hue disk drawn at `devicePixelRatio` and embedded via `<image href>`, plus reactive `<circle>` dots at (hue-angle, saturation-radius) and chord `<line>`s coloured per harmony rule with 200-300 ms transitions; (3) **polish pass** — audit every `<button>` / chip / filter for ≥44×44 px tap-target and confirm every `:hover` lives behind `@media (hover: hover)` (already the project convention — PlaggCard/Button/Chip/Header all comply).

**Primary recommendation:** Keep the domain layer untouched. Add a pure display-helper module (`$lib/ui/antrekk/format.ts`) for rounding + rule-label lookup, render `AntrekkView` with `suggestedOutfits.current` straight from the store, draw the wheel once to an offscreen canvas at DPR and reuse that bitmap for every outfit switch, animate chord/dot position with CSS transitions on SVG attributes (no `requestAnimationFrame` loop), and close with a mechanical tap-target + hover-gate audit against the existing primitive library.

## User Constraints (from CONTEXT.md)

### Locked Decisions

**Fargehjul-stil**
- **Fullfarget conic HSL-hjul (canvas-bitmap).** Klassisk Adobe-Color-stil. Canvas rendret én gang ved devicePixelRatio og brukt som `<image>` inni SVG (per PITFALLS-anbefaling for å unngå Safari banding). Full hue-sirkel.
- **Chord-linjer: farget etter harmoni-regel.** Subtile visuelle signaler:
  - Komplementær → bone (`var(--color-bone)`)
  - Triadisk → off-white
  - Split-komplementær → bone-dim
  - Analog → text-dim
  - Monokrom → text-quiet
  - Nøytral → text-quiet, stiplet
  - Dissonans → stiplet i dim-gray
- **Prikk-plassering: hue-vinkel + saturation som radius.** Standard HSL-mapping — nøytrale nærmest sentrum, mettet på kanten. Lightness reflekteres i prikk-fargen selv (ikke posisjon).
- **Animasjon ved antrekk-bytte:** 200–300ms cubic-bezier. Prikker glir (position interpolate), linjer fader inn/ut. Gir "harmonien flytter seg"-følelse.

**Antrekk-kort layout**
- **Vertikal scroll-liste, ett kort per rad.** Ingen karusell, ingen 2-kol. Hele bredden per kort, stablet i lang liste (10–12 kort).
- **Plagg-visning: tre store fargeprikker horisontalt + mini-label.** Samme prikkstil som i garderoben (mindre størrelse — ~56px diameter). Navn/kategori under hver prikk i Inter body + uppercase-tracking kategori.
- **Total-score: stort Fraunces-tall øverst på kortet.** 72px+ Fraunces heavy (700+), opsz 144. Heltall eller én desimal (f.eks. "87" eller "92.4"). Scoren er helten — editorial magasin-tall.
- **Interaksjon: tap på kort → kort blir aktivt.** Aktivt kort får bone-outline (1px eller 2px) eller subtil bone-bakgrunn. Fargehjulet (plassert over listen i egen seksjon) oppdaterer reaktivt.

**Harmoni-breakdown format**
- **Alltid synlig, kompakt liste** på kortet. Ikke foldet ut/inn. Tre linjer under prikkene (overdel↔underdel, underdel↔sko, overdel↔sko).
- **Bare regel-navn på norsk** — ingen prosa-forklaring. Navnene: Komplementær, Triadisk, Split-komplementær, Analog, Monokrom, Nøytral, Dissonans.
- **Hver breakdown-linje har to små fargeprikker inline** — representerer fargeparet. Format: `● ● Komplementær · 92` i Inter 13px.
- **Par-score: heltall uten enhet.** "92", ikke "92/100" eller "92%". Score er 0–100 implisitt.

**60-30-10 proporsjonal bar**
- **Tynn horisontal bar, 8–12px høy.** Diskret, editorial. Full bredde på kortet.
- **Ingen numeriske prosenter synlig.** Bare fargene viser proporsjonen visuelt. (Fargene er underdel 60% / overdel 30% / sko 10% per kategori-vekt-koeffisienter fra Phase 1.)
- **Plassert øverst, under scoren.** "Spine"-plassering — score først, så bar, så prikker + breakdown. Baren er andre visuelle elementet som forklarer antrekket.
- **Skarpe rektangulære ender.** Ingen border-radius. Editorial magasin-satsfeel.

### Claude's Discretion

- Eksakt score-desimaler (heltall vs. 1 desimal — plan/research velger basert på lesbarhet)
- Fargehjul-størrelse og plassering (sticky på topp vs. under listen)
- Antrekk-kort-padding og spacing-verdier
- Hover-state-detaljer (gated)
- Transition-timing-funksjoner (ease-out, cubic-bezier-verdier)
- Per-kategori missing-melding-wording (ANTR-07) — foreslå norsk tekst per kategori
- Tap-target-audit-strategi (hvilke elementer, hvordan måle)
- Prikk-størrelse på kort og hjul
- Om fargehjulet skal være i et eget "detalj-panel" eller alltid synlig

### Deferred Ideas (OUT OF SCOPE)

- Favoritt/bokmerk på antrekk (UXV2-01)
- Per-regel pedagogisk forklaring (foldet ut ved tap) — v2
- Fargeblindhet-simulering-toggle (UXV2-05)
- Sort/filter på antrekk-liste — utenfor v1 scope
- Historikk / "siste viste antrekk" — v2
- Eksport antrekk som bilde/PDF — ut av scope
- Horisontal karusell-alternativ — vurdert og valgt bort

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| **ANTR-04** | Antrekk-kort viser plagg, total-score, harmoni-breakdown per par på norsk | `suggestedOutfits.current` feeds `OutfitCard`. `outfit.score` → Fraunces headline. `outfit.pairHits[]` → three `HarmonyBreakdown` lines. Rule-label lookup via new `ruleLabel(rule)` helper mapping `HarmonyRule` → Norwegian display string (see Code Examples §1). Pair order `[top-bot, top-sho, bot-sho]` is already guaranteed by `scoreOutfit` contract. |
| **ANTR-05** | 60-30-10 proporsjonal bar fargelagt med plaggenes faktiske farger | Thin `<div>` with three inline-flex children sized `flex: 60`, `flex: 30`, `flex: 10`, each `background: hsl(h s% l%)` from `plagg.hsl`. Order must match category-weight dominance from `CATEGORY_VISUAL_WEIGHT` — `underdel(0.4)` dominant, `overdel(0.35)` secondary, `sko(0.1)` accent. Borderless, zero `border-radius` per decision. See Code Examples §2. |
| **ANTR-06** | Bruker velger antrekk fra listen → fargehjulet oppdaterer reaktivt | Single `$state<number>(0)` in `AntrekkView` holding the selected outfit index. `ColorWheel` receives `outfit: Outfit` as prop; Svelte's keyed reactivity + CSS transitions handle the animation automatically. No rAF loop needed. |
| **ANTR-07** | Per-kategori missing-melding (ikke generisk onboarding) når garderobe mangler plagg | Check `wardrobeStore.plagg` category counts; when `suggestedOutfits.current.length === 0`, list missing categories and render a per-category `MissingCategoryHint` with Norwegian copy (e.g. "Legg til minst ett plagg i UNDERDEL for å generere antrekk"). See Code Examples §3. |
| **HJUL-01** | Interaktivt SVG-fargehjul, canvas-bitmap rendret én gang ved devicePixelRatio, brukt som `<image>` | Decision LOCKED. Render pipeline: offscreen `<canvas width=SIZE*dpr height=SIZE*dpr>` → draw hue disc pixel-by-pixel OR conic-gradient via `OffscreenCanvas`/`ctx.createConicGradient` → `canvas.toDataURL('image/png')` → assign to `<image href>` inside SVG. One-time rendering in `$effect(() => untrack(...))` on mount. See Code Examples §4. |
| **HJUL-02** | Hjulet plotter fargeprikker for plagg på hue + saturation-avstand | Use `normalizeForScoring(plagg.hsl)` to get `effectiveHue` and `neutralKind`. Polar → Cartesian: `x = cx + r*saturation/100 * cos(hueRad)`, `y = cy + r*saturation/100 * sin(hueRad)` with `hueRad = (effectiveHue - 90) * π / 180` (minus 90° so hue 0° points up, matching Adobe Color convention). Neutrals land near center (s≈0). See Code Examples §5. |
| **HJUL-03** | Linjer (chords) mellom par, fargelagt/stylet etter harmoni-regel | For each `hit ∈ outfit.pairHits[]` render `<line x1 y1 x2 y2 stroke={CHORD_COLORS[hit.rule]} stroke-dasharray={CHORD_DASH[hit.rule]} />`. Lookup tables are CSS-var strings from the editorial palette — NO new colors introduced. See Code Examples §6. |
| **HJUL-04** | Hjulet oppdaterer reaktivt når valgt antrekk endres | Svelte 5 default reactive prop flow + CSS `transition: cx 240ms cubic-bezier(0.4, 0, 0.2, 1)` on `<circle>` and `<line>` attributes (SMIL-free). The bitmap `<image>` never re-renders — only dot positions and chord endpoints interpolate. |
| **UI-07** | Tap-targets ≥44×44 px, `:hover` gated behind `@media (hover: hover)` | Audit all existing interactive primitives: `Button` (padding 10/18 = 20+14 = ~44 tall, OK for wide labels; narrow buttons like `.close` in PlaggForm need review — currently 4/8 padding around "×" glyph = NOT compliant), `Chip` (6/12 padding on 11px font ≈ 27×~64 — HEIGHT fails 44 target), `Header` tab buttons (8/0 + 28px font ≈ 44 tall, OK), new `OutfitCard` (full-row, OK), `<circle>` dots on wheel (strictly decorative, not interactive). See Common Pitfalls §2 for how to grow Chip/close-button without breaking editorial layout. Every `:hover` is already under `@media (hover: hover)` in Button/Chip/PlaggCard/Header; audit = grep new Phase 4 components for bare `:hover`. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| svelte | ^5.55.1 | Reactive UI via runes (`$state`, `$derived`, `$effect`) | Already the project framework; $derived auto-tracks `suggestedOutfits` dependency chain |
| culori/fn | ^4.0.2 | `formatHex`, `converter('oklch')`, `parse` for HSL↔OKLCH and HSL→hex display strings | Already used in scoring + ColorPicker; tree-shakeable /fn path with explicit mode registration (`useMode(modeHsl)` / `useMode(modeOklch)`) is the established project idiom |
| @fontsource-variable/fraunces | ^5 | Serif display face for the Fraunces score headline (`opsz 144`, weight 700+) | Already self-hosted; font-display: block override already applied |
| @fontsource-variable/inter | ^5 | Sans body for labels, category tracking, breakdown score | Already in app.css |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | ^4.1.0 | Logic unit tests + Svelte 5 component tests via `.svelte.test.ts` | Use for `format.ts` helpers (rule-label, score-rounding, category-missing derivation). Skip component tests for `ColorWheel` (canvas+SVG + jsdom will not draw) — cover via human visual checkpoint. |
| @sveltejs/vite-plugin-svelte | ^5 | Svelte 5 compiler | Already configured with `resolve.conditions: ['browser']` in vite.config.ts so `mount()` works in tests |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| **Canvas bitmap hue disc** | Pure SVG `conic-gradient` via `<foreignObject><div>` | LOCKED to canvas-bitmap per decision. Conic-gradient in SVG requires `<foreignObject>` (MDN: conic-gradient is a CSS image, only usable on HTML elements); Chrome macOS produces un-crisp edges; Safari has historical banding. Canvas draws once at DPR and is pixel-stable forever — established answer. |
| **SMIL `<animate>`** on chord lines | CSS transitions on SVG attributes | CSS transitions on `cx`, `cy`, `x1`, `y1`, `x2`, `y2`, `stroke` are supported in all modern browsers (SVG 2) and integrate with Svelte's reactive attribute binding. SMIL has deprecation signals and is harder to script from Svelte's reactive flow. |
| **requestAnimationFrame tween loop** for dot motion | CSS `transition` on SVG circle attributes | Svelte 5 reactivity + CSS transitions eliminates the need for manual tween state. The browser's compositor handles easing. One less failure mode. |
| **Three.js / Pixi / D3** for wheel | Hand-rolled `<svg>` + `<canvas>` | 100 % overkill for a static hue disc + 3 dots + 3 lines. Bundle cost 50-500 KB for zero gain. |

**Installation:** No new dependencies required.

```bash
# (already installed — verified in package.json)
# svelte@^5.55.1, culori@^4.0.2, vitest@^4.1.0
```

## Architecture Patterns

### Recommended Project Structure

```
src/lib/
├── domain/                      # UNTOUCHED — Phase 1 engine
│   ├── color/ (matchPair, normalizeForScoring, HarmonyHit, CATEGORY_VISUAL_WEIGHT)
│   └── outfit/ (generateOutfits, Outfit, Plagg)
├── state/                       # UNTOUCHED — Phase 2 stores
│   ├── wardrobeStore.svelte.ts
│   └── selectors.svelte.ts      # suggestedOutfits.current already live
├── i18n/
│   └── nb.ts                    # EXTEND: add nb.antrekk.* keys (see §Pattern 5)
└── ui/
    ├── antrekk/                 # NEW — all Phase 4 view code lives here
    │   ├── AntrekkView.svelte   # top-level tab content; replaces placeholder in App.svelte
    │   ├── OutfitCard.svelte    # score + bar + dots + breakdown
    │   ├── ProportionBar.svelte # 60-30-10 bar
    │   ├── HarmonyBreakdown.svelte # three lines (inline dots + rule + score)
    │   ├── PlaggDotRow.svelte   # three horizontal dots + labels
    │   ├── ColorWheel.svelte    # SVG + canvas-bitmap <image> + dots + chords
    │   ├── MissingCategoryHint.svelte # ANTR-07 messages
    │   └── format.ts            # pure display helpers (rule-label, score-round, missing-categories selector)
    ├── wardrobe/                # UNTOUCHED
    └── primitives/              # audit only (UI-07 tap-target widths)
```

### Pattern 1: Domain-Pure Display Helpers

**What:** Extract every non-trivial display transformation into `format.ts` pure functions so the Svelte templates stay declarative and the logic is unit-testable.

**When to use:** Rule-label lookup, score rounding, per-category missing derivation, hex conversion for dot fills.

**Example:**
```typescript
// src/lib/ui/antrekk/format.ts
import type { HarmonyRule, HSL } from '$lib/domain/color/types';
import type { Plagg, Kategori } from '$lib/domain/outfit';
import { nb } from '$lib/i18n';

export function ruleLabel(rule: HarmonyRule): string {
  return nb.antrekk.regler[rule];
}

export function formatScore(score: number): string {
  // Integer display by default — readable magazine number. Decimal on tie-clusters is Claude discretion.
  return Math.round(score).toString();
}

export function hslToCss(hsl: HSL): string {
  // Modern space-separated syntax handles H in [0,360) incl. seam; matches PlaggCard.
  return `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)`;
}

export function missingCategories(plagg: Plagg[]): Kategori[] {
  const required: Kategori[] = ['overdel', 'underdel', 'sko'];
  const have = new Set(plagg.map((p) => p.kategori));
  return required.filter((k) => !have.has(k));
}
```

### Pattern 2: Canvas-Bitmap Hue Disc, Rendered Once

**What:** Build the hue disc as a pixel bitmap in an offscreen `<canvas>` at `SIZE * devicePixelRatio`, convert to a data URL, assign to `<image>` inside the SVG. The SVG carries the interactive dots/chords on top.

**When to use:** The single `ColorWheel` component mount. Do NOT re-render on outfit change — the disc is invariant.

**Example:** See Code Examples §4.

**Why:** conic-gradient in SVG requires `<foreignObject>` (MDN), can render un-crisp in Chrome macOS and has been reported banding-prone in Safari (css-tricks.com "My Struggle to Use and Animate a Conic Gradient in SVG"). A DPR-aware canvas bitmap is pixel-stable across all engines and has been the project's pre-declared approach since REQUIREMENTS.md line 41.

### Pattern 3: Svelte 5 Reactive Props Drive SVG Attribute Transitions

**What:** Hand `ColorWheel` a typed `outfit: Outfit` prop. Render `<circle>` per plagg and `<line>` per pair with attributes derived from `$derived(...)`. Apply CSS `transition: cx/cy/x1/y1/x2/y2/stroke 240ms cubic-bezier(0.4, 0, 0.2, 1)`. When the parent swaps the `outfit` prop, Svelte re-evaluates, SVG attributes update, and the browser's transition engine interpolates.

**When to use:** All chord + dot animations on antrekk-selection change.

**Example:** See Code Examples §6.

**Why:** Zero rAF state, zero tween library, zero coupling to Svelte's transition API. Easing + duration live in CSS where the designer can tune them. Svelte 5 support for transitionable SVG attributes via regular prop updates is the framework's native idiom (svelte.dev `$derived` docs).

### Pattern 4: Single Reactive Source of Truth for Selection

**What:** `let selectedIdx = $state<number>(0)` in `AntrekkView`. Derived `selectedOutfit = $derived(outfits[selectedIdx] ?? null)`. Both the list (for `active` class) and the wheel (for dot positions) read this.

**When to use:** ANTR-06 selection handling. No need for any external store or event bus.

**Example:**
```svelte
<!-- AntrekkView.svelte -->
<script lang="ts">
  import { suggestedOutfits } from '$lib/state';
  import OutfitCard from './OutfitCard.svelte';
  import ColorWheel from './ColorWheel.svelte';

  let selectedIdx = $state<number>(0);
  const outfits = $derived(suggestedOutfits.current);
  const selectedOutfit = $derived(outfits[selectedIdx] ?? null);

  // Reset selection if wardrobe shrinks below current index
  $effect(() => {
    if (selectedIdx >= outfits.length && outfits.length > 0) selectedIdx = 0;
  });
</script>

{#if selectedOutfit}
  <ColorWheel outfit={selectedOutfit} />
{/if}
{#each outfits as outfit, i (outfit.plagg[0].id + outfit.plagg[1].id + outfit.plagg[2].id)}
  <OutfitCard {outfit} active={i === selectedIdx} onclick={() => (selectedIdx = i)} />
{/each}
```

### Pattern 5: Extending `nb.ts` Without Breaking Existing Consumers

**What:** Append new keys to the existing `as const` dictionary — never mutate existing ones.

**When to use:** Every Norwegian string Phase 4 introduces.

**Example:**
```typescript
// src/lib/i18n/nb.ts — extension block
antrekk: {
  // replace placeholder now that the tab has real content
  emptyForCategory: {
    overdel: 'Legg til minst ett plagg i OVERDEL for å generere antrekk',
    underdel: 'Legg til minst ett plagg i UNDERDEL for å generere antrekk',
    sko: 'Legg til minst ett plagg i SKO for å generere antrekk',
  },
  regler: {
    komplementer: 'Komplementær',
    triadisk: 'Triadisk',
    'split-komplementer': 'Split-komplementær',
    analog: 'Analog',
    monokromatisk: 'Monokrom',
    noytral: 'Nøytral',
    dissonans: 'Dissonans',
  },
  score: {
    label: 'Score',
  },
  hjul: {
    ariaLabel: 'Fargehjul som viser harmoni-akkorder',
  },
},
```

Remove `nb.antrekk.placeholder` once `App.svelte`'s Antrekk tab renders `AntrekkView`. TypeScript `as const` catches any stale references at `svelte-check` time (Pitfall 14 from Phase 3 research, already a project invariant).

### Anti-Patterns to Avoid

- **Separate store for the selected antrekk.** `$state` inside `AntrekkView` is sufficient — no cross-view selection survives tab switch (not in scope). Adding a module-scope store is premature abstraction.
- **Recomputing `suggestedOutfits` inside `AntrekkView`.** The `$derived` in `selectors.svelte.ts` already memoizes; accessing `suggestedOutfits.current` is free.
- **Drawing chords with SMIL `<animate>` or Svelte's `transition:` directive.** CSS transitions on SVG attributes are the right tool (Pattern 3).
- **Redrawing the hue disc on every outfit change.** The disc is invariant; redraw only on mount and on window DPR change (rare).
- **Using native `<dialog>` for any new modal.** Already established (Phase 3 Pattern 7 / Pitfall 12): native `<dialog>` uses `position: fixed` and escapes the scaled device frame. Phase 4 has no modals planned, but if any emerge use the `<div role="dialog">` + `position: absolute; inset: 0` pattern from `PlaggForm.svelte`.
- **Hardcoding Norwegian strings in component bodies.** Every string must route through `nb.*`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Angular distance for seam crossings | New modulo math in the wheel | `hueDistance(a, b)` from `$lib/domain/color/hue` | Seam-safe, already tested, intrinsic geometry. |
| Harmony classification for chord styling | Re-run the rule chain in UI | Read `outfit.pairHits[i].rule` directly | `matchPair` already ran per pair with the priority chain; re-running would risk drift. |
| Score rounding / averaging | Re-average pair scores in UI | Use `outfit.score`, `outfit.avgPair`, `outfit.bonus` from the generator | `scoreOutfit` already enforces `min(100, avgPair + bonus)`; recomputing invites rounding-mismatch bugs. |
| Phantom-hue collapse for wheel placement | Check `l<=10`/`l>=95` in wheel component | `normalizeForScoring(plagg.hsl).effectiveHue` | Single source of truth for "does this color have a meaningful hue" — near-black and off-white drop to center automatically. |
| HSL→hex for display (if needed) | Manual conversion | `formatHex({ mode: 'hsl', h, s: s/100, l: l/100 })` from `culori/fn` (ColorPicker does this today) | Already the project idiom. |
| Color-tween between outfits | `requestAnimationFrame` + lerp | CSS `transition` on SVG attributes | Browser compositor handles it. |
| Tap-target measurement | Script a mutation observer to log sizes | Manual audit + Chrome DevTools "Emulate: Mobile S" + computed-style inspection | The primitive library is small (Button, Chip, Header, PlaggCard); a grep + visual sweep is faster than tooling. |
| Per-category missing-logic | Inline `wardrobeStore.plagg.filter(...)` in the template | `missingCategories(plagg)` in `format.ts` (unit-testable) | Keeps ANTR-07 branching pure and covered. |

**Key insight:** Phase 4 is the payoff phase; the hard math is done. The temptation is to over-engineer the wheel. Resist. `<canvas>.toDataURL()` into `<image>` + `<circle cx={...} cy={...}>` with CSS transitions is a 200-line component that ships.

## Common Pitfalls

### Pitfall 1: Canvas hue disc pixelates or bands on high-DPR displays
**What goes wrong:** Canvas drawn at CSS size (e.g. 300×300) then scaled up → blurry / banded on Retina.
**Why it happens:** `<canvas>` bitmap size defaults to its CSS size; DPR=2 means each CSS pixel maps to 4 physical pixels and the browser interpolates.
**How to avoid:** Set `canvas.width = SIZE * dpr`, `canvas.height = SIZE * dpr`, then `ctx.scale(dpr, dpr)` before drawing. Leave CSS width/height at `SIZE`. When `toDataURL` result is used as `<image>` inside SVG, the SVG sizes it to `SIZE × SIZE` but the bitmap already has 2× resolution.
**Warning signs:** Wheel looks soft on macOS Retina / iPhone; banding bands appear in gradient transitions.

### Pitfall 2: Narrow tap targets in existing primitives
**What goes wrong:** The PlaggForm close `×` button (`padding: 4px 8px`) measures ~24×24 px — fails UI-07 requirement.
**Why it happens:** Editorial aesthetic wants small glyphs, but spec says 44×44 for touch (WCAG 2.5.5 AAA, Apple HIG baseline).
**How to avoid:** Grow the interactive area without growing the visual glyph — use `padding` or `min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; justify-content: center` on the button, keeping the `×` glyph visually small. `Chip` at 6/12 padding + 11px font is ~27 px tall; add `min-height: 36px` and grow to 40-44 via extra vertical padding OR wrap interactive chip in a larger hitbox (`::before { content: ''; position: absolute; inset: -6px; }`) if the visual size must stay small.
**Warning signs:** Mobile smoke test — can you reliably hit the close button on first tap?

### Pitfall 3: Hover state "sticks" on touch after tap
**What goes wrong:** A `:hover` rule on an `OutfitCard` paints the active state; after first tap, the card stays in hover until user taps elsewhere.
**Why it happens:** Touch devices fire a synthetic hover on tap with no corresponding un-hover event.
**How to avoid:** Every `:hover` selector wrapped in `@media (hover: hover)`. Project convention — verified in Button, Chip, PlaggCard, Header, PlaggForm today. Audit every new Phase 4 component for bare `:hover`.
**Warning signs:** Preview on a real phone (or Chrome DevTools "Device Mode" with touch emulation); tap a card, then tap empty space — does the tapped card look "stuck"?

### Pitfall 4: Wheel dots for near-black/off-white lie on the outer rim
**What goes wrong:** A plagg with HSL (h=220, s=60, l=4) (effectively black) is drawn at angle 220° and saturation 60 — out on the rim — giving a false chord.
**Why it happens:** Using `plagg.hsl.h` / `plagg.hsl.s` directly ignores phantom-hue collapse.
**How to avoid:** `const view = normalizeForScoring(plagg.hsl);` — use `view.effectiveHue` for angle and `view.neutralKind !== null ? 0 : plagg.hsl.s / 100` for radius. Near-black, off-white, ultra-low-saturation → land at center.
**Warning signs:** Wheel shows a dot for a black T-shirt way out on the rim; chords look arbitrary.

### Pitfall 5: Outfit-card React-style `key` producing duplicate mounts
**What goes wrong:** `{#each outfits as o, i (i)}` keys by index → when wardrobe mutates, Svelte reuses the wrong DOM for the wrong outfit → cached dot positions in ColorWheel animate from the wrong start.
**Why it happens:** Using array index as key defeats Svelte's identity tracking when the array is re-sorted by score.
**How to avoid:** Key by composite plagg identity: `(outfit.plagg[0].id + outfit.plagg[1].id + outfit.plagg[2].id)`. Or use `outfit.newestCreatedAt` (less stable if two outfits share newestCreatedAt, so composite ID is safer).
**Warning signs:** Adding a plagg shuffles the list but the "active" card visually stays put; wheel tweens from the wrong start position.

### Pitfall 6: Fraunces score headline triggers layout shift on font load
**What goes wrong:** Before Fraunces Variable loads, the browser renders with the fallback (Georgia); at 72 px the character widths differ → when Fraunces swaps in, the score jumps.
**Why it happens:** Default `font-display: swap`.
**How to avoid:** Already fixed globally in `app.css` with `@font-face { font-family: 'Fraunces Variable'; font-display: block; }`. Verify the score headline uses `font-family: var(--font-display)` (the project alias pointing at the variable file) and NOT a raw `Fraunces` string.
**Warning signs:** First-paint flash; score text width changes noticeably after ~100-300 ms.

### Pitfall 7: ProportionBar flex ratios don't match decision order
**What goes wrong:** Decision says "underdel 60 % / overdel 30 % / sko 10 %" but if the card shows `[overdel, underdel, sko]` in that order, the bar reads wrong.
**Why it happens:** `CATEGORY_VISUAL_WEIGHT` defines underdel=0.4 / overdel=0.35 / sko=0.1 — the weights that feed the scoring bonus — but the VISUAL 60/30/10 bar is a DIFFERENT construct defined by the decision (visual proportion targeting `SIXTY_THIRTY_TEN_TARGET = [0.6, 0.3, 0.1]`).
**How to avoid:** ProportionBar's three segments ARE a fixed editorial spec — render strips sized `flex: 60` / `flex: 30` / `flex: 10` with the corresponding plagg colors (underdel first, overdel second, sko third). Don't try to compute per-outfit proportions; the bar is a proportion ICON not a score visualization. Score already encodes the 60-30-10 bonus in `outfit.bonus`.
**Warning signs:** Two outfits with identical plagg colors have visually different bars.

### Pitfall 8: Conic-gradient for the wheel inside SVG silently fails in Safari
**What goes wrong:** Developer tries `<foreignObject><div style="background: conic-gradient(...)">` in SVG; Safari renders a black square.
**Why it happens:** Safari historically has partial support for conic-gradient inside `<foreignObject>`; additionally, MDN notes conic-gradient is a CSS `<image>` that requires an HTML host.
**How to avoid:** Decision already LOCKED to canvas-bitmap. Do NOT resurrect conic-gradient as an "optimization" — it's been rejected.
**Warning signs:** "Why don't we just use conic-gradient?" → answer: Safari.

### Pitfall 9: ANTR-07 shows generic onboarding when wardrobe has, e.g., only tops
**What goes wrong:** User added 5 overdeler and 0 underdeler / 0 sko → app shows generic "Legg til ditt første plagg" (from `EmptyState.svelte`) instead of the per-category missing message.
**Why it happens:** `AntrekkView` relies on `suggestedOutfits.current.length === 0` alone, falling through to a generic empty state.
**How to avoid:** The `AntrekkView` empty branch must call `missingCategories(wardrobeStore.plagg)` and render a `MissingCategoryHint` for each missing category with the corresponding `nb.antrekk.emptyForCategory[kategori]` string. Only falls back to generic copy if ALL three required categories are empty (equivalent to brand-new user — garderobe-tab onboarding handles that already).
**Warning signs:** User with 10 overdeler sees "Ingen plagg ennå" on Antrekk tab.

### Pitfall 10: SVG `<circle>` attribute transitions don't animate in Firefox pre-r128
**What goes wrong:** CSS `transition: cx 240ms` on an SVG circle has uneven support across older browsers.
**Why it happens:** Native-SVG-attribute CSS transitions are SVG 2 spec; older Firefox and old Safari implementations were incomplete.
**How to avoid:** Current Chrome, Safari 16+, Firefox 128+ all animate `cx`, `cy`, `x1`, `y1`, `x2`, `y2`, `stroke` via CSS transitions. If a test surface shows regression, fall back to `transform: translate(...)` on an outer `<g>` per dot, or set dot position via `style="--cx: 120px; --cy: 80px;"` + `transform: translate(var(--cx), var(--cy))`. The transform approach is universally animatable and is the safer default IF testing shows Firefox ESR issues.
**Warning signs:** Dots jump instead of gliding when you switch antrekk in a specific browser.

### Pitfall 11: Chord color uses a hex literal instead of a CSS var
**What goes wrong:** Developer hardcodes `#f2e8da` for the bone-colored chord; when the palette shifts, chord drifts out of harmony with the rest of the UI.
**Why it happens:** Easier to type a hex than look up the variable.
**How to avoid:** `CHORD_COLORS: Record<HarmonyRule, string>` maps rules to `var(--color-bone)` / `var(--color-text)` / `var(--color-bone-dim)` / `var(--color-text-dim)` / `var(--color-text-quiet)` strings exactly as the decision lists them. Unit test ensures every `HarmonyRule` key is present.
**Warning signs:** A palette tweak in `app.css` leaves wheel chords unchanged.

### Pitfall 12: Forgetting to register culori mode in ColorWheel
**What goes wrong:** `converter('hsl')(...)` throws "Cannot read properties of undefined (reading 'hsl')".
**Why it happens:** `culori/fn` is tree-shakeable — modes must be registered with `useMode(...)` before use, per project pattern.
**How to avoid:** `ColorWheel` probably doesn't need culori at all (HSL → SVG coordinates is trig, not a conversion). If it does (e.g., to derive OKLCH chroma for display), import `useMode`/`modeHsl`/`modeOklch` and register at module top — same pattern as `scoring.ts` and `ColorPicker.svelte`.
**Warning signs:** TypeError thrown only in production build (tree-shaker strips the unused mode import during dev but not prod).

## Code Examples

### §1 — Rule-Label Lookup and Score Formatting

```typescript
// Source: new file — src/lib/ui/antrekk/format.ts
// Pattern anchored in existing $lib/i18n dictionary discipline (Phase 3 Pattern 5)
import type { HarmonyRule } from '$lib/domain/color/types';
import type { Plagg, Kategori } from '$lib/domain/outfit';
import { nb } from '$lib/i18n';

export function ruleLabel(rule: HarmonyRule): string {
  return nb.antrekk.regler[rule];
}

export function formatScore(total: number): string {
  return Math.round(total).toString(); // integer; revisit if tie-clusters look the same
}

export function formatPairScore(score: number): string {
  return Math.round(score).toString();
}

export function missingCategories(plagg: Plagg[]): Kategori[] {
  const required: Kategori[] = ['overdel', 'underdel', 'sko'];
  const have = new Set(plagg.map((p) => p.kategori));
  return required.filter((k) => !have.has(k));
}
```

### §2 — ProportionBar Component

```svelte
<!-- Source: new file — src/lib/ui/antrekk/ProportionBar.svelte
     Pattern: decision 60-30-10 bar — thin, no radius, proportional flex -->
<script lang="ts">
  import type { Plagg } from '$lib/domain/outfit';
  import { hslToCss } from './format';

  interface Props {
    overdel: Plagg;
    underdel: Plagg;
    sko: Plagg;
  }
  let { overdel, underdel, sko }: Props = $props();
</script>

<div class="bar" aria-hidden="true">
  <span class="segment" style:flex="60" style:background={hslToCss(underdel.hsl)}></span>
  <span class="segment" style:flex="30" style:background={hslToCss(overdel.hsl)}></span>
  <span class="segment" style:flex="10" style:background={hslToCss(sko.hsl)}></span>
</div>

<style>
  .bar {
    display: flex;
    width: 100%;
    height: 10px; /* within 8–12 px editorial range */
    /* no border-radius — sharp rectangular ends per decision */
  }
  .segment { display: block; height: 100%; }
</style>
```

### §3 — ANTR-07 MissingCategoryHint

```svelte
<!-- Source: new file — src/lib/ui/antrekk/MissingCategoryHint.svelte -->
<script lang="ts">
  import type { Kategori } from '$lib/domain/outfit';
  import { nb } from '$lib/i18n';
  interface Props { kategori: 'overdel' | 'underdel' | 'sko'; }
  let { kategori }: Props = $props();
</script>

<p class="hint">{nb.antrekk.emptyForCategory[kategori]}</p>

<style>
  .hint {
    font-family: var(--font-body);
    font-size: 15px;
    color: var(--color-text-dim);
    margin: 0;
    max-width: 32ch;
  }
</style>
```

### §4 — Canvas-Bitmap Hue Disc Rendered Once at DPR

```svelte
<!-- Source: new file — src/lib/ui/antrekk/ColorWheel.svelte (excerpt)
     Pattern: decision canvas-bitmap + <image>; MDN canvas DPR docs;
              REQUIREMENTS.md HJUL-01 explicit mandate -->
<script lang="ts">
  import type { Outfit } from '$lib/domain/outfit';
  import { normalizeForScoring } from '$lib/domain/color/normalize';
  import type { HarmonyRule } from '$lib/domain/color/types';
  import { nb } from '$lib/i18n';

  interface Props { outfit: Outfit; size?: number; }
  let { outfit, size = 260 }: Props = $props();

  let bitmapUrl = $state<string>('');

  function drawHueDisc(px: number): string {
    const canvas = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = px * dpr;
    canvas.height = px * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Draw pixel-by-pixel; polar mapping. Inside radius => white, outside => transparent.
    const r = px / 2;
    const img = ctx.createImageData(px * dpr, px * dpr);
    for (let y = 0; y < px * dpr; y++) {
      for (let x = 0; x < px * dpr; x++) {
        const dx = x / dpr - r;
        const dy = y / dpr - r;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > r) continue; // transparent outside
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        const hue = (angle + 90 + 360) % 360; // 0° = up
        const sat = Math.min(100, (dist / r) * 100);
        const [R, G, B] = hslToRgb(hue, sat, 50);
        const i = (y * px * dpr + x) * 4;
        img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  // helper — minimal HSL→RGB, H in [0,360), S/L in [0,100]
  function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    s /= 100; l /= 100;
    const k = (n: number) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
  }

  $effect(() => {
    bitmapUrl = drawHueDisc(size);
  });
</script>

<svg viewBox="0 0 {size} {size}" role="img" aria-label={nb.antrekk.hjul.ariaLabel}>
  {#if bitmapUrl}
    <image href={bitmapUrl} x="0" y="0" width={size} height={size} />
  {/if}
  <!-- dots + chords rendered below — see §5 and §6 -->
</svg>
```

### §5 — Plagg Dot Placement Using effectiveHue + saturation

```typescript
// Source: inline helper inside ColorWheel.svelte
// Pattern: HJUL-02 + Phase 1 normalizeForScoring contract
import { normalizeForScoring } from '$lib/domain/color/normalize';

interface DotXY { cx: number; cy: number; fill: string; }

function plaggToPoint(plagg: Plagg, size: number): DotXY {
  const view = normalizeForScoring(plagg.hsl);
  const radius = size / 2;
  // Neutrals (kind !== null) land at s=0 → center; chromatic plagg use raw saturation
  const satUnit = view.neutralKind !== null ? 0 : plagg.hsl.s / 100;
  const hueRad = ((view.effectiveHue - 90) * Math.PI) / 180; // 0° = up
  return {
    cx: radius + radius * satUnit * Math.cos(hueRad),
    cy: radius + radius * satUnit * Math.sin(hueRad),
    fill: `hsl(${plagg.hsl.h} ${plagg.hsl.s}% ${plagg.hsl.l}%)`,
  };
}
```

### §6 — Chord Line Styling per HarmonyRule

```svelte
<!-- Source: ColorWheel.svelte (continued) -->
<script lang="ts" module>
  import type { HarmonyRule } from '$lib/domain/color/types';

  // Every value is a CSS-var string; no hex literals (Pitfall 11)
  export const CHORD_STROKE: Record<HarmonyRule, string> = {
    komplementer: 'var(--color-bone)',
    triadisk: 'var(--color-text)',
    'split-komplementer': 'var(--color-bone-dim)',
    analog: 'var(--color-text-dim)',
    monokromatisk: 'var(--color-text-quiet)',
    noytral: 'var(--color-text-quiet)',
    dissonans: 'var(--color-text-quiet)',
  };
  export const CHORD_DASH: Record<HarmonyRule, string | undefined> = {
    komplementer: undefined,
    triadisk: undefined,
    'split-komplementer': undefined,
    analog: undefined,
    monokromatisk: undefined,
    noytral: '4 4',
    dissonans: '4 4',
  };
</script>

<!-- Pair indices match scoreOutfit contract: [top-bot, top-sho, bot-sho] -->
{#each outfit.pairHits as hit, pairIdx (pairIdx)}
  {@const [aIdx, bIdx] = PAIR_INDICES[pairIdx]}
  <line
    x1={dots[aIdx].cx}
    y1={dots[aIdx].cy}
    x2={dots[bIdx].cx}
    y2={dots[bIdx].cy}
    stroke={CHORD_STROKE[hit.rule]}
    stroke-width="1.5"
    stroke-dasharray={CHORD_DASH[hit.rule]}
    class="chord"
  />
{/each}

<style>
  /* CSS transition on SVG attributes — Pattern 3.
     Falls back to transform-on-<g> if a browser is found to lag (Pitfall 10). */
  .chord {
    transition:
      x1 240ms cubic-bezier(0.4, 0, 0.2, 1),
      y1 240ms cubic-bezier(0.4, 0, 0.2, 1),
      x2 240ms cubic-bezier(0.4, 0, 0.2, 1),
      y2 240ms cubic-bezier(0.4, 0, 0.2, 1),
      stroke 240ms ease;
  }
  :global(circle.dot) {
    transition:
      cx 240ms cubic-bezier(0.4, 0, 0.2, 1),
      cy 240ms cubic-bezier(0.4, 0, 0.2, 1);
  }
</style>
```

```typescript
// Source: ColorWheel.svelte (same file, script block)
// scoreOutfit pair order is [top-bot, top-sho, bot-sho] — mirror it when resolving dots.
const PAIR_INDICES: [number, number][] = [
  [0, 1], // top ↔ bot
  [0, 2], // top ↔ sho
  [1, 2], // bot ↔ sho
];
```

### §7 — OutfitCard Composition

```svelte
<!-- Source: new file — src/lib/ui/antrekk/OutfitCard.svelte
     Pattern: decision spine = score → bar → dot-row → breakdown -->
<script lang="ts">
  import type { Outfit } from '$lib/domain/outfit';
  import { formatScore, formatPairScore, ruleLabel, hslToCss } from './format';
  import { nb } from '$lib/i18n';
  import ProportionBar from './ProportionBar.svelte';

  interface Props { outfit: Outfit; active: boolean; onclick: () => void; }
  let { outfit, active, onclick }: Props = $props();

  const [top, bot, sho] = [outfit.plagg[0], outfit.plagg[1], outfit.plagg[2]];
  // Pair-row meta: label lookup + dot pair
  const pairRows = $derived([
    { hit: outfit.pairHits[0], a: top, b: bot },
    { hit: outfit.pairHits[1], a: top, b: sho },
    { hit: outfit.pairHits[2], a: bot, b: sho },
  ]);
</script>

<button type="button" class="card" class:active {onclick} aria-pressed={active}>
  <p class="score">{formatScore(outfit.score)}</p>
  <ProportionBar overdel={top} underdel={bot} sko={sho} />
  <div class="dots">
    {#each [top, bot, sho] as p, i (i)}
      <div class="dot-col">
        <div class="dot" style:background-color={hslToCss(p.hsl)}></div>
        <p class="name">{p.navn}</p>
        <p class="kategori">{nb.kategorier[p.kategori]}</p>
      </div>
    {/each}
  </div>
  <ul class="breakdown">
    {#each pairRows as row, i (i)}
      <li class="breakdown-row">
        <span class="pair-dot" style:background={hslToCss(row.a.hsl)}></span>
        <span class="pair-dot" style:background={hslToCss(row.b.hsl)}></span>
        <span class="rule">{ruleLabel(row.hit.rule)}</span>
        <span class="dot-sep">·</span>
        <span class="pair-score">{formatPairScore(row.hit.score)}</span>
      </li>
    {/each}
  </ul>
</button>

<style>
  .card {
    display: flex; flex-direction: column; gap: 14px;
    padding: 20px 16px;
    background: transparent; border: none; text-align: left; width: 100%;
    font: inherit; color: var(--color-text); cursor: pointer;
    border-top: 1px solid var(--color-hairline);
    min-height: 44px; /* UI-07: whole card is interactive */
  }
  .card.active {
    /* bone outline or subtle bg per decision — outline chosen for editorial discipline */
    outline: 1px solid var(--color-bone);
    outline-offset: -1px;
  }
  .score {
    font-family: var(--font-display);
    font-size: 72px; font-weight: 700;
    font-variation-settings: 'opsz' 144;
    line-height: 1; margin: 0; letter-spacing: -0.02em;
    color: var(--color-text);
  }
  .dots { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .dot {
    aspect-ratio: 1; width: 56px; border-radius: 9999px;
    border: 1px solid var(--color-hairline); /* Pitfall 16 — near-black visibility */
  }
  .name { font-family: var(--font-body); font-size: 13px; margin: 8px 0 0; }
  .kategori {
    font-family: var(--font-body); font-size: 10px; font-weight: 500;
    letter-spacing: 0.08em; text-transform: uppercase; color: var(--color-text-dim);
    margin: 2px 0 0;
  }
  .breakdown { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
  .breakdown-row {
    display: flex; align-items: center; gap: 6px;
    font-family: var(--font-body); font-size: 13px; color: var(--color-text-dim);
  }
  .pair-dot {
    width: 10px; height: 10px; border-radius: 50%;
    border: 1px solid var(--color-hairline); display: inline-block;
  }
  .rule { color: var(--color-text); }
  .dot-sep { color: var(--color-text-quiet); }
  .pair-score { font-variant-numeric: tabular-nums; color: var(--color-text); }
  @media (hover: hover) {
    .card:not(.active):hover { background: rgba(255, 255, 255, 0.02); }
  }
</style>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| SMIL `<animate>` for SVG animations | CSS transitions on SVG attributes | Broad browser support since ~2022; SMIL deprecation signals in Chrome | Use CSS exclusively for Phase 4. |
| Conic-gradient in `<foreignObject>` for color wheel | Canvas bitmap at DPR embedded as SVG `<image>` | Persistent Safari banding + Chrome macOS un-crisp edges | Project decision already locks canvas path. |
| Svelte 4 stores for selection state | Svelte 5 `$state` rune in component | Svelte 5 GA | Already project standard (Phase 2-3). |
| Native `<dialog>` for modals | `<div role="dialog">` + `position: absolute` inside transformed container | Phase 3 Pitfall 12 (locked) | No modals in Phase 4 per scope; pattern stays available. |

**Deprecated/outdated:**
- None — the editorial stack (Svelte 5 + Tailwind 4 + culori 4 + Vitest 4) is current as of 2026-04.

## Open Questions

1. **Wheel position — sticky top vs inline section**
   - What we know: Decision leaves this to Claude's discretion. The iPhone frame is 393 × 852 with header ~60 px, leaving ~790 px viewport. A 260-px wheel at top would consume ~33 % of viewport — significant but reasonable for an editorial hero.
   - What's unclear: Does the user prefer to always see the wheel (sticky) or scroll past it to cards?
   - Recommendation: Render the wheel in a non-sticky `<section>` at the top of `AntrekkView`. The first outfit auto-selects, so the wheel is there on entry. Scroll reveals the card list. If the human editorial checkpoint prefers sticky, revise — it's a one-line `position: sticky; top: 0; background: var(--color-ink);` change.

2. **Score precision — integer vs 1 decimal**
   - What we know: Decision permits either; Fraunces at 72 px reads cleanest with integers.
   - What's unclear: Do tie-clusters (three outfits at 89) confuse users who expect stable rank?
   - Recommendation: Integer default via `formatScore = Math.round`. If human checkpoint reveals confusing ties, swap to 1 decimal with `.toFixed(1)`. Either way, display is isolated to `format.ts::formatScore` — single-line change.

3. **Exact tap-target sizes for existing primitives**
   - What we know: Button is ≥44 tall for wide-label use; Chip at 6/12 padding + 11 px font measures ~27 × variable. PlaggForm `.close` is ~24 × 24.
   - What's unclear: Whether the user wants chips to visibly grow (breaks editorial discipline) or get invisible hit-area expansion (`::before { inset: -6px }`).
   - Recommendation: Invisible hit-area expansion — preserves the editorial proportions the human checkpoint has already approved. Audit in a dedicated polish task; capture pre/post screenshots.

4. **Wheel size at 393 px viewport**
   - What we know: Full-bleed (393 px) feels heavy; too small (<220 px) looks like a legend icon. Sweet spot ~260 px (67 % of viewport width) leaves room for padding + chord visibility.
   - What's unclear: Whether padding should be 16 or 24 on the wheel container.
   - Recommendation: Start at 260 px + 16 px padding; adjust in human editorial checkpoint.

5. **Animation direction when wardrobe mutates mid-view**
   - What we know: If user adds a plagg while on the Antrekk tab, `suggestedOutfits.current` re-derives. The selected outfit may no longer exist.
   - What's unclear: Should the wheel animate to a new outfit or jump?
   - Recommendation: The `$effect` in Pattern 4 resets `selectedIdx = 0` if `selectedIdx >= outfits.length`. That clamp + CSS transition means the wheel smoothly animates to the new top-ranked outfit. Pre-existing "active" class on the list card snaps to card 0. No special case needed.

## Sources

### Primary (HIGH confidence)
- `src/lib/domain/color/*` + `src/lib/domain/outfit/*` in this repo — authoritative contract for every number Phase 4 renders; read lines 1-150 of scoring.ts, harmony.ts, generator.ts, normalize.ts, constants.ts, types.ts.
- `src/lib/state/selectors.svelte.ts` — confirms `suggestedOutfits.current` is a live `$derived` over `wardrobeStore.plagg`.
- `src/lib/ui/*` (PlaggCard, PlaggForm, DeviceFrame, Button, Chip, Header, ColorPicker, CategoryFilter) — authoritative examples of the project's editorial component conventions: `@media (hover: hover)` gating, `var(--color-*)` palette, Fraunces for headlines, `position: absolute` for modals, `touch-action: none` + `setPointerCapture` for drag widgets, `bind:this` + `$effect` for canvas-like DOM access, Svelte 5 `$bindable` / `$state` / `$derived` patterns.
- `src/app.css` — palette variables (`--color-bone`, `--color-text`, `--color-text-dim`, `--color-text-quiet`, `--color-bone-dim`, `--color-hairline`, `--color-ink`, `--color-ink-raised`) — no new colors introduced in Phase 4.
- `REQUIREMENTS.md` lines 34-43, 62 — explicit ANTR-04..07, HJUL-01..04, UI-07 wording including the "canvas-bitmap rendret én gang ved devicePixelRatio" mandate.
- `STATE.md` — carries forward Phase 1/2/3 locked decisions (culori `/fn` + `useMode` registration pattern, `untrack` for initial-props reads, `position: absolute` modals, hover gating, DPR-aware transforms).
- [W3C WCAG 2.5.5 Target Size (Enhanced)](https://www.w3.org/WAI/WCAG21/Understanding/target-size.html) — 44 × 44 CSS pixels minimum; Apple HIG aligns at 44 pt.
- [MDN: conic-gradient()](https://developer.mozilla.org/en-US/docs/Web/CSS/gradient/conic-gradient) — conic-gradient is a CSS `<image>` requiring an HTML host; not drawable directly inside SVG without `<foreignObject>`.
- [Svelte 5 $derived docs](https://svelte.dev/docs/svelte/$derived), [$state docs](https://svelte.dev/docs/svelte/$state), [$effect docs](https://svelte.dev/docs/svelte/$effect) — canonical runes patterns used throughout.

### Secondary (MEDIUM confidence)
- [CSS-Tricks — "My Struggle to Use and Animate a Conic Gradient in SVG"](https://css-tricks.com/my-struggle-to-use-and-animate-a-conic-gradient-in-svg/) — first-hand report of conic-gradient rendering quirks across engines; corroborates the canvas-bitmap decision.
- [SVGator — "Color Banding in Gradient Animation: 10 Quick Fixes"](https://www.svgator.com/blog/color-banding-gradient-animation/) — confirms banding remains a real issue for HSL-based gradients; dithering mitigations exist but raster bitmaps sidestep the problem.
- [TestParty — WCAG 2.5.8 Target Size Minimum guide](https://testparty.ai/blog/wcag-2-5-8-target-size-minimum-2025-guide) — current interpretation of 24 × 24 AA vs 44 × 44 AAA; Apple/Material guidance.

### Tertiary (LOW confidence)
- [Teta Blog — Svelte 5 Runes guide](https://teta.so/blog/svelte-5-runes-state-derived-effect) — general runes overview; cross-referenced with official docs.
- Community reports of CSS-transition support for SVG attributes (Firefox ESR gap) — Pitfall 10 includes a fallback; LOW confidence on exact ESR threshold — validate in Phase 4 verifier / human checkpoint.

## Metadata

**Confidence breakdown:**
- **Standard Stack:** HIGH — every library + version confirmed in package.json, no new dependencies proposed.
- **Architecture Patterns:** HIGH — every pattern mirrors an existing Phase 1-3 convention already verified under `svelte-check` + vitest + human checkpoint.
- **Canvas-bitmap wheel approach:** HIGH — locked by CONTEXT.md decision + REQUIREMENTS.md HJUL-01 text + MDN + CSS-Tricks corroboration.
- **SVG CSS-transition animation:** MEDIUM-HIGH — core pattern is standard in current browsers; Firefox ESR fallback flagged in Pitfall 10.
- **Pitfalls:** HIGH — all pitfalls either trace to a project-level precedent (Phase 3 STATE.md) or a single authoritative source (MDN / WCAG).
- **Per-category missing wording (ANTR-07):** MEDIUM — proposed copy is one reasonable interpretation of the Norwegian style; human checkpoint may refine.

**Research date:** 2026-04-14
**Valid until:** 2026-05-14 (30 days — stable ecosystem; Svelte 5 patches monthly but contract stays stable)

---
*Phase: 04-antrekk-fargehjul-polish*
*Researched: 2026-04-14*
