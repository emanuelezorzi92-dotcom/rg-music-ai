import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const RG_ROUTE_VERSION = 'clean-itunes-copy-v4';

const GEMINI_TRACK_IDEA_COUNT = 4;
const TARGET_TRACK_COUNT = 6;
const ITUNES_LIMIT_PER_IDEA = 8;

type GymnasticsFit = {
  apparatusFit: number;
  movementFit: number;
  expressionFit: number;
  dynamicFit: number;
  montageFit: number;
  originalityFit: number;
  overallScore: number;
};

type RequestAnalysis = {
  wantsLessKnown: boolean;
  wantsItalian: boolean;
  wantsFrench: boolean;
  wantsEnglish: boolean;
  wantsFemaleVoice: boolean;
  wantsMaleVoice: boolean;
  wantsInstrumental: boolean;
  wantsVoice: boolean;
  wantsNotChildish: boolean;
  wantsDynamicChanges: boolean;
  wantsCinematic: boolean;
  apparatus?: string;
  theme?: string;
  moods: string[];
};

type PerformanceProfile = {
  level?: string;
  apparatus?: string;
  gymnastProfile: string;
  movementQualities: string[];
  strengths: string[];
  limits: string[];
  neededMusicQualities: string[];
  avoidMusicQualities: string[];
  dynamicNeeds: string[];
  artisticCharacter: string[];
};

type TrackIdea = {
  id: string;

  searchTerm: string;
  expectedArtist?: string;
  expectedTitle?: string;
  reason: string;
  gymnasticsFit: GymnasticsFit;
  tags: string[];
  priority: number;

  artist?: string;
  title?: string;
  query?: string;
  confidence?: number;

  whyForRoutine?: string;
  matchTags?: string[];
  risks?: string[];
};

type SearchPlan = {
  source: 'ai' | 'fallback';
  interpretation: string;
  performanceProfile: PerformanceProfile;
  trackIdeas: TrackIdea[];
  evaluationCriteria: string[];
  avoidNotes: string[];
  analysis: RequestAnalysis;
};

type ItunesTrackItem = {
  wrapperType?: string;
  kind?: string;
  trackId?: number;
  artistId?: number;
  collectionId?: number;

  artistName?: string;
  trackName?: string;
  collectionName?: string;
  primaryGenreName?: string;

  previewUrl?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  trackViewUrl?: string;
  artistViewUrl?: string;
  collectionViewUrl?: string;

  trackTimeMillis?: number;
  releaseDate?: string;
  country?: string;
  trackExplicitness?: string;
};

type TrackCandidate = {
  id: string;
  source: 'itunes';
  sourceTrackId: string;

  title: string;
  artist: string;
  trackName: string;
  artistName: string;

  album?: string;
  genre?: string;
  releaseDate?: string;
  country?: string;
  explicitness?: string;

  durationMillis?: number;
  durationSeconds?: number;
  durationFormatted?: string;

  previewUrl?: string;
  artworkUrl?: string;
  trackViewUrl?: string;
  artistViewUrl?: string;
  collectionViewUrl?: string;

  ideaId: string;
  ideaSearchTerm: string;
  ideaReason: string;
  ideaTags: string[];
  ideaGymnasticsFit: GymnasticsFit;

  gymnasticsFit: GymnasticsFit;
  score: number;
  reason: string;
  scoreReasons: string[];
  warnings: string[];
  bestFor: string[];
  notIdealFor: string[];
  tags: string[];
};

type GeminiGenerateContentResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

const DEFAULT_FIT: GymnasticsFit = {
  apparatusFit: 70,
  movementFit: 70,
  expressionFit: 70,
  dynamicFit: 70,
  montageFit: 70,
  originalityFit: 70,
  overallScore: 70,
};

const DEFAULT_EVALUATION_CRITERIA = [
  'Coerenza con livello, attrezzo e qualità artistiche della ginnasta',
  'Presenza di cambi dinamici chiari e utilizzabili in pedana',
  'Verifica track-first su iTunes: solo brani reali, non playlist o video casuali',
  'Utilità pratica per costruire una routine con accenti, crescita e finale riconoscibile',
  'Diversificazione dei risultati per evitare proposte troppo simili',
];

const MAINSTREAM_ARTISTS = [
  'dua lipa',
  'coldplay',
  'maneskin',
  'måneskin',
  'taylor swift',
  'lady gaga',
  'billie eilish',
  'ariana grande',
  'rihanna',
  'beyonce',
  'beyoncé',
  'ed sheeran',
  'adele',
  'sza',
  'the weeknd',
  'imagine dragons',
  'shakira',
  'katy perry',
];

const TRAILER_MUSIC_ARTISTS = [
  'two steps from hell',
  'audiomachine',
  'hidden citizens',
  'district 78',
  'epic score',
  'immediate music',
  'thomas bergersen',
  'future world music',
  'really slow motion',
];

const OVERUSED_COVER_TITLES = [
  'paint it black',
  'house of the rising sun',
  'beggin',
  'viva la vida',
  'runaway',
  'victory',
  'sweet dreams',
  'seven nation army',
  'bad guy',
];

