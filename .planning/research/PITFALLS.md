# Pitfalls Research

**Domain:** Client-side digital wardrobe + HSL color-harmony engine (mobile-first, Norwegian UI, editorial dark theme, iPhone device-frame presentation)
**Researched:** 2026-04-14
**Confidence:** HIGH for math/storage/platform pitfalls (verified against MDN, WebKit bug tracker, color-science docs); MEDIUM for aesthetic/Norwegian-UX pitfalls (domain experience + ecosystem practice).

Each pitfall below is specific to *this* project. Generic advice ("write tests", "handle errors") is omitted unless it has a domain-specific twist.

---

## Critical Pitfalls

### Pitfall 1: Hue distance computed with plain subtraction (wrap-around bug)

**What goes wrong:**
`Math.abs(h1 - h2)` says red (0°) and magenta (359°) are 359° apart. They are visually identical. Every harmony rule (complementary, analog, triadic, split-complementary) that keys on hue-distance then misfires at the 0°/360° seam. Complementary pairs near the seam (e.g. 10° and 190°) also break because 180° distance can appear as 180° or as -180° depending on sign convention.

**Why it happens:**
Naive port of the "colors are numbers" mental model. Developers forget hue is a circular quantity, not a linear one.

**How to avoid:**
A single canonical helper, used *everywhere*, no exceptions:

```js
// Returns 0..180 — the shorter arc between two hues on the wheel.
const hueDistance = (a, b) => {
  const d = Math.abs(((a - b) % 360 + 360) % 360);
  return d > 180 ? 360 - d : d;
};
```

All harmony checks express thresholds on this 0..180 range (analog ≤ 30°, triad ≈ 120° ± tol, complement ≈ 180° ± tol, split-complement ≈ 150° ± tol).

**Warning signs:**
- Unit tests pass for mid-wheel colors but fail at 350°/10° seam.
- "Red + pink" scores as triadic or complementary instead of analogous.
- Complementary score for (h=10, h=190) differs from (h=190, h=10).

**Phase to address:**
Phase with the harmony-scoring engine (core color math). Add seam-crossing fixtures to the engine test suite before building the UI.

---

### Pitfall 2: Treating HSL as perceptually uniform

**What goes wrong:**
HSL numeric distance does not match perceived distance. Pure red (0°, 100%, 50%) and pink (350°, 100%, 85%) have a 10° hue delta but *look* much closer than, say, (120°, 100%, 50%) green and (130°, 100%, 50%) green. Worse, HSL lightness 50% looks almost-white on yellow and almost-black on blue — so "equal lightness" in HSL gives wildly different visual weight. This makes the 60-30-10 proportion score lie and makes harmony rankings feel wrong to the user.

**Why it happens:**
HSL is convenient (built into CSS, easy to reason about), so it gets treated as a color-science tool. It's a presentation model, not a perceptual one.

