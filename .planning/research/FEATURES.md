# Feature Research

**Domain:** Digital wardrobe / outfit-generator webapp with color-harmony-as-core-value
**Researched:** 2026-04-14
**Confidence:** HIGH (established domain with well-known competitors; PROJECT.md scope is tightly defined)

## Domain Framing

This app is a **hybrid of two product categories** that rarely overlap cleanly:

1. **Wardrobe-management apps** (Stylebook, Whering, Cladwell, Indyx, Acloset, Smart Closet) — optimized for cataloging, planning, outfit-logs, shopping. Color is incidental; photos dominate.
2. **Color-theory tools** (Coolors, Adobe Color, Paletton, Khroma) — optimized for palette generation and harmony rules. No clothing context.

Klesmodell sits in the gap: a **color-theory-first wardrobe**. This framing drives the entire feature cut. Klesmodell *deliberately* drops the photo-centric model used by every major competitor in favor of pure HSL values. This is the differentiator, and it dictates which table-stakes features from the wardrobe category simply do not apply.

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Add/edit/delete items (CRUD) | Foundational wardrobe primitive; without it the app has no input | LOW | Already in active requirements. Form with name, category select, color picker. Inline edit preferred over modal on mobile. |
| Category taxonomy (overdel/underdel/sko/ytterplagg/tilbehør) | Users need to filter and reason about types; generator needs structure | LOW | Already defined in requirements. Fixed enum (not user-extensible in v1) keeps combinator logic simple. |
| Wardrobe grid view with color dots | "Can I see my whole closet at a glance?" — core browse interaction | LOW | Already in requirements. Color swatch IS the visual primitive here; don't add placeholder icons. |
| Filter by category | Standard list UX; essential once >15 items | LOW | Chip/segmented-control at top of grid. Must work on mobile (44px tap targets). |
| Color picker | Cannot add a plagg without one; quality of picker = quality of data | MEDIUM | **See "Color input strategy" below** — this is a UX decision point, not a trivial dropdown. |
| Persistence across sessions | Users will not re-enter 40 plagg every visit | LOW | Already in requirements (localStorage). Must be robust: write-on-every-change, read-on-mount, handle quota errors gracefully. |
| Empty state / onboarding hint | App with 0 plagg shows nothing → "is it broken?" | LOW | Already in requirements. Single illustrative CTA, no multi-step tutorial. |
| Outfit generation (deterministic) | The core promise — why the user opened the app | MEDIUM | Already in requirements. Top 10-12 ranked. Must feel instant (<100ms) even with 50+ plagg. |
| Per-outfit score visible | Trust requires transparency — "why is this ranked #1?" | LOW | Already in requirements (0-100 score + breakdown). Numeric + color-graded badge. |
| Color-harmony explanation per outfit | Users won't trust a score they can't understand | MEDIUM | Already in requirements. Label the rule hit ("komplementær", "triadisk") per pair. This is the **explainability table stake** given color-theory positioning. |
| Mobile-first responsive layout | PROJECT.md explicit constraint; primary use case is phone-in-hand | MEDIUM | Already in requirements. Touch targets ≥44px, thumb-zone primary actions, no hover-dependent UI. |
| Norwegian UI | Explicit constraint | LOW | Already in requirements. Hardcoded strings (no i18n framework needed at this scale). |
| Dark editorial theme | Explicit aesthetic constraint; generic = fails positioning | MEDIUM | Already in requirements. Typography and spacing do more work than colors here; colors must stay neutral to let plagg-colors pop. |

**Color input strategy (table-stakes decision):**

The color picker must satisfy two contradictory audiences: casual users (want fast, low-cognitive-load) and the color-theory-first positioning (want accurate hue representation). Best-in-class pattern for this context:

- **Default path: HSL sliders** (hue strip + S/L square) — matches the underlying data model, teaches hue-thinking implicitly, and scales well on mobile. This is the Coolors/Adobe Color pattern.
- **Live preview swatch** — large color box updating on drag; mandatory for tactile confidence.
- **Hex input field** — power-user escape hatch for when a user knows their exact color.
- **Avoid: native `<input type="color">`** — OS-level UX is inconsistent (desktop shows system picker, iOS Safari shows wheel, Android varies) and breaks the editorial aesthetic.
- **Avoid: eyedropper / photo-extraction** — PROJECT.md explicitly rejects photos; introducing eyedropper re-opens the photo door.
- **Avoid: pre-defined swatch library** — steers users toward "safe" colors and defeats the purpose of representing their *actual* garderobe.

