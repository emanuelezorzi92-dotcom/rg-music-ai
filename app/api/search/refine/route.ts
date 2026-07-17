import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

type GymnasticsFit = {
  apparatusFit: number;
  movementFit: number;
  expressionFit: number;
  dynamicFit: number;
  montageFit: number;
  originalityFit: number;
  overallScore: number;
};

type PerformanceProfile = {
  level?: string;
  apparatus?: string;
  gymnastProfile?: string;
  movementQualities?: string[];
  strengths?: string[];
  limits?: string[];
  neededMusicQualities?: string[];
  avoidMusicQualities?: string[];
  dynamicNeeds?: string[];
  artisticCharacter?: string[];
};

type TrackIdea = {
  artist?: string;
  title?: string;
  query?: string;
  reason?: string;
  confidence?: number;
  tags?: string[];

  whyForRoutine?: string;
  whyBetterAfterFeedback?: string;
  matchTags?: string[];
  risks?: string[];
  gymnasticsFit?: Partial<GymnasticsFit>;
};

type Track = {
  id?: string;
  source?: 'itunes';
  sourceTrackId?: string;

  title?: string;
  artist?: string;
  trackName?: string;
  artistName?: string;

  album?: string | null;
  genre?: string | null;
  previewUrl?: string | null;
  trackViewUrl?: string | null;
  url?: string | null;
  artworkUrl?: string | null;
  releaseDate?: string | null;
  country?: string | null;
  explicitness?: string | null;

  durationMillis?: number | null;
  durationSeconds?: number | null;
  durationFormatted?: string | null;

  score?: number;
  reason?: string;
  warnings?: string[];
  risks?: string[];
  scoreReasons?: string[];
  bestFor?: string[];
  notIdealFor?: string[];
  tags?: string[];
  gymnasticsFit?: Partial<GymnasticsFit>;
};

type TrackFeedbackAction =
  | 'saved'
  | 'maybe'
  | 'rejected'
  | 'find_similar';

type TrackFeedbackReason =
  | 'not_relevant'
  | 'too_famous'
  | 'too_obvious'
  | 'too_childish'
  | 'too_adult'
  | 'too_slow'
  | 'too_fast'
  | 'too_flat'
  | 'too_dramatic'
  | 'not_enough_character'
  | 'not_suitable_for_apparatus'
  | 'not_suitable_for_gymnast'
  | 'not_montage_friendly'
  | 'not_dynamic_enough'
  | 'not_rhythmic_enough'
  | 'voice_not_suitable'
  | 'language_not_suitable'
  | 'good_direction_wrong_track'
  | 'preview_too_short'
  | 'other';

type TrackFeedback = {
  trackId: string;
  artist: string;
  title: string;
  action: TrackFeedbackAction;
  reasons: TrackFeedbackReason[];
  note?: string;
};

type RefineSearchRequest = {
  originalDescription: string;
  performanceProfile: PerformanceProfile;
  previousTrackIdeas?: TrackIdea[];
  previousTracks: Track[];
  feedback: TrackFeedback[];
  country?: string;
};

type RefinementSummary = {
  keep: string[];
  avoid: string[];
  target: string[];
};

type RefineGeminiPlan = {
  refinementSummary: RefinementSummary;
  trackIdeas: TrackIdea[];
};

type ItunesTrackItem = {
  kind?: string;
  trackId?: number;
  artistName?: string;
  collectionName?: string;
  trackName?: string;
  artistViewUrl?: string;
  collectionViewUrl?: string;
  trackViewUrl?: string;
  previewUrl?: string;
  artworkUrl30?: string;
  artworkUrl60?: string;
  artworkUrl100?: string;
  releaseDate?: string;
  collectionExplicitness?: string;
  trackExplicitness?: string;
  trackTimeMillis?: number;
  country?: string;
  primaryGenreName?: string;
};

type GeminiGenerateContentResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  usageMetadata?: unknown;
};

const DEFAULT_FIT: GymnasticsFit = {
  apparatusFit: 50,
  movementFit: 50,
  expressionFit: 50,
  dynamicFit: 50,
  montageFit: 50,
  originalityFit: 50,
  overallScore: 50,
};