const BAD_VERSION_TERMS = [
  'karaoke',
  'originally performed',
  'tribute',
  'cover version',
  'made famous by',
  'versione strumentale',
  'strumentale',
  'instrumental version',
  'instrumental',
  'backing track',
  'piano version',
  'music box',
  'lullaby',
  'sped up',
  'slowed',
  'tiktok version',
  'tik tok version',
  'nightcore',
  'remix',
  'mixed',
  'live',
  'live at',
  'live from',
  'acoustic',
  'acoustic version',
  'remastered',
  'demo',
  'commentary',
  'epic trailer version',
  'trailer version',
  '2025 version',
  'versione karaoke',
  'karaoke version',
];

const WEAK_VERSION_TERMS = [
  'edit',
  'radio edit',
  'single version',
  'album version',
];

export async function POST(req: Request) {
  const searchId = createSearchId();

  console.time(`total-search-${searchId}`);
  console.log(`[${searchId}] RG_ROUTE_VERSION: ${RG_ROUTE_VERSION}`);

  try {
    const body = await req.json().catch(() => ({}));
    const description = String(body?.description || '').trim();

    console.log(`[${searchId}] Search description:`, description);

    if (!description) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Descrizione mancante.',
          tracks: [],
          results: [],
          items: [],
        },
        { status: 400 }
      );
    }

    const analysis = analyzeDescription(description);

    console.time(`gemini-gymnastics-plan-${searchId}`);
    const plan = await generateAITrackIdeaPlan(description, analysis);
    console.timeEnd(`gemini-gymnastics-plan-${searchId}`);

    console.log(`[${searchId}] Performance profile:`, plan.performanceProfile);
    console.log(
      `[${searchId}] Track ideas:`,
      plan.trackIdeas.map((idea) => ({
        searchTerm: idea.searchTerm,
        expectedArtist: idea.expectedArtist,
        expectedTitle: idea.expectedTitle,
        gymnasticsFit: idea.gymnasticsFit,
      }))
    );

    console.time(`itunes-verification-${searchId}`);

    const selectedIdeas = plan.trackIdeas
      .sort((a, b) => b.priority - a.priority)
      .slice(0, GEMINI_TRACK_IDEA_COUNT);

    const rawTrackGroups = await Promise.all(
      selectedIdeas.map((idea) => searchITunesForIdea(idea, analysis))
    );

    const rawTracks = rawTrackGroups.flat();

    const dedupedTracks = dedupeTracks(rawTracks);
    const candidatePool = buildCandidatePool(dedupedTracks);
    const tracks = diversifyTracks(candidatePool, TARGET_TRACK_COUNT);

    const selectedKeys = new Set(tracks.map((track) => getTrackStableKey(track)));
    const rejectedTracks = dedupedTracks
      .filter((track) => !selectedKeys.has(getTrackStableKey(track)))
      .slice(0, 20);

    console.log(`[${searchId}] Raw iTunes tracks:`, rawTracks.length);
    console.log(`[${searchId}] Tracks after dedupe:`, dedupedTracks.length);
    console.log(`[${searchId}] Candidate pool count:`, candidatePool.length);
    console.log(`[${searchId}] Final candidate track count:`, tracks.length);
    console.log(
      `[${searchId}] Candidate artists:`,
      tracks.map((track) => `${track.artist} - ${track.title} (${track.score})`)
    );
    console.log(`[${searchId}] Rejected tracks:`, rejectedTracks.length);

    console.timeEnd(`itunes-verification-${searchId}`);
    console.timeEnd(`total-search-${searchId}`);

    return NextResponse.json({
      ok: true,
      searchId,
      routeVersion: RG_ROUTE_VERSION,

      usedAi: true,
      aiProvider: 'gemini',
      aiEnabled: Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),

      querySource: plan.source,
      interpretation: plan.interpretation,
      performanceProfile: plan.performanceProfile,

      trackIdeas: plan.trackIdeas,
      musicDirections: plan.trackIdeas.map((idea) => ({
        id: idea.id,
        label:
          idea.expectedArtist && idea.expectedTitle
            ? `${idea.expectedArtist} — ${idea.expectedTitle}`
            : idea.searchTerm,
        reason: idea.reason,
        tracks: tracks.filter((track) => track.ideaId === idea.id),
      })),

      selectedIdeas,
      trackQueries: selectedIdeas.map((idea) => idea.searchTerm),
      queries: selectedIdeas.map((idea) => idea.searchTerm),
      selectedQueries: selectedIdeas.map((idea) => idea.searchTerm),

      evaluationCriteria: plan.evaluationCriteria,
      avoidNotes: plan.avoidNotes,
      requestFlags: plan.analysis,

      totalRawTracks: rawTracks.length,
      totalDedupedTracks: dedupedTracks.length,
      totalCandidateTracks: tracks.length,
      totalRejectedTracks: rejectedTracks.length,

      tracks,
      results: tracks,
      items: tracks,
      rejectedTracks,

      videos: tracks.map((track) => ({
        id: track.id,
        videoId: track.id,
        title: `${track.artist} - ${track.title}`,
        channelTitle: track.artist,
        thumbnail: track.artworkUrl,
        url: track.trackViewUrl,
        reason: track.reason,
        score: track.score,
        tags: track.tags,
      })),

      message:
        tracks.length > 0
          ? null
          : 'Gemini ha generato idee musicali, ma iTunes non ha confermato tracce abbastanza affidabili. Prova a rendere la richiesta meno vincolata.',

      debug:
        process.env.NODE_ENV === 'production'
          ? undefined
          : {
              routeVersion: RG_ROUTE_VERSION,
              geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite',
              targetTrackCount: TARGET_TRACK_COUNT,
              geminiTrackIdeaCount: GEMINI_TRACK_IDEA_COUNT,
              itunesLimitPerIdea: ITUNES_LIMIT_PER_IDEA,
            },
    });
  } catch (err) {
    console.timeEnd(`total-search-${searchId}`);

    const message =
      err instanceof Error ? err.message : 'Errore sconosciuto nella ricerca.';

    console.error(`[${searchId}] Search error:`, err);

    return NextResponse.json(
      {
        ok: false,
        error: message,
        routeVersion: RG_ROUTE_VERSION,
        tracks: [],
        results: [],
        items: [],
      },
      { status: 500 }
    );
  }
}

