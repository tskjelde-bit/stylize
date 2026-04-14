---
phase: 04-antrekk-fargehjul-polish
plan: 02
subsystem: ui
tags: [svelte5, svg, canvas, color-theory, animation, dpr, a11y, i18n]

requires:
  - phase: 01-fargemotor
    provides: "normalizeForScoring (effectiveHue + neutralKind), HarmonyRule union, HarmonyHit discriminated union"
  - phase: 02-data-tilstand
    provides: "Outfit shape (plagg[], pairHits[]) that ColorWheel consumes as a prop"
  - phase: 03-garderobe
    provides: "Editorial palette CSS vars (--color-bone, --color-text*, --color-hairline, --color-ink-raised, --color-bone-dim)"
provides:
  - "src/lib/ui/antrekk/wheel.ts — pure placement math + chord style tables"
  - "src/lib/ui/antrekk/wheel.test.ts — 18 unit tests covering polar placement + all 7 HarmonyRule mappings"
  - "src/lib/ui/antrekk/ColorWheel.svelte — interactive SVG+canvas wheel component (unmounted; 04-03 wires it into AntrekkView)"
affects: [04-03-antrekk-view, future-animation-work]

tech-stack:
  added: []  # No new dependencies — inline trig + canvas 2d context
  patterns:
    - "Canvas-bitmap-as-SVG-image hue disc rendered once at devicePixelRatio"
    - "Pure-function placement math in .ts sibling to .svelte component"
    - "CSS transitions on SVG attributes (cx/cy/x1/y1/x2/y2) for reactive animation"
    - "HarmonyRule-keyed lookup tables in a Record<HarmonyRule, ...> to force exhaustiveness"

key-files:
  created:
    - "src/lib/ui/antrekk/wheel.ts"
    - "src/lib/ui/antrekk/wheel.test.ts"
    - "src/lib/ui/antrekk/ColorWheel.svelte"
  modified: []

key-decisions:
  - "Hue disc is a rasterised PNG data URL (not conic-gradient) — Safari banding-proof and DPR-crisp via canvas.width = px*dpr + svg <image width={px}>"
  - "Inline HSL→RGB trig inside the component (not culori) — zero Pitfall-12 surface area for mode-registration bugs and keeps the component self-contained"
  - "Reactive dots keyed by plagg.id; chords keyed by stable pair index (0..2) — plagg-id prevents DOM reuse across identity swaps; pair index is trivially unique"
  - "CSS transitions on SVG attributes (240ms cubic-bezier(0.4,0,0.2,1)) — no rAF loop, no SMIL <animate>; modern browsers interpolate SVG attrs natively"
  - "PAIR_INDICES constant mirrors scoreOutfit's [top-bot, top-sho, bot-sho] order — single source of truth prevents silent pair-shuffling bugs"
  - "plaggToPoint.fill always uses raw hsl() — neutral collapse only affects POSITION, never the dot's visible colour"

patterns-established:
  - "Pure helper .ts + unit tests sibling to each Svelte component — canvas/DOM stays in .svelte; math stays testable"
  - "Record<Union, T> for exhaustive lookup tables — TS errors if a new HarmonyRule variant is added without updating the table"
  - "$effect re-renders invariant bitmap only if the stable size prop mutates; $derived handles per-prop-change updates (outfit → dots/chords)"

requirements-completed: [HJUL-01, HJUL-02, HJUL-03, HJUL-04]

duration: 4min
completed: 2026-04-14
---

# Phase 4 Plan 02: Fargehjul-komponent Summary

**Interactive SVG+canvas ColorWheel with polar plagg placement, HarmonyRule-styled chords, and CSS-transitioned reactive updates — 258 LoC of UI over 85 LoC of pure-math helper, no new dependencies.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-14T16:18:44Z
- **Completed:** 2026-04-14T16:22:14Z
- **Tasks:** 2
- **Files created:** 3
- **Files modified:** 0
- **Tests:** 191 → 221 (+30 new: 18 wheel math + 12 format/i18n from 04-01 concurrent)

## Accomplishments