### Differentiators (Competitive Advantage)

Features that set the product apart. Aligned with color-theory-first positioning.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Transparent harmony score with rule attribution | No competitor explains *why* an outfit works in color-theory terms; most use opaque AI "vibes" | MEDIUM | Already in requirements. Per-pair breakdown: "overdel + underdel = split-komplementær (26 poeng)". This is **the** defining feature. |
| Interactive SVG color wheel with outfit plotted | Visual proof-of-harmony; educates while it recommends; magazine-quality visual artifact | HIGH | Already in requirements. Must animate smoothly on outfit selection. Draw connecting lines between plotted points (triangle for triadic, straight line for complementary, etc.). **This is the signature screen.** |
| Deterministic, AI-free recommendations | Counter-positioning against AI-saturated competitors; builds trust via predictability | MEDIUM | Already in requirements (HSL rules only). Marketing/copy angle: "Ingen AI — bare fargeteori". |
| 60-30-10 proportional visualization | The rule is widely known but never well-visualized in apps; most treatments are text-only | MEDIUM | **See "60-30-10 treatment" below** — an actual viz is a real moat. |
| iPhone device-frame on desktop | Signals mobile-first intent; presentation artifact; photographs well for portfolio/shares | LOW-MEDIUM | Already in requirements. CSS-only frame; real device on mobile = fullscreen. |
| Editorial magazine aesthetic | Counter to generic utility-app look; makes screenshots feel premium | MEDIUM | Already a constraint. Serif display type + generous whitespace + color as hero. Think *Apartamento* or *The Gentlewoman*, not *Pinterest*. |
| Rule-specific sub-scores in breakdown | Advanced users can *learn* color theory from using the app | LOW | Extends the existing breakdown requirement. Each rule has its own bonus/penalty shown. |
| Smart auto-selection of shoes per combo | Removes "same overdel+underdel with 5 different shoes clogging top-10" noise | LOW | Already in Key Decisions. Pick the single best-scoring sko per (overdel, underdel) pair before final ranking. |
| Color-wheel as second-tab / always-reachable educational surface | Doubles as a teaching tool; user can tap any harmony type to see definition | MEDIUM | Tooltips on wheel lines: "Komplementære farger ligger 180° fra hverandre". Optional but cheap to add once wheel exists. |

**60-30-10 treatment (differentiator design):**

The rule is a 3-part visual-weight heuristic originally from interior design. Applied to 3-item outfits (overdel + underdel + sko) it has a natural mapping:

- **60%** = underdel (largest visual surface — trousers/skirt/dress)
- **30%** = overdel (secondary surface — top/blazer)
- **10%** = sko (accent — shoes)

*Note:* Real fashion usage assigns 60% to whichever piece is largest, which varies (a long coat flips the ratios). For v1, a fixed underdel=60/overdel=30/sko=10 mapping is defensible and simple; it matches the "outfit from top-bottom-shoes" mental model. Document this assumption in the score-breakdown tooltip so users understand why a dark-trouser outfit scores differently than a dark-top one.

**Visualization options (pick one):**
1. **Horizontal proportional bar** (60% | 30% | 10%) colored by each plagg's actual color. Simple, readable, mobile-friendly. **Recommended for v1.**
2. Stacked silhouette outline with proportional coloring. More fashion-y but adds a silhouette asset that contradicts the "no images" rule.
3. Pie/donut chart. Works but feels more data-dashboard than editorial.

