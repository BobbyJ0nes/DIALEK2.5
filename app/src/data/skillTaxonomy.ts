// ============================================================
// Skill Taxonomy — ~80 skills across A1-B1 for French
// ============================================================

import type { Skill, BKTParams } from '@/lib/types';

// ---------------------------------------------------------------------------
// Skills
// ---------------------------------------------------------------------------

export const skills: Skill[] = [
  // ── present_tense (A1) ──────────────────────────────────────────────────
  { skill_id: 'present_tense.present_er',              category: 'present_tense',    label: 'Present Tense: -er Verbs',                     cefr: 'A1', sort_order: 100 },
  { skill_id: 'present_tense.present_ir',              category: 'present_tense',    label: 'Present Tense: -ir Verbs',                     cefr: 'A1', sort_order: 101 },
  { skill_id: 'present_tense.present_re',              category: 'present_tense',    label: 'Present Tense: -re Verbs',                     cefr: 'A1', sort_order: 102 },
  { skill_id: 'present_tense.present_etre',            category: 'present_tense',    label: 'Present Tense: \u00catre',                              cefr: 'A1', sort_order: 103 },
  { skill_id: 'present_tense.present_avoir',           category: 'present_tense',    label: 'Present Tense: Avoir',                          cefr: 'A1', sort_order: 104 },
  { skill_id: 'present_tense.present_aller',           category: 'present_tense',    label: 'Present Tense: Aller',                          cefr: 'A1', sort_order: 105 },
  { skill_id: 'present_tense.present_faire',           category: 'present_tense',    label: 'Present Tense: Faire',                          cefr: 'A1', sort_order: 106 },
  { skill_id: 'present_tense.present_pouvoir_vouloir', category: 'present_tense',    label: 'Present Tense: Pouvoir & Vouloir',              cefr: 'A1', sort_order: 107 },

  // ── past_tenses (A2) ───────────────────────────────────────────────────
  { skill_id: 'past_tenses.pc_formation_avoir',        category: 'past_tenses',      label: 'Pass\u00e9 Compos\u00e9 with Avoir',                       cefr: 'A2', sort_order: 200 },
  { skill_id: 'past_tenses.pc_formation_etre',         category: 'past_tenses',      label: 'Pass\u00e9 Compos\u00e9 with \u00catre',                        cefr: 'A2', sort_order: 201 },
  { skill_id: 'past_tenses.pc_etre_verb_list',         category: 'past_tenses',      label: 'Pass\u00e9 Compos\u00e9: \u00catre Verb List (DR MRS VANDERTRAMP)', cefr: 'A2', sort_order: 202 },
  { skill_id: 'past_tenses.pc_agreement_etre',         category: 'past_tenses',      label: 'Pass\u00e9 Compos\u00e9: Agreement with \u00catre',              cefr: 'A2', sort_order: 203 },
  { skill_id: 'past_tenses.imparfait_formation',       category: 'past_tenses',      label: 'Imparfait: Formation & Endings',                cefr: 'A2', sort_order: 204 },
  { skill_id: 'past_tenses.pc_vs_imparfait',           category: 'past_tenses',      label: 'Pass\u00e9 Compos\u00e9 vs. Imparfait',                     cefr: 'A2', sort_order: 205 },

  // ── future_cond (A2-B1) ────────────────────────────────────────────────
  { skill_id: 'future_cond.futur_proche',              category: 'future_cond',      label: 'Futur Proche (aller + infinitive)',              cefr: 'A2', sort_order: 300 },
  { skill_id: 'future_cond.futur_simple_regular',      category: 'future_cond',      label: 'Futur Simple: Regular Verbs',                   cefr: 'B1', sort_order: 301 },
  { skill_id: 'future_cond.conditionnel_polite',       category: 'future_cond',      label: 'Conditionnel: Polite Requests',                 cefr: 'B1', sort_order: 302 },

  // ── articles (A1) ──────────────────────────────────────────────────────
  { skill_id: 'articles.articles_definite_gender',     category: 'articles',         label: 'Definite Articles & Gender (le, la, les)',       cefr: 'A1', sort_order: 400 },
  { skill_id: 'articles.articles_indefinite',          category: 'articles',         label: 'Indefinite Articles (un, une, des)',             cefr: 'A1', sort_order: 401 },
  { skill_id: 'articles.articles_partitive',           category: 'articles',         label: 'Partitive Articles (du, de la, des)',            cefr: 'A1', sort_order: 402 },
  { skill_id: 'articles.articles_contracted',          category: 'articles',         label: 'Contracted Articles (au, aux, du, des)',         cefr: 'A1', sort_order: 403 },

  // ── pronouns (A1-B1) ──────────────────────────────────────────────────
  { skill_id: 'pronouns.pronoms_sujets',               category: 'pronouns',         label: 'Subject Pronouns (je, tu, il...)',               cefr: 'A1', sort_order: 500 },
  { skill_id: 'pronouns.pronoms_toniques',             category: 'pronouns',         label: 'Stressed Pronouns (moi, toi, lui...)',           cefr: 'A1', sort_order: 501 },
  { skill_id: 'pronouns.pronoms_cod',                  category: 'pronouns',         label: 'Direct Object Pronouns (le, la, les)',           cefr: 'A2', sort_order: 502 },
  { skill_id: 'pronouns.pronoms_coi',                  category: 'pronouns',         label: 'Indirect Object Pronouns (lui, leur)',           cefr: 'A2', sort_order: 503 },
  { skill_id: 'pronouns.pronoms_y_en',                 category: 'pronouns',         label: 'Pronouns Y & En',                               cefr: 'A2', sort_order: 504 },
  { skill_id: 'pronouns.pronoms_relatifs_qui',         category: 'pronouns',         label: 'Relative Pronoun: Qui',                         cefr: 'B1', sort_order: 505 },
  { skill_id: 'pronouns.pronoms_relatifs_que',         category: 'pronouns',         label: 'Relative Pronoun: Que',                         cefr: 'B1', sort_order: 506 },

  // ── negation (A1-A2) ──────────────────────────────────────────────────
  { skill_id: 'negation.negation_ne_pas',              category: 'negation',         label: 'Negation: ne...pas',                            cefr: 'A1', sort_order: 600 },
  { skill_id: 'negation.negation_ne_plus_jamais_rien', category: 'negation',         label: 'Negation: ne...plus / jamais / rien',           cefr: 'A2', sort_order: 601 },

  // ── prepositions (A1-A2) ──────────────────────────────────────────────
  { skill_id: 'prepositions.prepositions_a_de_en',     category: 'prepositions',     label: 'Prepositions: \u00e0, de, en',                          cefr: 'A1', sort_order: 700 },
  { skill_id: 'prepositions.prepositions_spatial',     category: 'prepositions',     label: 'Spatial Prepositions (devant, derri\u00e8re, entre...)', cefr: 'A2', sort_order: 701 },
  { skill_id: 'prepositions.prepositions_temporal',    category: 'prepositions',     label: 'Temporal Prepositions (depuis, pendant, pour)',  cefr: 'A2', sort_order: 702 },

  // ── adjectives (A1-B1) ────────────────────────────────────────────────
  { skill_id: 'adjectives.adj_position',               category: 'adjectives',       label: 'Adjective Position (BAGS rule)',                 cefr: 'A1', sort_order: 800 },
  { skill_id: 'adjectives.adj_agreement_gender',       category: 'adjectives',       label: 'Adjective Agreement: Gender',                   cefr: 'A1', sort_order: 801 },
  { skill_id: 'adjectives.adj_agreement_number',       category: 'adjectives',       label: 'Adjective Agreement: Number',                   cefr: 'A1', sort_order: 802 },
  { skill_id: 'adjectives.adj_comparative',            category: 'adjectives',       label: 'Comparatives (plus/moins/aussi...que)',          cefr: 'A2', sort_order: 803 },
  { skill_id: 'adjectives.adj_superlative',            category: 'adjectives',       label: 'Superlatives (le/la plus, le/la moins)',         cefr: 'B1', sort_order: 804 },

  // ── questions (A1-A2) ─────────────────────────────────────────────────
  { skill_id: 'questions.questions_est_ce_que',        category: 'questions',        label: 'Questions with Est-ce que',                     cefr: 'A1', sort_order: 900 },
  { skill_id: 'questions.questions_inversion',         category: 'questions',        label: 'Questions with Inversion',                      cefr: 'A2', sort_order: 901 },
  { skill_id: 'questions.questions_quel_combien',      category: 'questions',        label: 'Question Words: Quel, Combien, Pourquoi',       cefr: 'A1', sort_order: 902 },

  // ── sentence_structure (A1-B1) ────────────────────────────────────────
  { skill_id: 'sentence_structure.word_order_basic',   category: 'sentence_structure', label: 'Basic Word Order (SVO)',                       cefr: 'A1', sort_order: 1000 },
  { skill_id: 'sentence_structure.subordination_que',  category: 'sentence_structure', label: 'Subordination with Que',                      cefr: 'A2', sort_order: 1001 },
  { skill_id: 'sentence_structure.si_clauses_present', category: 'sentence_structure', label: 'Si Clauses (present + futur)',                 cefr: 'B1', sort_order: 1002 },

  // ── vocabulary (A1-B1) ────────────────────────────────────────────────
  { skill_id: 'vocabulary.vocab_tier1_core',           category: 'vocabulary',       label: 'Core Vocabulary (Tier 1: top 500)',              cefr: 'A1', sort_order: 1100 },
  { skill_id: 'vocabulary.vocab_tier2_high_freq',      category: 'vocabulary',       label: 'High-Frequency Vocabulary (Tier 2: 500-1500)',   cefr: 'A2', sort_order: 1101 },
  { skill_id: 'vocabulary.vocab_tier3_intermediate',   category: 'vocabulary',       label: 'Intermediate Vocabulary (Tier 3: 1500-3000)',    cefr: 'B1', sort_order: 1102 },
];