const refineSchema = {
  type: 'object',
  properties: {
    refinementSummary: {
      type: 'object',
      properties: {
        keep: {
          type: 'array',
          items: { type: 'string' },
        },
        avoid: {
          type: 'array',
          items: { type: 'string' },
        },
        target: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['keep', 'avoid', 'target'],
    },
    trackIdeas: {
      type: 'array',
      minItems: 4,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          artist: { type: 'string' },
          title: { type: 'string' },
          query: { type: 'string' },
          whyForRoutine: { type: 'string' },
          whyBetterAfterFeedback: { type: 'string' },
          confidence: { type: 'number' },
          matchTags: {
            type: 'array',
            items: { type: 'string' },
          },
          risks: {
            type: 'array',
            items: { type: 'string' },
          },
          gymnasticsFit: {
            type: 'object',
            properties: {
              apparatusFit: { type: 'integer' },
              movementFit: { type: 'integer' },
              expressionFit: { type: 'integer' },
              dynamicFit: { type: 'integer' },
              montageFit: { type: 'integer' },
              originalityFit: { type: 'integer' },
              overallScore: { type: 'integer' },
            },
            required: [
              'apparatusFit',
              'movementFit',
              'expressionFit',
              'dynamicFit',
              'montageFit',
              'originalityFit',
              'overallScore',
            ],
          },
        },
        required: [
          'artist',
          'title',
          'query',
          'whyForRoutine',
          'whyBetterAfterFeedback',
          'confidence',
          'matchTags',
          'risks',
          'gymnasticsFit',
        ],
      },
    },
  },
  required: ['refinementSummary', 'trackIdeas'],
};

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

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function uniqueStrings(values: Array<string | undefined | null>, limit = 10): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const trimmed = String(value || '').trim();
    if (!trimmed) continue;

    const key = normalizeText(trimmed);
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(trimmed);

    if (result.length >= limit) break;
  }

  return result;
}

function safeArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return uniqueStrings(value.map((item) => String(item || '').trim()), 12);
}

function safeNumber(value: unknown, fallback = 50): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;

  // Gemini a volte risponde 8/9 invece di 80/90.
  // Qui normalizziamo automaticamente punteggi 0-10 in scala 0-100.
  if (value > 0 && value <= 10) {
    return clamp(value * 10);
  }

  return clamp(value);
}

function normalizeFit(value?: Partial<GymnasticsFit>): GymnasticsFit {
  const fit = {
    apparatusFit: safeNumber(value?.apparatusFit, DEFAULT_FIT.apparatusFit),
    movementFit: safeNumber(value?.movementFit, DEFAULT_FIT.movementFit),
    expressionFit: safeNumber(value?.expressionFit, DEFAULT_FIT.expressionFit),
    dynamicFit: safeNumber(value?.dynamicFit, DEFAULT_FIT.dynamicFit),
    montageFit: safeNumber(value?.montageFit, DEFAULT_FIT.montageFit),
    originalityFit: safeNumber(value?.originalityFit, DEFAULT_FIT.originalityFit),
    overallScore: safeNumber(value?.overallScore, DEFAULT_FIT.overallScore),
  };

  return {
    ...fit,
    overallScore: clamp(
      average([
        fit.apparatusFit,
        fit.movementFit,
        fit.expressionFit,
        fit.dynamicFit,
        fit.montageFit,
        fit.originalityFit,
      ])
    ),
  };
}

function millisToSeconds(value?: number): number | undefined {
  if (typeof value !== 'number' || value <= 0) return undefined;
  return Math.round(value / 1000);
}

function formatDuration(seconds?: number): string | undefined {
  if (!seconds || seconds <= 0) return undefined;

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

function enhanceArtworkUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace('100x100bb', '600x600bb');
}

function getTrackTitle(track: Track): string {
  return track.title || track.trackName || 'Titolo non disponibile';
}

function getTrackArtist(track: Track): string {
  return track.artist || track.artistName || 'Artista sconosciuto';
}

function getTrackStableKey(track: Track): string {
  return normalizeText(`${getTrackArtist(track)} ${getTrackTitle(track)}`);
}

function getFeedbackTrackKey(item: TrackFeedback): string {
  return normalizeText(`${item.artist} ${item.title}`);
}