function analyzeDescription(description: string): RequestAnalysis {
  const text = normalizeText(description);

  const apparatus = detectApparatus(text);

  const moods: string[] = [];

  if (includesAny(text, ['dinamica', 'dinamico', 'ritmo incalzante', 'veloce'])) {
    moods.push('dinamico');
  }

  if (includesAny(text, ['lente', 'lento', 'parti lente', 'momenti lenti'])) {
    moods.push('contrasti lento/veloce');
  }

  if (includesAny(text, ['cinematografico', 'cinematografica', 'filmico'])) {
    moods.push('cinematografico');
  }

  if (includesAny(text, ['drammatico', 'teatrale', 'intenso'])) {
    moods.push('drammatico');
  }

  if (includesAny(text, ['elegante', 'raffinato', 'raffinata'])) {
    moods.push('elegante');
  }

  return {
    wantsLessKnown: includesAny(text, [
      'poco conosciute',
      'meno conosciute',
      'non molto conosciute',
      'evitare musiche molto conosciute',
      'evitare brani molto conosciuti',
      'non mainstream',
      'originale',
      'ricercata',
      'ricercato',
    ]),
    wantsItalian: includesAny(text, [
      'lingua italiana',
      'italiano',
      'italiana',
      'testo italiano',
      'cantato in italiano',
    ]),
    wantsFrench: includesAny(text, [
      'lingua francese',
      'francese',
      'francese',
      'testo francese',
      'cantato in francese',
    ]),
    wantsEnglish: includesAny(text, [
      'lingua inglese',
      'inglese',
      'testo inglese',
      'cantato in inglese',
    ]),
    wantsFemaleVoice: includesAny(text, [
      'voce femminile',
      'cantante donna',
      'voce donna',
    ]),
    wantsMaleVoice: includesAny(text, [
      'voce maschile',
      'cantante uomo',
      'voce uomo',
    ]),
    wantsInstrumental: includesAny(text, [
      'strumentale',
      'senza voce',
      'no voce',
      'instrumental',
    ]),
    wantsVoice: includesAny(text, ['con voce', 'cantata', 'cantato', 'voce']),
    wantsNotChildish: includesAny(text, [
      'non infantile',
      'evitare cartoni',
      'cartoni animati',
      'non cartoni',
      'cartoni',
      'bambini',
    ]),
    wantsDynamicChanges: includesAny(text, [
      'parti lente',
      'cambi di ritmo',
      'cambio di ritmo',
      'contrasto',
      'contrasti',
      'accelerazioni',
      'rallentamenti',
    ]),
    wantsCinematic: includesAny(text, [
      'cinematografico',
      'cinematografica',
      'filmico',
      'colonna sonora',
    ]),
    apparatus,
    moods: uniqueStrings(moods),
  };
}

function detectApparatus(text: string): string | undefined {
  if (includesAny(text, ['clavette', 'clavetta', 'clubs', 'club'])) return 'clavette';
  if (includesAny(text, ['palla', 'ball'])) return 'palla';
  if (includesAny(text, ['cerchio', 'hoop'])) return 'cerchio';
  if (includesAny(text, ['nastro', 'ribbon'])) return 'nastro';
  if (includesAny(text, ['fune', 'rope'])) return 'fune';
  if (includesAny(text, ['corpo libero'])) return 'corpo libero';

  return undefined;
}

