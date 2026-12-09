import type { PatientRecord } from '../types/patient.js';
import type { Finding } from '../types/screening.js';
import {
  screeningFactSchema,
  type ScreeningRule,
} from '../types/screening-rule.js';
import type { TrialCriterion, TrialSnapshot } from '../types/trial.js';

function structuredFacts(patient: PatientRecord) {
  // Intake stores structured input as JSON.stringify, preserving item bytes for citations.
  const source = patient.sources.find(({ id }) => id === 'structured:1');
  if (!source) return [];
  try {
    const record = JSON.parse(source.text);
    if (!Array.isArray(record?.trialTrustFacts)) return [];
    return (record.trialTrustFacts as unknown[]).map((value) => ({
      id:
        value && typeof value === 'object' && 'id' in value
          ? value.id
          : undefined,
      fact: screeningFactSchema.safeParse(value),
      evidence: { sourceId: source.id, quote: JSON.stringify(value) },
    }));
  } catch {
    return [];
  }
}

function matches(value: number | string, rule: ScreeningRule): boolean {
  switch (rule.operator) {
    case 'lt':
      return value < rule.threshold;
    case 'lte':
      return value <= rule.threshold;
    case 'eq':
      return value === rule.threshold;
    case 'gte':
      return value >= rule.threshold;
    case 'gt':
      return value > rule.threshold;
  }
}

function evaluate(
  rule: ScreeningRule,
  criterion: TrialCriterion,
  facts: ReturnType<typeof structuredFacts>,
): Finding {
  const base = {
    criterionId: criterion.id,
    method: 'deterministic_rule' as const,
  };
  const candidates = facts.filter(({ id }) => id === rule.factId);
  const candidate = candidates[0];
  const fact = candidate?.fact.data;
  const compatible =
    candidates.length === 1 &&
    fact?.kind === rule.kind &&
    (rule.kind !== 'lab_quantity' ||
      (fact.kind === 'lab_quantity' && fact.unit === rule.unit));
  if (!compatible || !fact) {
    return {
      ...base,
      status: 'unknown',
      explanation:
        'The rule needs one valid structured fact of the specified type and unit.',
      evidence: [],
      missingInformation: [
        `Verify structured fact "${rule.factId}" against the source record.`,
      ],
    };
  }
  const match = matches(fact.value, rule);
  const meetsCriterion = criterion.kind === 'exclusion' ? !match : match;
  const unit = rule.kind === 'lab_quantity' ? ` ${rule.unit}` : '';
  const comparison = `${fact.value}${unit} ${rule.operator} ${rule.threshold}${unit}`;
  return {
    ...base,
    status: meetsCriterion ? 'met' : 'not_met',
    explanation: `Rule comparison (${comparison}) evaluated to ${match}.`,
    evidence: [candidate.evidence],
    missingInformation: [],
  };
}

export function evaluateScreeningRules(
  patient: PatientRecord,
  trial: TrialSnapshot,
): Finding[] {
  if (!trial.rules?.length) return [];
  const facts = structuredFacts(patient);
  const criteria = new Map(
    trial.criteria.map((criterion) => [criterion.id, criterion]),
  );
  return trial.rules.map((rule) => {
    const criterion = criteria.get(rule.criterionId);
    if (criterion?.text !== rule.criterionText)
      throw new Error('SCREENING_RULE_CRITERION_MISMATCH');
    return evaluate(rule, criterion, facts);
  });
}
