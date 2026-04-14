# Phase 4: Antrekk, Fargehjul & Polish - Context

**Gathered:** 2026-04-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Antrekk-fanen leverer payoffen: rangerte antrekk-kort (topp 10–12) med total-score, 60-30-10 proporsjonal bar, harmoni-breakdown per fargepar på norsk, og et interaktivt SVG/canvas-fargehjul som plotter og tegner harmoni-akkorder for valgt antrekk. Per-kategori missing-melding når garderoben mangler plagg for generering. Avsluttes med mobil-polish (tap-targets ≥44×44px, hover-gating).

Requirements covered: ANTR-04, ANTR-05, ANTR-06, ANTR-07, HJUL-01..04, UI-07.

Ikke i scope:
- Favoritter/lagrede antrekk (v2 UXV2-01)
- Ytterplagg/tilbehør i antrekks-generering (v2 ANTRV2-01/02)
- Eksport / deling / fargeblindhet-toggle (v2)

</domain>

<decisions>
## Implementation Decisions

### Fargehjul-stil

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

### Antrekk-kort layout

- **Vertikal scroll-liste, ett kort per rad.** Ingen karusell, ingen 2-kol. Hele bredden per kort, stablet i lang liste (10–12 kort).
- **Plagg-visning: tre store fargeprikker horisontalt + mini-label.** Samme prikkstil som i garderoben (mindre størrelse — ~56px diameter). Navn/kategori under hver prikk i Inter body + uppercase-tracking kategori.
- **Total-score: stort Fraunces-tall øverst på kortet.** 72px+ Fraunces heavy (700+), opsz 144. Heltall eller én desimal (f.eks. "87" eller "92.4"). Scoren er helten — editorial magasin-tall.
- **Interaksjon: tap på kort → kort blir aktivt.** Aktivt kort får bone-outline (1px eller 2px) eller subtil bone-bakgrunn. Fargehjulet (plassert over listen i egen seksjon) oppdaterer reaktivt.

### Harmoni-breakdown format

- **Alltid synlig, kompakt liste** på kortet. Ikke foldet ut/inn. Tre linjer under prikkene (overdel↔underdel, underdel↔sko, overdel↔sko).
- **Bare regel-navn på norsk** — ingen prosa-forklaring. Navnene: Komplementær, Triadisk, Split-komplementær, Analog, Monokrom, Nøytral, Dissonans.
- **Hver breakdown-linje har to små fargeprikker inline** — representerer fargeparet. Format: `● ● Komplementær · 92` i Inter 13px.
- **Par-score: heltall uten enhet.** "92", ikke "92/100" eller "92%". Score er 0–100 implisitt.

### 60-30-10 proporsjonal bar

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

</decisions>

<specifics>
## Specific Ideas

- **Score som magasin-tall:** Fraunces 72px+ heavy skal føles som en coverstory-numerisk statement. Ikke en progress-indicator, ikke en prosentverdi — en "dette er en 92-er"-kred.
- **Chord-farging skaper visuell legend uten separat legend-boks.** Komplementær (bone) er sterkest og står mot off-black, triadisk (off-white) er nesten like prominent, analog (dim) demper seg, dissonans (stiplet) sier "pass på".
- **Breakdown-prikkene inline er viktige** — de lar øyet raskt knytte "det grønne paret" til "komplementær 92" uten å lese hele setningen.
- **Fargehjulet er motoren til forklaringen.** Når bruker ser en høy score, ser de umiddelbart på hjulet: er prikkene plassert i en komplementær-akkord? Det er læringsøyeblikket.
- **Rangeringen er dyp editorial:** 12 kort er nok til å føles som et "katalog"-utvalg, ikke en utilbegrenset scroll.

</specifics>

<deferred>
## Deferred Ideas

- Favoritt/bokmerk på antrekk (UXV2-01)
- Per-regel pedagogisk forklaring (foldet ut ved tap) — v2
- Fargeblindhet-simulering-toggle (UXV2-05)
- Sort/filter på antrekk-liste — utenfor v1 scope
- Historikk / "siste viste antrekk" — v2
- Eksport antrekk som bilde/PDF — ut av scope
- Horisontal karusell-alternativ — vurdert og valgt bort

</deferred>

---

*Phase: 04-antrekk-fargehjul-polish*
*Context gathered: 2026-04-14*