**Is 60-30-10 applicable to 3-item outfits?** Yes, this is actually the canonical application — the rule is defined for exactly 3 colors. With >3 items (e.g., adding ytterplagg in v2), the rule bends: usually the accessory/outerwear is treated as part of the dominant or accent bucket depending on surface area.

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems for *this* scope.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Photo upload per plagg | Every wardrobe app has this; feels like "obviously missing" | PROJECT.md explicitly rejects. Photos visually dominate color, defeat the harmony-visualization thesis. Storage cost in localStorage is prohibitive (base64 images blow quota fast). | Stick to color-only; lean into it as a design statement. The lack of photos *is* the hook. |
| AI outfit suggestions / LLM styling | 2025-2026 trend; every competitor has pivoted to AI | Defeats deterministic-color-theory positioning. Non-reproducible, opaque, unpredictable. Violates explicit PROJECT.md constraint. | Market counter-positioning: "forklarlig fargeteori, ikke blackbox-AI". |
| Weather / season / occasion filters | Common in Cladwell, Whering; feels smart | Explicit out-of-scope. Adds metadata fields per plagg (→ friction on add), requires API or manual tagging, dilutes color-theory focus. | If asked, point to v2. |
| Cloud sync / user accounts | "What if I change phone?" | Explicit out-of-scope. Requires backend (violates client-only constraint). localStorage is intentional spec choice. | Document export/import as a potential v1.x (JSON blob copy/paste or file download) — still client-only. |
| Social sharing / community outfits | Engagement driver in consumer apps | Personal-use app; social adds moderation, privacy, backend. Misaligned with "personal bruk" in PROJECT.md. | — |
| Shopping integration / affiliate links | Common monetization in Cladwell, Smart Closet | Not monetized; personal use. Adds product DB, pricing, affiliate disclosures. | — |
| Outerwear/accessories in combinator | Users will add ytterplagg/tilbehør and expect them in outfits | Explicit v1 out-of-scope per Key Decisions. Adding them explodes combinatorics (N^4 or N^5) and muddies 60-30-10 mapping. | Store them in garderobe view but exclude from generator. UI copy should make this clear ("Ytterplagg vises her, men er ikke med i forslag ennå"). |
| Wear-tracking / cost-per-wear | Stylebook's signature feature | Requires per-wear logging UX, adds friction, off-thesis. | — |
| Laundry / planning calendar | Whering has this | Requires date logic, scheduling, beyond personal-color-planning scope. | — |
| Packing lists for travel | Stylebook feature | Off-thesis; trip context unrelated to color harmony. | — |
| User-defined custom categories | "What about hats? bags? jewelry?" | Breaks combinator logic which assumes fixed slot structure. | Lock to 5 categories in v1; revisit in v2 if real users ask. |
| Color extraction from camera / photo | "Easier than picking colors manually" | Re-opens the photo door; accuracy is poor in varied lighting; introduces camera permission UX. | HSL picker is fast enough with practice; 15s per plagg is acceptable. |
| Multi-outfit outfit-of-the-day calendar | Stylebook/Indyx feature | Temporal planning is off-thesis (harmony, not scheduling). | — |
| Rating / "favorite" heart on outfits | Seems innocuous, low cost | Creates user-subjective score competing with objective harmony score. Muddies the "trust the math" message. | If added in v1.x, keep separate from harmony score and make clear it's a personal bookmark, not a quality signal. |
| Onboarding tutorial / multi-step walkthrough | Standard app pattern | Adds scope, often skipped anyway. Empty state + one hint is enough for personal-use app with engaged user. | Single inline hint on empty state (already in requirements). |
| Export/print outfit as image | "I want to share my outfit on Instagram" | Requires canvas rendering, brand considerations. PROJECT.md rejects export. | Can add later as lightweight PNG generate from the color-wheel SVG if demand appears. |

### Soft Anti-Features (Consider in v1.x, not v1)

Not harmful, but not worth v1 scope:

| Feature | Rationale for deferring |
|---------|------------------------|
| "Favorite" bookmark on generated outfits | Nice-to-have; generator is fast enough to re-compute. Add if real use shows repeated re-scrolling. |
| Outfit history / recently-viewed | Same rationale. |
| JSON export/import of garderobe | Data-portability is nice but YAGNI for personal-use-single-device. Add when user has >30 plagg and risks loss. |
| Plagg notes / freeform text field | Useful for "the black one from Uniqlo" disambiguation. Low cost. Add on user feedback. |
| Color-blindness simulation toggle | Accessibility win for a color-centric app. Cheap to add (CSS filter). Worth considering for v1 actually — flag as v1.x candidate. |
| Undo delete | Standard expectation post-CRUD. Simple toast + restore-from-memory. Add if users complain. |

