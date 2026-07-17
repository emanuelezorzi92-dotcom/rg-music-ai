'use client';

import { useMemo, useState } from 'react';

type GymnasticsFit = {
  apparatusFit?: number;
  movementFit?: number;
  expressionFit?: number;
  dynamicFit?: number;
  montageFit?: number;
  originalityFit?: number;
  overallScore?: number;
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

  gymnastQualities?: string[];
  artisticDirection?: string;
  energyProfile?: string;
  musicConstraints?: string[];
  avoid?: string[];
};

type TrackIdea = {
  id?: string;

  searchTerm?: string;
  expectedArtist?: string;
  expectedTitle?: string;
  reason?: string;
  gymnasticsFit?: GymnasticsFit;
  tags?: string[];
  priority?: number;
  tracks?: Track[];

  artist?: string;
  title?: string;
  query?: string;
  confidence?: number;

  whyForRoutine?: string;
  whyBetterAfterFeedback?: string;
  matchTags?: string[];
  risks?: string[];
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

  durationMs?: number | null;
  durationMillis?: number | null;
  durationSeconds?: number | null;
  durationFormatted?: string | null;

  score?: number;
  matchScore?: number;
  reason?: string;

  risks?: string[];
  warnings?: string[];
  scoreReasons?: string[];
  bestFor?: string[];
  notIdealFor?: string[];
  tags?: string[];
  gymnasticsFit?: GymnasticsFit;

  routineFit?: {
    energy?: string;
    dynamicShape?: string;
    language?: string;
    vocal?: string;
    tags?: string[];
  };

  sourceIdea?: {
    artist?: string;
    title?: string;
    query?: string;
    confidence?: number;
  };

  ideaSearchTerm?: string;
  ideaReason?: string;
  ideaTags?: string[];
};

type RefinementSummary = {
  keep?: string[];
  avoid?: string[];
  target?: string[];
};

type SearchResponse = {
  ok?: boolean;
  searchId?: string;
  usedAi?: boolean;
  aiProvider?: string;
  youtubeEnabled?: boolean;

  originalDescription?: string;
  interpretation?: string;
  performanceProfile?: PerformanceProfile;
  refinedProfile?: PerformanceProfile;
  refinementSummary?: RefinementSummary;

  queries?: string[];
  selectedQueries?: string[];
  trackQueries?: string[];

  evaluationCriteria?: string[];
  avoidNotes?: string[];

  trackIdeas?: TrackIdea[];
  musicDirections?: Array<{
    id?: string;
    label?: string;
    reason?: string;
    tracks?: Track[];
  }>;

  tracks?: Track[];
  results?: Track[];
  items?: Track[];

  message?: string | null;

  totalRawTracks?: number;
  totalDedupedTracks?: number;
  totalCandidateTracks?: number;
  totalRejectedTracks?: number;

  debug?: unknown;
};

type TrackFeedbackAction = 'saved' | 'maybe' | 'rejected' | 'find_similar';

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

const EXAMPLE = `Ginnasta Gold, clavette.
Musica dinamica, con ritmo incalzante ma deve avere delle parti anche lente.
Lingua italiana.
Evitare musiche molto conosciute e di cartoni animati.`;

const DEFAULT_EVALUATION_CRITERIA = [
  'Coerenza con livello, attrezzo e qualità artistiche della ginnasta',
  'Presenza di cambi dinamici chiari e utilizzabili in pedana',
  'Verifica track-first su iTunes: solo brani reali, non playlist o video casuali',
  'Utilità pratica per costruire una routine con accenti, crescita e finale riconoscibile',
  'Diversificazione dei risultati per evitare proposte troppo simili',
];

const FEEDBACK_ACTIONS: Array<{
  value: TrackFeedbackAction;
  label: string;
}> = [
  { value: 'saved', label: 'Salvata' },
  { value: 'maybe', label: 'Forse' },
  { value: 'rejected', label: 'Scartata' },
  { value: 'find_similar', label: 'Trova simili' },
];

