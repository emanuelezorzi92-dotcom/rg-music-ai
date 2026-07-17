export const RG_APPARATUS_KNOWLEDGE = {
  clubs: {
    label: 'clavette',
    aliases: ['clavette', 'clubs'],
    musicNeeds: [
      'ritmo chiaro',
      'accenti',
      'cambi dinamici',
      'energia medio-alta',
      'carattere',
      'possibilità di movimenti rapidi'
    ],
    goodStyles: [
      'cabaret',
      'musical theatre',
      'circus',
      'swing',
      'latin',
      'electro swing',
      'theatrical',
      'playful cinematic'
    ],
    avoid: [
      'troppo lento',
      'troppo piatto',
      'senza accenti',
      'troppo infantile'
    ]
  },
  ball: {
    label: 'palla',
    aliases: ['palla', 'ball'],
    musicNeeds: [
      'fluidità',
      'fraseggio melodico',
      'voce espressiva',
      'cambi dinamici chiari',
      'energia media',
      'continuità'
    ],
    goodStyles: [
      'cinematic vocal',
      'italian vintage',
      'chanson',
      'swing',
      'musical',
      'varietà',
      'retrò'
    ],
    avoid: [
      'troppo veloce',
      'troppo spezzato',
      'troppo piatto',
      'troppo aggressivo'
    ]
  },
  hoop: {
    label: 'cerchio',
    aliases: ['cerchio', 'hoop'],
    musicNeeds: [
      'ampiezza',
      'dinamica',
      'accenti chiari',
      'crescendo',
      'energia medio-alta'
    ],
    goodStyles: [
      'cinematic',
      'heroic',
      'urban',
      'orchestral',
      'modern',
      'superhero',
      'epic elegant'
    ],
    avoid: [
      'troppo monotono',
      'troppo lento',
      'senza cambi dinamici'
    ]
  },
  ribbon: {
    label: 'nastro',
    aliases: ['nastro', 'ribbon'],
    musicNeeds: [
      'fluidità',
      'ampiezza',
      'continuità',
      'crescendo',
      'linee lunghe'
    ],
    goodStyles: [
      'poetic',
      'cinematic',
      'romantic',
      'oriental',
      'dramatic',
      'classical crossover'
    ],
    avoid: [
      'troppo secco',
      'troppo frammentato',
      'ritmo troppo martellante'
    ]
  },
  bodyFree: {
    label: 'corpo libero',
    aliases: ['corpo libero', 'free hands', 'body free'],
    musicNeeds: [
      'espressività',
      'carattere',
      'identità scenica',
      'ritmo chiaro',
      'teatralità'
    ],
    goodStyles: [
      'musical',
      'theatrical',
      'pop cinematic',
      'character music',
      'latin',
      'jazz'
    ],
    avoid: [
      'troppo generico',
      'troppo piatto',
      'senza identità'
    ]
  }
} as const;

