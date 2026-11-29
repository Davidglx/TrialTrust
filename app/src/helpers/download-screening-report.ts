import type { CaseId, SampleCase } from '../types/workflow';
import type { ScreeningReport } from '../types/screening-report';

export function createScreeningReport(sample: SampleCase): ScreeningReport {
  return {
    kind: 'illustrative-screening-example',
    synthetic: true,
    case: '014',
    trial: 'fictional teaching example',
    outcome: sample.outcome,
    evidence: sample.observation,
    payment: { mode: 'illustrative', amount: '1 test CCD', transaction: null },
    cryptographicSignature: null,
    note: 'This browser preview illustrates the planned workflow.',
  };
}

export function downloadScreeningReport(caseId: CaseId, sample: SampleCase) {
  const blob = new Blob([JSON.stringify(createScreeningReport(sample), null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `trialtrust-example-${caseId}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