// ---------------------------------------------------------------------------
// Prerequisites — directed edges: skill_id -> required skill_ids
// ---------------------------------------------------------------------------

export const prerequisites: Record<string, string[]> = {
  // -ir and -re require familiarity with -er conjugation pattern
  'present_tense.present_ir':              ['present_tense.present_er'],
  'present_tense.present_re':              ['present_tense.present_er'],
  // pouvoir/vouloir require basic present tense understanding
  'present_tense.present_pouvoir_vouloir': ['present_tense.present_er', 'present_tense.present_ir'],

  // pass\u00e9 compos\u00e9 requires present tense of avoir and \u00eatre
  'past_tenses.pc_formation_avoir':        ['present_tense.present_avoir'],
  'past_tenses.pc_formation_etre':         ['present_tense.present_etre'],
  'past_tenses.pc_etre_verb_list':         ['past_tenses.pc_formation_etre'],
  'past_tenses.pc_agreement_etre':         ['past_tenses.pc_formation_etre', 'past_tenses.pc_etre_verb_list'],
  // imparfait requires present tense roots
  'past_tenses.imparfait_formation':       ['present_tense.present_er', 'present_tense.present_ir', 'present_tense.present_re'],
  // pc vs imparfait requires both
  'past_tenses.pc_vs_imparfait':           ['past_tenses.pc_formation_avoir', 'past_tenses.pc_formation_etre', 'past_tenses.imparfait_formation'],

  // futur proche uses aller
  'future_cond.futur_proche':              ['present_tense.present_aller'],
  // futur simple builds on present tense
  'future_cond.futur_simple_regular':      ['present_tense.present_er', 'present_tense.present_ir', 'present_tense.present_re'],
  // conditionnel builds on futur simple stems
  'future_cond.conditionnel_polite':       ['future_cond.futur_simple_regular'],

  // partitive requires definite & indefinite
  'articles.articles_partitive':           ['articles.articles_definite_gender', 'articles.articles_indefinite'],
  // contracted requires definite
  'articles.articles_contracted':          ['articles.articles_definite_gender', 'prepositions.prepositions_a_de_en'],

  // object pronouns require subject pronouns
  'pronouns.pronoms_toniques':             ['pronouns.pronoms_sujets'],
  'pronouns.pronoms_cod':                  ['pronouns.pronoms_sujets', 'articles.articles_definite_gender'],
  'pronouns.pronoms_coi':                  ['pronouns.pronoms_cod'],
  'pronouns.pronoms_y_en':                 ['pronouns.pronoms_cod', 'pronouns.pronoms_coi', 'prepositions.prepositions_a_de_en'],
  'pronouns.pronoms_relatifs_qui':         ['pronouns.pronoms_sujets', 'sentence_structure.subordination_que'],
  'pronouns.pronoms_relatifs_que':         ['pronouns.pronoms_relatifs_qui'],

  // extended negation requires basic negation
  'negation.negation_ne_plus_jamais_rien': ['negation.negation_ne_pas'],

  // spatial/temporal prepositions require basic prepositions
  'prepositions.prepositions_spatial':     ['prepositions.prepositions_a_de_en'],
  'prepositions.prepositions_temporal':    ['prepositions.prepositions_a_de_en'],

  // agreement requires position knowledge
  'adjectives.adj_agreement_gender':       ['adjectives.adj_position'],
  'adjectives.adj_agreement_number':       ['adjectives.adj_agreement_gender'],
  // comparative/superlative require agreement
  'adjectives.adj_comparative':            ['adjectives.adj_agreement_gender', 'adjectives.adj_agreement_number'],
  'adjectives.adj_superlative':            ['adjectives.adj_comparative'],

  // inversion requires est-ce que
  'questions.questions_inversion':         ['questions.questions_est_ce_que'],

  // subordination requires basic word order
  'sentence_structure.subordination_que':  ['sentence_structure.word_order_basic'],
  // si clauses require subordination and futur
  'sentence_structure.si_clauses_present': ['sentence_structure.subordination_que', 'future_cond.futur_proche'],

  // vocab tiers are sequential
  'vocabulary.vocab_tier2_high_freq':      ['vocabulary.vocab_tier1_core'],
  'vocabulary.vocab_tier3_intermediate':   ['vocabulary.vocab_tier2_high_freq'],
};

// ---------------------------------------------------------------------------
// Default BKT parameters for every skill
// ---------------------------------------------------------------------------

export const defaultBKTParams: BKTParams[] = skills.map((s) => ({
  skill_id: s.skill_id,
  p_init:  0.3,
  p_learn: 0.1,
  p_slip:  0.1,
  p_guess: 0.25,
}));

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------

/** Look up a skill by id (O(n) — fine for ~50 items). */
export function getSkill(skillId: string): Skill | undefined {
  return skills.find((s) => s.skill_id === skillId);
}

/** Return all skill ids that must be mastered before `skillId`. */
export function getPrerequisites(skillId: string): string[] {
  return prerequisites[skillId] ?? [];
}

/** Return all skills in a given category, sorted by sort_order. */
export function getSkillsByCategory(category: string): Skill[] {
  return skills
    .filter((s) => s.category === category)
    .sort((a, b) => a.sort_order - b.sort_order);
}

/** Return all unique category names preserving insertion order. */
export function getCategories(): string[] {
  return [...new Set(skills.map((s) => s.category))];
}