async function generateAITrackIdeaPlan(
  description: string,
  analysis: RequestAnalysis
): Promise<SearchPlan> {
  const fallbackProfile = buildFallbackProfile(analysis);

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    return buildFallbackPlan(description, analysis);
  }

  const model = getGeminiModelPath(
    process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite'
  );

  const timeoutMs = Number(process.env.RG_AI_TIMEOUT_MS || 15000);
  const maxOutputTokens = Number(process.env.RG_AI_MAX_OUTPUT_TOKENS || 2200);

  const prompt = `
Sei un assistente musicale per allenatrici di ginnastica ritmica.

Obiettivo:
Generare idee concrete di brani reali da verificare poi su iTunes.

Richiesta allenatrice:
${description}

Analisi vincoli:
${JSON.stringify(analysis, null, 2)}

Regole fondamentali:
- Genera esattamente ${GEMINI_TRACK_IDEA_COUNT} idee musicali.
- Ogni idea deve essere un brano reale: artista + titolo.
- Ogni query deve essere cercabile su iTunes come "Artista Titolo".
- Non generare query astratte tipo "musica dinamica italiana".
- Non proporre playlist, compilation, karaoke, cover, versioni strumentali finte, remix, trailer version, epic trailer version o brani da cartoni animati.
- Non proporre versioni alternative di brani famosi: cerca il brano originale giusto, non cover/tribute/trailer/karaoke.
- Se la richiesta chiede lingua italiana, proponi solo brani cantati in italiano.
- Se la richiesta chiede lingua francese, proponi solo brani cantati in francese.
- Se la richiesta chiede brani poco conosciuti, evita brani estremamente mainstream, abusati o riconoscibili subito.
- Non proporre cover epiche di brani famosissimi.
- Non proporre brani tipo trailer music / epic music / production music, salvo richiesta esplicita di stile cinematografico, epico o colonna sonora.
- Non proporre artisti come Two Steps From Hell, Audiomachine, Hidden Citizens, District 78 o simili se la richiesta non è esplicitamente cinematografica.
- Non proporre lo stesso artista più di una volta.
- Non proporre titoli inventati.
- Non inventare l'attrezzo.
- Se l'attrezzo non è indicato chiaramente, usa "non specificato".
- Se l'attrezzo è clavette, privilegia ritmo scandito, accenti chiari, precisione, cambi leggibili, energia e pause nette.
- I punteggi gymnasticsFit devono essere in scala 0-100, non 0-10.

Restituisci SOLO JSON valido, senza markdown, con questa forma:

{
  "interpretation": "stringa breve",
  "performanceProfile": {
    "level": "stringa",
    "apparatus": "stringa",
    "gymnastProfile": "stringa",
    "movementQualities": ["stringa"],
    "strengths": ["stringa"],
    "limits": ["stringa"],
    "neededMusicQualities": ["stringa"],
    "avoidMusicQualities": ["stringa"],
    "dynamicNeeds": ["stringa"],
    "artisticCharacter": ["stringa"]
  },
  "trackIdeas": [
    {
      "artist": "Nome artista",
      "title": "Titolo brano",
      "query": "Nome artista Titolo brano",
      "whyForRoutine": "Motivazione specifica per ginnastica ritmica",
      "confidence": 0.85,
      "matchTags": ["tag"],
      "risks": ["criticità eventuale"],
      "gymnasticsFit": {
        "apparatusFit": 85,
        "movementFit": 85,
        "expressionFit": 85,
        "dynamicFit": 85,
        "montageFit": 85,
        "originalityFit": 85,
        "overallScore": 85
      }
    }
  ],
  "evaluationCriteria": ["criterio"],
  "avoidNotes": ["nota"]
}
`.trim();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.18,
            topP: 0.8,
            maxOutputTokens,
          },
        }),
      }
    );

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      throw new Error(`Gemini error ${res.status}: ${errorText}`);
    }

    const json = (await res.json()) as GeminiGenerateContentResponse;
    const text = extractGeminiText(json);
    const parsed = parseJsonFromText(text);

    const performanceProfile = normalizePerformanceProfile(
      parsed?.performanceProfile,
      fallbackProfile,
      analysis
    );

    const trackIdeas = safeArray(parsed?.trackIdeas)
      .slice(0, GEMINI_TRACK_IDEA_COUNT)
      .map((item, index) => normalizeTrackIdea(item, index, analysis))
      .filter((idea) => idea.searchTerm && idea.expectedArtist && idea.expectedTitle);

    if (trackIdeas.length === 0) {
      return buildFallbackPlan(description, analysis);
    }

    return {
      source: 'ai',
      interpretation:
        safeString(parsed?.interpretation) ||
        'Ho interpretato la richiesta e generato idee concrete di brani verificabili.',
      performanceProfile,
      trackIdeas,
      evaluationCriteria:
        safeStringArray(parsed?.evaluationCriteria).length > 0
          ? safeStringArray(parsed?.evaluationCriteria)
          : DEFAULT_EVALUATION_CRITERIA,
      avoidNotes:
        safeStringArray(parsed?.avoidNotes).length > 0
          ? safeStringArray(parsed?.avoidNotes)
          : buildAvoidNotes(analysis),
      analysis,
    };
  } catch (err) {
    console.warn('Gemini plan fallback:', err);
    return buildFallbackPlan(description, analysis);
  } finally {
    clearTimeout(timeout);
  }
}