## Feature Dependencies

```
Add/Edit/Delete plagg (CRUD)
    ├──requires──> Color picker UX
    ├──requires──> Category taxonomy
    └──requires──> localStorage persistence

Wardrobe grid
    └──requires──> CRUD working

Outfit generator (ranked list)
    ├──requires──> Wardrobe with ≥ 1 overdel + 1 underdel + 1 sko
    ├──requires──> HSL harmony scoring engine
    └──requires──> Auto-select-shoe-per-combo logic

Score breakdown (per-outfit explanation)
    └──requires──> Outfit generator
           └──requires──> Harmony scoring engine (with rule attribution)

Color wheel visualization
    ├──requires──> Outfit selected (from generator)
    └──enhances──> Score breakdown (visual + textual explainability)

60-30-10 proportional bar
    └──requires──> Outfit selected + category→proportion mapping

Empty state / onboarding hint
    └──requires──> CRUD entry point visible

iPhone device frame
    └──enhances──> Mobile-first layout (desktop presentation only)

Editorial theme
    ├──enhances──> All views
    └──conflicts──> Using stock UI component library defaults (will need custom styling throughout)
```

### Dependency Notes

- **Harmony scoring engine is the critical path.** Everything downstream (generator, breakdown, wheel, 60-30-10 bar) depends on it. Build and test this first with a tiny fixture garderobe before any UI polish.
- **Color picker quality gates all data entry.** A clunky picker produces bad/approximate hues → bad scores → low user trust. Invest in this early.
- **Combinator auto-shoe-selection is a pre-ranking filter.** Compute per-combo best shoe *before* the top-10 cut, not after, or you get duplicate combos.
- **Wheel viz and score breakdown are redundant on purpose** — they explain the same thing visually and textually. Both are needed for the explainability differentiator.
- **Editorial theme conflicts with stock UI libraries.** If a component library is used (Radix, shadcn), it will need full restyling. Budget for this.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate "color-theory-first wardrobe" as a thesis.

- [ ] **Plagg CRUD** with name, category (5 fixed types), HSL color picker — foundation
- [ ] **Wardrobe grid** with color-dot tiles, category filter, empty state — browse surface
- [ ] **Harmony scoring engine** (HSL rules: komplementær, triadisk, split-komplementær, analog, monokromatisk, nøytral + 60-30-10 bonus) — core logic
- [ ] **Outfit generator** producing top 10-12 ranked (overdel × underdel × auto-best-sko) — the promise
- [ ] **Outfit card** with score + per-pair rule attribution — trust through transparency
- [ ] **Interactive SVG color wheel** plotting outfit colors with harmony lines — signature visual
- [ ] **60-30-10 proportional bar** per outfit — differentiator viz
- [ ] **localStorage persistence** with error handling — data durability
- [ ] **Mobile-first responsive layout** + iPhone device-frame on desktop — explicit constraint
- [ ] **Dark editorial theme** with Norwegian UI — explicit constraint
- [ ] **Onboarding empty state** (one hint, one CTA) — first-run experience

### Add After Validation (v1.x)

Features to add once core is working and used.

- [ ] **Ytterplagg/tilbehør in combinator** — trigger: user asks "why isn't my jacket in any outfit?"
- [ ] **Plagg notes field** (freeform) — trigger: user has 2+ plagg with same color and confuses them
- [ ] **Favorite/bookmark outfits** — trigger: user re-generates repeatedly to find same good one
- [ ] **JSON export/import** — trigger: user hits localStorage concern or phone switch
- [ ] **Color-blindness simulation toggle** — low cost, accessibility win; add on first quiet sprint
- [ ] **Undo delete (toast)** — trigger: first accidental delete complaint

### Future Consideration (v2+)

Features to defer until personal-use validation is complete.