**How to avoid:**
Two realistic options:
1. **Pragmatic (recommended v1):** Stay in HSL for hue-based harmony rules (they're rule-based, not perceptual-distance-based — the "rule matched or didn't" semantics survive HSL's flaws). But when computing the 60-30-10 *visual weight* of an outfit, use an OKLCH L component for perceived lightness, not HSL L. Conversion is deterministic and small (~30 lines).
2. **Full perceptual (v2):** Store colors as HSL for editing (user-friendly), but compute every score in OKLCH. Treat HSL as a UX layer only.

Document the choice in ARCHITECTURE.md so future changes don't cross the streams.

**Where this matters for wardrobe outfits specifically:**
- Dominant/accent (60-30-10): perceived visual weight ≠ HSL lightness. A bright yellow sweater is *not* 50% lightness visually — it's near white. Treating it as 50% makes the weight score misread the outfit.
- Monochromatic scoring: "same hue, different L" steps look uneven in HSL (bands cluster in the dark half).
- Neutrality threshold: see Pitfall 3 — a "neutral" beige at L=70% HSL vs L=70% OKLCH are very different calls.

**Warning signs:**
- User says "this outfit doesn't actually look like a 60-30-10 to me" — the math agrees, the eye disagrees.
- Ranking surfaces outfits where the "accent" is actually visually louder than the "dominant."
- Monochromatic outfits that score high look muddy.

**Phase to address:**
Same phase as harmony engine. Make the color-space choice an explicit architectural decision before building scoring.

---

### Pitfall 3: "Neutral" defined only by saturation

**What goes wrong:**
`isNeutral = s < 10%` catches pure grays but misses beige, taupe, cream, navy, charcoal, off-white — colors users overwhelmingly *wear* as neutrals. It also over-catches: a desaturated lime at L=50% passes the threshold but reads as a color, not a neutral. The neutral-harmony rule then under-rewards beige-with-navy (the classic Norwegian-winter combo) and over-rewards muddy-olive-with-muddy-olive.

**Why it happens:**
Saturation alone is a tempting single-number proxy. Real neutrals are a 2D region in HSL (low saturation AND specific lightness bands, with warm/cool split).

**How to avoid:**
Multi-band neutral definition, with each band named and testable:

| Band | Rule (HSL) | Examples |
|------|------------|----------|
| Pure gray | S ≤ 8% | #808080, #cccccc |
| Off-white | L ≥ 90% AND S ≤ 20% | cream, ivory, eggshell |
| Near-black | L ≤ 15% (ignore S) | charcoal, near-black |
| Warm earth | S ≤ 25% AND H ∈ [20°, 50°] AND 25% ≤ L ≤ 80% | beige, taupe, sand, camel |
| Cool earth | S ≤ 25% AND H ∈ [200°, 240°] AND L ≤ 35% | navy, slate |

Treat these as a **typed enum** (`neutralKind: 'gray' | 'off-white' | 'near-black' | 'warm-earth' | 'cool-earth' | null`), not a boolean. The harmony engine can then reason about "warm-earth + cool-earth = classic contrast" vs "pure gray + any = safe base".

**Warning signs:**
- Beige (e.g. H=35, S=20, L=75) is flagged as non-neutral and penalized in scoring.
- A desaturated green (H=100, S=15, L=50) is treated as a neutral.
- User adds a navy blazer and the scorer says "colored" not "neutral."

**Phase to address:**
Harmony engine phase. Write the neutrals classifier as a pure function with a fixture file of ~30 real-world garment colors labeled by a human first.

---

### Pitfall 4: Near-black and near-white edge cases collapse the hue

**What goes wrong:**
At L≈0 or L≈100, hue is numerically present but visually meaningless. A "black" with H=240 and a "black" with H=0 both look black, but the engine treats them as 240° apart and either fires a false-complementary or assigns wildly different harmony scores to two outfits that look identical.

Similarly, picking "white" from a color picker often snaps H to whatever the slider last touched — stored hue is garbage.

**Why it happens:**
HSL hue is undefined/meaningless when S=0 or L is extreme, but the data type still carries a number.

**How to avoid:**
- When L ≤ 10% or L ≥ 95% or S ≤ 5%, coerce the color to a neutral-kind (`near-black` / `off-white` / `gray`) and **ignore its hue** in harmony math.
- Store the raw hue for display/editing, but route all scoring through a normalized view that zeros hue for extremes.
- Snap the color picker: if the user lands in extreme L or low S, force H to a canonical value (e.g. H=0) on save to prevent phantom hues.

**Warning signs:**
- Two visually-black garments score differently against the same third item.
- Outfit with three blacks is scored as "triadic."
- Sort-by-harmony produces non-deterministic ordering across sessions (because stored hue on near-blacks drifts).

**Phase to address:**
Color model / data-layer phase, before scoring. Normalize on write, not on read.

---

### Pitfall 5: 60-30-10 interpreted as "three items" instead of "three proportions"

**What goes wrong:**
Developers read "60-30-10" and build a scorer that requires the outfit to have three items (one top, one bottom, one shoe) and awards the bonus if their colors form a dominant-secondary-accent trio. But the rule is about **visual area ratios**, not about item count. A black suit with a red pocket square is 60-30-10 even with many more than 3 items; a three-item outfit with 33-33-33 visual weight is *not* 60-30-10.

**Why it happens:**
The name sounds like a recipe. The item-count interpretation is trivial to implement. The area-weight interpretation requires estimating garment surface areas.

**How to avoid:**
- Assign each category a rough visual-weight coefficient: top ≈ 0.35, bottom ≈ 0.40, shoes ≈ 0.10, outerwear ≈ 0.50 (worn over top), accessory ≈ 0.05. Multiply by perceived-lightness contribution (from OKLCH L, not HSL L — see Pitfall 2).
- Cluster the outfit's colors into 1–3 visual groups (colors within, say, hueDistance ≤ 15° and |ΔL| ≤ 15% merge).
- Score 60-30-10 bonus by how close the cluster area-ratios match [0.6, 0.3, 0.1], with partial credit for [0.7, 0.3, 0] (60-40 monochrome-dominant) and [0.5, 0.5, 0] (50-50 duotone).
- Document that v1 uses fixed category weights — don't promise per-garment area accuracy without garment images.

**Warning signs:**
- A monochrome black-on-black outfit with a white shoe is *not* ranked above a 33-33-33 clash.
- Scoring gives a 60-30-10 bonus to any three-item outfit regardless of how the weights distribute.
- User adds a fourth item (outerwear) and the 60-30-10 bonus vanishes because "too many items."

**Phase to address:**
Scoring phase, after the harmony-rules engine but before top-10 ranking. Document the category-weight table in ARCHITECTURE.md.

---

### Pitfall 6: Combinatorial blowup with per-pair scoring cost

**What goes wrong:**
Tops × bottoms × shoes is fine at 30³ = 27k combos, survivable at 50³ = 125k, painful at 100³ = 1M. The real cost isn't the combination count — it's the per-combo scoring cost × N². If scoring does array allocations, string formatting for the breakdown, or recomputes hue-distances already computed for another combo, the UI locks up on `addGarment`.

**Why it happens:**
Scoring is written as "for each outfit, compute all pair scores from scratch." Harmony rule evaluation is done in object-heavy, allocating code paths.

**How to avoid:**
- **Precompute a pair-score matrix**: every pair of garment colors has one score, cached in a Map keyed by `min(id1,id2):max(id1,id2)`. Invalidate on add/edit/delete of that specific garment.
- An outfit score is then `pairScore(top,bottom) + pairScore(top,shoe) + pairScore(bottom,shoe) + bonuses`. O(1) per outfit after the matrix is built.
- Matrix build is O(N²) but N ≤ ~200 garments realistically → 20k cells, sub-50ms.
- **Auto-pick-best-shoe** is the spec decision that saves you here: for each top×bottom pair (900 at N=30), scan shoes (30) and keep the best. 27k triples collapse to 900 results and 27k cheap matrix lookups.
- Score the harmony breakdown **lazily**: store rule hits as numeric tags (bit flags or small int array), format to Norwegian text only when rendering the outfit card.
- If user is typing in the color picker, debounce rescoring by 150–250ms.

**Warning signs:**
- `addGarment` takes > 100ms at N=50 garments.
- Scrolling the top-10 list is janky on older phones.
- DevTools heap grows noticeably each time you regenerate.

**Phase to address:**
Combination-generation/ranking phase. Define the pair-score cache in the architecture phase, not after a slow MVP.

---

### Pitfall 7: localStorage write without try/catch (QuotaExceededError crashes the app)

**What goes wrong:**
Per MDN and WebKit, `localStorage.setItem()` throws `QuotaExceededError` when the 5 MiB per-origin cap is hit. It also throws in Safari private mode (quota = 0). It also throws synchronously — no promise, no event — which crashes the call stack if uncaught. In this app that happens on every add/edit/delete. A user with one corrupted write (mid-setItem crash of the browser) can also end up with partial JSON on reload, which the parser then throws on.

**Why it happens:**
localStorage is ergonomic enough that developers skip the error layer. "It's just a key-value store."

**How to avoid:**
- A single persistence module, `saveWardrobe()` / `loadWardrobe()`. No direct `localStorage` calls elsewhere.
- Wrap writes in try/catch. On quota: show a Norwegian-localized message ("Garderoben er full — slett noen plagg eller tøm lagret data"), do not silently drop.
- Wrap parse on load in try/catch. On corrupt JSON: back up the bad blob to a separate key (`wardrobe_corrupt_<timestamp>`), present a recovery UI rather than white-screen.
- **Write pattern**: serialize → write to `wardrobe_next` → on success, rename by copying to `wardrobe` and clearing `wardrobe_next`. Prevents half-written state.
- **Schema version**: store `{ version: 1, garments: [...] }` so future migrations don't silently misread old shapes.
- **Size budget**: a garment with name + category + HSL is ~100 bytes. 5 MiB / 100 B ≈ 50k garments — not a real limit for this app. But if you ever add images (out of scope v1), this limit bites instantly.

**Warning signs:**
- App white-screens on load in Safari private mode.
- Very rare "my wardrobe disappeared" report — was a corrupt write.
- `Failed to execute 'setItem' on 'Storage'` in error logs.

**Phase to address:**
Persistence phase, very early. The atomic-write pattern is trivial to add up front, expensive to retrofit.

---

### Pitfall 8: No cross-tab sync (stale wardrobes diverge silently)

**What goes wrong:**
User opens the app in two tabs (common on desktop with device-frame), edits in tab A, then edits in tab B which was loaded before tab A's changes. Tab B saves back an older snapshot and tab A's changes are lost. No error, no warning.

**Why it happens:**
localStorage reads on mount, writes on every change. Neither tab knows about the other.

**How to avoid:**
- Listen for the `storage` event on `window`. It fires in *other* tabs when localStorage changes in one tab.
- On the event, reconcile: reload from storage. If the user has unsaved edits in this tab (rare in this design — most edits persist immediately), surface a "garderoben er oppdatert i en annen fane" toast with a manual-merge option.
- Alternatively: pessimistic mode — use `BroadcastChannel` (supported everywhere modern) to send a `wardrobe:updated` ping on every save; other tabs re-read.

For a personal-use app this is minor, but the fix is 10 lines and failure is silent data loss — worth doing.

**Warning signs:**
- User reports "I added an item and it disappeared" and they had multiple tabs open.
- Impossible to reproduce single-tab.

**Phase to address:**
Persistence phase, alongside atomic writes.

---

### Pitfall 9: Color picker under wrong display gamma / color profile

**What goes wrong:**
User picks #7A3B8E on a wide-gamut iPhone OLED. They open the app on a standard-gamut laptop and the same HSL reads as a different color. They conclude the harmony scoring is "wrong" because the outfit that looked great on phone looks muddy on desktop.

**Why it happens:**
sRGB vs P3 gamut difference, untagged CSS color, OS dark-mode color-transform. Most color pickers output sRGB by default; most modern devices render in wider gamuts.

**How to avoid:**
- Declare `<meta name="color-scheme" content="dark">` and set `color-scheme: dark` in CSS to prevent OS-level inversion.
- Declare color-profile intent: either stay strictly sRGB (safest for v1 — the user's *eye* is the final judge of their own wardrobe colors, so consistency within the device matters more than cross-device fidelity), or opt into `color(display-p3 ...)` everywhere consistently.
- Do *not* mix: swatches in sRGB hex and color-wheel in P3 gradients reads as "bug."
- Document that colors are stored as HSL and rendered via CSS `hsl()` (which the browser resolves in sRGB unless overridden) — this gives cross-device consistency at the cost of some vibrancy.

**Warning signs:**
- Same outfit screenshot from phone and desktop looks different.
- User complaint: "this color isn't what I picked."

**Phase to address:**
Design-system / theming phase. Make the color-space choice once.

---

### Pitfall 10: HSL sliders are opaque to non-designers

**What goes wrong:**
H, S, L are the engine's native language, but users think "dusty pink," "navy," "cream." A raw HSL slider UI forces mental translation every add. Users pick L too low (everything looks almost-black on small swatches), then complain harmony scoring is wrong because most of their garments are secretly near-black.

**Why it happens:**
Showing the engine's internals to users. Developer-convenience UI.

**How to avoid:**
- Primary UX: **2D hue×lightness picker** (color wheel or square) with saturation as a secondary slider defaulting to a sensible range (say 40-80%). Spec already calls for a color wheel — use it for the picker, not just for viewing outfits.
- Show a **live preview swatch at the real display size** used in the garderobe-grid (the same dot size), so the user sees what they're committing to.
- Provide a small palette of "starter swatches" from common clothing colors (classic navy, camel, white, black, charcoal, denim, burgundy, olive) as shortcuts. This also works around color-blind users (see Pitfall 15) by letting them pick by name.
- Show HSL numbers as secondary info, not the primary control.

**Warning signs:**
- Most saved garments cluster at L < 25% (users dragging the L slider too low because dark swatches look "more real").
- Harmony scores are dominated by the near-black rule.

**Phase to address:**
Color picker phase. Prototype the UI with a small test — add 10 garments of known real-world colors and check the stored HSL matches expectation.

---

### Pitfall 11: SVG color wheel — gradient banding and performance cliffs

**What goes wrong:**
Three common failure modes:
1. **Banding**: A smooth conic-gradient in SVG renders with visible stripes in Safari (different rasterization than Chrome). Users see banded gradients and assume the wheel is broken.
2. **Performance**: Drawing the wheel with 360 colored `<path>` wedges (one per degree) at high DPR is fine on desktop but drops frames on older iPhones when also animating lines between outfit colors.
3. **Canvas vs SVG mismatch**: SVG for the wheel, canvas for the harmony-lines overlay, or vice versa — positions drift by sub-pixels across zoom levels.

**Why it happens:**
Gradient rasterization is browser-implementation-specific. SVG doesn't have a native conic gradient (as of CSS `conic-gradient` on `<foreignObject>` it's fiddly). 360 elements is an easy quick-fix that doesn't survive the device-frame's CSS transforms.

**How to avoid:**
- Render the wheel **once to a `<canvas>`** at the target pixel size × devicePixelRatio, then either use it as a cached image or convert to a data-URL `<image>` inside the SVG. Banding goes away; perf cost is one-time.
- Use a **single SVG** for everything: the wheel as a bitmap `<image>`, the plotted garment dots as `<circle>`s on top, the harmony lines as `<line>`s. Same coordinate system, no drift.
- Don't re-render the wheel bitmap on every outfit change — only the dots and lines move. Memoize the wheel per container size.
- If you *must* use CSS conic-gradient: test in Safari explicitly, because Safari banding at low saturation/lightness is real.

**Warning signs:**
- Wheel looks striped in Safari but smooth in Chrome.
- Scrolling the top-10 list stutters on iPhone SE / older devices.
- Dots appear to float slightly off the wheel when the container is resized.

**Phase to address:**
Color-wheel visualization phase. Decide canvas-bitmap-inside-SVG up front.

---

### Pitfall 12: iPhone device-frame on desktop — scale, scroll, touch mismatch

**What goes wrong:**
Common failures when wrapping a web app in a fake iPhone frame:
1. **Double scrollbars**: page scrolls *and* inner device scrolls. Looks amateur.
2. **Transform scaling** breaks fixed positioning inside the frame — modals/toasts attach to the window, not to the frame.
3. **Viewport units inside the frame are wrong**: `100vh` is the browser window's viewport, not the device-frame's inner area. Every full-height section in the "phone" misfits.
4. **Touch translation**: on desktop the user clicks with a mouse; on mobile they touch. If you add `:hover` effects they work on desktop-in-frame but feel wrong on real mobile.
5. **Aspect-ratio mismatch**: iPhone 15 ≠ iPhone SE ≠ Android. A "phone" mockup at 390×844 clips content on a browser window at 1000px high if not scaled.
6. **Notch/Dynamic Island cosmetics**: users expect the frame to match a real iPhone. An outdated notch shape reads as "untrue to spec."

**Why it happens:**
Device-frame is a presentation gimmick; developers treat it as pure CSS, not as a nested viewport context.

**How to avoid:**
- **Single scroll context**: set `html, body { overflow: hidden }` on the desktop breakpoint; make the device-frame's inner area the only scrollable region.
- **Inner-viewport sizing**: size the inner content using its *own* container (`height: 100%` of the frame's content box), not viewport units. Use CSS custom property `--app-height: 100%` inside the frame, `--app-height: 100dvh` on real mobile.
- **Single scale factor**: if the browser window is too short for 844px frame, apply a uniform CSS `transform: scale()` to the frame, but then **do not nest transformed elements** that rely on `position: fixed`. Solution: nothing inside the frame is `position: fixed`; use `absolute` relative to the frame.
- **Hover gating**: wrap hover effects in `@media (hover: hover)` so they don't fire on touch.
- **Responsive decision**: on real mobile (≤ 640px), drop the frame entirely and fill the viewport. Treat the frame as a desktop-only presentation layer.
- Use an up-to-date iPhone silhouette (iPhone 15+ Dynamic Island) — source an SVG from an openly licensed set; don't hand-draw.

**Warning signs:**
- Two scrollbars visible.
- Modal/toast escapes the frame.
- Inner content is cut off or leaves empty space at bottom of frame on some window heights.
- Hover styles stick after tap on touchscreen laptop.

**Phase to address:**
Layout/shell phase. Set the nested-viewport pattern before any feature uses 100vh.

---

### Pitfall 13: iOS Safari viewport on real mobile (`100vh` lies)

**What goes wrong:**
On iOS Safari, `100vh` equals the *large* viewport (toolbar hidden). On load the toolbar is visible, so `100vh` content is ~80px taller than the visible area — bottom of the app is hidden under the address bar. As user scrolls, the toolbar collapses and the layout jumps. Per WebKit bug 261185 (2023–2025), `svh`/`dvh` have quirks of their own on certain tab-bar states. iOS 26's floating address bar introduces additional overlap.

**Why it happens:**
`vh` is spec'd to the layout viewport, which Safari defines as the maximum possible — not the visible one.

**How to avoid:**
- Use `100svh` for the app shell (stable height, always visible), not `100vh`.
- Use `100dvh` only for intentionally fullscreen surfaces where you *want* the address bar to collapse into your content. Test explicitly on current iOS Safari.
- Add `viewport-fit=cover` to the meta viewport and respect `env(safe-area-inset-bottom)` for the bottom nav / tab bar, otherwise the home-indicator strip cuts buttons.
- Keep a JS fallback that sets `--app-vh: ${window.innerHeight}px` on resize, as a belt-and-suspenders measure for ancient browsers.
- Do **not** rely on `vh` alone for the garderobe-grid height or sticky score summary.

**Warning signs:**
- Bottom of "Legg til plagg" button is hidden behind Safari address bar on iPhone.
- Layout "jumps" when the user taps once to collapse the toolbar.
- White strip at bottom after iOS 26 update.

**Phase to address:**
Layout/shell phase. Use `svh` from day one.

---

### Pitfall 14: Norwegian UI — length, special chars, formatting

**What goes wrong:**
- **String length**: Norwegian phrases are often 20–50% longer than English equivalents. "Legg til plagg" (14) > "Add item" (8). "Harmoniscore" (12) > "Score" (5). Button widths, nav labels, and the harmony breakdown lines overflow layouts designed for English placeholder text.
- **Special characters in IDs**: developers generate garment IDs from `name.toLowerCase().replace(/\s/, '-')` and æ/ø/å survive as-is (good in URLs, not a crash, but sorts surprisingly), OR they get mangled by non-UTF-aware transforms.
- **Filename/key collisions**: `"røde sko"` and `"rode sko"` both hash to `rode-sko` with a naive diacritic-strip.
- **Locale formatting**: number formatting (decimal comma vs point), date formatting (`14.04.2026` vs `04/14/2026`), percent sign spacing. The score display `84%` looks wrong next to `14.04.26`.
- **Sort order**: æ/ø/å sort after z in Norwegian, but default JS `.sort()` (without locale) puts them elsewhere. Garderobe-grid alphabetical sort looks chaotic.
- **Input capitalization**: iOS keyboard auto-capitalizes "Navn på plagg" input unless explicitly disabled, leading to inconsistent garment names.

**Why it happens:**
English-first development, layout done against "Lorem ipsum", IDs generated without locale awareness.

**How to avoid:**
- **Test with the longest string you expect** ("Mørkeblått tettsittende skjortepar med sølvknapper") in layout reviews. If it breaks, the layout is brittle.
- **UUIDs or numeric IDs for garments**, not name-derived. Display name is display-only.
- **Use `Intl.Collator('nb-NO')` for sort**: `wardrobe.sort((a,b) => collator.compare(a.name, b.name))`. Handles æ/ø/å correctly.
- **Use `Intl.NumberFormat('nb-NO')` and `Intl.DateTimeFormat('nb-NO')`** for all numeric/date display.
- **Declare `<html lang="nb">`** (or `nn` if Nynorsk — but `nb` is standard Bokmål).
- **Centralize strings** in one module from day one even without i18n. Retrofitting is painful.
- Set `autocapitalize="none"` where not wanted; let it default for proper-noun-ish inputs.

**Warning signs:**
- Buttons truncated with ellipsis on their *default* state.
- Garments starting with "Ø" or "Å" sort in strange places.
- Score shows `84.5%` instead of `84,5 %`.

**Phase to address:**
Design-system / layout phase (for length testing). Data-layer phase (for IDs and sorting). Both early.

---

### Pitfall 15: Color-dependent app, color-blind users

**What goes wrong:**
~8% of men have some form of color vision deficiency (CVD), most commonly red-green. An app whose entire value prop is "color harmony" silently excludes them: harmony scores are meaningless, the color wheel is noise, outfit dots overlap perceptually. The app still *works* for them mechanically, but the experience is broken in a way they can't self-diagnose ("why does the engine say these don't match when they look fine to me?").

**Why it happens:**
Accessibility thinking usually focuses on contrast for text, not on "the app is about color."

**How to avoid:**
- **Name every color**: store a human-readable color name alongside HSL (auto-derived from a lookup table: nearest-named-color in a curated list of ~30 Norwegian clothing colors — marineblå, koksgrå, camel, burgunder, ...). Show the name prominently; use the swatch as secondary info.
- **Name every harmony rule match**: the outfit card already shows a breakdown — make sure each pair's rule is named in Norwegian ("komplementær: marineblå + oransje"), not only shown as a line on the wheel.
- **Don't rely on color alone** in the UI: the harmony-score bar should also be labeled with a word (Svak / Grei / God / Utmerket) and positioned on a left-to-right axis. The auto-selected-best-shoe indicator should be an icon, not just a highlight color.
- **CVD simulation test**: view the app through a deuteranopia simulator (Chrome DevTools has one) and verify the wheel, dots, and score bars remain interpretable.
- Optional power-feature: a "høy-kontrast" or "fargeblind-modus" toggle that adds shape/pattern to dots.

**Warning signs:**
- User feedback: "I can't tell which dot is which on the wheel."
- Design reviews that pass to the designer but fail the DevTools CVD simulator.

**Phase to address:**
Add to every phase's acceptance criteria — CVD simulator test before ship. Critical for ranking-UI and color-wheel phases specifically.

---

### Pitfall 16: Pure black dark theme kills editorial feel

**What goes wrong:**
`background: #000` reads as "OLED-friendly iOS dark mode", not editorial. Editorial dark themes (think NYT Styles, SSENSE, Another Magazine, Vogue Runway) use **off-black** (~#0c0c0e to #181816) with warm or cool bias, generous whitespace (which in dark themes means *empty dark area*), asymmetric typography, and near-white (not pure-white) text (~#f2eee6). Pure black + pure white + shadcn-default neutrals = generic SaaS dark mode.

**Why it happens:**
Default shadcn/Tailwind dark tokens are fine but generic. "Dark theme" is a toggle, not a design.

**How to avoid:**
- Pick an **off-black** with intent: slightly warm (e.g. `oklch(16% 0.01 60)`) for editorial warmth, or neutral (`oklch(18% 0 0)`) for clinical-modern.
- **Typography does the heavy lifting**: an editorial serif for display (e.g. Tiempos Headline, GT Alpina — or a free alternative like Fraunces / Playfair Display), paired with a geometric or neo-grotesque sans for UI (Inter, IBM Plex Sans, or a free Aktiv-Grotesk alternative). Two families, strict hierarchy, large size steps (48px display, 14px body — not 24/16).
- **Asymmetry**: don't center everything. Offsets, ragged right margins, 12-column grid with deliberate empty columns.
- **One accent color maximum**, and not blue. Burgundy, mustard, deep teal. Or no color accent — let the *wardrobe's* colors be the only color in the UI.
- **Swatches need borders**: dark garment colors (navy, charcoal) blend into off-black background. Every swatch gets a 1px border in `oklch(40% 0 0 / 0.4)` or similar, or a subtle inset shadow.
- **Image of reference**: keep a reference moodboard in the design phase, linked from ARCHITECTURE.md or a design doc. "Editorial" without reference is "whatever the developer remembers seeing."

**Warning signs:**
- App looks like every shadcn demo.
- Black garments disappear into the background.
- Typography is one family at two weights.

**Phase to address:**
Design-system phase. Resist "ship first, style later" — editorial style is structural (grid, type, negative space), not decorative.

---

### Pitfall 17: Dark theme contrast for low-saturation text

**What goes wrong:**
Editorial dark themes use low-contrast secondary text (gray on off-black). It looks elegant on the designer's monitor and fails WCAG AA for body text. Screen readers don't care, but users with mild low-vision (or bright-sunlight mobile use) can't read harmony breakdowns.

**Why it happens:**
Aesthetic preference for subtle grays; no contrast check.

**How to avoid:**
- Target: body text ≥ 4.5:1 contrast ratio against background. Large display text (≥ 18pt or ≥ 14pt bold) ≥ 3:1.
- In OKLCH: on a `L=16%` background, body text at `L=82%` passes; at `L=60%` it fails. Use OKLCH L to reason about contrast directly rather than eyeballing HSL.
- Use the APCA contrast algorithm (more accurate than WCAG 2 for dark themes) via a tool like `contrast-ratio.com` or built-in Chrome DevTools.
- Label tiers: `text-primary` (high contrast), `text-secondary` (AA-compliant), `text-tertiary` (for truly optional decorative text, explicitly waived from AA). Don't use tertiary for info users need.

**Warning signs:**
- "This is hard to read in sunlight" feedback.
- DevTools Lighthouse accessibility score < 90.

**Phase to address:**
Design-system phase. Set contrast tokens before building components.

---

### Pitfall 18: Mobile tap targets too small, scroll-in-scroll inside device-frame

**What goes wrong:**
- Color swatch dots (typically 8–16px) are fine to look at but impossible to tap accurately. Apple HIG minimum is 44×44pt; Material is 48×48dp.
- The outfit card has a horizontal carousel of garments *inside* a vertically-scrolling page *inside* the device-frame. Touch gestures get captured by the wrong layer; users scroll the page when they meant to swipe the carousel, or vice versa.
- The color-wheel is a drag-target on a vertically-scrolling page — first touch is interpreted as scroll, not drag.

**Why it happens:**
Visual size ≠ hit target. Nested scroll containers are an anti-pattern not caught until on-device testing.

**How to avoid:**
- Swatch dots render at 12px but have an invisible 44×44 tap-area (`padding: 16px; margin: -16px;` or a pseudo-element).
- **Avoid horizontal-in-vertical scroll** if possible. In the outfit card, stack garments vertically or in a wrapping grid. If the design demands horizontal, use `touch-action: pan-x` on the carousel and ensure CSS `overscroll-behavior: contain` to prevent scroll-chain.
- Color wheel: `touch-action: none` on the wheel element so the first touch is a drag, not a scroll pass-through.
- Test on a real iPhone (not just Chrome's mobile emulator — touch behavior differs).

**Warning signs:**
- User mis-taps reported; wrong garment edited.
- "I can't drag the color picker" on mobile.
- Carousel and page scroll fight each other.

**Phase to address:**
Per-component phase (picker, wheel, outfit card) — each gets a tap-area check. On-device testing in the QA phase before ship.

---

### Pitfall 19: "Editorial" aesthetic without an art director is generic magazine pastiche

**What goes wrong:**
Developer (or AI) approximates "editorial" with: serif font + dark background + oversized headlines + italic captions. Result: looks like every Medium clone circa 2020. Missing: intentional restraint, deliberate imperfection, type-as-image, ruthless deletion of decorative elements.

**Why it happens:**
Editorial design is a trained-eye discipline. Surface patterns are imitable; the principles are not.

**How to avoid:**
- **Reduce first**: remove shadows, rounded corners, gradients, illustrations. Start flat, monochrome-plus-one-accent, tight type, grid-aligned.
- **Real reference**: pick 3 specific references (e.g. a current SSENSE category page, a Vogue Runway show page, an issue of Apartamento). Screenshot them. Every design decision is compared against: "would this sit next to those and not feel weaker?"
- **Type-first wireframes**: lay out every screen in HTML with only type (no color, no imagery) until the information hierarchy is right. Only then introduce the wardrobe colors as the design's accent.
- **Delete 30%**: after the first pass, remove 30% of elements. If the design breaks, it was under-designed and over-decorated.

**Warning signs:**
- The design uses four or more colors of chrome (not counting wardrobe content).
- Typography includes three or more weights of the same family.
- The design could be recognized as the product of any generic component library.

**Phase to address:**
Design-system phase, with a design review gate before feature building. Revisit before ship.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Direct `localStorage` calls scattered across components | Fast to write | Migrating to IndexedDB or adding error handling touches everywhere | Never — one persistence module from day one |
| Hard-coded harmony thresholds inline in scoring function | No abstraction overhead | Tuning the engine requires code changes; no way to A/B | Never — thresholds go in a single config object |
| Scoring done per-render instead of per-change | Simple React/Svelte reactivity | Every re-render recomputes 900+ outfits | Never at any real N — precompute on change |
| Store hex strings instead of HSL objects | Smaller JSON | Every score call re-parses hex to HSL; rounding drift on edit | Acceptable **if** the conversion is memoized on load |
| Pure black `#000` background with default shadcn tokens | Ships faster | Looks generic; rework cost is high later because content/imagery assumes the wrong contrast | Acceptable for first 48 hours of prototyping; replace before any visible stakeholder sees it |
| Name-derived garment IDs (`"Rød T-skjorte"` → `"rod-t-skjorte"`) | Human-readable in devtools | Collisions on diacritic-strip; rename breaks references | Never — UUID or auto-increment |
| Single-tab-only persistence (ignoring `storage` event) | Avoids reconciliation logic | Silent data loss on multi-tab | Acceptable only if single-tab is explicitly documented |
| English strings as placeholders, translate later | Dev velocity | String length differences break layout; retrofitting locale-aware sort/format is painful | Never — Norwegian from day one, with a strings module |
| HSL-only throughout, ignoring OKLCH | No conversion code | Scores that feel wrong to the eye; harder to fix later because UI, scoring, and data all assume HSL | Acceptable for v1 *rule-based* harmony (which doesn't need perceptual distance) — **not** acceptable for 60-30-10 weight math |

---

## Integration Gotchas

Not a heavily-integrated app (client-side only), but touch points exist.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| `window.localStorage` | Unwrapped calls; ignoring Safari-private-mode throws | Wrapper module with try/catch on read and write; graceful fallback to in-memory |
| `localStorage` + `storage` event | Not listening → silent data loss across tabs | Listen on mount; reconcile on event |
| Color picker library (if used) | Library outputs sRGB hex; app reasons in HSL; conversion drift | Store canonical HSL, convert on display; round consistently |
| `Intl.*` APIs | Using default locale (browser-inferred) instead of explicit `nb-NO` | Always pass `'nb-NO'` explicitly to `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.Collator` |
| Browser clipboard (if copy-HEX feature added) | Async API not handled; silent failure in Safari if not user-gesture-initiated | Always await and catch; feedback toast on success |
| Font loading (if custom serif) | FOUT/FOIT; layout shift breaks device-frame scaling | `font-display: optional` + preload + system-font fallback stack |
| `matchMedia('(hover: hover)')` | Not gated → hover sticks on touch devices | All hover-reveal UI behind hover-capable media query |

---

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Rescoring all outfits on every keystroke in the color picker | Picker lag, dropped input | Debounce 150–250ms; only rescore pairs involving the edited garment | N ≥ 20 garments on mid-tier phone |
| Rebuilding pair-score matrix on every render | UI jank, heap growth | Memoize matrix; invalidate only the affected rows/columns on garment change | N ≥ 50 |
| 360 wedge paths for color wheel, re-rendered each frame | Scrolling jank while outfit animates | Render wheel to canvas bitmap once per size; cache | Always on older devices |
| Deep JSON `structuredClone` on every state update (immutable-by-copy) | GC pauses | Shallow copy top-level + frozen garment records | N ≥ 100 |
| Rendering all top-N outfits into DOM eagerly when scoring produces more | Slow first paint | Render only top 10–12 (spec limit); virtualize if list ever grows | N_outfits ≥ 200 |
| SVG with many individual `<line>`s and `<circle>`s updated every hover | Paint cost spikes | Batch updates via `requestAnimationFrame`; update a single attribute instead of rebuilding | Never a real problem at spec scale, but easy to get wrong |
| Synchronous `localStorage.setItem` with full wardrobe JSON on every tiny edit | Input latency on mobile at large N | Debounce writes 500ms; write only delta if feasible | N ≥ 500 garments or write rate > 5/sec |
| No web workers, no need — but beware: attempting workers for this app adds complexity for no win | — | Do not prematurely worker-ize. All scoring fits in < 50ms on main thread at spec scale. | Never at this scale |

---

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Rendering garment names via `innerHTML` | Self-XSS if user pastes `<script>` into their own name (low severity, local-only, but ugly) | Use `textContent` / framework escaping; never innerHTML for user data |
| Storing wardrobe in `localStorage` without awareness that other scripts on the same origin can read it | If the app ever adds a third-party script (analytics, font CDN) that is compromised, wardrobe is leaked | No third-party scripts at all in v1; document as a constraint. CSP header via `<meta>` to block inline script |
| Exporting the wardrobe as a URL-encoded query string | URL length limits; accidental sharing in chat apps; fragile | Export as JSON file download, not URL |
| No schema validation on load | Crafted localStorage blob (via DevTools) can poison the app or crash it | Validate shape on load; reset to empty with warning if invalid |
| Assuming `localStorage` content is private across family/shared-device users | Shared browser profile exposes wardrobe to anyone on the device | Document clearly that the app is per-browser-profile, not per-user; no login by design |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Empty state with no example | User doesn't know what to add first | Onboarding hint + suggested "starter" categories to add (but no seed data — spec requires blank start) |
| Top-10 outfit list re-orders on every edit with no animation | User loses their place | Animate reordering; preserve scroll position; if a specific outfit moves, flash-highlight briefly |
| Score shown without explanation | Users distrust a black-box number | Always show breakdown (which rule matched, per pair) — already in spec, enforce it |
| "Best shoe auto-picked" with no way to override | User disagrees with the shoe, feels trapped | Let the user tap-to-swap shoe among top-3 candidates |
| No "why is this outfit not shown" affordance | User wonders why their favorite combo is missing from top-10 | Let the user pick any two items and see the score on demand, independent of ranking |
| Delete without confirm | User loses data to stray tap | Single-step undo toast for 5 seconds is better UX than confirm dialog |
| Color name absent from garment card | Color-blind users lose meaning (see Pitfall 15) | Always show derived color name |
| Harmony score displayed as raw number (74.3) | Feels arithmetic, not aesthetic | Round to integer and pair with a qualitative label |
| Saving garment requires all fields | Friction | Name optional (auto-name as "Rød overdel 1"), color and category required |

---

## "Looks Done But Isn't" Checklist

Things that appear complete in a dev-mode demo but are missing critical pieces at ship.

- [ ] **Color picker:** Often missing hue-seam test (350° vs 10° match) — verify the harmony engine has fixtures at 0° boundary.
- [ ] **Harmony engine:** Often missing near-black / near-white normalization — verify two black garments always score identically regardless of stored hue.
- [ ] **60-30-10 bonus:** Often implemented as "3 items = bonus" instead of proportion match — verify a 4-item outfit can still get the bonus and a 3-equal-area outfit cannot.
- [ ] **localStorage:** Often missing try/catch on write — test in Safari private mode and with DevTools "fill storage" simulation.
- [ ] **localStorage:** Often missing cross-tab sync — test with two tabs open, edit in one.
- [ ] **localStorage:** Often missing schema version — verify load with an older-shape blob gracefully migrates or resets.
- [ ] **Color wheel SVG:** Often looks fine in Chrome but bands in Safari — verify in Safari on real device.
- [ ] **Device-frame:** Often has double-scroll — verify only the inner area scrolls on desktop.
- [ ] **Device-frame:** Often not dropped on real mobile — verify at ≤ 640px the frame disappears and app fills screen.
- [ ] **iOS viewport:** Often uses `vh` not `svh` — grep for `100vh`; should be zero matches.
- [ ] **Norwegian sort:** Often uses default `.sort()` — verify `Æ`, `Ø`, `Å` items sort after `Z`.
- [ ] **Norwegian formatting:** Often shows `84%` — verify `84 %` with non-breaking space, decimal comma if fractional.
- [ ] **Tap targets:** Often swatches are too small — verify 44×44 tap area on real iPhone.
- [ ] **Hover states:** Often fire on touch — verify with `@media (hover: hover)` gate.
- [ ] **CVD accessibility:** Often skipped — verify with Chrome DevTools deuteranopia/protanopia simulation that the app remains usable.
- [ ] **Contrast:** Often fails on secondary text — verify AA (4.5:1) for body, 3:1 for large.
- [ ] **Dark theme:** Often pure `#000` with default tokens — verify off-black (not #000) and intentional accent.
- [ ] **Editorial aesthetic:** Often feels generic — verify against reference moodboard in a design review.
- [ ] **Color picker on mobile:** Often unusable — verify drag works (touch-action: none on picker).
- [ ] **Empty state:** Often shows a blank page — verify onboarding hint visible with zero garments.
- [ ] **Outfit re-ranking:** Often jumps without animation — verify smooth reorder after an edit.

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Hue wrap-around bug discovered post-ship | LOW | Single helper, fix in place, add seam-crossing fixtures. Harmony scores shift for some outfits — acceptable, it was wrong before |
| HSL perceptual issue surfaces (scoring feels wrong) | MEDIUM | Add OKLCH conversion on read; migrate 60-30-10 weight math. Don't change stored data. Ship as v1.1 refinement |
| Neutral classifier wrong on beige/navy | LOW | Add band-based classifier (see Pitfall 3); fixture file from real data; re-release |
| `localStorage` corruption reports | MEDIUM | Add atomic-write pattern retroactively; add corrupt-blob backup and recovery UI; communicate to affected users (email if available, in-app toast otherwise — not available here, so in-app) |
| Cross-tab data loss reports | LOW | Add `storage` event listener; one commit; ship immediately |
| 60-30-10 implemented as item-count | MEDIUM | Refactor to proportion-based; rescore all existing outfits on next load; top-10 lists will change, notify user via a one-time toast explaining |
| Device-frame double-scroll reported | LOW | CSS fix; single commit |
| iOS `100vh` layout breaks after iOS update | LOW | Swap `vh` → `svh`; one commit, test on current iOS |
| Color-blind users report unusable | MEDIUM | Add color names to garments (derived); add rule-name labels to harmony breakdown; add qualitative score label |
| Dark theme looks generic | HIGH | Design-system rework — type system, color tokens, grid. Not a small fix. Prevents this is much cheaper than recovers |
| Editorial aesthetic missed | HIGH | Same as above — design debt compounds. Recovery = rework, not patch |
| Norwegian string overflow | LOW–MEDIUM | Audit with longest-string test; fix flexbox / grid constraints; usually 3–5 component fixes |

---

## Pitfall-to-Phase Mapping

Phases below are suggested names; orchestrator maps to actual roadmap phase numbers.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1. Hue wrap-around bug | Color model / harmony engine | Unit-test fixtures at 0° seam; red vs magenta must score as analogous |
| 2. HSL not perceptually uniform | Architecture decision (pre-engine) | Documented choice in ARCHITECTURE.md; 60-30-10 weight uses OKLCH L |
| 3. Neutral defined only by saturation | Harmony engine | Fixture of 30 real-world colors with hand-labeled neutral kinds; classifier matches |
| 4. Near-black/white edge cases | Color model / data layer | Two blacks score identically against third color; test in CI |
| 5. 60-30-10 as item count | Scoring phase | Test: 4-item outfit can get bonus; 3-equal outfit cannot |
| 6. Combinatorial cost / scoring perf | Combination-ranking phase | Perf budget test: add-garment < 100ms at N=100 |
| 7. localStorage quota / private-mode crash | Persistence phase | Test in Safari private mode; test with storage-fill simulation |
| 8. Cross-tab sync | Persistence phase | Two-tab test in CI or manual QA |
| 9. Display gamma / color profile | Design-system / theming | Explicit color-space choice; meta color-scheme declared |
| 10. HSL sliders confuse users | Color picker phase | User test with 3 non-designers adding 10 garments |
| 11. SVG color wheel rendering | Color-wheel visualization | Render in Safari; no banding; perf > 60fps on iPhone SE class device |
| 12. iPhone device-frame issues | Layout / shell phase | Desktop: single scroll; resize doesn't break modals; hover gated |
| 13. iOS viewport `100vh` | Layout / shell phase | Grep `100vh` = 0; test on real iOS Safari current version |
| 14. Norwegian UI (length, chars, format) | Design-system + data layer | Longest-string layout test; Intl.Collator sort test; nb-NO formatting test |
| 15. Color-blind accessibility | Every visible phase | CVD simulator pass; color names visible; rule names visible |
| 16. Pure black dark theme kills editorial | Design-system phase | Design review against reference moodboard; off-black confirmed |
| 17. Low-contrast text | Design-system phase | Lighthouse ≥ 90; APCA check on body text |
| 18. Tap targets, scroll-in-scroll | Per-component + QA | On-device iPhone test; tap-area audit |
| 19. Editorial pastiche | Design-system phase | Reference moodboard; design review gate; "delete 30%" pass |

---

## Sources

- [HSL vs OKLCH perceptual uniformity — Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl) — HIGH confidence
- [OKLCH vs HSL perceptual uniformity — ColorBox](https://colorbox.io/oklch-vs-hsl) — HIGH confidence
- [CSS oklch() — MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch) — HIGH confidence
- [iOS Safari 100vh / svh / dvh — WebKit bug 261185](https://bugs.webkit.org/show_bug.cgi?id=261185) — HIGH confidence
- [100vh mobile viewport problem — DEV](https://dev.to/maciejtrzcinski/100vh-problem-with-ios-safari-3ge9) — MEDIUM confidence
- [Storage quotas and eviction — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) — HIGH confidence
- [Handling localStorage errors — Matteo Mazzarolo](https://mmazzarolo.com/blog/2022-06-25-local-storage-status/) — MEDIUM confidence
- [Failed to execute setItem on Storage — TrackJS](https://trackjs.com/javascript-errors/failed-to-execute-setitem-on-storage/) — MEDIUM confidence
- Color-theory harmony rules (complementary, triadic, analog, split-complement, 60-30-10) — general color-theory knowledge, MEDIUM confidence without a single authoritative source; rules as defined in Itten and standard design education
- Norwegian locale considerations (`Intl.Collator('nb-NO')` sort order, decimal comma, nb language tag) — MDN `Intl.Collator`, ECMA-402 — HIGH confidence
- Apple HIG (44pt tap target) and Material (48dp) — platform documentation, HIGH confidence
- Accessibility (8% male CVD rate, WCAG AA 4.5:1) — widely documented accessibility statistics, HIGH confidence
- Editorial design principles (type hierarchy, restraint, asymmetry) — general design-discipline knowledge, MEDIUM confidence

---
*Pitfalls research for: client-side digital wardrobe + HSL color-harmony engine (Klesmodell)*
*Researched: 2026-04-14*