async function searchITunesForIdea(
  idea: TrackIdea,
  analysis: RequestAnalysis
): Promise<TrackCandidate[]> {
  const country = getITunesCountry(analysis);

  const params = new URLSearchParams({
    term: idea.searchTerm,
    media: 'music',
    entity: 'musicTrack',
    limit: String(ITUNES_LIMIT_PER_IDEA),
    country,
  });

  const res = await fetch(`https://itunes.apple.com/search?${params.toString()}`, {
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    return [];
  }

  const json = (await res.json()) as {
    results?: ItunesTrackItem[];
  };

  return (json.results || [])
    .filter((item) => item.kind === 'song')
    .filter((item) => item.trackId && item.trackName && item.artistName)
    .map((item) => buildTrackCandidate(item, idea, analysis));
}

function buildTrackCandidate(
  item: ItunesTrackItem,
  idea: TrackIdea,
  analysis: RequestAnalysis
): TrackCandidate {
  const title = item.trackName || 'Titolo non disponibile';
  const artist = item.artistName || 'Artista sconosciuto';

  const scoreData = scoreTrackCandidate(item, idea, analysis);

  const durationMillis = item.trackTimeMillis;
  const durationSeconds =
    typeof durationMillis === 'number' ? Math.round(durationMillis / 1000) : undefined;

  return {
    id: `itunes-${item.trackId}`,
    source: 'itunes',
    sourceTrackId: String(item.trackId),

    title,
    artist,
    trackName: title,
    artistName: artist,

    album: item.collectionName,
    genre: item.primaryGenreName,
    releaseDate: item.releaseDate,
    country: item.country,
    explicitness: item.trackExplicitness,

    durationMillis,
    durationSeconds,
    durationFormatted:
      typeof durationSeconds === 'number' ? formatDuration(durationSeconds) : undefined,

    previewUrl: item.previewUrl,
    artworkUrl: enhanceArtworkUrl(item.artworkUrl100 || item.artworkUrl60),
    trackViewUrl: item.trackViewUrl,
    artistViewUrl: item.artistViewUrl,
    collectionViewUrl: item.collectionViewUrl,

    ideaId: idea.id,
    ideaSearchTerm: idea.searchTerm,
    ideaReason: idea.reason,
    ideaTags: idea.tags,
    ideaGymnasticsFit: idea.gymnasticsFit,

    gymnasticsFit: idea.gymnasticsFit,
    score: scoreData.score,
    reason: idea.reason,
    scoreReasons: scoreData.scoreReasons,
    warnings: scoreData.warnings,
    bestFor: scoreData.bestFor,
    notIdealFor: scoreData.notIdealFor,
    tags: uniqueStrings([...idea.tags, ...scoreData.tags]),
  };
}

function scoreTrackCandidate(
  item: ItunesTrackItem,
  idea: TrackIdea,
  analysis: RequestAnalysis
): {
  score: number;
  scoreReasons: string[];
  warnings: string[];
  bestFor: string[];
  notIdealFor: string[];
  tags: string[];
} {
  const artist = normalizeText(item.artistName || '');
  const title = normalizeText(item.trackName || '');
  const expectedArtist = normalizeText(idea.expectedArtist || idea.artist || '');
  const expectedTitle = normalizeText(idea.expectedTitle || idea.title || '');

  const album = normalizeText(item.collectionName || '');
  const fullText = `${artist} ${title} ${album}`;

  let score = Math.round(idea.gymnasticsFit.overallScore || 70);

  const scoreReasons: string[] = [];
  const warnings: string[] = [];
  const bestFor: string[] = [];
  const notIdealFor: string[] = [];
  const tags: string[] = [];

  if (expectedArtist && artist.includes(expectedArtist)) {
    score += 12;
    scoreReasons.push('Artista coerente con l’idea generata dall’AI.');
  } else if (expectedArtist && expectedArtist.includes(artist)) {
    score += 6;
  } else {
    score -= 8;
    warnings.push('Artista non perfettamente coincidente con l’idea AI.');
  }

  if (expectedTitle && canonicalTitle(title) === canonicalTitle(expectedTitle)) {
    score += 16;
    scoreReasons.push('Titolo confermato da iTunes.');
  } else if (
    expectedTitle &&
    (canonicalTitle(title).includes(canonicalTitle(expectedTitle)) ||
      canonicalTitle(expectedTitle).includes(canonicalTitle(title)))
  ) {
    score += 8;
    scoreReasons.push('Titolo vicino all’idea generata.');
  } else {
    score -= 10;
    warnings.push('Titolo non perfettamente coincidente con l’idea AI.');
  }

  if (item.previewUrl) {
    score += 4;
    scoreReasons.push('Preview audio disponibile.');
  } else {
    score -= 6;
    warnings.push('Preview audio non disponibile.');
  }

  if (isBadCatalogVersionText(fullText)) {
    score -= 45;
    warnings.push('Possibile versione non ideale: karaoke, cover, remix, live o mixed.');
    notIdealFor.push('Test iniziale senza verifica manuale della versione.');
  }

  if (includesAny(fullText, WEAK_VERSION_TERMS)) {
    score -= 6;
    warnings.push('Possibile versione alternativa: verificare prima dell’uso.');
  }

  if (analysis.wantsLessKnown && MAINSTREAM_ARTISTS.some((name) => artist.includes(name))) {
  score -= 24;
  warnings.push('Artista potenzialmente troppo conosciuto rispetto alla richiesta.');
  notIdealFor.push('Richiesta di forte originalità.');
}

if (
  analysis.wantsLessKnown &&
  OVERUSED_COVER_TITLES.some((name) => canonicalTitle(title).includes(name))
) {
  score -= 35;
  warnings.push('Titolo o tema musicale troppo famoso/abusato rispetto alla richiesta.');
  notIdealFor.push('Richiesta di originalità o musica meno sentita.');
}

if (
  !analysis.wantsCinematic &&
  TRAILER_MUSIC_ARTISTS.some((name) => artist.includes(name))
) {
  score -= 30;
  warnings.push('Artista più vicino a trailer music / epic music, non richiesto esplicitamente.');
  notIdealFor.push('Richiesta non cinematografica.');
}

if (
  analysis.wantsLessKnown &&
  TRAILER_MUSIC_ARTISTS.some((name) => artist.includes(name))
) {
  score -= 20;
  warnings.push('Musica trailer/epic potenzialmente già molto usata in contesti sportivi.');
}

  if (analysis.wantsNotChildish) {
    scoreReasons.push('Filtrato evitando contenuti da cartoni animati o infantili.');
    tags.push('non-cartoon');
  }

  if (analysis.apparatus === 'clavette') {
    bestFor.push('Clavette: accenti, ritmo leggibile e precisione.');
    tags.push('clavette');
  }

  if (analysis.wantsDynamicChanges) {
    bestFor.push('Routine con cambi dinamici e parti lente/veloci.');
    tags.push('cambi-dinamici');
  }

  if (analysis.wantsItalian) tags.push('italiano');
  if (analysis.wantsFrench) tags.push('francese');
  if (analysis.wantsCinematic) tags.push('cinematografico');

  return {
    score: clamp(Math.round(score), 0, 100),
    scoreReasons: uniqueStrings(scoreReasons),
    warnings: uniqueStrings(warnings),
    bestFor: uniqueStrings(bestFor),
    notIdealFor: uniqueStrings(notIdealFor),
    tags: uniqueStrings(tags),
  };
}

function buildCandidatePool(dedupedTracks: TrackCandidate[]): TrackCandidate[] {
  const sorted = [...dedupedTracks].sort((a, b) => b.score - a.score);

  let pool = sorted.filter(
    (track) => track.score >= 65 && !isBadCandidateVersion(track)
  );

  if (pool.length < TARGET_TRACK_COUNT) {
    pool = sorted.filter(
      (track) => track.score >= 50 && !isBadCandidateVersion(track)
    );
  }

  if (pool.length < 4) {
    pool = sorted.filter(
      (track) => Boolean(track.previewUrl) && !isBadCandidateVersion(track)
    );
  }

  if (pool.length < 4) {
    pool = sorted.filter((track) => !isBadCandidateVersion(track));
  }

  return pool;
}

function dedupeTracks(tracks: TrackCandidate[]): TrackCandidate[] {
  const sorted = [...tracks].sort((a, b) => b.score - a.score);

  const seenStable = new Set<string>();
  const seenTitle = new Set<string>();
  const result: TrackCandidate[] = [];

  for (const track of sorted) {
    const stableKey = getTrackStableKey(track);
    const titleKey = canonicalTitle(track.title);

    if (!stableKey || !titleKey) continue;
    if (seenStable.has(stableKey)) continue;

    // Evita più versioni/copie della stessa canzone anche se cambiano artista,
    // karaoke artist, orchestra, tribute artist, ecc.
    if (seenTitle.has(titleKey)) continue;

    seenStable.add(stableKey);
    seenTitle.add(titleKey);
    result.push(track);
  }

  return result;
}

function diversifyTracks(
  tracks: TrackCandidate[],
  limit: number
): TrackCandidate[] {
  const sorted = [...tracks].sort((a, b) => b.score - a.score);

  const selected: TrackCandidate[] = [];
  const usedArtists = new Set<string>();
  const usedTitles = new Set<string>();

  for (const track of sorted) {
    if (selected.length >= limit) break;

    const artistKey = canonicalArtist(track.artist);
    const titleKey = canonicalTitle(track.title);

    if (usedArtists.has(artistKey)) continue;
    if (usedTitles.has(titleKey)) continue;

    selected.push(track);
    usedArtists.add(artistKey);
    usedTitles.add(titleKey);
  }

  // Se la diversificazione è troppo severa, riempi comunque con tracce buone,
  // ma senza ripetere lo stesso titolo.
  if (selected.length < Math.min(4, limit)) {
    for (const track of sorted) {
      if (selected.length >= limit) break;

      const trackKey = getTrackStableKey(track);
      const titleKey = canonicalTitle(track.title);

      if (selected.some((item) => getTrackStableKey(item) === trackKey)) continue;
      if (usedTitles.has(titleKey)) continue;

      selected.push(track);
      usedTitles.add(titleKey);
    }
  }

  return selected.slice(0, limit);
}

function normalizeTrackIdea(
  raw: unknown,
  index: number,
  analysis: RequestAnalysis
): TrackIdea {
  const obj = asRecord(raw);

  const artist = safeString(obj.artist || obj.expectedArtist);
  const title = safeString(obj.title || obj.expectedTitle);
  const query = safeString(obj.query || obj.searchTerm);

  const searchTerm =
    query ||
    [artist, title].filter(Boolean).join(' ') ||
    `idea musicale ${index + 1}`;

  const fit = normalizeFit(obj.gymnasticsFit || obj.gymnasticFit);

  const tags = uniqueStrings([
    ...safeStringArray(obj.matchTags),
    ...safeStringArray(obj.tags),
    ...(analysis.apparatus ? [analysis.apparatus] : []),
    ...analysis.moods,
  ]);

  return {
    id: `idea-${index + 1}`,
    searchTerm,
    expectedArtist: artist,
    expectedTitle: title,
    reason:
      safeString(obj.whyForRoutine || obj.reason) ||
      'Brano proposto per coerenza con profilo ginnico e dinamica richiesta.',
    gymnasticsFit: fit,
    tags,
    priority: normalizeScore(obj.confidence, 80),

    artist,
    title,
    query: searchTerm,
    confidence:
      typeof obj.confidence === 'number'
        ? obj.confidence
        : fit.overallScore / 100,
    whyForRoutine:
      safeString(obj.whyForRoutine || obj.reason) ||
      'Brano proposto per coerenza con la routine.',
    matchTags: tags,
    risks: safeStringArray(obj.risks),
  };
}

function normalizePerformanceProfile(
  raw: unknown,
  fallback: PerformanceProfile,
  analysis: RequestAnalysis
): PerformanceProfile {
  const obj = asRecord(raw);

  return {
    level: safeString(obj.level) || fallback.level,
    apparatus:
      analysis.apparatus ||
      safeString(obj.apparatus) ||
      fallback.apparatus ||
      'non specificato',
    gymnastProfile:
      safeString(obj.gymnastProfile) || fallback.gymnastProfile,
    movementQualities:
      safeStringArray(obj.movementQualities).length > 0
        ? safeStringArray(obj.movementQualities)
        : fallback.movementQualities,
    strengths:
      safeStringArray(obj.strengths).length > 0
        ? safeStringArray(obj.strengths)
        : fallback.strengths,
    limits:
      safeStringArray(obj.limits).length > 0
        ? safeStringArray(obj.limits)
        : fallback.limits,
    neededMusicQualities:
      safeStringArray(obj.neededMusicQualities).length > 0
        ? safeStringArray(obj.neededMusicQualities)
        : fallback.neededMusicQualities,
    avoidMusicQualities:
      safeStringArray(obj.avoidMusicQualities).length > 0
        ? safeStringArray(obj.avoidMusicQualities)
        : fallback.avoidMusicQualities,
    dynamicNeeds:
      safeStringArray(obj.dynamicNeeds).length > 0
        ? safeStringArray(obj.dynamicNeeds)
        : fallback.dynamicNeeds,
    artisticCharacter:
      safeStringArray(obj.artisticCharacter).length > 0
        ? safeStringArray(obj.artisticCharacter)
        : fallback.artisticCharacter,
  };
}

function buildFallbackProfile(analysis: RequestAnalysis): PerformanceProfile {
  return {
    level: 'Gold',
    apparatus: analysis.apparatus || 'non specificato',
    gymnastProfile:
      'Ginnasta avanzata con bisogno di musica chiara, dinamica e interpretabile.',
    movementQualities: ['dinamica', 'precisa', 'espressiva'],
    strengths: ['velocità', 'presenza scenica', 'capacità di interpretazione'],
    limits: ['evitare monotonia', 'necessità di cambi musicali leggibili'],
    neededMusicQualities: [
      'ritmo leggibile',
      'accenti chiari',
      'contrasti dinamici',
      ...(analysis.wantsItalian ? ['testo in italiano'] : []),
      ...(analysis.wantsFrench ? ['testo in francese'] : []),
    ],
    avoidMusicQualities: buildAvoidNotes(analysis),
    dynamicNeeds: analysis.wantsDynamicChanges
      ? ['parti veloci', 'parti lente', 'cambi di ritmo chiari']
      : ['fraseggio chiaro', 'crescita musicale'],
    artisticCharacter: analysis.moods.length > 0 ? analysis.moods : ['maturo'],
  };
}

function buildFallbackPlan(
  description: string,
  analysis: RequestAnalysis
): SearchPlan {
  const profile = buildFallbackProfile(analysis);

  // Fallback volutamente piccolo: serve solo se Gemini non risponde.
  // Non deve sostituire il motore AI.
  const fallbackIdeas = [
    {
      artist: 'Caparezza',
      title: 'Vieni a ballare in Puglia',
      query: 'Caparezza Vieni a ballare in Puglia',
    },
    {
      artist: 'Baustelle',
      title: 'Charlie fa il surf',
      query: 'Baustelle Charlie fa il surf',
    },
    {
      artist: 'Malika Ayane',
      title: 'Come foglie',
      query: 'Malika Ayane Come foglie',
    },
    {
      artist: 'Noemi',
      title: 'Vuoto a perdere',
      query: 'Noemi Vuoto a perdere',
    },
  ];

  const ideas = fallbackIdeas.map((item, index) =>
    normalizeTrackIdea(
      {
        artist: item.artist,
        title: item.title,
        query: item.query,
        whyForRoutine:
          'Idea fallback verificabile su iTunes, da usare solo in caso di mancata risposta Gemini.',
        confidence: 0.65,
        matchTags: analysis.moods,
        gymnasticsFit: DEFAULT_FIT,
      },
      index,
      analysis
    )
  );

  return {
    source: 'fallback',
    interpretation:
      'Gemini non ha risposto in modo affidabile: ho usato una lista fallback minima.',
    performanceProfile: profile,
    trackIdeas: ideas,
    evaluationCriteria: DEFAULT_EVALUATION_CRITERIA,
    avoidNotes: buildAvoidNotes(analysis),
    analysis,
  };
}

function buildAvoidNotes(analysis: RequestAnalysis): string[] {
  const notes: string[] = [];

  if (analysis.wantsLessKnown) {
    notes.push('Evitare brani troppo famosi o già molto usati.');
  }

  if (analysis.wantsNotChildish) {
    notes.push('Evitare musiche da cartoni animati o con tono infantile.');
  }

  if (analysis.wantsInstrumental) {
    notes.push('Preferire versioni ufficiali strumentali reali, non karaoke.');
  }

  notes.push('Evitare karaoke, cover, tribute version, remix casuali e compilation.');

  return notes;
}

function getITunesCountry(analysis: RequestAnalysis): string {
  if (analysis.wantsItalian) return 'IT';
  if (analysis.wantsFrench) return 'FR';
  if (analysis.wantsEnglish) return 'US';

  return 'IT';
}

function getGeminiModelPath(model: string): string {
  if (model.startsWith('models/')) return model;
  return `models/${model}`;
}

function extractGeminiText(json: GeminiGenerateContentResponse): string {
  return (
    json.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim() || ''
  );
}

function parseJsonFromText(text: string): any {
  const cleaned = text
    .replace(/^```json/i, '')
    .replace(/^```/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');

    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }

    throw new Error('Risposta Gemini non in formato JSON valido.');
  }
}

