import { AgentError } from './run-errors.js';
import { BadRequestException } from '@nestjs/common';
import type { TrialCriterion, TrialSnapshot } from '../types/trial.js';
import type { ProvidedTrial } from '../modules/trials/dto/provided-trial.dto.js';
import { CanonicalJsonHelpers } from './canonical-json.js';
export abstract class TrialCriteriaHelpers {
  public static parseCriteria(text: string): TrialCriterion[] {
    let kind: TrialCriterion['kind'] = 'unspecified';
    const criteria: TrialCriterion[] = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw
        .trim()
        .replace(/^#+\s*/, '')
        .replace(/^\*\*(.*?)\*\*:?$/, '$1');
      if (!line) continue;
      const header = /^(inclusion|exclusion)\s+criteria\s*:?\s*(.*)$/i.exec(
        line,
      );
      if (header) {
        kind =
          header[1].toLowerCase() === 'inclusion' ? 'inclusion' : 'exclusion';
        if (!header[2]) continue;
        criteria.push({
          id: `criterion:${criteria.length + 1}`,
          kind,
          text: header[2],
        });
      } else {
        criteria.push({
          id: `criterion:${criteria.length + 1}`,
          kind,
          text: line,
        });
      }
    }
    if (!criteria.length)
      throw new BadRequestException('Trial eligibility criteria are missing');
    return criteria;
  }
  public static splitCriteria(text: string): TrialCriterion[] {
    const criteria = TrialCriteriaHelpers.parseCriteria(text);
    if (criteria.length > 80)
      throw new BadRequestException(
        'Trial exceeds 80 criterion blocks; split the protocol before screening',
      );
    return criteria;
  }
  public static assertScreenable(trial: TrialSnapshot): void {
    if (!trial.criteria.length || trial.criteria.length > 80)
      throw new AgentError(
        'TRIAL_SCREENING_LIMIT',
        `This study has ${trial.criteria.length} criterion blocks. Automatic screening supports 1 to 80; review the full protocol with the study team.`,
      );
  }
  public static providedTrial(input: ProvidedTrial): TrialSnapshot {
    const criteria = TrialCriteriaHelpers.splitCriteria(input.eligibilityText);
    const criterionText = new Map(criteria.map(({ id, text }) => [id, text]));
    const rules = input.rules ?? [];
    const ruleIds = new Set(rules.map(({ criterionId }) => criterionId));
    if (
      ruleIds.size !== rules.length ||
      rules.some(
        (rule) => criterionText.get(rule.criterionId) !== rule.criterionText,
      )
    )
      throw new BadRequestException(
        'Use at most one rule per criterion and include its exact text',
      );
    const snapshot = {
      ...input,
      status: 'PROVIDED',
      criteria,
      source: 'provided' as const,
      sourceUrl: null,
      retrievedAt: new Date().toISOString(),
      lastUpdated: null,
    };
    return { ...snapshot, digest: CanonicalJsonHelpers.digest(snapshot) };
  }
}
