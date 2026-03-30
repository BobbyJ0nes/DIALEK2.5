// ============================================================
// Core domain types — shared across client and edge functions
// ============================================================

// --- Skill Taxonomy ---
export interface Skill {
  skill_id: string;
  category: string;
  label: string;
  cefr: string;
  sort_order: number;
}

export interface SkillEstimate {
  learner_id: string;
  skill_id: string;
  p_mastery: number;
  n_observations: number;
  n_correct: number;
  context_lo: number;
  context_hi: number;
  trend: 'improving' | 'stable' | 'declining' | 'insufficient_data';
  last_obs_at: string | null;
}

export interface BKTParams {
  skill_id: string;
  p_init: number;
  p_learn: number;
  p_slip: number;
  p_guess: number;
}

// --- SRS ---
export type CardType = 'vocabulary' | 'grammar' | 'error' | 'phrase';
export type FSRSState = 0 | 1 | 2 | 3; // new | learning | review | relearning
export type Rating = 1 | 2 | 3 | 4;    // Again | Hard | Good | Easy

export interface SRSCard {
  id: string;
  learner_id: string;
  item_type: CardType;
  front: string;
  back: string;
  explanation: HighlightExplanation;
  skill_ids: string[];
  stability: number;
  difficulty: number;
  next_review: string;
  review_count: number;
  lapse_count: number;
  state: FSRSState;
  source: string | null;
  source_session: string | null;
}

// --- Analysis ---
export interface HighlightExplanation {
  title: string;
  grammarRule?: string;
  vocabRoots?: { word: string; definition: string; etymology?: string }[];
  examples?: string[];
  tip?: string;
}

export type HighlightType = 'grammar' | 'vocab' | 'tutor';

export interface Highlight {
  id: string;
  text: string;
  type: HighlightType;
  startIndex: number;
  endIndex: number;
  correction?: string;
  explanation: HighlightExplanation;
  skill_ids: string[];
  severity?: 'critical' | 'moderate' | 'minor';
  recurrence_count?: number;
}

export interface MessageAnalysis {
  messageIndex: number;
  role: 'user' | 'tutor';
  highlights: Highlight[];
}

// --- Session ---
export interface SessionPlan {
  session_id: string;
  focus_skills: { skill_id: string; label: string; p_mastery: number }[];
  review_targets: string[];
  scenario: {
    title: string;
    description: string;
    opening_line: string;
  };
  tutor_config: {
    correction_strategy: string;
    target_lang_ratio: number;
    avoid_grammar: string[];
    speech_rate: 'slow' | 'normal';
  };
  learner_summary: string;
}

export interface ConversationMessage {
  role: 'user' | 'tutor';
  content: string;
  timestamp?: string;
}

// --- Processing Agent Output ---
export interface Observation {
  turn_index: number;
  type: 'error' | 'correct_usage' | 'self_correction';
  text: string;
  correction?: string;
  skill_ids: string[];
  severity?: 'critical' | 'moderate' | 'minor';
  explanation: HighlightExplanation;
  create_srs_card: boolean;
}

export interface NewVocabItem {
  lemma: string;
  encountered_in: string;
  definition: string;
  freq_rank?: number;
}

export interface TutorPhrase {
  text: string;
  translation: string;
  grammar_notes: string;
  skill_ids: string[];
}

export interface DebriefContent {
  wins: string[];
  focus_area: string;
  recurring_pattern?: string;
  stats: {
    duration_seconds: number;
    minutes_in_french: number;
    errors_identified: number;
    self_corrections: number;
    new_vocab_encountered: number;
  };
}

export interface ProcessingOutput {
  session_id: string;
  analysis: MessageAnalysis[];
  observations: Observation[];
  new_vocabulary: NewVocabItem[];
  tutor_phrases: TutorPhrase[];
  debrief: DebriefContent;
}

// --- Progress ---
export interface VocabStats {
  total: number;
  by_status: Record<string, number>;
  by_tier: { tier: number; known: number; total: number }[];
}

export interface SkillProgress {
  category: string;
  skills_total: number;
  skills_above_80: number;
  focus_skill?: { skill_id: string; label: string; p_mastery: number };
}

export interface SessionSummary {
  session_id: string;
  session_type: string;
  started_at: string;
  duration_seconds: number;
  errors: number;
  new_vocab: number;
  scenario_title?: string;
}

// --- Learner Profile ---
export interface LearnerProfile {
  id: string;
  name: string;
  native_lang: string;
  target_lang: string;
  goals: string[];
  interests: string[];
  correction_pref: string;
}
