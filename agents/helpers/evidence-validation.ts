import type {
  PatientRecord,
  PatientProfile,
  EvidenceReference,
} from '../types/patient.js';
import type { SpecialistResult, ScreeningResult } from '../types/screening.js';
import type { TrialSnapshot } from '../types/trial.js';

export function evidenceExists(
  reference: EvidenceReference,
  patient: PatientRecord,
): boolean {
  return patient.sources.some(
    (source) =>
      source.id === reference.sourceId && source.text.includes(reference.quote),
  );
}
export function validateProfile(
  profile: PatientProfile,
  patient: PatientRecord,
): PatientProfile {
  for (const fact of profile.facts) {
    if (
      !fact.evidence.every((reference) => evidenceExists(reference, patient))
    ) {
      throw new Error('INVALID_PATIENT_CITATION');
    }
  }
  return profile;
}
export function validateFindings(
  output: SpecialistResult,
  patient: PatientRecord,
  trial: TrialSnapshot,
): ScreeningResult {
  const expected = new Set(trial.criteria.map((criterion) => criterion.id));
  const actual = new Set(output.findings.map((finding) => finding.criterionId));
  if (
    actual.size !== output.findings.length ||
    expected.size !== actual.size ||
    [...actual].some((id) => !expected.has(id))
  ) {
    throw new Error('INCOMPLETE_CRITERIA_COVERAGE');
  }
  const findings = trial.criteria.map((criterion) => {
    const finding = output.findings.find(
      (item) => item.criterionId === criterion.id,
    )!;
    const validEvidence = finding.evidence.filter((reference) =>
      evidenceExists(reference, patient),
    );
    if (
      validEvidence.length !== finding.evidence.length ||
      (finding.status !== 'unknown' && !validEvidence.length)
    ) {
      return {
        ...finding,
        status: 'unknown' as const,
        evidence: validEvidence,
        explanation:
          'The finding could not be verified against the supplied patient sources.',
        missingInformation: [
          ...finding.missingInformation,
          'Verifiable patient evidence for this criterion',
        ],
      };
    }
    return finding;
  });
  return {
    trialId: trial.id,
    trialDigest: trial.digest,
    findings,
    reviewStatus: findings.some((finding) => finding.status === 'not_met')
      ? 'potential_conflict'
      : findings.some((finding) => finding.status === 'unknown')
        ? 'more_information_needed'
        : 'criteria_supported',
  };
}