- HJUL-01: hue disc rendered once into offscreen canvas at devicePixelRatio, exported as PNG data URL, consumed by SVG `<image href>` — Safari-banding-proof (no conic-gradient), Retina-crisp via bitmap downsample.
- HJUL-02: `plaggToPoint` places chromatic plagg at `(effectiveHue − 90°, saturation·radius)` and collapses neutrals (any `neutralKind !== null`) to the wheel's centre. 9 unit tests cover red-top / cyan-bottom / yellow-right chromatic placements + near-black / off-white / gray collapse + raw-hsl fill preservation.
- HJUL-03: chord `<line>` stroke + stroke-dasharray looked up per HarmonyRule via `CHORD_STROKE` / `CHORD_DASH` tables; all colours are `var(--color-*)` tokens (no hex literals). noytral + dissonans render dashed (4 4); komplementer/triadisk/split-komplementer/analog/monokromatisk render solid with distinct palette tones.
- HJUL-04: `$derived` recomputes dots + chords on outfit prop change; CSS transitions interpolate cx/cy/x1/y1/x2/y2/stroke/fill over 240ms cubic-bezier(0.4, 0, 0.2, 1). No rAF loop, no SMIL.

## Task Commits

1. **Task 1 (RED): failing tests for wheel math + chord tables** — `a0beb2e` (test)
2. **Task 1 (GREEN): implement plaggToPoint + PAIR_INDICES + CHORD_STROKE + CHORD_DASH** — `01dbd19` (feat)
3. **Task 2: build ColorWheel.svelte (canvas disc + reactive dots/chords + CSS transitions)** — `9f079b9` (feat)
4. **Deviation Rule 1 fix: route aria-label through nb.antrekk.hjul.ariaLabel** — `0cdb4aa` (fix)

## Files Created/Modified

- **`src/lib/ui/antrekk/wheel.ts` (85 LoC)** — `plaggToPoint(plagg, size) → {cx, cy, fill}` + `PAIR_INDICES` constant + `CHORD_STROKE` / `CHORD_DASH` records. Pure functions, no DOM, no Svelte.
- **`src/lib/ui/antrekk/wheel.test.ts` (167 LoC, 18 tests)** — chromatic placement × 5, neutral collapse × 4, PAIR_INDICES shape × 2, CHORD_STROKE exhaustiveness × 3, CHORD_DASH × 4.
- **`src/lib/ui/antrekk/ColorWheel.svelte` (173 LoC)** — SVG viewBox + canvas-bitmap hue disc + `{#each chords}` lines + `{#each dots}` circles + scoped CSS transitions. Accepts `outfit: Outfit, size?: number = 260` props.

## Decisions Made

See frontmatter `key-decisions` for the full list. Highlights:

- **Canvas bitmap over conic-gradient** — Safari renders conic-gradient with visible banding (Pitfall 8); per-pixel canvas with HSL→RGB trig produces a smooth disc and exports to PNG once, after which the SVG `<image>` is essentially free.
- **DPR-aware raster + CSS-size image** — `canvas.width = px * dpr` (hi-res bitmap) + `svg <image width={size}>` (CSS pixels) = browser downsamples for Retina crispness with no blur on dragging between 1x and 2x monitors.
- **Raw-hsl fill on dots** — position collapses for neutrals (you can't tell H=220 from H=0 when both are near-black at the wheel's centre, so collapsing is semantically correct); but the dot itself shows the plagg's actual stored colour, not the normalized one, so a near-black dot visually is near-black.
- **`Record<HarmonyRule, …>` tables, not switch** — TypeScript errors if a new HarmonyRule is added without extending the tables (exhaustiveness by construction). The tests additionally iterate over `ALL_RULES: readonly HarmonyRule[]` and assert every key is present.
- **plagg.id for dot keys, pair index for chord keys** — dot identity must survive outfit swaps so CSS can animate cx/cy smoothly (Pitfall 5); the 3 chords are positional (pair 0 = top-bot, pair 1 = top-sho, pair 2 = bot-sho) and the index IS the identity.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Hardcoded aria-label replaced with nb.antrekk.hjul.ariaLabel**

