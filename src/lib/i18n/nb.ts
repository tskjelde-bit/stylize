/**
 * Norwegian dictionary — the single source of truth for all visible UI strings.
 *
 * `as const` gives full TS autocomplete on nested paths (e.g.
 * `nb.kategorier[plagg.kategori]`) and catches missing-string bugs at compile
 * time (RESEARCH Pitfall 14). No component may render hardcoded Norwegian.
 */
export const nb = {
  app: {
    title: 'Klesmodell',
    tabs: {
      garderobe: 'Garderobe',
      antrekk: 'Antrekk',
    },
  },
  kategorier: {
    overdel: 'OVERDEL',
    underdel: 'UNDERDEL',
    sko: 'SKO',
    ytterplagg: 'YTTERPLAGG',
    tilbehor: 'TILBEHØR',
  },
  filter: {
    alle: 'ALLE',
  },
  garderobe: {
    emptyTitle: 'Ingen plagg ennå',
    emptyHint: 'Legg til ditt første plagg for å komme i gang',
    addPlagg: 'Legg til plagg',
    editPlagg: 'Rediger plagg',
  },
  plaggForm: {
    navn: {
      label: 'Navn',
      placeholder: 'f.eks. Marineblå ullskjorte',
    },
    kategori: {
      label: 'Kategori',
    },
    farge: {
      label: 'Farge',
    },
    save: 'Lagre',
    cancel: 'Avbryt',
    delete: 'Slett plagg',
    deleteConfirmTitle: 'Slett dette plagget?',
    deleteConfirmBody: 'Handlingen kan ikke angres.',
  },
  picker: {
    saturation: 'Metning',
    hex: 'HEX',
    planeAriaLabel: 'Fargetone og lyshet',
  },
  antrekk: {
    placeholder: 'Antrekk kommer i neste fase.', // retained; 04-03 deletes
    regler: {
      komplementer: 'Komplementær',
      triadisk: 'Triadisk',
      'split-komplementer': 'Split-komplementær',
      analog: 'Analog',
      monokromatisk: 'Monokrom',
      noytral: 'Nøytral',
      dissonans: 'Dissonans',
    },
    emptyForCategory: {
      overdel: 'Legg til minst ett plagg i OVERDEL for å generere antrekk',
      underdel: 'Legg til minst ett plagg i UNDERDEL for å generere antrekk',
      sko: 'Legg til minst ett plagg i SKO for å generere antrekk',
    },
    score: {
      label: 'Score',
    },
    hjul: {
      ariaLabel: 'Fargehjul som viser harmoni-akkorder',
    },
  },
  feil: {
    generic: 'Noe gikk galt. Prøv igjen.',
  },
} as const;

export type Nb = typeof nb;
