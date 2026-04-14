# Phase 3: Garderobe - Context

**Gathered:** 2026-04-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Editorial mørk app-shell med iPhone-device-frame på desktop og fullskjerm på mobil, norsk UI via sentralisert `nb.ts`-dictionary, og en komplett garderobe-flate hvor brukeren kan legge til, redigere, slette og filtrere plagg med en custom HSL color picker.

Requirements covered: GARD-01..07, UI-01..06.

Ikke i scope for denne fasen:
- Antrekk-liste eller fargehjul (Phase 4)
- Tap-target-pass UI-07 (Phase 4)
- Favoritter/notater/undo-delete (v2)

</domain>

<decisions>
## Implementation Decisions

### Editorial look

- **Serif display: Fraunces (variable, Google Fonts).** Brukes for tab-labels, overskrifter, tall og brand-statement. Tunge vekter (600–800) for display; 400 opsz for overraskelses-elementer.
- **Sans body: Inter.** Self-hostet via `@fontsource-variable/inter` + `@fontsource-variable/fraunces`. Dekker body, input, knapper. Norske tegn (æ/ø/å) håndteres uten spesialbehandling.
- **Accent color: Varm krem/bone** — én off-white accent (f.eks. `#F2E8DA` eller tilsvarende krem) for CTA, aktiv tab, fokus-ring. Hele app-paletten er svart/grå/off-white; **fargeprikkene fra plaggene er det eneste fargepunktet i UI-en.** Dette forsterker at dette er en fargeteori-app.
- **Background: Off-black `#0E0E10`** (ikke ren `#000`). Gir mykere lys og bedre kontrast for fargeprikkene. Brukes både innenfor og utenfor iPhone-frame (flat, sammenhengende).
- **Typografi-rytme: høy kontrast.** Display (Fraunces) 28–32px tung vekt for tab-nav og skjerm-titler; body 14–15px. Magasin-omslag-energi.
- **Editorial-detaljer: uppercase + tracking på labels.** Kategori-chips og metadata i uppercase 11px med +8% letter-spacing (`OVERDEL`, `UNDERDEL`, …). Klassisk editorial-signal.
- **Rule lines: 1px hairlines** i `rgba(255,255,255,0.08)` mellom seksjoner (under header, mellom grid-rader hvis relevant, rundt modals). Kompakt trykt-magasin-følelse uten tetthet.
- **Plagg-kort-stil: stor fargeprikk som helten.** Fargesirkel tar 60–80% av kortet (sentrert); navn i Inter 14–15px under; kategori-label under navn i uppercase-tracking 10–11px. Minimal chrome rundt.

### iPhone-frame stil

- **Realistisk iPhone 15 Pro-ramme.** Smale titanium-bezels, pill-form Dynamic Island, subtil refleksjon/skinn på ytterkant. Ikke stilisert/minimalistisk — den *er* en ekte mobil.
- **Statusbar-innhold: realistisk** — klokke (venstre), Dynamic Island (midt), batteri + signal + wifi (høyre). Klokken fryses til `9:41` eller lignende (klassisk Apple-demo). Realistisk nok til å bli lest som "ekte iPhone".
- **Presentasjon på desktop: sentrert horisontalt + markant skygge/glow.** Vertikalt balansert (litt over senter). Skygge løfter rammen fra bakgrunnen.
- **Bakgrunn utenfor frame: flat off-black `#0E0E10` — samme som app-bakgrunn.** App og omgivelse er samme mørke verden. Ingen gradient, ingen typografisk bakgrunn, ingen tekstur. Ren og editorial.
- **Breakpoint:** Frame vises på `≥641px`. På `≤640px` skjules frame og appen fyller viewport (Dynamic Island og statusbar-chrome skjules også — ekte mobil har sin egen).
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

</decisions>

<specifics>
## Specific Ideas

- **Fraunces har variable vekt + optical size** — bruk `wght` og `opsz` axes aktivt for å få mest editorial-mileage ut av én font. Display-size bruker `opsz 144`, body display kan bruke `opsz 24`.
- **Accent-valget (bone/krem) er valgt fordi appen er color-centric.** Hvis CTA eller active state hadde en sterk farge, ville den konkurrere med plagg-fargene i griden. Bone lar plagg-fargene eie visuell hierarki.
- **Dynamic Island skal være ekte** — pill-form, ikke notch. iPhone 15 Pro-dimensjoner, ikke gamle iPhone X.
- **Magasin-referansen:** editorial-nivået ligger mellom *Dazed* og *Ssense* — skarpt, moderne, men ikke kald fintech. Fraunces + bone bygger varme; rule lines og tracking bygger presisjon.

</specifics>

<deferred>
## Deferred Ideas

- Film-grain / paper-tekstur overlay — vurdert men droppet for v1; kan legges til hvis editorial-følelsen ikke lander
- Gigantisk typografisk bakgrunn utenfor frame — flagget som v2-eksperiment
- Italic metadata — ikke valgt for v1, men typografi-systemet tillater det hvis ønskelig senere
- Haptic-feel-overganger (iOS-style rubber-band scroll, spring-animations) — v2 polish
- Device-frame-alternativer (svart, hvit, titanium) — titanium/natural låst for v1

</deferred>

---

*Phase: 03-garderobe*
*Context gathered: 2026-04-14*
