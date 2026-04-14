# Requirements: Klesmodell

**Defined:** 2026-04-14
**Core Value:** Brukeren får objektivt godt harmonerende antrekksforslag fra sin egen garderobe, uten å stole på AI eller magefølelse — ren fargeteori, transparent score, tydelig forklaring.

## v1 Requirements

### Garderobe

- [x] **GARD-01**: Bruker kan legge til plagg med navn (tekst), kategori (overdel/underdel/sko/ytterplagg/tilbehør) og farge
- [x] **GARD-02**: Bruker velger farge via HSL color picker (2D hue×lightness + saturation-slider + hex-input + live swatch); ikke native `<input type="color">`
- [x] **GARD-03**: Bruker kan redigere eksisterende plagg (navn, kategori, farge)
- [x] **GARD-04**: Bruker kan slette plagg
- [x] **GARD-05**: Garderobe vises som grid med fargeprikk + navn + kategori per plagg
- [x] **GARD-06**: Bruker kan filtrere garderobe på kategori (chip-basert)
- [x] **GARD-07**: Tom garderobe viser onboarding-hint ("Legg til ditt første plagg") med tydelig CTA

### Fargemotor

- [x] **FARGE-01**: Motor eksponerer ren `hueDistance(a, b)` som håndterer 0°/360°-seam korrekt (returnerer 0–180)
- [x] **FARGE-02**: Motor klassifiserer farger som nøytral (svart/hvit/grå/beige) basert på flerbånds-klassifikator — ikke bare saturation-terskel
- [x] **FARGE-03**: Motor matcher et fargepar mot harmoni-regler: komplementær (180°±25°), triadisk (120°±25°), split-komplementær (150°±20°), analog (30°±20°), monokromatisk (samme hue, ulik S/L), nøytral (én eller begge nøytrale)
- [x] **FARGE-04**: Motor beregner par-score per regel (høyest: komplementær/nøytral; lavest: dissonans); regelen som traff lagres som attribusjon
- [x] **FARGE-05**: Motor beregner antrekk-score (0–100) som gjennomsnitt av alle fargepar-scores i antrekket
- [x] **FARGE-06**: Motor legger til 60-30-10-bonus basert på kategori-vektede proporsjoner (underdel dominant, overdel sekundær, sko accent); bruker OKLCH L for visuell vekt
- [x] **FARGE-07**: Nær-svart (L≤10%) og nær-hvit (L≥95%) behandles som nøytral uavhengig av numerisk hue
- [x] **FARGE-08**: Motor er ren TypeScript uten framework-avhengighet; alle regler dekket av Vitest unit-tester inkludert seam-crossing-fixtures

### Antrekk

- [x] **ANTR-01**: Generator produserer alle kombinasjoner av overdel × underdel
- [x] **ANTR-02**: For hver overdel+underdel-kombo velger generatoren automatisk skoen som gir høyest totalscore
- [x] **ANTR-03**: Generator returnerer topp 10–12 rangert etter score; tiebreak på `createdAt` descending
- [x] **ANTR-04**: Antrekk-kort viser de tre plaggene, total-score (tydelig), og harmoni-breakdown per fargepar (hvilken regel, hvilken par-score) på norsk
- [x] **ANTR-05**: Antrekk-kort viser 60-30-10 proporsjonal bar fargelagt med plaggenes faktiske farger
- [x] **ANTR-06**: Bruker kan velge et antrekk fra listen for å vise det i fargehjulet
- [x] **ANTR-07**: Når garderoben mangler plagg i kategori overdel/underdel/sko, vises spesifikk melding per manglende kategori (ikke kun generisk onboarding)

### Fargehjul

- [x] **HJUL-01**: Interaktivt SVG-fargehjul viser hele hue-sirkelen (canvas-bitmap rendret én gang ved devicePixelRatio, brukt som `<image>` i SVG for å unngå Safari-banding)
- [x] **HJUL-02**: Hjulet plotter fargeprikker for plaggene i valgt antrekk, posisjonert på riktig hue og avstand fra sentrum basert på saturation
- [x] **HJUL-03**: Hjulet tegner linjer (chords) mellom fargeparene i antrekket, fargelagt/stylet etter hvilken harmoni-regel paret traff
- [x] **HJUL-04**: Hjulet oppdaterer reaktivt når valgt antrekk endres

### Persistens

- [x] **PERS-01**: Plagg lagres til `window.localStorage` med versjonert schema fra dag én (schemaVersion-nøkkel)
- [x] **PERS-02**: All `setItem` er wrappet i try/catch; QuotaExceededError og Safari private-mode (quota=0) håndteres uten app-krasj og viser norsk feilmelding
- [x] **PERS-03**: Korrupt JSON ved load logges og gjenopprettes til tom state uten å krasje appen
- [x] **PERS-04**: Atomic write-pattern (to-nøkkel) beskytter mot korrupt state ved krasj midt i skriving
- [x] **PERS-05**: Kun råplagg persisteres; antrekk-scores beregnes per sesjon

### UI / Presentasjon

