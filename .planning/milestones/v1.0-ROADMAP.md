# Roadmap: Klesmodell

## Overview

Klesmodell leveres i fire faser som følger avhengighetsgrafen fra kjernen og ut: først en ren, testet HSL-fargemotor uten UI (produktets eneste moat), så det versjonerte persistens- og tilstandslaget som UI-en leser fra, så den editoriale app-shellen med garderobe-CRUD (første synlige flate — validerer både estetikk og datainput), og til slutt antrekk-generatorens payoff — rangert topp-liste, harmoni-breakdown, interaktivt fargehjul og 60-30-10-bar — med en tap-target-/hover-polering som siste skritt. Rekkefølgen gjør at motoren er verifisert før UI hviler på den, at garderoben kan testes med ekte plagg før antrekk-genereringen rulles ut, og at hele appen kan kjøres lokalt via localStorage uten backend.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Fargemotor** - Ren TypeScript HSL-harmoni-engine og antrekk-generator med full testdekning, null UI
- [x] **Phase 2: Data & Tilstand** - Versjonert localStorage-adapter og reaktiv Svelte-store med avledede selectors
- [x] **Phase 3: Garderobe** - Editorial app-shell med iPhone-device-frame, norsk UI og komplett plagg-CRUD inkl. HSL color picker (completed 2026-04-14)
- [x] **Phase 4: Antrekk, Fargehjul & Polish** - Rangert antrekk-liste, harmoni-breakdown, SVG-fargehjul, 60-30-10-bar og mobil-polish (completed 2026-04-14)

## Phase Details

### Phase 1: Fargemotor
**Goal**: En ren, testbar fargeharmoni- og antrekk-generator-engine som kan kjøres fra konsollen med fixture-data og returnerer deterministisk rangerte antrekk med regel-attribusjon — uten noen UI-avhengighet.
**Depends on**: Nothing (first phase)
**Requirements**: FARGE-01, FARGE-02, FARGE-03, FARGE-04, FARGE-05, FARGE-06, FARGE-07, FARGE-08, ANTR-01, ANTR-02, ANTR-03
**Success Criteria** (what must be TRUE):
  1. `hueDistance(a, b)` returnerer korrekt verdi 0–180 inkludert over 0°/360°-seamen, dekket av Vitest-fixtures
  2. Gitt et fargepar klassifiserer motoren det mot nøyaktig én harmoni-regel (komplementær/triadisk/split-komplementær/analog/monokromatisk/nøytral) og produserer en par-score med regel-attribusjon
  3. Gitt en fixture-garderobe genererer `generateOutfits()` alle overdel×underdel-kombinasjoner, velger auto-best sko per kombo, og returnerer topp 10–12 sortert etter antrekk-score (snitt av par-scores + 60-30-10-bonus) med `createdAt` desc som tiebreak
  4. Nær-svart (L≤10%) og nær-hvit (L≥95%) behandles som nøytral uavhengig av numerisk hue; multi-bånds-klassifikator fanger opp beige/navy/charcoal som nøytrale
  5. Hele motoren er dekket av Vitest unit-tester uten framework-avhengighet; testene kjører grønt i CI
**Plans**: 4 plans
  - [x] 01-01-PLAN.md — Scaffold (Vite + Svelte 5 + TS + Tailwind v4 + Vitest + culori) + constants + types + fixtures
  - [x] 01-02-PLAN.md — Pure math modules (hue seam-safe, multi-band neutral classifier, phantom-hue normalize)
  - [x] 01-03-PLAN.md — Harmony rule matcher (priority-ordered) + outfit scorer with OKLCH-backed 60-30-10 bonus
  - [x] 01-04-PLAN.md — Outfit generator (Cartesian + auto-best-shoe + top-12 ranking) + npm run demo

### Phase 2: Data & Tilstand
**Goal**: Et versjonert, krasj-sikkert persistens-lag og en reaktiv tilstands-store som løser hele garderobe-datamodellen, slik at UI-en i senere faser aldri trenger å snakke direkte med storage eller domenefunksjoner.
**Depends on**: Phase 1
**Requirements**: PERS-01, PERS-02, PERS-03, PERS-04, PERS-05
**Success Criteria** (what must be TRUE):
  1. Plagg lagres til `window.localStorage` med `schemaVersion`-nøkkel og atomic to-nøkkel-skrive-pattern — round-trip-tester bekrefter ingen datatap
  2. `setItem` wrappet i try/catch: QuotaExceededError og Safari private-mode (quota=0) krasjer ikke appen, men returnerer en håndterbar feiltilstand
  3. Korrupt JSON ved load logges og gjenopprettes automatisk til tom state; appen booter fortsatt
  4. Reaktiv wardrobe-store (Svelte 5 runes) eksponerer plagg-CRUD-actions og en memoized `suggestedOutfits`-selector som re-deriverer ved plagg-endring; kun råplagg persisteres, antrekk-scores beregnes per sesjon
  5. Store-til-storage-wiring (load på boot, debounced save ved endring) fungerer end-to-end i en smoke-test
**Plans**: 3 plans
  - [x] 02-01-PLAN.md — Pure data layer: versioned envelope + atomic two-key write + corrupt-recovery + quota handling (TDD)
  - [x] 02-02-PLAN.md — Svelte 5 runes store: wardrobeStore CRUD + debounced save + suggestedOutfits $derived selector
  - [x] 02-03-PLAN.md — main.ts wiring + end-to-end PERS-01..05 round-trip smoke + human dev-boot check