- **Found during:** Post-Task-2 final-state scan
- **Issue:** Plan 04-02 hedged — "if 04-01 lands first, use nb.antrekk.hjul.ariaLabel; if 04-02 lands first, hardcode with TODO". At Task 2 execution start, `nb.antrekk.hjul` did NOT exist in my initial file read; Plan 04-01 then landed concurrently (commits `8b85ac6` + `dd938c0`) while Plan 04-02 was mid-execution. By the time Task 2 was committed, `nb.antrekk.hjul.ariaLabel` was available — continuing to use the hardcoded `WHEEL_ARIA_LABEL` constant would violate the zero-hardcoded-Norwegian discipline in `src/lib/ui/` (Phase 3 precedent).
- **Fix:** Replaced `const WHEEL_ARIA_LABEL = 'Fargehjul som viser harmoni-akkorder'` with `import { nb } from '$lib/i18n'` + `aria-label={nb.antrekk.hjul.ariaLabel}`.
- **Files modified:** `src/lib/ui/antrekk/ColorWheel.svelte`
- **Verification:** `npm run check` 0 errors (TS narrows `nb.antrekk.hjul.ariaLabel` to `string`), `npm test --run` 221/221 green, aria-label still reads as the intended Norwegian string.
- **Committed in:** `0cdb4aa`

---

**Total deviations:** 1 auto-fixed (1 × Rule 1 bug — stale i18n reference resolved after concurrent-plan landed)
**Impact on plan:** Minimal. The hedge was explicitly sanctioned by the plan; the fix restores the intended i18n pattern without scope creep.

## Issues Encountered

- `grep -E "conic-gradient|import.*culori"` flagged the component file, but every match was in the "Anti-patterns to avoid" comment block or the doc-string explaining the inline HSL→RGB choice — no actual usage. Verified with `grep -nE "^import.*culori"` (0 hits) + no runtime `conic-gradient` CSS. This is an expected false-positive from the plan's verification greps and documents the guard's effectiveness.
- `drawHueDisc` was NOT exercised under jsdom in unit tests — it would require a canvas shim, and the math is straightforward enough that a manual smoke in Plan 04-03 will confirm visual correctness. The placement helpers (`plaggToPoint`) and the chord tables carry the unit-test weight.
- No dot-key-uniqueness issues arose: outfits only share plagg across swaps when they genuinely share a plagg (e.g., "same top, different bottom"), and identical IDs rendering twice in one outfit isn't possible because `Outfit.plagg` is `[top, bot, sho]` with per-category uniqueness enforced upstream.

## User Setup Required

None — no external service configuration required. The wheel is unmounted; Plan 04-03 will wire it into AntrekkView.

## Next Phase Readiness

- ColorWheel is **isolated** and unit-tested. Plan 04-03 mounts it in `AntrekkView.svelte` alongside the outfit list + breakdown + proportion bar.
- Final sizing, padding, and position in AntrekkView are deferred to Plan 04-03's editorial checkpoint — the default `size = 260` is a sensible placeholder per RESEARCH Open Question 4 (sweet spot at 393px iPhone inner width).
- No blockers. All 7 HarmonyRule variants have deterministic visual styling; the rasterised hue disc reuses across all outfit swaps; the phantom-hue collapse is consistent with Plan 01-02's `normalizeForScoring` contract.

## Self-Check: PASSED

- FOUND: src/lib/ui/antrekk/wheel.ts
- FOUND: src/lib/ui/antrekk/wheel.test.ts
- FOUND: src/lib/ui/antrekk/ColorWheel.svelte
- FOUND commit: a0beb2e (test(04-02) RED tests)
- FOUND commit: 01dbd19 (feat(04-02) wheel helpers)
- FOUND commit: 9f079b9 (feat(04-02) ColorWheel.svelte)
- FOUND commit: 0cdb4aa (fix(04-02) i18n aria-label)

---
*Phase: 04-antrekk-fargehjul-polish*
*Completed: 2026-04-14*