- [ ] Custom categories beyond the 5 fixed — requires combinator redesign
- [ ] Multi-person / multi-wardrobe support — crosses into multi-user territory, needs accounts
- [ ] Photo mode (optional) — would fundamentally shift positioning; only if users demand and thesis needs revision
- [ ] Weather / season filters — requires plagg metadata expansion
- [ ] Wear-tracking — requires per-wear logging UX
- [ ] Shopping integration — requires monetization decision

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| HSL color picker (sliders + hex) | HIGH | MEDIUM | P1 |
| Plagg CRUD | HIGH | LOW | P1 |
| Wardrobe grid + category filter | HIGH | LOW | P1 |
| Harmony scoring engine | HIGH | HIGH | P1 |
| Outfit generator (top 10-12) | HIGH | MEDIUM | P1 |
| Score + rule attribution | HIGH | LOW (once engine exists) | P1 |
| Color wheel SVG visualization | HIGH | HIGH | P1 |
| 60-30-10 proportional bar | MEDIUM | LOW | P1 |
| localStorage persistence | HIGH | LOW | P1 |
| Dark editorial theme | HIGH (positioning) | MEDIUM | P1 |
| iPhone device-frame (desktop) | MEDIUM (presentation) | LOW | P1 |
| Empty state / onboarding hint | MEDIUM | LOW | P1 |
| Auto-select best shoe per combo | MEDIUM | LOW | P1 |
| Favorite outfit bookmark | MEDIUM | LOW | P2 |
| JSON export/import | LOW | LOW | P2 |
| Plagg notes field | LOW | LOW | P2 |
| Color-blind simulation toggle | MEDIUM | LOW | P2 |
| Ytterplagg in combinator | MEDIUM | MEDIUM | P2 |
| Undo delete | LOW | LOW | P2 |
| AI suggestions | — | — | ANTI |
| Photo upload | — | — | ANTI |
| Cloud sync / accounts | — | — | ANTI |
| Weather / season filters | — | — | ANTI |

**Priority key:**
- P1: Must have for v1 launch (validation-critical)
- P2: Should have post-launch (v1.x opportunistic)
- P3: Nice to have, future consideration
- ANTI: Deliberately not building

## Competitor Feature Analysis

| Feature | Stylebook | Whering | Cladwell | Coolors / Adobe Color | Klesmodell (our approach) |
|---------|-----------|---------|----------|----------------------|---------------------------|
| Wardrobe input | Photo upload, manual tag | Photo + auto-bg-removal | Pick from library of similar items | — (not a wardrobe) | Name + category + HSL color. No photos. |
| Outfit generation | Manual composition | AI-driven suggestions | AI + lifestyle profile | — | Deterministic HSL-rules ranking, top 10-12 |
| Ranking explanation | None (manual outfits) | "AI picked this" (opaque) | "AI picked this" (opaque) | Rule names on palette ("Triad") | Per-pair rule attribution + numeric score breakdown |
| Color theory surface | None | None | Mentioned in marketing | Core product | Core product, contextualized to clothing |
| Color wheel viz | None | None | None | Yes (palette generators) | Yes, with user's outfit plotted |
| 60-30-10 rule | None | None | Mentioned in blog | None directly | First-class proportional viz per outfit |
| Platform | iOS only | iOS + Android | iOS + Android | Web | Web (mobile-first, iPhone-frame on desktop) |
| Account required | Yes | Yes | Yes | No (save palettes needs account) | No (localStorage only) |
| Language | English | English | English | English | Norwegian |
| Aesthetic | Utilitarian grid | Bright consumer app | Friendly minimalist | Tool-like | Dark editorial magazine |
| Setup time | 2-3 hours (photos) | 1-2 hours (photos) | ~30 min (library pick) | N/A | ~15-30 min (manual color entry) |
| Monetization | One-time purchase | Freemium | Subscription | Pro tier | None (personal use) |

**Key takeaways:**
- **Every wardrobe competitor uses photos**; Klesmodell's photo-less stance is genuinely differentiated and must be owned confidently, not apologized for.
- **No major competitor explains outfits in color-theory terms**; this is an open niche.
- **Adobe Color / Coolors have the viz patterns** (wheel + labeled harmony types) but are not wardrobe-aware; Klesmodell can port those patterns into the wardrobe context.
- **Cladwell is the closest conceptual competitor** (curated small-wardrobe, minimalist) but diverges on AI-vs-deterministic and on photos-vs-colors.
- **Editorial/magazine aesthetic is unclaimed** — every listed competitor uses either utilitarian or bright-consumer visual design.

## Mobile-First Browse-and-Pick Patterns (Relevant to v1 UX)

Key patterns to adopt:

