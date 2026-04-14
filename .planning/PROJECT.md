# Klesmodell — Digital Garderobe med Fargeharmoni

## What This Is

En mobilfokusert webapp der brukeren bygger en digital garderobe (plagg med navn, kategori og farge) og får antrekksforslag rangert etter fargeharmoni basert på fargeteori i HSL-rommet. Appen presenteres inne i en visuell iPhone-mockup på desktop og fyller skjermen på mobil. For personlig bruk — ekte garderobe-planlegging.

## Core Value

Brukeren får objektivt godt harmonerende antrekksforslag fra sin egen garderobe, uten å stole på AI eller magefølelse — ren fargeteori, transparent score, tydelig forklaring.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Bruker kan legge til plagg med navn, kategori (overdel/underdel/sko/ytterplagg/tilbehør) og farge via color picker
- [ ] Bruker kan redigere og slette plagg
- [ ] Garderobe vises som grid med fargeprikk per plagg, gruppert/filterbar på kategori
- [ ] Appen beregner fargeharmoni-score (0–100) for et antrekk basert på HSL-regler (komplementær/triadisk/split-komplementær/analog/monokromatisk/nøytral) + 60-30-10-bonus
- [ ] Appen genererer alle kombinasjoner av overdel × underdel, velger automatisk best-matchende sko per kombo, og viser topp 10–12 rangert etter score
- [ ] Antrekk-kort viser plaggene, total-score og harmoni-breakdown per fargepar (hvilken regel som traff)
- [ ] Interaktivt SVG-fargehjul plotter fargene til valgt antrekk og tegner linjer mellom dem
- [ ] Ytterplagg og tilbehør lagres i garderoben men inngår ikke i auto-kombinasjoner (v1)
- [ ] Data persisteres i window.localStorage mellom sesjoner
- [ ] Tom start-tilstand med onboarding-hint ("Legg til ditt første plagg")
- [ ] Norsk UI
- [ ] Mørkt tema med editorial/magasin-estetikk (ikke generisk)
- [ ] Mobile-first, presentert i iPhone-device-frame på desktop, fullskjerm på mobil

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

- Personlig bruk — brukeren skal faktisk bruke appen til å planlegge antrekk fra egen garderobe
- Client-side only: all logikk kjører i browser, ingen server
- Fargeteori-algoritmen er kjernen og må være transparent (forklare *hvorfor* et antrekk scorer som det gjør)
- Estetisk ambisjon: editorial/magasin-look skiller den fra generiske AI-utility-apper
- iPhone-device-frame signaliserer at dette er en mobile-first-opplevelse selv når den vises på desktop

## Constraints

- **Stack**: Kun client-side (ingen backend). Ren web (HTML/CSS/JS eller moderne SPA-rammeverk).
- **Persistens**: window.localStorage — spec-krav, ingen database.
- **Språk**: All UI-tekst på norsk.
- **Plattform**: Mobile-first. iPhone-device-frame som presentasjonsshell på desktop.
- **Estetikk**: Mørkt tema, editorial/magasin. Må ikke se generisk ut.
- **Fargelogikk**: HSL-basert, deterministisk, ingen AI/ML.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Ingen bilder/ikoner — kun farge per plagg | Ren fargefokus er selve poenget; bilder vil distrahere fra harmoni-visualiseringen | — Pending |
| Ytterplagg/tilbehør utenfor auto-kombo i v1 | Holder kombo-kompleksiteten håndterbar; kan utvides i v2 | — Pending |
| Auto-velg beste sko per overdel+underdel | Reduserer støy i topp-10-listen; unngår at samme base-kombo dominerer med bare sko-variasjon | — Pending |
| localStorage (ikke IndexedDB) | Spec spesifiserer window.storage; datamengde er liten (få hundre plagg maks) | — Pending |
| iPhone-device-frame på desktop | Signaliserer mobile-first og gir presentasjons-verdi; faller bort på ekte mobil | — Pending |
| Tom start + onboarding-hint (ingen seed-data) | Personlig bruk — brukeren vil ha sin egen garderobe fra dag én | — Pending |

---
*Last updated: 2026-04-14 after initialization*