function getIdeaKey(idea: TrackIdea): string {
  return normalizeText(`${idea.artist || ''} ${idea.title || ''} ${idea.query || ''}`);
}

function getGeminiModelPath(model: string): string {
  const trimmed = model.trim();
  if (trimmed.startsWith('models/')) return trimmed;
  return `models/${trimmed}`;
}

function extractGeminiText(data: GeminiGenerateContentResponse): string {
  const firstCandidate = data.candidates?.[0];

  if (firstCandidate?.finishReason === 'MAX_TOKENS') {
    console.error(
      'Gemini refine output troncato:',
      JSON.stringify(data.usageMetadata || {}, null, 2)
    );

    throw new Error(
      'Gemini ha troncato il JSON refine. Aumenta RG_AI_MAX_OUTPUT_TOKENS.'
    );
  }

  const text = data.candidates
    ?.flatMap((candidate) => candidate.content?.parts || [])
    .map((part) => part.text || '')
    .join('')
    .trim();

  if (!text) {
    console.error('Gemini refine empty response:', JSON.stringify(data, null, 2));
    throw new Error('Gemini non ha restituito contenuto valido per refine.');
  }

  return text;
}

function parseJsonFromText(rawText: string): unknown {
  try {
    return JSON.parse(rawText);
  } catch (error) {
    console.error('Gemini refine JSON parse failed:', {
      length: rawText.length,
      start: rawText.slice(0, 500),
      end: rawText.slice(-500),
      error,
    });

    const firstBrace = rawText.indexOf('{');
    const lastBrace = rawText.lastIndexOf('}');

    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      throw new Error('Gemini refine non ha restituito JSON valido.');
    }

    return JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
  }
}

function buildFeedbackCorrectionSummary(feedback: TrackFeedback[]) {
  const avoidArtists = new Set<string>();
  const avoidTracks = new Set<string>();

  let wantsLessFamous = false;
  let wantsMoreDynamic = false;
  let wantsMoreRhythmic = false;
  let wantsBetterApparatusFit = false;
  let wantsSimilarDirection = false;

  for (const item of feedback) {
    const artistKey = normalizeText(item.artist);
    const trackKey = getFeedbackTrackKey(item);

    avoidTracks.add(trackKey);

    if (
      item.reasons.includes('too_famous') ||
      item.reasons.includes('too_obvious')
    ) {
      avoidArtists.add(artistKey);
      wantsLessFamous = true;
    }

    if (
      item.reasons.includes('too_flat') ||
      item.reasons.includes('not_dynamic_enough')
    ) {
      wantsMoreDynamic = true;
    }

    if (item.reasons.includes('not_rhythmic_enough')) {
      wantsMoreRhythmic = true;
    }

    if (item.reasons.includes('not_suitable_for_apparatus')) {
      wantsBetterApparatusFit = true;
    }

    if (
      item.action === 'find_similar' ||
      item.reasons.includes('good_direction_wrong_track')
    ) {
      wantsSimilarDirection = true;
    }
  }

  return {
    avoidArtists,
    avoidTracks,
    wantsLessFamous,
    wantsMoreDynamic,
    wantsMoreRhythmic,
    wantsBetterApparatusFit,
    wantsSimilarDirection,
  };
}

function isBadCatalogVersion(track: Track): boolean {
  const text = normalizeText(
    `${getTrackTitle(track)} ${getTrackArtist(track)} ${track.album || ''} ${track.genre || ''}`
  );

  return includesAny(text, [
    'karaoke',
    'originally performed',
    'tribute',
    'cover',
    'cover version',
    'backing track',
    'performance track',
    'minus one',
    'made famous by',
    'studio orchestra',
    'karaoke version',
    'music box',
    'lullaby',
    'baby lullaby',
    'sped up',
    'slowed',
    'nightcore',
    'lofi remix',
    'remix',
    'mixed',
    'mix',
    'continuous mix',
    'dj mix',
    'extended version',
    'edit version',
    'rework',
    'reworked',
    'reprise',
    'variation',
    'collection',
    'compilation',
    'greatest hits',
    'best of',
    'tribute to',
    'sleep music',
    'kids',
    'nursery',
    'live',
    'live from',
    'live at',
    'concert',
    'session',
    'acoustic',
    'acoustic version',
  ]);
}

