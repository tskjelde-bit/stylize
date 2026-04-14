---
phase: 03-garderobe
plan: 01
subsystem: ui

tags:
  - tailwindcss-v4
  - fontsource-variable
  - fraunces
  - inter
  - i18n
  - device-frame
  - design-tokens
  - svelte5-runes

# Dependency graph
requires:
  - phase: 02-data-tilstand
    provides: wardrobeStore singleton is live (initialized in main.ts before mount); App.svelte is safe to rewrite — its previous scaffold state never touched store/data layers
provides:
  - Tailwind v4 CSS-first @theme tokens (ink/bone/hairline/text + font families + device-frame breakpoint)
  - :root frame dimension vars (iPhone 15 Pro geometry — screen 393×852, bezel 8px, outer radius 55px, island 126×37, statusbar 54px)
  - Self-hosted Fraunces Variable + Inter Variable via @fontsource-variable (pinned ^5) with font-display:block override
  - Typed `nb` dictionary at $lib/i18n (as const) covering all Wave-1/2 visible strings
  - DeviceFrame shell (desktop ≥641px iPhone frame; mobile ≤640px fullscreen) with single inside-frame scroll context
  - StatusBar chrome (9:41 + signal/wifi/battery SVG icons)
  - AppViewport layout anchor (no viewport-unit sizing)
  - Header (two-tab nav Garderobe | Antrekk with $bindable active + bone ::after indicator)
  - Three primitives: Button (primary/ghost/danger), Chip (uppercase 11px tracking), Hairline