function normalizeFit(raw: unknown): GymnasticsFit {
  const obj = asRecord(raw);

  return {
    apparatusFit: normalizeScore(obj.apparatusFit, DEFAULT_FIT.apparatusFit),
    movementFit: normalizeScore(obj.movementFit, DEFAULT_FIT.movementFit),
    expressionFit: normalizeScore(obj.expressionFit, DEFAULT_FIT.expressionFit),
    dynamicFit: normalizeScore(obj.dynamicFit, DEFAULT_FIT.dynamicFit),
    montageFit: normalizeScore(obj.montageFit, DEFAULT_FIT.montageFit),
    originalityFit: normalizeScore(obj.originalityFit, DEFAULT_FIT.originalityFit),
    overallScore: normalizeScore(obj.overallScore, DEFAULT_FIT.overallScore),
  };
}

function normalizeScore(value: unknown, fallback = 70): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;

  // Gemini a volte risponde 8/9 invece di 80/90.
  if (value > 0 && value <= 10) {
    return clamp(Math.round(value * 10), 0, 100);
  }

  return clamp(Math.round(value), 0, 100);
}

function safeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function safeArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function safeStringArray(value: unknown): string[] {
  return safeArray(value)
    .map((item) => safeString(item))
    .filter(Boolean);
}

