export type TrackFeedbackAction = 'saved' | 'discarded' | 'maybe' | 'similar';

export type TrackFeedbackReason =
  | 'not_relevant'
  | 'too_famous'
  | 'too_childish'
  | 'too_slow'
  | 'too_fast'
  | 'too_flat'
  | 'too_dramatic'
  | 'not_for_apparatus'
  | 'not_for_gymnast'
  | 'good_direction_wrong_track';

export type TrackFeedback = {
  sessionId: string;
  trackId: string;
  action: TrackFeedbackAction;
  reasons?: TrackFeedbackReason[];
  note?: string;
  createdAt?: string;
};

export type SearchSessionStatus = 'open' | 'completed';

export type SearchSession = {
  sessionId: string;
  originalDescription: string;
  status: SearchSessionStatus;
  savedTrackIds: string[];
  maybeTrackIds: string[];
  discardedTrackIds: string[];
  feedback: TrackFeedback[];
  targetCandidateCount: number;
  createdAt: string;
  updatedAt: string;
};