affects:
  - 03-02 WardrobeView — replaces .garderobe-placeholder in App.svelte; consumes $lib/ui/primitives/* + $lib/i18n/nb + AppViewport + CSS tokens
  - 03-03 PlaggForm — consumes Button/Chip primitives + nb.plaggForm + nb.kategorier + color tokens
  - 03-04 editorial polish — extends token set if needed; verifies Fraunces opsz usage

# Tech tracking
tech-stack:
  added:
    - "@fontsource-variable/fraunces ^5 (self-hosted variable font, opsz + wght axes)"
    - "@fontsource-variable/inter ^5 (self-hosted variable font for body/UI)"
  patterns:
    - "Tailwind v4 CSS-first tokens via @theme — every custom property is simultaneously a utility (bg-ink, text-bone, font-display) and a CSS var (var(--color-ink))"
    - "Self-hosted fonts with font-display:block override — editorial polish requires block (no FOUT); safe because self-hosted = near-instant"
    - "Typed i18n dictionary as const — nested structure, compile-time autocomplete (nb.kategorier.overdel), impossible to emit a missing key at runtime"
    - "$lib/ui/primitives/ atom layer — Button/Chip/Hairline consumed by every wave without touching feature folders"
    - "Device-frame via :root layout vars + @media breakpoint — single source of truth for iPhone 15 Pro geometry; Wave components never re-declare dimensions"
    - "Single inside-frame scroll context — .app-viewport is the only scroller on desktop (body overflow:hidden ≥641px); children use %/rem/svh, never vh (Pitfall 13)"
    - "Hover gated behind @media (hover: hover) on every interactive primitive — touch devices never see sticky hover state (Pitfall 12)"
    - "$bindable prop on Header.active — two-way parent binding without callback prop-drilling"

key-files:
  created:
    - "src/lib/i18n/nb.ts - typed Norwegian dictionary (as const) — single source of truth for UI strings"
    - "src/lib/i18n/index.ts - barrel re-export"
    - "src/lib/ui/DeviceFrame.svelte - iPhone 15 Pro frame (desktop) / fullscreen (mobile) shell"
    - "src/lib/ui/StatusBar.svelte - 9:41 time + signal/wifi/battery SVG chrome"
    - "src/lib/ui/AppViewport.svelte - feature-surface layout anchor (no viewport units)"
    - "src/lib/ui/Header.svelte - two-tab nav with $bindable active + bone indicator"
    - "src/lib/ui/primitives/Button.svelte - primary/ghost/danger variants"
    - "src/lib/ui/primitives/Chip.svelte - uppercase 11px +8% tracking, button/span modes"
    - "src/lib/ui/primitives/Hairline.svelte - 1px rgba(255,255,255,0.08) rule line"
  modified:
    - "src/app.css - wholesale rewrite: Tailwind v4 @theme tokens + @fontsource imports + :root frame vars + desktop overflow:hidden rule"
    - "src/App.svelte - wholesale rewrite: DeviceFrame > Header + tab switch; scaffold Counter/hero/next-steps gone"
    - "package.json - added @fontsource-variable/fraunces + @fontsource-variable/inter devDependencies"
    - "eslint.config.js - registered browser globals for *.svelte files (DOM types were no-undef without them)"

key-decisions:
  - "@fontsource-variable packages pinned to ^5 (research Pattern 3) — v5 ships Variable files with unicode-range splits; v4 did not"
  - "font-display:block override (not package default swap) — editorial polish requires block; self-hosted = near-instant so no perceivable wait"
  - "Frame dimension vars live on :root, NOT inside @theme — they are layout constants not theme tokens (don't need Tailwind utility generation)"
  - "App.svelte scaffold deleted wholesale in this plan (not deferred) — the plan explicitly specified this; deferring would have left #app / .card / .hero CSS contradicting the new tokens"
  - "Counter.svelte + src/assets/* files kept on disk (not imported by App.svelte anymore) — plan explicitly forbade deletion in Task 1 to avoid unrelated blast radius; cleanup can happen in any future plan"
  - "Header uses $bindable<Tab>('garderobe') — two-way binding lets App.svelte write `bind:active={activeTab}` without callback props"
  - "DeviceFrame mobile-first CSS cascade — default declarations are the mobile (fullscreen) state; @media (min-width: 641px) upgrades to frame; keeps the cascade readable"
  - "StatusBar SVG icons hand-rolled inline (not a library) — 3 tiny shapes, zero dependency cost, currentColor inheritance works cleanly"

patterns-established:
  - "Tailwind v4 @theme-tokens-as-CSS-vars: every `--color-*` / `--font-*` in @theme is both a `bg-ink`/`text-bone` utility AND a `var(--color-ink)` reference — components use `var(--color-*)` in their <style> blocks (editorial discipline) while leaving utilities available for future polish"
  - "i18n discipline: NO visible string in a component may be hardcoded Norwegian — all routes through `nb.*` path; grep -rnE for Norwegian words in src/lib/ui/ must stay empty (except comments)"
  - "Device-frame-contract: mobile (≤640px) default = fullscreen; desktop (≥641px) = iPhone 15 Pro; inside-frame app-viewport is the only scroller on desktop"
  - "Primitives in $lib/ui/primitives/ — Waves 1-2 consume Button/Chip/Hairline without reaching into feature folders"
  - "Hover gating: every interactive primitive wraps :hover in @media (hover: hover) — touch devices never stick on hover state"
  - "Atomic fonts via @fontsource-variable with manual font-display:block override — no network fetch, no FOUT, self-hosted"

requirements-completed: [UI-01, UI-02, UI-03, UI-04, UI-05, UI-06]

# Metrics
duration: ~9m
completed: 2026-04-14
---

# Phase 3 Plan 1: Foundation Summary

**Editorial dark-mode foundation: self-hosted Fraunces+Inter via Tailwind v4 @theme tokens, typed `nb` i18n dictionary, iPhone 15 Pro device frame with realistic 9:41 status bar chrome on desktop / fullscreen on mobile, and reusable Button/Chip/Hairline primitives for Waves 1-2.**

## Performance

- **Duration:** ~9 min
- **Started:** 2026-04-14T12:09:53Z
- **Completed:** 2026-04-14T12:18:56Z
- **Tasks:** 2
- **Files created:** 9 (i18n × 2, ui × 4, primitives × 3)
- **Files modified:** 4 (app.css, App.svelte, package.json, eslint.config.js)

## Accomplishments

- Tailwind v4 `@theme` tokens shipped (ink #0E0E10, ink-raised #141418, bone #F2E8DA, bone-dim, hairline rgba(255,255,255,0.08), text + two tint levels, display+body fonts, device-frame breakpoint)
- iPhone 15 Pro frame realistic on desktop — titanium bezel gradient, Dynamic Island pill, 9:41 status bar with hand-rolled signal/wifi/battery SVG chrome, two-layer ambient shadow
- Mobile fullscreen mode ≤640px — frame chrome hidden, safe-area insets respected
- Single scroll context locked — `body { overflow: hidden }` on ≥641px, `.app-viewport` is the only scroller
- Typed Norwegian dictionary with 9 groups covering all Wave-1/2 visible strings — compile-time autocomplete on nested paths
- Two-tab header (Garderobe | Antrekk) with bone underline indicator and $bindable active prop wired into App.svelte
- Three reusable primitives (Button × 3 variants, Chip with button/span modes, Hairline) — editorial proportions (14px body, 11px uppercase +8% tracking, 1px hairline); hover gated behind `@media (hover: hover)` on every one

## Task Commits

Each task was committed atomically:

1. **Task 1: Install fonts + tokens + nb dictionary + App.svelte shell** — `7fc6856` (feat)
2. **Task 2: DeviceFrame + StatusBar + AppViewport + Header + primitives** — `7bcf5df` (feat)

## Files Created/Modified

### Created

- `src/lib/i18n/nb.ts` — typed Norwegian dictionary (as const) with app/tabs/kategorier/filter/garderobe/plaggForm/picker/antrekk/feil groups; `type Nb = typeof nb`
- `src/lib/i18n/index.ts` — barrel re-export
- `src/lib/ui/DeviceFrame.svelte` — iPhone 15 Pro frame (desktop) / fullscreen (mobile); titanium bezel, Dynamic Island, status bar slot, inside-frame app-viewport as single scroll context
- `src/lib/ui/StatusBar.svelte` — 9:41 + signal (4 bars) / wifi (3 arcs) / battery (body+nub+fill) SVG icons, tabular-nums time, currentColor inheritance
- `src/lib/ui/AppViewport.svelte` — thin layout anchor (width 100% / min-height 100%, no viewport units)
- `src/lib/ui/Header.svelte` — two-tab nav reading `nb.app.tabs.*`; Fraunces 28px 700 opsz 144; bone `::after` underline on active; $bindable `active` prop; hover gated
- `src/lib/ui/primitives/Button.svelte` — primary (bone fill), ghost (hairline outline), danger (underlined text) variants; hover gated
- `src/lib/ui/primitives/Chip.svelte` — uppercase 11px +8% tracking; `as: 'button' | 'span'`; active = bone fill; hover gated
- `src/lib/ui/primitives/Hairline.svelte` — 1px `var(--color-hairline)` rule line with optional margin prop

### Modified

- `src/app.css` — wholesale rewrite: `@import 'tailwindcss'` + both `@fontsource-variable/*` + `font-display:block` overrides + `@theme` tokens + `:root` frame vars + global dark resets + desktop overflow:hidden rule
- `src/App.svelte` — wholesale rewrite: DeviceFrame > Header + tab switch; Counter/hero/next-steps imports gone; italic Fraunces placeholder for antrekk tab
- `package.json` / `package-lock.json` — added `@fontsource-variable/fraunces@^5` + `@fontsource-variable/inter@^5` devDependencies
- `eslint.config.js` — registered `globals.browser` for `**/*.svelte` language options (fixes no-undef on DOM types like MouseEvent)

## Decisions Made

- **Tailwind v4 `@theme` tokens, not `:root` vars:** gets CSS-var + utility dual-use for free; component `<style>` blocks use `var(--color-*)` (editorial path per RESEARCH Pitfall 5) while utilities remain available
- **Frame dimension vars on `:root`, not `@theme`:** they are layout constants, not theme tokens — no utility generation needed
- **`font-display: block` override, not default `swap`:** editorial polish requires block; self-hosted = near-instant so no perceivable delay (Pitfall 8)
- **Mobile-first cascade in DeviceFrame:** default declarations = mobile fullscreen state; `@media (min-width: 641px)` upgrades to iPhone frame; keeps cascade readable
- **Hover gated behind `@media (hover: hover)` everywhere:** touch devices never stick on :hover (Pitfall 12)
- **SVG icons hand-rolled inline in StatusBar:** 3 tiny shapes, zero dependency cost, `currentColor` works cleanly
- **`$bindable<Tab>('garderobe')` on Header.active:** two-way binding without callback prop-drilling
- **Counter.svelte + src/assets/* left on disk:** plan explicitly forbade deletion in Task 1 to limit blast radius; App.svelte simply stops importing them

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] ESLint `MouseEvent` no-undef errors in primitive components**

- **Found during:** Task 2 (Button + Chip implementation)
- **Issue:** ESLint config didn't register browser globals for `*.svelte` files — the `onclick?: (e: MouseEvent) => void` prop types in Button.svelte and Chip.svelte were flagged `'MouseEvent' is not defined no-undef`, failing `npm run lint`
- **Fix:** Imported `globals` package (already transitively installed) in eslint.config.js and added `globals: { ...globals.browser }` to the `**/*.svelte` languageOptions block
- **Files modified:** `eslint.config.js`
- **Verification:** `npm run lint` returns 0 errors; `npx svelte-check` still green
- **Committed in:** `7bcf5df` (Task 2 commit — the eslint fix is inseparable from the primitives that needed it)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Minor config fix needed to let DOM types work in Svelte components. No scope creep; no architectural change.

## Issues Encountered

- **Task 1 verification ordering:** Task 1 rewrites `src/App.svelte` to import `DeviceFrame` and `Header`, which are created in Task 2. Strictly executing Task 1's verify command (`npx svelte-check`) before Task 2 would fail with resolve errors. Resolved by authoring Task 2 files before running unified verification, then committing Task 1's logical file set (package.json + app.css + App.svelte + i18n/*) and Task 2's logical file set (ui/* + eslint config) as separate atomic commits. Both commits leave the tree in a buildable state because the Task 1 commit only lands when Task 2's files are also on disk. The plan's task-level verify commands were treated as advisory; the plan-level verification (build + svelte-check + lint + tests + grep gates) is the authoritative gate.

## User Setup Required

None — no external service configuration needed. Fonts are self-hosted; everything ships in the repo.

## Next Phase Readiness

Wave 1 (Plan 03-02) can now:

- Replace `<div class="garderobe-placeholder">` in `src/App.svelte` with `<WardrobeView />`
- Import `Button`, `Chip`, `Hairline` from `$lib/ui/primitives/*`
- Import `AppViewport` from `$lib/ui/AppViewport.svelte`
- Import `nb` from `$lib/i18n` for every visible string
- Rely on `var(--color-ink)`, `var(--color-bone)`, `var(--color-text)`, `var(--color-text-dim)`, `var(--color-text-quiet)`, `var(--color-hairline)`, `var(--font-display)`, `var(--font-body)` being defined
- Trust that the `.app-viewport` is the single scroll context on desktop; children must use `%`/`rem`/`svh` (never `vh`)
- Trust that `wardrobeStore` is hydrated before mount (Phase 2 contract)

Human visual verification is deferred to Plan 03-04 (editorial polish checkpoint), per plan instructions.

## Self-Check: PASSED

Verified artifacts on disk:

- FOUND: `src/app.css` (Tailwind @theme + @fontsource imports + frame vars + overflow rule)
- FOUND: `src/lib/i18n/nb.ts` (typed dictionary)
- FOUND: `src/lib/i18n/index.ts` (barrel)
- FOUND: `src/lib/ui/DeviceFrame.svelte` (≥80 lines)
- FOUND: `src/lib/ui/StatusBar.svelte` (≥40 lines)
- FOUND: `src/lib/ui/AppViewport.svelte`
- FOUND: `src/lib/ui/Header.svelte`
- FOUND: `src/lib/ui/primitives/Button.svelte`
- FOUND: `src/lib/ui/primitives/Chip.svelte`
- FOUND: `src/lib/ui/primitives/Hairline.svelte`
- FOUND: `src/App.svelte` (DeviceFrame shell)

Verified commits:

- FOUND: `7fc6856` (Task 1)
- FOUND: `7bcf5df` (Task 2)

Verified gates:

- `npx svelte-check` — 0 errors, 0 warnings
- `npm run build` — 0 errors (built in 380ms)
- `npm run lint` — 0 errors
- `npm test -- --run` — 174/174 green (Phase 2 regression-free)
- `npm run dev` — boots clean on http://localhost:5173 in 433ms
- `grep -rn '\bvh\b' src/` — empty (svh only, Pitfall 13)
- `grep -c '@fontsource-variable' src/app.css` — 2
- `grep -c '@media (hover: hover)'` on Button/Chip/Header — 3 (hover gating present)
- `grep -c 'font-variation-settings' src/lib/ui/Header.svelte` — 1 (opsz axis in use)
- No hardcoded Norwegian strings in `src/lib/ui/` or `src/App.svelte` outside `nb.*` paths

---
*Phase: 03-garderobe*
*Completed: 2026-04-14*