async function callGeminiRefine(
  payload: RefineSearchRequest,
  searchId: string
): Promise<RefineGeminiPlan> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY mancante in .env.local.');
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
  const modelPath = getGeminiModelPath(model);
  const timeoutMs = Number(process.env.RG_AI_TIMEOUT_MS || 15000);
  const maxOutputTokens = Number(process.env.RG_AI_MAX_OUTPUT_TOKENS || 2400);

  const previousTracksForPrompt = payload.previousTracks.map((track) => ({
    artist: getTrackArtist(track),
    title: getTrackTitle(track),
    score: track.score,
    reason: track.reason,
    warnings: track.warnings || track.risks || [],
    tags: track.tags || [],
  }));

  const prompt = `
Sei un consulente musicale specializzato in ginnastica ritmica.

Devi generare una seconda lista di brani candidati dopo il feedback di un’allenatrice.

Richiesta originale:
${payload.originalDescription}

Profilo ginnico/artistico interpretato:
${JSON.stringify(payload.performanceProfile, null, 2)}

Brani già proposti:
${JSON.stringify(previousTracksForPrompt, null, 2)}

Feedback allenatrice:
${JSON.stringify(payload.feedback, null, 2)}

Obiettivo:
Proponi 4 nuovi brani reali, diversi dai precedenti, più precisi rispetto alla richiesta originale e al feedback.

Regole:
- Non ripartire da zero.
- Non riproporre gli stessi brani.
- Evita gli stessi artisti se il feedback indica che erano troppo famosi, troppo ovvi o già usati.
- Mantieni le direzioni positive indicate come "maybe", "saved" o "find_similar".
- Correggi i problemi indicati nei brani scartati.
- Se un brano era troppo piatto, cerca alternative più dinamiche, coinvolgenti e scandite.
- Se un brano era troppo famoso, cerca alternative meno note e meno ovvie.
- Se un brano era non adatto all’attrezzo, correggi in base all’attrezzo reale.
- Non inventare l’attrezzo.
- Se l’attrezzo non è specificato, lascia apparatus = "non specificato" implicitamente e non ottimizzare per un attrezzo inventato.
- Se la lingua è specificata, rispettala.
- Se l’utente chiede brani non molto conosciuti, evita hit mainstream e brani molto usati.
- Evita cartoni animati se richiesto.
- Devono essere brani montabili per ginnastica ritmica.
- Devono avere una motivazione ginnica concreta, non generica.
- Ogni query deve essere cercabile su iTunes come "Artista Titolo".
- I punteggi gymnasticsFit devono essere sempre in scala 0-100, non 0-10.
- Esempio corretto: dynamicFit 85, non dynamicFit 8.
- Output solo JSON valido secondo schema.
`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: refineSchema,
            temperature: 0.2,
            topP: 0.85,
            maxOutputTokens,
          },
        }),
      }
    );

    const rawText = await response.text();

    if (!response.ok) {
      console.error(`[${searchId}] Gemini refine API error:`, response.status, rawText);
      throw new Error('Gemini refine non disponibile in questo momento.');
    }

    const data = JSON.parse(rawText) as GeminiGenerateContentResponse;
    const outputText = extractGeminiText(data);
    const parsed = parseJsonFromText(outputText) as RefineGeminiPlan;

    return {
      refinementSummary: {
        keep: safeArray(parsed.refinementSummary?.keep),
        avoid: safeArray(parsed.refinementSummary?.avoid),
        target: safeArray(parsed.refinementSummary?.target),
      },
      trackIdeas: Array.isArray(parsed.trackIdeas)
        ? parsed.trackIdeas
            .map((idea) => ({
              artist: String(idea.artist || '').trim(),
              title: String(idea.title || '').trim(),
              query: String(
                idea.query || `${idea.artist || ''} ${idea.title || ''}`
              ).trim(),
              whyForRoutine: String(idea.whyForRoutine || idea.reason || '').trim(),
              whyBetterAfterFeedback: String(
                idea.whyBetterAfterFeedback || ''
              ).trim(),
              confidence:
                typeof idea.confidence === 'number' ? idea.confidence : 0.7,
              matchTags: safeArray(idea.matchTags || idea.tags),
              risks: safeArray(idea.risks),
              gymnasticsFit: normalizeFit(idea.gymnasticsFit),
            }))
            .filter((idea) => idea.artist && idea.title && idea.query)
            .slice(0, 4)
        : [],
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function searchITunesForIdea(
  idea: TrackIdea,
  country: string,
  previousTrackKeys: Set<string>,
  feedbackSummary: ReturnType<typeof buildFeedbackCorrectionSummary>
): Promise<Track[]> {
  const query = idea.query || `${idea.artist || ''} ${idea.title || ''}`.trim();

  if (!query) return [];

  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'musicTrack',
    limit: '5',
    country,
  });

  const response = await fetch(`https://itunes.apple.com/search?${params.toString()}`, {
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) return [];

  const data = await response.json();

  return (data.results || [])
    .filter(
      (item: ItunesTrackItem) =>
        item.kind === 'song' && item.artistName && item.trackName
    )
    .map((item: ItunesTrackItem) => {
      const durationSeconds = millisToSeconds(item.trackTimeMillis);

      const track: Track = {
        id: `itunes-${item.trackId || `${item.artistName}-${item.trackName}`}`,
        source: 'itunes',
        sourceTrackId: String(item.trackId || ''),
        title: item.trackName,
        artist: item.artistName,
        trackName: item.trackName,
        artistName: item.artistName,
        album: item.collectionName,
        genre: item.primaryGenreName,
        previewUrl: item.previewUrl,
        artworkUrl: enhanceArtworkUrl(
          item.artworkUrl100 || item.artworkUrl60 || item.artworkUrl30
        ),
        trackViewUrl: item.trackViewUrl,
        releaseDate: item.releaseDate,
        country: item.country,
        explicitness: item.trackExplicitness || item.collectionExplicitness,
        durationMillis: item.trackTimeMillis,
        durationSeconds,
        durationFormatted: formatDuration(durationSeconds),
        reason: idea.whyForRoutine || idea.reason,
        warnings: safeArray(idea.risks),
        tags: safeArray(idea.matchTags || idea.tags),
        gymnasticsFit: normalizeFit(idea.gymnasticsFit),
      };

      return scoreRefinedTrack(track, idea, previousTrackKeys, feedbackSummary);
    });
}

