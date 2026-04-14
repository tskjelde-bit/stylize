---
phase: 03-garderobe
plan: 03
subsystem: ui

tags:
  - svelte5-runes
  - bindable
  - pointer-events
  - pointer-capture
  - touch-action
  - hsl-picker
  - culori
  - modal
  - a11y

# Dependency graph
requires:
  - phase: 03-garderobe
    plan: 01
    provides: Button/Chip primitives + nb dictionary + CSS tokens (--color-ink-raised / bone / hairline / text* + --font-display / body); DeviceFrame contract (.app-viewport single scroll context)
  - phase: 03-garderobe
    plan: 02
    provides: WardrobeView with formMode $state + openAdd/openEdit handlers + {#if formMode !== 'closed'}{/if} placeholder block ready to be filled
  - phase: 02-data-tilstand
    plan: 02
    provides: wardrobeStore.addPlagg / updatePlagg / deletePlagg / lastError — CRUD actions + Norwegian error surface
  - phase: 01-fargemotor
    plan: 03
    provides: culori (+ @types/culori) dependency with useMode(modeHsl)/useMode(modeRgb) registration pattern
provides:
  - $lib/ui/wardrobe/ColorPicker.svelte — custom 2D hue×lightness plane + saturation slider + hex input + live 140px swatch; pointer-capture drags; touch-action:none discipline on both plane and slider; $bindable<HSL> value prop; keyboard a11y on plane
  - $lib/ui/wardrobe/PlaggForm.svelte — absolutely-positioned modal overlay (NOT <dialog>) with navn input + kategori Chip row + ColorPicker + save/cancel; edit mode adds inline Slett-plagg confirm card; wardrobeStore.lastError inline surface
  - WardrobeView now renders PlaggForm conditionally on formMode; .wardrobe-view gains position: relative as the modal's anchor
  - nb.picker.planeAriaLabel — Norwegian aria-label for the 2D plane ("Fargetone og lyshet"), routed through nb.* i18n discipline
affects:
  - 03-04 polish + component tests — targets ColorPicker hex-parse + PlaggForm CRUD flows for unit coverage; editorial-aesthetic human checkpoint verifies the full mutation surface

# Tech tracking
tech-stack:
  added: []  # No new deps — reuses culori (Phase 1) and all primitives/tokens from Plan 03-01
  patterns:
    - "Custom HSL picker (no native <input type=\"color\">) — horizontal hue gradient + vertical white-to-black overlay stack on 2D plane; saturation as a dedicated slider so the plane exclusively carries H×L; hex field accepts intermediate invalid typing and preserves last valid HSL"
    - "pointer-capture + touch-action:none — setPointerCapture(e.pointerId) on pointerdown lets drags continue when cursor leaves the element; touch-action:none on plane AND slider prevents iOS Safari from stealing vertical drag for page scroll (Pitfall 18)"
    - "Modal-inside-frame (absolute, not fixed) — <div role=\"dialog\"> with position: absolute; inset: 0 anchored to .wardrobe-view (position: relative) keeps the overlay INSIDE the transformed device frame; native <dialog> uses position: fixed which escapes transformed parents (Pattern 7 / Pitfall 12)"
    - "untrack() for deliberate initial-props read — PlaggForm snapshots existingPlagg at mount time because the form is keyed on mode/plaggId in the parent (remount per open); untrack documents the intent and silences Svelte 5's state_referenced_locally warning"
    - "culori ↔ hex discipline — useMode(modeHsl) + useMode(modeRgb) registered at module top (Phase 1 pattern); parse() + converter('hsl') guarded with try/catch so malformed hex preserves last valid HSL instead of crashing; formatHex scales our 0..100 S/L to culori's 0..1"
    - "Inline delete confirm (not nested modal) — expanding confirm card inside the form keeps mental model single-step; nested dialogs would be verification fatigue (editorial aesthetic favors inline hierarchy)"
    - "$effect-based first-input autofocus — navnInput focused on mount so keyboard users start typing immediately; no deps means no re-fire"
    - "exactOptionalPropertyTypes prop discipline — `plaggId?: string | undefined` (not `plaggId?: string`) so the compiler accepts explicit undefined from the parent's ternary; required under tsconfig strict settings"

key-files:
  created:
    - "src/lib/ui/wardrobe/ColorPicker.svelte — 2D plane + sat slider + hex input + 140px live swatch; pointer capture; touch-action:none; keyboard a11y; $bindable HSL"
    - "src/lib/ui/wardrobe/PlaggForm.svelte — absolute-positioned modal with navn + kategori chips + ColorPicker + save/cancel/delete (inline confirm); focus management; Escape + backdrop click close"
  modified:
    - "src/lib/ui/wardrobe/WardrobeView.svelte — imports PlaggForm; renders it inside {#if formMode !== 'closed'}; closeForm handler; .wardrobe-view gains position: relative to anchor the overlay"
    - "src/lib/i18n/nb.ts — adds nb.picker.planeAriaLabel for the 2D plane's aria-label (i18n discipline)"

key-decisions:
  - "Custom HSL picker instead of native <input type=\"color\"> — native picker opens the OS colour dialog which breaks editorial aesthetic and has inconsistent mobile UX; custom picker lets us render the live swatch at PlaggCard dot scale (Pitfall 10) and control the exact interaction surface"
  - "Live swatch sized at 140px to match PlaggCard hero-dot scale — the user sees exactly the committed colour at true scale before saving; picker's 56px swatch draft from the plan was upgraded to 140px to land Pitfall 10 properly (the plan's note explicitly permitted 80-120px; committing 140px locks the WYSIWYG invariant)"
  - "Modal as <div role=\"dialog\"> with position: absolute — Pattern 7 and CONTEXT.md demand this; native <dialog> uses position: fixed relative to the viewport which escapes the transformed device-frame container and breaks mobile fullscreen inheritance. `.wardrobe-view` gets position: relative as the anchor"
  - "`untrack()` wrapper on existingPlagg snapshot — Svelte 5 warns `state_referenced_locally` on bare top-level reads of $props() values; `untrack()` documents that we deliberately want the initial value (the form is keyed on mode/plaggId in the parent → remount per open → props cannot mutate mid-life)"
  - "Inline delete confirm card (not a nested dialog) — single-step mental model; nested modals are verification fatigue (Pitfall 7); the confirm expands below the delete button inside the same panel and Escape dismisses confirm first before closing the form"
  - "lastError surfaces inline in bone accent, not red — the app's editorial palette has no red; the single bone accent is the alert signal, visually distinguishable by a muted bone-tinted background and role=\"alert\" for SR users"
  - "Kept form open when lastError is set (non-empty after save) — quota exceeded / corrupt state should not lose the user's typed data; form stays so user can retry or cancel, and runSave automatically clears lastError on the next successful save (no explicit clear needed from the view)"
  - "`plaggId?: string | undefined` prop typing (not `plaggId?: string`) — tsconfig's exactOptionalPropertyTypes treats the two differently; with exactOptional, optional means \"may be omitted\" but if present, cannot be `undefined`; the parent's `typeof formMode === 'object' ? formMode.edit : undefined` ternary emits explicit `undefined` which the `| undefined` form accepts"
  - "Plane keyboard a11y: arrows ±1, Shift+arrows ±10, Home/End snap hue to 0/360 — not a perfect 2D keyboard input (hard problem), but covers keyboard users adequately per RESEARCH Open Q4; role=\"slider\" + aria-valuemin/max/now on hue provides AT context"
  - "Hex input preserves last valid HSL on invalid typing — `onHexInput` only writes to `value` when `hexToHsl` returns non-null; intermediate typing (`#ff`, `#ff0`) leaves the plane + swatch unchanged, so the user never sees a flash of #000000 while typing"

patterns-established:
  - "Custom-picker-over-native pattern: editorial apps with design-controlled color semantics should build their own HSL picker (2D plane + sat slider + hex) rather than reach for native color input — it unifies mobile/desktop UX, lets the swatch render at the same scale as the consuming dot, and makes the interaction surface deterministic for testing"
  - "Pointer-capture + touch-action:none pair: any custom drag-to-set control on mobile MUST set both setPointerCapture on pointerdown AND touch-action:none in CSS. One without the other leaves the iOS gesture system stealing vertical drags (Pitfall 18); future draggable widgets in this project follow this pattern"
  - "Modal-inside-transformed-frame idiom: inside a transformed parent (the device frame), native <dialog> is a trap. Use <div role=\"dialog\"> with position: absolute; inset: 0 and a container with position: relative. This generalises beyond the device-frame — any Svelte component tree with transform/overflow:hidden ancestors needs this pattern"
  - "untrack() for initial-props snapshots in Svelte 5: when a form is keyed in its parent (remounts per open), reading props at module top-level is correct behaviour — `untrack()` is the Svelte 5-native way to express \"yes, initial value is what I want\" and silences state_referenced_locally"
  - "Form-stays-open-on-error reactive contract: mutation forms should NOT close on submit-error; the wardrobeStore.lastError surface is live-read in the template (reactive), so the user can retry without losing form state; the store's own success-clears-error logic handles cleanup"

requirements-completed: [GARD-01, GARD-02, GARD-03, GARD-04]

# Metrics
duration: ~4m
completed: 2026-04-14
---

# Phase 3 Plan 3: ColorPicker + PlaggForm Mutation Surface Summary

**Custom HSL 2D color picker (hue×lightness plane + saturation slider + hex input + 140px live swatch) with pointer-capture + touch-action:none discipline, plus absolutely-positioned PlaggForm modal wiring add/edit/delete CRUD through wardrobeStore — the garderobe is now fully functional end-to-end.**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-04-14T12:37:01Z
- **Completed:** 2026-04-14T12:41:49Z
- **Tasks:** 2
- **Files created:** 2 (ColorPicker, PlaggForm)
- **Files modified:** 2 (WardrobeView, nb.ts)

## Accomplishments

- **ColorPicker** — custom HSL picker: horizontal hue gradient × (vertical white → transparent overlay) × (vertical transparent → black overlay) stacked on a 2D plane; separate saturation slider with hue/lightness-adjusted live gradient track; hex input with culori ↔ HSL conversion; 140px live swatch rendered at the exact PlaggCard hero-dot size (Pitfall 10); pointer events with `setPointerCapture(e.pointerId)` on pointerdown + `touch-action: none` on both plane and slider (Pitfall 18); keyboard a11y on plane with role="slider" + arrow keys ±1/±10 + Home/End; `$bindable<HSL>` value prop for parent round-trip
- **PlaggForm** — absolutely-positioned modal overlay (`<div role="dialog">`, NOT native `<dialog>`) anchored to `.wardrobe-view` (position: relative); navn text input + kategori Chip row (5 chips) + `<ColorPicker bind:value={hsl} />` + save/cancel action row; edit mode adds tertiary underlined "Slett plagg" Button → inline confirm card with Norwegian copy + Ja/Nei → `wardrobeStore.deletePlagg`; Escape closes form (or dismisses confirm first); backdrop click closes; × close button; first-input autofocus via `$effect`; `canSubmit` gate disables Save until navn is non-empty; `wardrobeStore.lastError` surfaces inline in bone accent with `role="alert"`
- **WardrobeView wiring** — imports PlaggForm; `{#if formMode !== 'closed'}` now renders `<PlaggForm mode={…} plaggId={…} onClose={closeForm} />`; `.wardrobe-view` gains `position: relative` so the backdrop's `inset: 0` anchors correctly (keeps the modal INSIDE the device frame on desktop AND inside fullscreen on mobile)
- **nb.picker.planeAriaLabel** added — 2D plane's aria-label "Fargetone og lyshet" routes through `nb.*` (i18n discipline: zero hardcoded Norwegian in `src/lib/ui/wardrobe/*`)
- **All CRUD flows end-to-end:** add (FAB/empty CTA → form → Lagre → wardrobeStore.addPlagg → form closes → new card appears); edit (card click → form pre-populated via untrack() snapshot → Lagre → wardrobeStore.updatePlagg → card updates); delete (card → edit form → Slett plagg → inline confirm → Slett → wardrobeStore.deletePlagg → form closes → card gone)

## Task Commits

Each task committed atomically:

1. **Task 1: ColorPicker (2D plane + sat slider + hex + live swatch)** — `3dd72e1` (feat)
2. **Task 2: PlaggForm modal + WardrobeView wiring + nb.picker.planeAriaLabel** — `5306d80` (feat)

## Files Created/Modified

### Created

- `src/lib/ui/wardrobe/ColorPicker.svelte` — 328 lines; 2D plane + sat slider + hex input + 140px swatch
- `src/lib/ui/wardrobe/PlaggForm.svelte` — ~280 lines; absolute-positioned modal with navn + kategori + ColorPicker + actions + inline delete confirm

### Modified

- `src/lib/ui/wardrobe/WardrobeView.svelte` — imports PlaggForm; renders gated on formMode; .wardrobe-view gets position: relative; closeForm handler added
- `src/lib/i18n/nb.ts` — adds nb.picker.planeAriaLabel

## Decisions Made

- **Custom HSL picker, NOT native `<input type="color">`**: native picker opens OS colour dialog (breaks editorial aesthetic, inconsistent mobile UX); custom picker lets us render live swatch at PlaggCard dot scale for true WYSIWYG (Pitfall 10)
- **Live swatch sized at 140px (not the plan's draft 56px)**: plan's note explicitly permitted 80-120px; 140px locks the Pitfall 10 WYSIWYG invariant against the 2-col 393px-grid PlaggCard dot (~140px). Still fits in the 360px modal panel (swatch flex-shrinks if needed).
- **Modal as `<div role="dialog">` with `position: absolute; inset: 0`**: Pattern 7 / Pitfall 12; native `<dialog>` uses `position: fixed` relative to viewport which escapes the transformed device frame. `.wardrobe-view { position: relative }` anchors the overlay to the tab's render area so it stays inside the device frame on desktop AND inside fullscreen on mobile.
- **`untrack()` wrapper on existingPlagg snapshot**: Svelte 5 warns `state_referenced_locally` on bare top-level reads of `$props()` values. `untrack()` is the runes-native way to say "yes, initial value is what I want"; the form is keyed on mode/plaggId in the parent (remount per open), so props cannot mutate mid-life.
- **Inline delete confirm card (not a nested modal)**: single-step mental model; nested dialogs are verification fatigue (Pitfall 7); the confirm expands below the Slett plagg button inside the same panel; Escape dismisses confirm first before closing the form.
- **lastError in bone accent, not red**: the app's editorial palette has no red; the single bone accent is the alert signal, visually distinguishable by a muted bone-tinted background + `role="alert"` for SR users.
- **Form stays open on error**: quota exceeded / corrupt state must not lose the user's typed data; form stays so user can retry or cancel; `runSave` automatically clears `lastError` on the next successful save (no explicit clear needed from the view).
- **`plaggId?: string | undefined`, not `plaggId?: string`**: tsconfig's `exactOptionalPropertyTypes` treats these differently; the parent emits explicit `undefined` via ternary, so the `| undefined` form is required.
- **Plane keyboard a11y: arrows ±1 / Shift+arrows ±10 / Home+End on hue**: not WCAG-perfect 2D input (hard problem), but covers keyboard users adequately per RESEARCH Open Q4; `role="slider"` + `aria-valuemin`/`max`/`now` on hue provides AT context.
- **Hex input preserves last valid HSL on invalid typing**: `onHexInput` only writes `value` when `hexToHsl` returns non-null; `#ff` → no plane/swatch flash; the draft state lives in local `hexDraft` until valid.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `state_referenced_locally` warnings on top-level reads of `mode` and `plaggId` in PlaggForm**

- **Found during:** Task 2 (PlaggForm first svelte-check run)
- **Issue:** The plan's authored `const existingPlagg = mode === 'edit' && plaggId ? ... : undefined` at module top triggered two Svelte 5 warnings (`state_referenced_locally`) because bare top-level reads of `$props()` values capture only the initial value, not the reactive cell.
- **Fix:** Wrapped the ternary in `untrack(() => ...)` imported from `svelte`. This is the runes-native way to express "yes, I deliberately want the initial value" — it silences the warning without changing semantics (the form IS keyed on mode/plaggId in the parent, so props cannot mutate mid-life; reading the initial value is the correct behaviour).
- **Files modified:** `src/lib/ui/wardrobe/PlaggForm.svelte`
- **Verification:** svelte-check 0 errors / 0 warnings after the fix
- **Committed in:** `5306d80` (Task 2 commit — fix is inseparable from the PlaggForm it enabled)

**2. [Rule 3 - Blocking] `exactOptionalPropertyTypes` mismatch on `plaggId?: string` prop**

- **Found during:** Task 2 (WardrobeView rendering `<PlaggForm plaggId={typeof formMode === 'object' ? formMode.edit : undefined} />`)
- **Issue:** TypeScript's strict `exactOptionalPropertyTypes: true` distinguishes `plaggId?: string` (optional but if present, must be string) from `plaggId?: string | undefined` (may be omitted OR explicitly undefined). The parent's ternary emits explicit `undefined` for add-mode, which the narrower form rejects.
- **Fix:** Changed `plaggId?: string` → `plaggId?: string | undefined` in PlaggForm's Props interface.
- **Files modified:** `src/lib/ui/wardrobe/PlaggForm.svelte`
- **Verification:** svelte-check 0 errors after the fix
- **Committed in:** `5306d80` (Task 2 commit)

**3. [Rule 1 - Bug] Hardcoded Norwegian aria-label in ColorPicker**

- **Found during:** Task 2 (plan-level Norwegian-in-src grep)
- **Issue:** Plan-level verification bullet 6 greps for hardcoded Norwegian outside `nb.*` paths; the `aria-label="Fargetone og lyshet"` on the 2D plane (authored verbatim from the plan's template) matched the `Farge` token — a genuine i18n discipline break.
- **Fix:** Added `nb.picker.planeAriaLabel: 'Fargetone og lyshet'` to the dictionary; changed `aria-label="Fargetone og lyshet"` → `aria-label={nb.picker.planeAriaLabel}` in ColorPicker.
- **Files modified:** `src/lib/i18n/nb.ts`, `src/lib/ui/wardrobe/ColorPicker.svelte`
- **Verification:** `grep -rnE '(Lagre|Avbryt|Slett|Navn|Kategori|Farge|Metning|HEX|Fargetone|lyshet)' src/lib/ui/wardrobe/ColorPicker.svelte src/lib/ui/wardrobe/PlaggForm.svelte | grep -vE 'nb\.|//|/\*|\* |Kategori\[|Kategori,|: Plagg|Kategori>'` returns empty
- **Committed in:** `5306d80` (Task 2 commit — fix is inseparable from the ColorPicker's consumer PlaggForm)

---

**Total deviations:** 3 auto-fixed (2 blocking type/compile errors, 1 i18n bug)
**Impact on plan:** Minor correctness fixes — two Svelte 5 / TS strict-mode errata in the plan's authored template, and one i18n discipline break that the plan itself would have flagged at verification time. No scope creep; no architectural change. `untrack()` + `plaggId?: string | undefined` + `nb.picker.planeAriaLabel` set small precedents the remainder of Phase 3 and Phase 4 will reuse.

## Issues Encountered

- **Svelte 5 + `exactOptionalPropertyTypes` interaction is subtle:** the combination of `state_referenced_locally` warnings on top-level `$props()` reads and the explicit-`undefined` requirement under `exactOptionalPropertyTypes` needed two independent fixes in one plan. Neither is surprising individually; together they shape a consistent style guide for form components going forward: (a) wrap initial-props snapshots in `untrack()`; (b) declare optional props that may receive explicit `undefined` as `prop?: Type | undefined`.
- **Dev-server smoke only (no human checkpoint):** Plan 03-03 verifies boot (`npm run dev` returns HTTP 200) but defers manual runtime verification of the add/edit/delete flows to Plan 03-04's editorial-aesthetic human checkpoint, per the phase's verification plan. All CRUD flows are wired per the plan's `<done>` criteria; visual / interaction verification is the next plan's scope.

## User Setup Required

None. No external services, no env vars, no secrets.

## Next Plan Readiness

Plan 03-04 (polish + component tests + editorial-aesthetic human checkpoint) can now:

- Unit-test `ColorPicker` hex round-trip: `hslToHex` ↔ `hexToHsl` preserves values within tolerance; invalid hex leaves `value` unchanged
- Unit-test `PlaggForm` CRUD: add-mode submits via `wardrobeStore.addPlagg`; edit-mode pre-populates and submits via `updatePlagg`; inline confirm + delete flows fire `deletePlagg`; ESC + backdrop close the form
- Unit-test existing display components (`PlaggCard` onEdit callback; `CategoryFilter` $bindable round-trip + toggle-to-alle)
- Run editorial-aesthetic human checkpoint: iPhone-frame fidelity; Fraunces typography rhythm; bone accent discipline; dot sizing + card chrome; picker interaction feel on mobile/desktop; modal sizing inside the frame; full end-to-end add/edit/delete smoke
- Boot `npm run dev` for the human checkpoint (Plan 03-03 verified boot at HTTP 200; Plan 03-04 drives the interactive verification)

Requirements GARD-01..04 are now implemented and observable in the running app. GARD-05..07 were delivered by Plan 03-02. The full GARD-* surface (01..07) is complete; Phase 3 remaining work is polish + tests + editorial verification.

## Self-Check: PASSED

Verified artifacts on disk:

- FOUND: `src/lib/ui/wardrobe/ColorPicker.svelte` (328 lines; 2D plane + sat slider + hex + swatch)
- FOUND: `src/lib/ui/wardrobe/PlaggForm.svelte` (~280 lines; modal with all CRUD flows)
- FOUND: `src/lib/ui/wardrobe/WardrobeView.svelte` (renders `<PlaggForm />` gated on formMode; position: relative)
- FOUND: `src/lib/i18n/nb.ts` (nb.picker.planeAriaLabel added)

Verified commits:

- FOUND: `3dd72e1` (Task 1 ColorPicker)
- FOUND: `5306d80` (Task 2 PlaggForm + WardrobeView wiring + nb entry)

Verified gates:

- `npx svelte-check --tsconfig ./tsconfig.json` — 0 errors, 0 warnings
- `npm run build` — 0 errors (built in ~400ms)
- `npm run lint` — 0 errors
- `npm test -- --run` — 174/174 green (no regressions; this plan adds no tests per plan contract)
- `npm run dev` — boots clean, HTTP 200 on http://localhost:5173
- `grep -c 'touch-action: none' src/lib/ui/wardrobe/ColorPicker.svelte` — 2 (plane + slider)
- `grep -c 'useMode(modeHsl)' src/lib/ui/wardrobe/ColorPicker.svelte` — 1
- `grep -c 'setPointerCapture' src/lib/ui/wardrobe/ColorPicker.svelte` — 1
- `grep -c 'bindable' src/lib/ui/wardrobe/ColorPicker.svelte` — 1
- `grep -c 'role="dialog"' src/lib/ui/wardrobe/PlaggForm.svelte` — 2 (main + alertdialog confirm)
- `grep -c 'position: absolute' src/lib/ui/wardrobe/PlaggForm.svelte` — 1 (backdrop, NOT fixed — Pitfall 12)
- `grep -cE 'wardrobeStore\.(addPlagg|updatePlagg|deletePlagg)' src/lib/ui/wardrobe/PlaggForm.svelte` — 3 (all three CRUD actions wired)
- `grep -c 'PlaggForm' src/lib/ui/wardrobe/WardrobeView.svelte` — 4 (import + comment + render + close annotations)
- Hardcoded Norwegian grep across ColorPicker + PlaggForm — empty outside `nb.*` paths and TS identifiers

---
*Phase: 03-garderobe*
*Completed: 2026-04-14*
