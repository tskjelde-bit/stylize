# Klesmodell — Digital Garderobe med Fargeharmoni

## What This Is

En mobilfokusert webapp der brukeren bygger en digital garderobe (plagg med navn, kategori og farge) og får antrekksforslag rangert etter fargeharmoni basert på fargeteori i HSL-rommet. Appen presenteres inne i en visuell iPhone-mockup på desktop og fyller skjermen på mobil. For personlig bruk — ekte garderobe-planlegging. **v1.0 shipped 2026-04-14.**

## Core Value

Brukeren får objektivt godt harmonerende antrekksforslag fra sin egen garderobe, uten å stole på AI eller magefølelse — ren fargeteori, transparent score, tydelig forklaring.

## Current State

**Shipped:** v1.0 MVP (2026-04-14) — all 38 v1 requirements delivered across 4 phases, 14 plans, 221 tests.

- **Stack:** Svelte 5 (runes) + TypeScript + Vite + Tailwind v4 + Vitest + culori (for OKLCH)
- **Size:** 5,400 LOC (src), production build 97.92 kB JS / 29.52 kB CSS
- **Persistence:** localStorage, versioned envelope (SCHEMA_VERSION=1), atomic two-key write
- **UI:** Editorial dark theme, iPhone device-frame on desktop + fullscreen on mobile, custom HSL ColorPicker (no native type=color), centralized Norwegian dictionary, no SaaS component-kit dependencies
- **Tests:** 221/221 passing, svelte-check 0 errors, ESLint 0 errors
- **Known tech debt:** see [v1.0 audit](milestones/v1.0-MILESTONE-AUDIT.md) — one v2-tagged TODO (cross-tab sync), one aria-label nit, one unused component

## Requirements

### Validated (v1.0)

- ✓ Bruker kan legge til plagg med navn, kategori og farge via custom HSL color picker — v1.0 (GARD-01, GARD-02)
- ✓ Bruker kan redigere og slette plagg — v1.0 (GARD-03, GARD-04)
- ✓ Garderobe vises som grid med fargeprikk, filterbar på kategori — v1.0 (GARD-05, GARD-06, GARD-07)
- ✓ Fargeharmoni-score (0–100) via HSL-regler + 60-30-10-bonus — v1.0 (FARGE-01..08)
- ✓ Antrekk-generator: overdel × underdel kombinasjoner, auto-best sko, topp 10–12 rangert — v1.0 (ANTR-01, ANTR-02, ANTR-03)
- ✓ Antrekk-kort med total-score og harmoni-breakdown per fargepar (norsk regel-label) — v1.0 (ANTR-04, ANTR-05, ANTR-07)
- ✓ Interaktivt canvas-bitmap fargehjul plotter farger + tegner harmoni-linjer — v1.0 (HJUL-01..04, ANTR-06)
- ✓ Ytterplagg/tilbehør lagres men ikke i auto-kombinasjoner — v1.0
- ✓ localStorage-persistens med versjonert envelope + corrupt-recovery — v1.0 (PERS-01..05)
- ✓ Tom start med norsk onboarding-hint — v1.0 (GARD-07)
- ✓ Norsk UI via sentralisert dictionary — v1.0 (UI-01)
- ✓ Mørk editorial estetikk — v1.0 (UI-02, UI-03)
- ✓ Mobile-first med iPhone device-frame på desktop — v1.0 (UI-04, UI-05, UI-06)
- ✓ Tap-targets ≥44×44 + hover gating — v1.0 (UI-07)

### Active

(Next milestone to be scoped via `/gsd:new-milestone`. Candidates surfaced during v1.0:)

- [ ] Cross-tab storage sync (TODO(UXV2-06) — deferred from v1.0)
- [ ] Favoritter / save specific outfits
- [ ] Pedagogical harmony explanation fold-out per kort
- [ ] Sort / filter outfits on score threshold or rule type
- [ ] Colorblind-friendly palette toggle

### Out of Scope

- Kontoer / innlogging — lokal-only via localStorage
- Bilder eller ikoner for plagg — rent fargefokus (spec-vilje)
- AI-baserte forslag — kun deterministisk fargeteori
- Ytterplagg/tilbehør i antrekksgenerering — kun i garderoben (v1)
- Sky-synk / deling av garderobe
- Eksport av antrekk (bilde/PDF)
- Sesong/vær-filtrering
- Native iOS/Android-app
- Backend / server

## Context

- **Personlig bruk** — brukeren bruker appen til å planlegge antrekk fra egen garderobe
- **Client-side only** — ingen server, alt kjører i browser
- **Fargeteori er kjernen** — transparent forklaring av *hvorfor* et antrekk scorer som det gjør
- **Editorial estetikk** — skiller fra generiske AI-utility-apper (validert: ingen SaaS-komponenter leaked)
- **iPhone device-frame** — signaliserer mobile-first selv på desktop

## Constraints

- **Stack**: Client-side (ingen backend). Svelte 5 + TS + Vite + Tailwind v4 + Vitest + culori.
- **Persistens**: window.localStorage — spec-krav, ingen database.
- **Språk**: All UI-tekst på norsk via sentralisert `nb.ts`-dictionary.
- **Plattform**: Mobile-first. iPhone device-frame på desktop.
- **Estetikk**: Mørkt tema, editorial/magasin. Ingen SaaS-komponentbiblioteker (validert i v1.0 audit).
- **Fargelogikk**: HSL-basert, deterministisk, ingen AI/ML.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Ingen bilder/ikoner — kun farge per plagg | Ren fargefokus er selve poenget | ✓ Good (v1.0) — editorial feel validert, kort fungerer uten bilder |
| Ytterplagg/tilbehør utenfor auto-kombo i v1 | Holder kombo-kompleksiteten håndterbar | ✓ Good (v1.0) — garderoben støtter dem, bruker kan utvide v2 |
| Auto-velg beste sko per overdel+underdel | Reduserer støy i topp-10-listen | ✓ Good (v1.0) — argmax-logikk, tester bekrefter deterministisk output |
| localStorage (ikke IndexedDB) | Spec-krav; datamengde er liten | ✓ Good (v1.0) — versjonert envelope + atomic write tåler quota/private-mode |
| iPhone device-frame på desktop | Signaliserer mobile-first | ✓ Good (v1.0) — validert i editorial checkpoint |
| Tom start + onboarding-hint (ingen seed-data) | Personlig bruk | ✓ Good (v1.0) — tre-veis branch (cards / empty / per-kategori) gir riktig UX |
| Canvas-bitmap fargehjul (ikke conic-gradient) | Unngå Safari banding + Chrome macOS un-crisp edges | ✓ Good (v1.0) — visuelt crisp på Retina, ingen flimmer |
| Svelte 5 runes i stedet for stores | Mer direkte reaktivitet, `$derived` egner seg for selectors | ✓ Good (v1.0) — `suggestedOutfits` re-deriverer via array-identity, ingen manuell cache |
| Sentralisert `nb.ts` typed dictionary | Eliminerer hardkoded norsk spredt i komponenter | ⚠️ Revisit — 1 aria-label i CategoryFilter.svelte:17 smatt gjennom; vurder ESLint-regel |
| OKLCH-backed 60-30-10-bonus (ikke HSL lightness) | OKLCH er perceptually uniform | ✓ Good (v1.0) — culori brukt, tester bekrefter stabil vekting |

---
*Last updated: 2026-04-14 after v1.0 milestone*