function asRecord(value: unknown): Record<string, any> {
  if (!value || typeof value !== 'object') return {};
  return value as Record<string, any>;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[’']/g, "'")
    .trim();
}

function includesAny(text: string, terms: string[]): boolean {
  return terms.some((term) => text.includes(normalizeText(term)));
}

function canonicalArtist(value: string): string {
  return normalizeText(value)
    .replace(/\bfeat\b.*$/g, '')
    .replace(/\bfeaturing\b.*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalTitle(value: string): string {
  return normalizeText(value)
    .replace(/\(.*?\)/g, '')
    .replace(/\[.*?\]/g, '')
    .replace(/\bkaraoke\b/g, '')
    .replace(/\boriginally performed by\b/g, '')
    .replace(/\bversione strumentale\b/g, '')
    .replace(/\binstrumental version\b/g, '')
    .replace(/\bremastered\b/g, '')
    .replace(/\bradio edit\b/g, '')
    .replace(/\bsingle version\b/g, '')
    .replace(/\balbum version\b/g, '')
    .replace(/\bmixed\b/g, '')
    .replace(/\blive\b/g, '')
    .replace(/\bacoustic\b/g, '')
    .replace(/\bremix\b/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTrackStableKey(track: TrackCandidate): string {
  return `${canonicalArtist(track.artist)}::${canonicalTitle(track.title)}`;
}

function isBadCandidateVersion(track: TrackCandidate): boolean {
  return isBadCatalogVersionText(
    `${track.artist} ${track.title} ${track.album || ''} ${track.genre || ''}`
  );
}

function isBadCatalogVersionText(value: string): boolean {
  const text = normalizeText(value);
  return BAD_VERSION_TERMS.some((term) => text.includes(normalizeText(term)));
}

function enhanceArtworkUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace('100x100bb', '300x300bb').replace('60x60bb', '300x300bb');
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values.map((item) => item.trim()).filter(Boolean)));
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

function createSearchId(): string {
  return Math.random().toString(36).slice(2, 10);
}