- [x] **UI-01**: All UI-tekst er på norsk (nb-NO); strenger sentralisert i typet dictionary
- [x] **UI-02**: Mørkt editorial/magasin-tema: off-black bakgrunn (ikke ren #000), serif display + sans body, maks én accent-farge, typografi-først-estetikk
- [x] **UI-03**: Mobile-first-layout; ingen generiske SaaS-komponentbiblioteker (ingen shadcn/DaisyUI/Flowbite)
- [x] **UI-04**: CSS-basert iPhone-device-frame vises på desktop (≥641px); skjules på ekte mobil (≤640px) hvor appen fyller skjermen
- [x] **UI-05**: Appen inne i device-frame bruker `svh`/`%`/`rem` for høyde — ikke `vh` — og har ett enkelt scroll-kontekst (ingen doble scrollbars)
- [x] **UI-06**: Topp-navigasjon mellom to tabs: Garderobe | Antrekk
- [x] **UI-07**: Tap-targets ≥44×44px på mobil; `:hover`-effekter gated bak `@media (hover: hover)`

## v2 Requirements

### Utvidet antrekksgenerering

- **ANTRV2-01**: Ytterplagg kan legges til et valgt antrekk (uten å inngå i auto-kombinering)
- **ANTRV2-02**: Tilbehør kan legges til et valgt antrekk

### Bruksforbedringer

- **UXV2-01**: Favoritt/bokmerk på antrekk
- **UXV2-02**: JSON-eksport/import av garderobe
- **UXV2-03**: Angre-slett (toast + gjenopprett)
- **UXV2-04**: Fritekst-notat per plagg
- **UXV2-05**: Fargeblindhet-simulering-toggle (CSS-filter)
- **UXV2-06**: Kryss-fane-synk via `storage`-event eller `BroadcastChannel`

## Out of Scope

| Feature | Reason |
|---------|--------|
| Innlogging / kontoer | Lokal-only app via localStorage — spec-vilje |
| Bilder/ikoner på plagg | Ren fargefokus; bilder distraherer fra harmoni-visualisering — spec-vilje |
| AI-baserte antrekksforslag | Deterministisk fargeteori er selve thesisen |
| Ytterplagg/tilbehør i auto-kombinering (v1) | Holder kombo-kompleksitet håndterbar; v2-utvidelse |
| Sky-synk / deling | Utenfor personlig bruk-scope |
| Eksport av antrekk (bilde/PDF) | Ikke nødvendig for personlig bruk |
| Sesong/vær-filtrering | Utenfor fargeteori-kjernen |
| Native iOS/Android-app | Web-first; iPhone-frame gir device-følelse |
| Backend / server | Client-side only — spec-vilje |
| Egendefinerte kategorier | Bryter fixed-slot-kombinator-logikk; kan vurderes v2+ |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FARGE-01 | Phase 1 | Complete |
| FARGE-02 | Phase 1 | Complete |
| FARGE-03 | Phase 1 | Complete |
| FARGE-04 | Phase 1 | Complete |
| FARGE-05 | Phase 1 | Complete |
| FARGE-06 | Phase 1 | Complete |
| FARGE-07 | Phase 1 | Complete |
| FARGE-08 | Phase 1 | Complete |
| ANTR-01 | Phase 1 | Complete |
| ANTR-02 | Phase 1 | Complete |
| ANTR-03 | Phase 1 | Complete |
| ANTR-04 | Phase 4 | Complete |
| ANTR-05 | Phase 4 | Complete |
| ANTR-06 | Phase 4 | Complete |
| ANTR-07 | Phase 4 | Complete |
| PERS-01 | Phase 2 | Complete |
| PERS-02 | Phase 2 | Complete |
| PERS-03 | Phase 2 | Complete |
| PERS-04 | Phase 2 | Complete |
| PERS-05 | Phase 2 | Complete |
| GARD-01 | Phase 3 | Complete |
| GARD-02 | Phase 3 | Complete |
| GARD-03 | Phase 3 | Complete |
| GARD-04 | Phase 3 | Complete |
| GARD-05 | Phase 3 | Complete |
| GARD-06 | Phase 3 | Complete |
| GARD-07 | Phase 3 | Complete |
| HJUL-01 | Phase 4 | Complete |
| HJUL-02 | Phase 4 | Complete |
| HJUL-03 | Phase 4 | Complete |
| HJUL-04 | Phase 4 | Complete |
| UI-01 | Phase 3 | Complete |
| UI-02 | Phase 3 | Complete |
| UI-03 | Phase 3 | Complete |
| UI-04 | Phase 3 | Complete |
| UI-05 | Phase 3 | Complete |
| UI-06 | Phase 3 | Complete |
| UI-07 | Phase 4 | Complete |

**Coverage:**
- v1 requirements: 38 total
- Mapped to phases: 38
- Unmapped: 0

**By phase:**
- Phase 1 (Fargemotor): 11 requirements — FARGE-01..08, ANTR-01..03
- Phase 2 (Data & Tilstand): 5 requirements — PERS-01..05
- Phase 3 (Garderobe): 13 requirements — GARD-01..07, UI-01..06
- Phase 4 (Antrekk, Fargehjul & Polish): 9 requirements — ANTR-04..07, HJUL-01..04, UI-07

---
*Requirements defined: 2026-04-14*
*Last updated: 2026-04-14 — traceability populated after roadmap creation*