const FEEDBACK_REASON_OPTIONS: Array<{
  value: TrackFeedbackReason;
  label: string;
}> = [
  { value: 'not_relevant', label: 'Non c’entra' },
  { value: 'too_famous', label: 'Troppo famosa' },
  { value: 'too_obvious', label: 'Troppo ovvia' },
  { value: 'too_childish', label: 'Troppo infantile' },
  { value: 'too_adult', label: 'Troppo adulta' },
  { value: 'too_slow', label: 'Troppo lenta' },
  { value: 'too_fast', label: 'Troppo veloce' },
  { value: 'too_flat', label: 'Troppo piatta' },
  { value: 'too_dramatic', label: 'Troppo drammatica' },
  { value: 'not_enough_character', label: 'Poco carattere' },
  { value: 'not_suitable_for_apparatus', label: 'Non adatta all’attrezzo' },
  { value: 'not_suitable_for_gymnast', label: 'Non adatta alla ginnasta' },
  { value: 'not_montage_friendly', label: 'Non montabile' },
  { value: 'not_dynamic_enough', label: 'Non abbastanza dinamica' },
  { value: 'not_rhythmic_enough', label: 'Non abbastanza scandita/ritmica' },
  { value: 'voice_not_suitable', label: 'Voce non adatta' },
  { value: 'language_not_suitable', label: 'Lingua non adatta' },
  {
    value: 'good_direction_wrong_track',
    label: 'Bella direzione ma brano sbagliato',
  },
  { value: 'preview_too_short', label: 'Preview troppo corta' },
  { value: 'other', label: 'Altro' },
];