export const RG_GYMNAST_PROFILE_KNOWLEDGE = {
  fastDynamic: {
    label: 'ginnasta rapida/dinamica',
    signals: ['rapida', 'dinamica', 'veloce', 'scattante', 'vivace', 'energica'],
    needs: ['accenti', 'ritmo chiaro', 'energia', 'cambi dinamici'],
    avoid: ['brani troppo lenti', 'parti lente troppo lunghe', 'musica piatta']
  },
  fluidNotFast: {
    label: 'ginnasta fluida ma non rapida',
    signals: ['fluida', 'non rapida', 'morbida', 'sorridente', 'poco esplosiva'],
    needs: ['melodia', 'continuità', 'energia media', 'cambi dinamici leggibili'],
    avoid: ['ritmo troppo veloce', 'musica troppo spezzata', 'brani aggressivi']
  },
  limitedAmplitude: {
    label: 'ginnasta poco ampia',
    signals: ['non ampia', 'poco ampia', 'movimenti piccoli', 'non molto ampia'],
    needs: ['musica che aiuti l’espressione', 'parti lente brevi', 'cambi chiari'],
    avoid: ['parti lente troppo lunghe', 'brani troppo sospesi', 'troppa enfasi su ampiezza']
  },
  expressiveTheatrical: {
    label: 'ginnasta espressiva/teatrale',
    signals: ['espressiva', 'teatrale', 'caratterizzare', 'interpretativa', 'personaggio'],
    needs: ['personaggio', 'mood riconoscibile', 'accenti scenici', 'cambi di atmosfera'],
    avoid: ['musica anonima', 'musica piatta', 'base generica']
  },
  elegantAmple: {
    label: 'ginnasta elegante/ampia',
    signals: ['elegante', 'movimenti ampi', 'ampia', 'linee lunghe', 'raffinata'],
    needs: ['fraseggio ampio', 'crescendo', 'melodia elegante', 'respiro musicale'],
    avoid: ['ritmo troppo martellante', 'musica troppo secca', 'brano troppo frenetico']
  }
} as const;

export type RGApparatusKey = keyof typeof RG_APPARATUS_KNOWLEDGE;
export type RGGymnastProfileKey = keyof typeof RG_GYMNAST_PROFILE_KNOWLEDGE;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function includesAny(text: string, terms: readonly string[]): boolean {
  const normalized = normalizeText(text);

  return terms.some((term) => {
    const normalizedTerm = normalizeText(term);
    return normalizedTerm.length > 0 && normalized.includes(normalizedTerm);
  });
}

export function detectRGApparatus(text: string): RGApparatusKey | undefined {
  const entries = Object.entries(RG_APPARATUS_KNOWLEDGE) as Array<
    [RGApparatusKey, (typeof RG_APPARATUS_KNOWLEDGE)[RGApparatusKey]]
  >;

  return entries.find(([, value]) => includesAny(text, value.aliases))?.[0];
}

export function detectRGGymnastProfiles(text: string): RGGymnastProfileKey[] {
  const entries = Object.entries(RG_GYMNAST_PROFILE_KNOWLEDGE) as Array<
    [
      RGGymnastProfileKey,
      (typeof RG_GYMNAST_PROFILE_KNOWLEDGE)[RGGymnastProfileKey]
    ]
  >;

  return entries
    .filter(([, value]) => includesAny(text, value.signals))
    .map(([key]) => key);
}

export function buildRelevantRGKnowledgeContext(params: {
  description: string;
  apparatusKey?: RGApparatusKey;
  profileKeys?: RGGymnastProfileKey[];
}): string {
  const lines: string[] = [];

  if (params.apparatusKey) {
    const apparatus = RG_APPARATUS_KNOWLEDGE[params.apparatusKey];

    lines.push(`ATTREZZO: ${apparatus.label}`);
    lines.push(`Privilegia: ${apparatus.musicNeeds.join(', ')}.`);
    lines.push(`Stili utili: ${apparatus.goodStyles.join(', ')}.`);
    lines.push(`Penalizza: ${apparatus.avoid.join(', ')}.`);
  }

  const profileKeys =
    params.profileKeys && params.profileKeys.length > 0
      ? params.profileKeys
      : detectRGGymnastProfiles(params.description);

  if (profileKeys.length > 0) {
    lines.push('PROFILO GINNASTA:');

    for (const key of profileKeys) {
      const profile = RG_GYMNAST_PROFILE_KNOWLEDGE[key];

      lines.push(`- ${profile.label}`);
      lines.push(`  Bisogni: ${profile.needs.join(', ')}.`);
      lines.push(`  Evita: ${profile.avoid.join(', ')}.`);
    }
  }

  if (lines.length === 0) {
    lines.push(
      'Nessuna regola specifica rilevata: valuta attrezzo, qualità di movimento, dinamica, tema e limiti indicati nel brief.'
    );
  }

  return lines.join('\n');
}