### Phase 3: Garderobe
**Goal**: Editorial mørk app-shell med iPhone-device-frame på desktop og fullskjerm på mobil, norsk UI via sentralisert dictionary, og en komplett garderobe-flate hvor brukeren kan legge til, redigere, slette og filtrere plagg med en custom HSL color picker.
**Depends on**: Phase 2
**Requirements**: GARD-01, GARD-02, GARD-03, GARD-04, GARD-05, GARD-06, GARD-07, UI-01, UI-02, UI-03, UI-04, UI-05, UI-06
**Success Criteria** (what must be TRUE):
  1. Appen rendres inne i en CSS iPhone-device-frame på desktop (≥641px) og fullskjerm på mobil (≤640px), uten doble scrollbars og uten `vh`-baserte høyde-bugs
  2. Topp-navigasjonen viser to tabs på norsk — "Garderobe" og "Antrekk" — med editorial mørk estetikk (off-black bakgrunn, serif display + sans body, maks én accent-farge) og ingen synlige spor av generiske SaaS-komponent-kit
  3. Bruker kan legge til et plagg med navn, kategori (overdel/underdel/sko/ytterplagg/tilbehør) og farge via en 2D hue×lightness-picker med saturation-slider, hex-input og live swatch — ikke native `<input type="color">`
  4. Bruker kan redigere og slette eksisterende plagg; garderoben vises som grid med fargeprikk + navn + kategori og kan filtreres på kategori via chips
  5. Tom garderobe viser norsk onboarding-hint ("Legg til ditt første plagg") med tydelig CTA; alle UI-strenger leses fra sentralisert typet `nb.ts`-dictionary
**Plans**: 4 plans
  - [x] 03-01-PLAN.md — Editorial foundation: design tokens + @fontsource variable fonts + nb.ts dictionary + DeviceFrame + StatusBar + Header + primitives
  - [x] 03-02-PLAN.md — Display garderobe: PlaggCard + WardrobeGrid + CategoryFilter + EmptyState + WardrobeView wired into App.svelte
  - [ ] 03-03-PLAN.md — Mutation: custom HSL 2D ColorPicker + PlaggForm modal (add/edit/delete) inside .app-viewport
  - [ ] 03-04-PLAN.md — Component tests (PlaggCard, CategoryFilter, ColorPicker) + human editorial-aesthetic checkpoint

### Phase 4: Antrekk, Fargehjul & Polish
**Goal**: Antrekk-fanen leverer payoffen — rangerte antrekk-kort med total-score, harmoni-breakdown per fargepar, 60-30-10 proporsjonal bar, og et interaktivt SVG-fargehjul som plotter og tegner harmoni-akkorder for valgt antrekk. Avslutter med en mobil-polish-pass på tap-targets og hover-gating.
**Depends on**: Phase 3
**Requirements**: ANTR-04, ANTR-05, ANTR-06, ANTR-07, HJUL-01, HJUL-02, HJUL-03, HJUL-04, UI-07
**Success Criteria** (what must be TRUE):
  1. Antrekk-fanen viser 10–12 rangerte antrekk-kort; hvert kort viser de tre plaggene, total-score tydelig, og harmoni-breakdown per fargepar (regel + par-score) på norsk
  2. Hvert antrekk-kort viser en 60-30-10 proporsjonal horisontal bar fargelagt med plaggenes faktiske farger
  3. Bruker kan velge et antrekk fra listen og se det reaktivt visualisert i SVG-fargehjulet: canvas-bitmap-wheel (ingen Safari-banding), fargeprikker plottet på korrekt hue + saturation-avstand, og linjer mellom parene stylet etter hvilken harmoni-regel som traff
  4. Når garderoben mangler plagg i overdel/underdel/sko, viser antrekk-fanen en spesifikk norsk melding per manglende kategori i stedet for generisk onboarding
  5. Alle interaktive elementer har tap-targets ≥44×44px på mobil; `:hover`-effekter er gated bak `@media (hover: hover)` så de ikke "klistrer" på touch-enheter
**Plans**: 3 plans
  - [x] 04-01-PLAN.md — Antrekk-card primitives: format helpers (TDD), nb.ts extension, ProportionBar, PlaggDotRow, HarmonyBreakdown, OutfitCard, MissingCategoryHint
  - [x] 04-02-PLAN.md — ColorWheel: canvas-bitmap hue disc at DPR + reactive SVG dots + chord styling per HarmonyRule (TDD for wheel.ts)
  - [ ] 04-03-PLAN.md — AntrekkView wiring + App.svelte mount + UI-07 tap-target/hover audit + human editorial checkpoint

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Fargemotor | 4/4 | Complete    | 2026-04-14 |
| 2. Data & Tilstand | 3/3 | Complete    | 2026-04-14 |
| 3. Garderobe | 4/4 | Complete    | 2026-04-14 |
| 4. Antrekk, Fargehjul & Polish | 3/3 | Complete   | 2026-04-14 |

---
*Roadmap created: 2026-04-14*
*Depth: quick (4 phases)*
*Coverage: 38/38 v1 requirements mapped*