function scoreRefinedTrack(
  track: Track,
  idea: TrackIdea,
  previousTrackKeys: Set<string>,
  feedbackSummary: ReturnType<typeof buildFeedbackCorrectionSummary>
): Track {
  const fit = normalizeFit(track.gymnasticsFit);
  const trackKey = getTrackStableKey(track);
  const artistKey = normalizeText(getTrackArtist(track));

  let score = fit.overallScore;
  const warnings = [...(track.warnings || [])];
  const scoreReasons: string[] = [];

  if (previousTrackKeys.has(trackKey)) {
    score -= 100;
    warnings.push('brano già proposto nella ricerca precedente');
  }

  if (feedbackSummary.avoidArtists.has(artistKey)) {
    score -= 35;
    warnings.push('artista da evitare perché già segnalato come troppo famoso/ovvio/usato');
  }

  if (feedbackSummary.wantsLessFamous) {
    score += Math.round((fit.originalityFit - 50) * 0.25);
    scoreReasons.push('originalità pesata di più dopo feedback su brani troppo noti');
  }

  if (feedbackSummary.wantsMoreDynamic) {
    score += Math.round((fit.dynamicFit - 50) * 0.3);
    scoreReasons.push('dinamica pesata di più dopo feedback su brani troppo piatti');
  }

  if (feedbackSummary.wantsMoreRhythmic) {
    score += Math.round((fit.movementFit - 50) * 0.25);
    scoreReasons.push('ritmo/scansione pesati di più dopo feedback');
  }

  if (feedbackSummary.wantsBetterApparatusFit) {
    score += Math.round((fit.apparatusFit - 50) * 0.3);
    scoreReasons.push('adattabilità all’attrezzo pesata di più dopo feedback');
  }

  if (track.previewUrl) {
    score += 8;
    scoreReasons.push('preview audio disponibile');
  } else {
    score -= 8;
    warnings.push('preview audio non disponibile');
  }

  if (track.durationSeconds) {
    if (track.durationSeconds >= 60 && track.durationSeconds <= 260) {
      score += 8;
      scoreReasons.push(`durata gestibile: ${track.durationFormatted}`);
    } else if (track.durationSeconds > 300) {
      score -= 8;
      warnings.push('durata lunga, probabilmente da tagliare');
    }
  }

  if (isBadCatalogVersion(track)) {
    score -= 45;
    warnings.push('versione sporca o non ideale: live, remix, karaoke, compilation o simile');
  }

  const ideaArtist = normalizeText(idea.artist || '');
  const ideaTitle = normalizeText(idea.title || '');
  const trackArtist = normalizeText(getTrackArtist(track));
  const trackTitle = normalizeText(getTrackTitle(track));

  if (ideaArtist && !trackArtist.includes(ideaArtist) && !ideaArtist.includes(trackArtist)) {
    score -= 25;
    warnings.push('artista iTunes non perfettamente coerente con idea Gemini');
  }

  if (ideaTitle && !trackTitle.includes(ideaTitle) && !ideaTitle.includes(trackTitle)) {
    score -= 25;
    warnings.push('titolo iTunes non perfettamente coerente con idea Gemini');
  }

  let maxScore = 96;

  if (warnings.length >= 2) maxScore = 88;
  if (isBadCatalogVersion(track)) maxScore = 65;
  if (previousTrackKeys.has(trackKey)) maxScore = 0;

  const finalScore = clamp(score, 0, maxScore);

  return {
    ...track,
    score: finalScore,
    gymnasticsFit: {
      ...fit,
      overallScore: finalScore,
    },
    reason: [
      idea.whyForRoutine || idea.reason || '',
      idea.whyBetterAfterFeedback
        ? `Risponde al feedback: ${idea.whyBetterAfterFeedback}`
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    scoreReasons: uniqueStrings(scoreReasons, 8),
    warnings: uniqueStrings(warnings, 8),
    risks: uniqueStrings(warnings, 8),
    tags: uniqueStrings([
      ...(track.tags || []),
      ...(idea.matchTags || []),
      ...(idea.tags || []),
      'refine',
    ], 12),
  };
}

function dedupeTracks(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  const result: Track[] = [];

  for (const track of tracks) {
    const key = getTrackStableKey(track);
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(track);
  }

  return result;
}

function diversifyTracks(tracks: Track[], maxResults: number): Track[] {
  const selected: Track[] = [];
  const artistCount = new Map<string, number>();

  for (const track of tracks) {
    const artistKey = normalizeText(getTrackArtist(track));

    if ((artistCount.get(artistKey) || 0) >= 1) continue;

    selected.push(track);
    artistCount.set(artistKey, 1);

    if (selected.length >= maxResults) return selected;
  }

  for (const track of tracks) {
    if (selected.some((item) => getTrackStableKey(item) === getTrackStableKey(track))) {
      continue;
    }

    selected.push(track);

    if (selected.length >= maxResults) return selected;
  }

  return selected;
}

export async function POST(request: Request) {
  const searchId = Math.random().toString(36).slice(2, 10);
  const totalLabel = `total-refine-search-${searchId}`;
  const geminiLabel = `gemini-refine-plan-${searchId}`;
  const itunesLabel = `itunes-refine-verification-${searchId}`;

  try {
    console.time(totalLabel);

    const body = (await request.json()) as Partial<RefineSearchRequest>;

    const originalDescription = String(body.originalDescription || '').trim();
    const performanceProfile = body.performanceProfile || {};
    const previousTracks = Array.isArray(body.previousTracks)
      ? body.previousTracks
      : [];
    const previousTrackIdeas = Array.isArray(body.previousTrackIdeas)
      ? body.previousTrackIdeas
      : [];
    const feedback = Array.isArray(body.feedback) ? body.feedback : [];
    const country = String(body.country || 'IT').trim() || 'IT';

    if (!originalDescription || originalDescription.length < 10) {
      console.timeEnd(totalLabel);
      return NextResponse.json(
        { ok: false, error: 'originalDescription mancante o troppo breve.' },
        { status: 400 }
      );
    }

    if (feedback.length === 0) {
      console.timeEnd(totalLabel);
      return NextResponse.json(
        { ok: false, error: 'Serve almeno un feedback per rigenerare.' },
        { status: 400 }
      );
    }

    const payload: RefineSearchRequest = {
      originalDescription,
      performanceProfile,
      previousTrackIdeas,
      previousTracks,
      feedback,
      country,
    };

    console.log(`[${searchId}] Refine original description:`, originalDescription);
    console.log(`[${searchId}] Refine feedback:`, feedback);

    console.time(geminiLabel);
    const geminiPlan = await callGeminiRefine(payload, searchId);
    console.timeEnd(geminiLabel);

    console.log(`[${searchId}] Refine summary:`, geminiPlan.refinementSummary);
    console.log(`[${searchId}] Refined track ideas:`, geminiPlan.trackIdeas);

    const feedbackSummary = buildFeedbackCorrectionSummary(feedback);
    const previousTrackKeys = new Set(previousTracks.map(getTrackStableKey));

    console.time(itunesLabel);

    const trackResults = await Promise.all(
      geminiPlan.trackIdeas.map((idea) =>
        searchITunesForIdea(idea, country, previousTrackKeys, feedbackSummary)
      )
    );

    const rawTracks = trackResults.flat();

    const deduped = dedupeTracks(rawTracks)
      .filter((track) => !previousTrackKeys.has(getTrackStableKey(track)))
      .sort((a, b) => (b.score || 0) - (a.score || 0));

    let candidatePool = deduped.filter((track) => (track.score || 0) >= 55);

// Nel refine è meglio mostrare qualcosa di verificato,
// anche se non perfetto, invece di tornare con 0 risultati.
if (candidatePool.length < 4) {
  candidatePool = deduped.filter((track) => (track.score || 0) >= 40);
}

const tracks = diversifyTracks(candidatePool, 4);

    console.log(`[${searchId}] Raw refined iTunes tracks:`, rawTracks.length);
    console.log(`[${searchId}] Refined tracks after dedupe:`, deduped.length);
    console.log(`[${searchId}] Final refined candidate track count:`, tracks.length);
    console.log(
      `[${searchId}] Refined candidate artists:`,
      tracks.map((track) => `${getTrackArtist(track)} - ${getTrackTitle(track)} (${track.score})`)
    );

    console.timeEnd(itunesLabel);
    console.timeEnd(totalLabel);

    return NextResponse.json({
      ok: true,
      searchId,
      originalDescription,
      refinedProfile: {
        ...performanceProfile,
        apparatus: performanceProfile.apparatus || 'non specificato',
      },
      refinementSummary: geminiPlan.refinementSummary,
      trackIdeas: geminiPlan.trackIdeas,
      tracks,
      results: tracks,
      items: tracks,
      message:
        tracks.length > 0
          ? null
          : 'Ho generato nuove idee, ma iTunes non ha confermato tracce abbastanza affidabili.',
      debug:
        process.env.NODE_ENV === 'production'
          ? undefined
          : {
              previousTrackCount: previousTracks.length,
              feedbackCount: feedback.length,
              rawTracks: rawTracks.length,
              dedupedTracks: deduped.length,
              candidateTracks: candidatePool.length,
              feedbackSummary: {
                avoidArtists: Array.from(feedbackSummary.avoidArtists),
                wantsLessFamous: feedbackSummary.wantsLessFamous,
                wantsMoreDynamic: feedbackSummary.wantsMoreDynamic,
                wantsMoreRhythmic: feedbackSummary.wantsMoreRhythmic,
                wantsBetterApparatusFit: feedbackSummary.wantsBetterApparatusFit,
                wantsSimilarDirection: feedbackSummary.wantsSimilarDirection,
              },
            },
    });
  } catch (error) {
    console.error(`[${searchId}] Refine route error:`, error);

    try {
      console.timeEnd(totalLabel);
    } catch {
      // timer already ended
    }

    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Errore refine sconosciuto.',
        tracks: [],
        results: [],
        items: [],
      },
      { status: 500 }
    );
  }
}