export default function Home() {
  const [description, setDescription] = useState(EXAMPLE);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [previousRuns, setPreviousRuns] = useState<SearchResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [refineLoading, setRefineLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<Track[]>([]);
  const [feedbackByTrackKey, setFeedbackByTrackKey] = useState<
    Record<string, TrackFeedback>
  >({});
  const [replacingByTrackKey, setReplacingByTrackKey] = useState<
    Record<string, boolean>
  >({});

  const tracks = data?.tracks ?? data?.results ?? data?.items ?? [];
  const queries = data?.queries ?? data?.trackQueries ?? data?.selectedQueries ?? [];
  const trackIdeas = data?.trackIdeas ?? [];
  const evaluationCriteria = data?.evaluationCriteria ?? DEFAULT_EVALUATION_CRITERIA;
  const avoidNotes = data?.avoidNotes ?? [];
  const profile = data?.performanceProfile ?? data?.refinedProfile;

  const feedbackList = useMemo(
    () => Object.values(feedbackByTrackKey),
    [feedbackByTrackKey]
  );

  const validFeedbackList = useMemo(
    () => feedbackList.filter(isFeedbackComplete),
    [feedbackList]
  );

  const hasIncompleteRejectedFeedback = feedbackList.some(
    (item) => item.action === 'rejected' && !isFeedbackComplete(item)
  );

  const canRefine = Boolean(
    data &&
      validFeedbackList.length > 0 &&
      !hasIncompleteRejectedFeedback &&
      !loading &&
      !refineLoading
  );

  const feedbackStats = useMemo(() => {
    return {
      saved: feedbackList.filter((item) => item.action === 'saved').length,
      maybe: feedbackList.filter((item) => item.action === 'maybe').length,
      rejected: feedbackList.filter((item) => item.action === 'rejected').length,
      findSimilar: feedbackList.filter((item) => item.action === 'find_similar').length,
      total: feedbackList.length,
    };
  }, [feedbackList]);

  const similarTracks = feedbackList.filter((item) => item.action === 'find_similar');
  const rejectedTracks = feedbackList.filter((item) => item.action === 'rejected');

  async function handleSearch() {
    if (loading || refineLoading) return;

    setLoading(true);
    setError('');
    setData(null);
    setPreviousRuns([]);
    setFeedbackByTrackKey({});
    setReplacingByTrackKey({});
    setSaved([]);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });

      const json = (await res.json()) as SearchResponse & {
        error?: string;
      };

      if (!res.ok || json.ok === false) {
        throw new Error(json.message || json.error || 'Errore nella ricerca');
      }

      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sconosciuto');
    } finally {
      setLoading(false);
    }
  }

  async function handleRefineSearch() {
    if (!data || validFeedbackList.length === 0 || refineLoading) return;

    if (hasIncompleteRejectedFeedback) {
      setError(
        'Per ogni brano scartato scegli almeno un motivo oppure scrivi una nota libera.'
      );
      return;
    }

    setRefineLoading(true);
    setError('');

    try {
      const payload = {
        originalDescription: description,
        performanceProfile: profile ?? {},
        previousTrackIdeas: trackIdeas,
        previousTracks: tracks,
        feedback: validFeedbackList,
        country: 'IT',
      };

      const res = await fetch('/api/search/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as SearchResponse & {
        error?: string;
      };

      if (!res.ok || json.ok === false) {
        throw new Error(json.message || json.error || 'Errore nella rigenerazione');
      }

      setPreviousRuns((current) => [data, ...current].slice(0, 3));

      setData({
        ...json,
        interpretation:
          data.interpretation ||
          'Ricerca rigenerata sulla base del feedback dell’allenatrice.',
        performanceProfile: json.performanceProfile ?? json.refinedProfile ?? profile,
        evaluationCriteria: data.evaluationCriteria,
        avoidNotes: data.avoidNotes,
        tracks: json.tracks ?? json.results ?? json.items ?? [],
        results: json.results ?? json.tracks ?? json.items ?? [],
        items: json.items ?? json.tracks ?? json.results ?? [],
      });

      setFeedbackByTrackKey({});
      setReplacingByTrackKey({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sconosciuto');
    } finally {
      setRefineLoading(false);
    }
  }

  async function replaceSingleTrackWithFeedback(
    rejectedTrack: Track,
    nextFeedbackByTrackKey: Record<string, TrackFeedback>
  ) {
    if (!data || refineLoading) return;

    const rejectedKey = getTrackFeedbackKey(rejectedTrack);
    const currentTracks = data.tracks ?? data.results ?? data.items ?? [];

    setError('');
    setReplacingByTrackKey((current) => ({
      ...current,
      [rejectedKey]: true,
    }));

    try {
      const payload = {
        originalDescription: description,
        performanceProfile: profile ?? {},
        previousTrackIdeas: trackIdeas,
        previousTracks: currentTracks,
        feedback: Object.values(nextFeedbackByTrackKey).filter(isFeedbackComplete),
        country: 'IT',
      };

      const res = await fetch('/api/search/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as SearchResponse & {
        error?: string;
      };

      if (!res.ok || json.ok === false) {
        throw new Error(json.message || json.error || 'Errore nella sostituzione');
      }

      const refinedTracks = json.tracks ?? json.results ?? json.items ?? [];

      const replacement = refinedTracks.find((candidate) => {
        const candidateKey = getTrackFeedbackKey(candidate);

        if (candidateKey === rejectedKey) return false;

        return !currentTracks.some(
          (track) => getTrackFeedbackKey(track) === candidateKey
        );
      });

      if (!replacement) {
        setError(
          'Ho provato a sostituire il brano, ma non ho trovato una nuova traccia abbastanza affidabile.'
        );
        return;
      }

      const updatedTracks = currentTracks.map((track) =>
        getTrackFeedbackKey(track) === rejectedKey ? replacement : track
      );

      setData((current) => {
        if (!current) return current;

        return {
          ...current,
          refinementSummary: json.refinementSummary ?? current.refinementSummary,
          trackIdeas: json.trackIdeas ?? current.trackIdeas,
          tracks: updatedTracks,
          results: updatedTracks,
          items: updatedTracks,
          message: null,
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sostituzione brano');
    } finally {
      setReplacingByTrackKey((current) => ({
        ...current,
        [rejectedKey]: false,
      }));
    }
  }

  function saveTrack(track: Track) {
    setSaved((current) => {
      if (
        current.some(
          (item) => getTrackFeedbackKey(item) === getTrackFeedbackKey(track)
        )
      ) {
        return current;
      }

      return [track, ...current];
    });
  }

  function setTrackAction(track: Track, action: TrackFeedbackAction) {
    const key = getTrackFeedbackKey(track);

    setFeedbackByTrackKey((current) => {
      const existing = current[key];

      const nextFeedback: TrackFeedback = {
        trackId: track.id || track.sourceTrackId || key,
        artist: getTrackArtist(track),
        title: getTrackTitle(track),
        action,
        reasons:
          action === 'rejected'
            ? existing?.reasons ?? []
            : existing?.reasons ?? [],
        note: existing?.note ?? '',
      };

      return {
        ...current,
        [key]: nextFeedback,
      };
    });

    if (action === 'saved') {
      saveTrack(track);
    }
  }

  function toggleTrackReason(track: Track, reason: TrackFeedbackReason) {
    const key = getTrackFeedbackKey(track);
    const existing = feedbackByTrackKey[key];

    const currentReasons = existing?.reasons ?? [];
    const nextReasons = currentReasons.includes(reason)
      ? currentReasons.filter((item) => item !== reason)
      : [...currentReasons, reason];

    const nextFeedback: TrackFeedback = {
      trackId: track.id || track.sourceTrackId || key,
      artist: getTrackArtist(track),
      title: getTrackTitle(track),
      action: 'rejected',
      reasons: nextReasons,
      note: existing?.note ?? '',
    };

    const nextFeedbackByTrackKey = {
      ...feedbackByTrackKey,
      [key]: nextFeedback,
    };

    setFeedbackByTrackKey(nextFeedbackByTrackKey);

    if (nextReasons.length > 0) {
      void replaceSingleTrackWithFeedback(track, nextFeedbackByTrackKey);
    }
  }

  function updateTrackNote(track: Track, note: string) {
    const key = getTrackFeedbackKey(track);

    setFeedbackByTrackKey((current) => {
      const existing = current[key];

      return {
        ...current,
        [key]: {
          trackId: track.id || track.sourceTrackId || key,
          artist: getTrackArtist(track),
          title: getTrackTitle(track),
          action: existing?.action ?? 'rejected',
          reasons: existing?.reasons ?? [],
          note,
        },
      };
    });
  }

  function clearTrackFeedback(track: Track) {
    const key = getTrackFeedbackKey(track);

    setFeedbackByTrackKey((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });

    setSaved((current) =>
      current.filter((item) => getTrackFeedbackKey(item) !== key)
    );
  }

  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">RG Music AI · V1</p>
        <h1>Trova musiche per ginnastica ritmica partendo da una descrizione libera.</h1>
        <p className="subtitle">
          Scrivi come ragiona l’allenatrice. L’app interpreta la richiesta, genera idee musicali
          concrete e verifica brani reali tramite un catalogo track-first.
        </p>
      </section>

      <section className="card search-card">
        <label htmlFor="description">Descrivi ginnasta, tema, stile e cosa evitare</label>

        <textarea
          id="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={8}
        />

        <div className="actions">
          <button onClick={handleSearch} disabled={loading || refineLoading}>
            {loading ? 'Sto cercando...' : 'Cerca musiche'}
          </button>

          <button
            className="secondary"
            onClick={() => setDescription('')}
            disabled={loading || refineLoading}
          >
            Pulisci
          </button>
        </div>

        {error && <p className="error">{error}</p>}
      </section>

      {data && (
        <section className="card">
          <h2>Riepilogo test sessione</h2>

          <div className="session-summary">
            <p>
              <strong>Brani mostrati:</strong> {tracks.length}
            </p>
            <p>
              <strong>Salvati:</strong> {feedbackStats.saved}
            </p>
            <p>
              <strong>Forse:</strong> {feedbackStats.maybe}
            </p>
            <p>
              <strong>Trova simili:</strong> {feedbackStats.findSimilar}
            </p>
            <p>
              <strong>Scartati:</strong> {feedbackStats.rejected}
            </p>
          </div>

          {feedbackStats.total === 0 ? (
            <p className="notice">
              Ascolta le preview e segna Salvata, Forse, Scartata o Trova simili.
              I motivi compaiono solo quando scarti un brano.
            </p>
          ) : hasIncompleteRejectedFeedback ? (
            <p className="notice">
              Hai segnato almeno un brano come scartato: scegli almeno un motivo oppure
              scrivi una nota libera prima di rigenerare.
            </p>
          ) : (
            <p className="notice">
              Feedback validi raccolti: {validFeedbackList.length}. Puoi rigenerare
              tutta la lista usando il feedback raccolto.
            </p>
          )}

          <div className="actions">
            <button onClick={handleRefineSearch} disabled={!canRefine}>
              {refineLoading ? 'Rigenero...' : 'Rigenera con feedback'}
            </button>
          </div>
        </section>
      )}

      {data?.refinementSummary && (
        <section className="grid-two">
          <div className="card">
            <h2>Refinement: cosa mantenere</h2>
            <ProfileList title="Mantenere" items={data.refinementSummary.keep ?? []} />
            <ProfileList title="Nuova direzione" items={data.refinementSummary.target ?? []} />
          </div>

          <div className="card">
            <h2>Refinement: cosa evitare</h2>
            <ProfileList title="Evitare" items={data.refinementSummary.avoid ?? []} />
          </div>
        </section>
      )}

      {previousRuns.length > 0 && (
        <section className="card">
          <h2>Liste precedenti</h2>

          <ul className="compact-list">
            {previousRuns.map((run, index) => {
              const previousTracks = run.tracks ?? run.results ?? run.items ?? [];

              return (
                <li key={`previous-run-${index}`}>
                  Lista {previousRuns.length - index}: {previousTracks.length} brani proposti
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {data && (
        <section className="grid-two">
          <div className="card">
            <h2>Interpretazione</h2>

            {data.interpretation && <p>{data.interpretation}</p>}

            {profile ? (
              <div className="profile-block">
                <p>
                  <strong>Livello:</strong> {profile.level || 'Non specificato'}
                </p>

                <p>
                  <strong>Attrezzo:</strong> {profile.apparatus || 'Non specificato'}
                </p>

                {profile.gymnastProfile && (
                  <p>
                    <strong>Profilo ginnasta:</strong> {profile.gymnastProfile}
                  </p>
                )}

                {(profile.artisticCharacter ?? []).length > 0 && (
                  <p>
                    <strong>Carattere artistico:</strong>{' '}
                    {(profile.artisticCharacter ?? []).join(', ')}
                  </p>
                )}

                {profile.artisticDirection && (
                  <p>
                    <strong>Direzione artistica:</strong> {profile.artisticDirection}
                  </p>
                )}

                {profile.energyProfile && (
                  <p>
                    <strong>Energia:</strong> {profile.energyProfile}
                  </p>
                )}

                <ProfileList
                  title="Qualità movimento"
                  items={profile.movementQualities ?? profile.gymnastQualities ?? []}
                />

                <ProfileList title="Punti forti" items={profile.strengths ?? []} />

                <ProfileList title="Limiti" items={profile.limits ?? []} />

                <ProfileList
                  title="Bisogni musicali"
                  items={profile.neededMusicQualities ?? profile.musicConstraints ?? []}
                />

                <ProfileList title="Bisogni dinamici" items={profile.dynamicNeeds ?? []} />

                <ProfileList
                  title="Da evitare"
                  items={profile.avoidMusicQualities ?? profile.avoid ?? []}
                />
              </div>
            ) : !data.interpretation ? (
              <p>Interpretazione non disponibile.</p>
            ) : null}

            {queries.length > 0 && (
              <>
                <h3>Query generate</h3>
                <ul className="compact-list">
                  {queries.map((query, index) => (
                    <li key={makeListKey(query, index)}>{query}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="card">
            <h2>Criteri di valutazione</h2>

            <ul className="compact-list">
              {evaluationCriteria.map((criterion, index) => (
                <li key={makeListKey(criterion, index)}>{criterion}</li>
              ))}
            </ul>

            {avoidNotes.length > 0 && (
              <>
                <h3>Note da evitare</h3>
                <ul className="compact-list">
                  {avoidNotes.map((note, index) => (
                    <li key={makeListKey(note, index)}>{note}</li>
                  ))}
                </ul>
              </>
            )}

            {trackIdeas.length > 0 && (
              <>
                <h3>Idee generate dall’AI</h3>
                <ul className="compact-list">
                  {trackIdeas.map((idea, index) => {
                    const artist = idea.expectedArtist || idea.artist || '';
                    const title = idea.expectedTitle || idea.title || '';
                    const label =
                      artist && title
                        ? `${artist} — ${title}`
                        : idea.searchTerm || idea.query || 'Idea musicale';

                    return (
                      <li key={getTrackIdeaKey(idea, index)}>
                        <strong>{label}</strong>

                        {idea.reason && <span> · {idea.reason}</span>}

                        {idea.whyForRoutine && <span> · {idea.whyForRoutine}</span>}

                        {idea.whyBetterAfterFeedback && (
                          <span> · meglio perché: {idea.whyBetterAfterFeedback}</span>
                        )}

                        {typeof idea.confidence === 'number' && (
                          <span> · confidenza {Math.round(idea.confidence * 100)}%</span>
                        )}

                        {typeof idea.gymnasticsFit?.overallScore === 'number' && (
                          <span> · fit {idea.gymnasticsFit.overallScore}/100</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </section>
      )}

      {data && (
        <section className="results">
          <h2>Brani candidati verificati</h2>

          {data.message && <p className="notice">{data.message}</p>}

          {(typeof data.totalRawTracks === 'number' ||
            typeof data.totalCandidateTracks === 'number') && (
            <p className="notice">
              Brani iTunes analizzati: {data.totalRawTracks ?? '-'} · candidati:{' '}
              {data.totalCandidateTracks ?? tracks.length}
            </p>
          )}

          {tracks.length === 0 ? (
            <section className="card">
              <p>
                Nessun brano verificato trovato. Prova a rendere la richiesta meno vincolata
                oppure indica un tema musicale più preciso.
              </p>
            </section>
          ) : (
            <div className="video-grid">
              {tracks.map((track, index) => {
                const reactKey = getTrackKey(track, index);
                const feedbackKey = getTrackFeedbackKey(track);
                const feedback = feedbackByTrackKey[feedbackKey];
                const isReplacing = Boolean(replacingByTrackKey[feedbackKey]);

                const externalUrl = track.trackViewUrl ?? track.url;
                const title = getTrackTitle(track);
                const artist = getTrackArtist(track);
                const risks = uniqueArray([...(track.risks ?? []), ...(track.warnings ?? [])]);
                const tags = uniqueArray([
                  ...(track.tags ?? []),
                  ...(track.routineFit?.tags ?? []),
                ]);

                return (
                  <article
                    className={`video-card ${
                      feedback?.action === 'rejected' ? 'rejected' : ''
                    }`}
                    key={reactKey}
                  >
                    {track.artworkUrl && (
                      <img
                        src={track.artworkUrl}
                        alt={`${title} artwork`}
                        className="track-artwork"
                      />
                    )}

                    <div className="video-content">
                      {(track.ideaSearchTerm || track.sourceIdea?.query) && (
                        <p className="matched">
                          Idea: {track.ideaSearchTerm || track.sourceIdea?.query}
                        </p>
                      )}

                      <h3>{title}</h3>
                      <p className="channel">{artist}</p>

                      {isReplacing && (
                        <p className="notice">Sto cercando un brano sostitutivo...</p>
                      )}

                      {track.album && <p>Album: {track.album}</p>}
                      {track.genre && <p>Genere: {track.genre}</p>}

                      {track.durationFormatted && <p>Durata: {track.durationFormatted}</p>}

                      {typeof track.score === 'number' && (
                        <p>
                          <strong>Score:</strong> {track.score}/100
                        </p>
                      )}

                      {track.gymnasticsFit && (
                        <div className="routine-fit">
                          {typeof track.gymnasticsFit.apparatusFit === 'number' && (
                            <p>
                              <strong>Attrezzo:</strong>{' '}
                              {track.gymnasticsFit.apparatusFit}/100
                            </p>
                          )}

                          {typeof track.gymnasticsFit.movementFit === 'number' && (
                            <p>
                              <strong>Movimento:</strong>{' '}
                              {track.gymnasticsFit.movementFit}/100
                            </p>
                          )}

                          {typeof track.gymnasticsFit.expressionFit === 'number' && (
                            <p>
                              <strong>Espressione:</strong>{' '}
                              {track.gymnasticsFit.expressionFit}/100
                            </p>
                          )}

                          {typeof track.gymnasticsFit.dynamicFit === 'number' && (
                            <p>
                              <strong>Dinamica:</strong>{' '}
                              {track.gymnasticsFit.dynamicFit}/100
                            </p>
                          )}
                        </div>
                      )}

                      {track.reason && <p>{track.reason}</p>}

                      {(track.scoreReasons ?? []).length > 0 && (
                        <>
                          <p>
                            <strong>Perché può funzionare:</strong>
                          </p>
                          <ul className="compact-list">
                            {(track.scoreReasons ?? []).map((reason, reasonIndex) => (
                              <li key={makeListKey(reason, reasonIndex)}>{reason}</li>
                            ))}
                          </ul>
                        </>
                      )}

                      {risks.length > 0 && (
                        <>
                          <p>
                            <strong>Possibili criticità:</strong>
                          </p>
                          <ul className="compact-list">
                            {risks.map((risk, riskIndex) => (
                              <li key={makeListKey(risk, riskIndex)}>{risk}</li>
                            ))}
                          </ul>
                        </>
                      )}

                      {tags.length > 0 && (
                        <p className="matched">Tag: {tags.join(', ')}</p>
                      )}

                      {track.previewUrl && (
                        <audio controls src={track.previewUrl}>
                          Il tuo browser non supporta l’audio.
                        </audio>
                      )}

                      <div className="feedback-box">
                        <p>
                          <strong>Feedback</strong>
                        </p>

                        <div className="video-actions">
                          {FEEDBACK_ACTIONS.map((action) => (
                            <button
                              key={action.value}
                              disabled={isReplacing}
                              className={
                                feedback?.action === action.value ? '' : 'secondary'
                              }
                              onClick={() => setTrackAction(track, action.value)}
                            >
                              {action.label}
                            </button>
                          ))}

                          {feedback && (
                            <button
                              className="secondary"
                              disabled={isReplacing}
                              onClick={() => clearTrackFeedback(track)}
                            >
                              Annulla
                            </button>
                          )}
                        </div>

                        {feedback?.action === 'rejected' && (
                          <div className="feedback-reasons">
                            <p>
                              <strong>Motivo dello scarto:</strong>
                            </p>

                            <div className="video-actions">
                              {FEEDBACK_REASON_OPTIONS.map((option) => {
                                const selected = feedback.reasons.includes(option.value);

                                return (
                                  <button
                                    key={option.value}
                                    className={selected ? '' : 'secondary'}
                                    disabled={isReplacing}
                                    onClick={() => toggleTrackReason(track, option.value)}
                                  >
                                    {option.label}
                                  </button>
                                );
                              })}
                            </div>

                            {!isFeedbackComplete(feedback) && (
                              <p className="error">
                                Scegli almeno un motivo oppure scrivi una nota libera.
                              </p>
                            )}
                          </div>
                        )}

                        {feedback && (
                          <>
                            <label htmlFor={`note-${feedbackKey}`}>
                              Nota libera per la prossima ricerca
                            </label>

                            <textarea
                              id={`note-${feedbackKey}`}
                              value={feedback.note ?? ''}
                              disabled={isReplacing}
                              onChange={(event) =>
                                updateTrackNote(track, event.target.value)
                              }
                              rows={2}
                              placeholder={
                                feedback.action === 'rejected'
                                  ? 'Obbligatoria se non scegli un motivo. Esempio: troppo piatta, serve più ritmo e più accenti...'
                                  : 'Nota opzionale per orientare meglio la prossima ricerca...'
                              }
                            />
                          </>
                        )}

                        {feedback && (
                          <p className="rejected-label">
                            Feedback: {getFeedbackActionLabel(feedback.action)}
                            {feedback.reasons.length > 0
                              ? ` · ${feedback.reasons
                                  .map(getFeedbackReasonLabel)
                                  .join(', ')}`
                              : ''}
                            {feedback.note?.trim() ? ` · nota: ${feedback.note}` : ''}
                          </p>
                        )}
                      </div>

                      <div className="video-actions">
                        {externalUrl && (
                          <a href={externalUrl} target="_blank" rel="noreferrer">
                            Apri brano
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="grid-two">
        <section className="card saved-card">
          <h2>Preferiti sessione</h2>

          {saved.length === 0 ? (
            <p>Nessun brano salvato per ora.</p>
          ) : (
            <ul className="saved-list">
              {saved.map((track, index) => {
                const externalUrl = track.trackViewUrl ?? track.url;
                const title = getTrackTitle(track);
                const artist = getTrackArtist(track);

                return (
                  <li key={getTrackKey(track, index)}>
                    {externalUrl ? (
                      <a href={externalUrl} target="_blank" rel="noreferrer">
                        {title}
                      </a>
                    ) : (
                      <span>{title}</span>
                    )}

                    <span>{artist}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Feedback raccolti</h2>

          {feedbackList.length === 0 ? (
            <p>Nessun feedback raccolto.</p>
          ) : (
            <>
              <p>
                Salvati: {feedbackStats.saved} · Forse: {feedbackStats.maybe} · Simili:{' '}
                {feedbackStats.findSimilar} · Scartati: {feedbackStats.rejected}
              </p>

              {similarTracks.length > 0 && (
                <>
                  <h3>Direzioni da approfondire</h3>
                  <ul className="compact-list">
                    {similarTracks.map((item) => (
                      <li key={item.trackId}>
                        <strong>{item.artist}</strong> — {item.title}
                        {item.note ? ` · ${item.note}` : ''}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {rejectedTracks.length > 0 && (
                <>
                  <h3>Motivi scarto</h3>
                  <ul className="compact-list">
                    {rejectedTracks.map((item) => (
                      <li key={item.trackId}>
                        <strong>{item.artist}</strong> — {item.title}:{' '}
                        {item.reasons.length > 0
                          ? item.reasons.map(getFeedbackReasonLabel).join(', ')
                          : 'motivo non selezionato'}
                        {item.note ? ` · ${item.note}` : ''}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </section>
      </section>
    </main>
  );
}

function ProfileList({ title, items }: { title: string; items: string[] }) {
  if (!items || items.length === 0) return null;

  return (
    <>
      <h3>{title}</h3>
      <ul className="compact-list">
        {items.map((item, index) => (
          <li key={makeListKey(item, index)}>{item}</li>
        ))}
      </ul>
    </>
  );
}

function getTrackTitle(track: Track): string {
  return track.title || track.trackName || 'Titolo non disponibile';
}

function getTrackArtist(track: Track): string {
  return track.artist || track.artistName || 'Artista sconosciuto';
}

function getTrackKey(track: Track, index = 0): string {
  return (
    track.id ||
    track.sourceTrackId ||
    `${getTrackArtist(track)}-${getTrackTitle(track)}-${index}`
  );
}

function getTrackFeedbackKey(track: Track): string {
  return (
    track.id ||
    track.sourceTrackId ||
    `${getTrackArtist(track)}-${getTrackTitle(track)}`
  );
}

function getTrackIdeaKey(idea: TrackIdea, index: number): string {
  return (
    idea.id ||
    idea.searchTerm ||
    idea.query ||
    `${idea.expectedArtist || idea.artist || 'artist'}-${
      idea.expectedTitle || idea.title || 'title'
    }-${index}`
  );
}

function makeListKey(value: string, index: number): string {
  return `${value}-${index}`;
}

function uniqueArray(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

function getFeedbackActionLabel(action: TrackFeedbackAction): string {
  switch (action) {
    case 'saved':
      return 'Salvata';
    case 'maybe':
      return 'Forse';
    case 'rejected':
      return 'Scartata';
    case 'find_similar':
      return 'Trova simili';
    default:
      return action;
  }
}

function getFeedbackReasonLabel(reason: TrackFeedbackReason): string {
  return (
    FEEDBACK_REASON_OPTIONS.find((item) => item.value === reason)?.label || reason
  );
}

function isFeedbackComplete(feedback: TrackFeedback): boolean {
  if (feedback.action !== 'rejected') return true;

  return feedback.reasons.length > 0 || Boolean(feedback.note?.trim());
}