- **Bottom-anchored primary action** (e.g., "Legg til plagg" FAB or bottom bar) — thumb-zone reachable.
- **Segmented control / scrollable chips** for category filters — standard iOS/Material pattern, well-understood.
- **Swipe-to-reveal delete on grid items** — iOS-native feel; alternative is long-press menu.
- **Horizontal-scroll carousel for outfit top-10** — natural "flip through options" gesture, easier on small screens than vertical list. Card snap-points help.
- **Bottom-sheet modals** for add-plagg and outfit-detail — more thumb-friendly than top-anchored modals.
- **Persistent tab bar or two-view switch** (Garderobe / Antrekk) — avoid deep navigation stacks; this is a 2-surface app fundamentally.
- **Haptic feedback on score-cross-threshold** (optional, JS has limited access but `navigator.vibrate` works on Android web) — only if it adds value without being gimmicky.

## Open Questions for Product/Design

These aren't feature questions per se, but decisions the roadmap should flag:

1. **Neutral detection threshold** — at what saturation/lightness is a color treated as "neutral" for scoring? (HSL: S < 15% or L < 15% or L > 85% are common cutoffs). Affects how much of a real wardrobe qualifies for the neutral-harmony rule.
2. **Score weighting** — how much does 60-30-10 bonus contribute vs. harmony rule match? Needs tuning with real garderobe data.
3. **Tie-breaking** — when multiple outfits score identically, what's the tiebreak? (Most-recently-added plagg? Alphabetical? Random-but-stable?)
4. **60-30-10 mapping robustness** — fixed underdel=60 works for most but fails for e.g. dress-dominant outfits. v1 scope excludes dresses-as-one-item, so this is deferrable, but worth a code comment.
5. **Generator behavior with < 3 categories populated** — should it show "need at least 1 overdel + 1 underdel + 1 sko" or partial results? UX affordance needed.

## Sources

- [Best Wardrobe Apps 2026: Clueless vs Stylebook vs Acloset](https://clueless.clothing/blog/best-wardrobe-apps-2026/) — competitor landscape overview
- [Best Wardrobe Management Apps in 2026 — Wardrowbe](https://wardrowbe.com/blog/best-wardrobe-apps-2026/) — feature comparison across major apps
- [The Best Digital Wardrobe & Styling Apps in 2025 — Whering](https://whering.co.uk/best-wardrobe-apps-2025) — Whering's own roundup
- [Whering vs. Cladwell — Indyx](https://www.myindyx.com/versus/whering-vs-cladwell) — direct feature comparison
- [Top 8 closet & outfit planner apps reviewed — fits-app.com](https://www.fits-app.com/posts/top-8-closet-outfit-planning-apps-reviewed) — category-app feature matrix
- [Cladwell | The Smart Closet App](https://cladwell.com/app) — product positioning
- [Color Picker UI Design — Mobbin](https://mobbin.com/glossary/color-picker) — color picker design variants
- [UI Color Palette 2026 — IxDF](https://ixdf.org/literature/article/ui-color-palette) — HSL-based design system patterns
- [The 60/30/10 Color Rule in Fashion — Modaside](https://modaside.com/60-30-10-color-rule-fashion) — canonical fashion application of the rule
- [Using the 60/30/10 Rule in Outfits — Inside Out Style](https://insideoutstyleblog.com/2019/03/using-the-60-30-10-rule-to-create-fabulous-colour-combinations-in-your-outfits.html) — practical fashion examples
- [Three-colour rule: master the 60-30-10 — Lookiero](https://lookiero.co.uk/blog/3-colour-rule-fashion) — stylist-authored breakdown
- [Adobe Color Wheel — Adobe](https://color.adobe.com/create/color-wheel) — reference for wheel + harmony-rule UX
- [Paletton — The Color Scheme Designer](https://paletton.com/) — reference for palette-explanation UX
- [Coolors — Color palette generator](https://coolors.co/) — reference for fast-iteration HSL UX
- Domain knowledge: Stylebook, Whering, Cladwell, Indyx, Smart Closet, Acloset product offerings (established feature sets; HIGH confidence)

---
*Feature research for: digital wardrobe + color-harmony webapp (Klesmodell)*
*Researched: 2026-04-14*
