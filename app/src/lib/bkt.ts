import type { SkillEstimate, BKTParams } from './types';

export interface BKTUpdate {
  skill_id: string;
  p_mastery_new: number;
  context_field: 'context_lo' | 'context_hi';
}

export function computeBKTUpdate(
  est: SkillEstimate,
  params: BKTParams,
  correct: boolean,
  context: string
): BKTUpdate {
  const p_l = est.p_mastery;
  const { p_slip, p_guess, p_learn } = params;

  // Bayesian posterior
  let p_l_given_obs: number;
  if (correct) {
    p_l_given_obs = (p_l * (1 - p_slip)) / (p_l * (1 - p_slip) + (1 - p_l) * p_guess);
  } else {
    p_l_given_obs = (p_l * p_slip) / (p_l * p_slip + (1 - p_l) * (1 - p_guess));
  }

  // Learning transition
  const p_mastery_new = p_l_given_obs + (1 - p_l_given_obs) * p_learn;

  // Context-specific field
  const context_field = (context === 'srs' || context === 'writing')
    ? 'context_lo' as const
    : 'context_hi' as const;

  return { skill_id: est.skill_id, p_mastery_new, context_field };
}
