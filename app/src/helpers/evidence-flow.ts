import type { AgentReport } from '../types/api-run';
import type { PatientRecord } from '../types/api-patient';
import type { EvidenceFlowSummary } from '../types/evidence-flow';

export function evidenceFlowSummary(
  report: AgentReport,
  patient: PatientRecord | null,
): EvidenceFlowSummary {
  const sources = patient?.id === report.patientId ? patient.sources.length : null;
  const criteria = report.trials.reduce((total, trial) => total + trial.criteria.length, 0);
  const findings = report.results.flatMap((result) => result.findings);
  const citedSources = new Set(
    findings.flatMap((finding) => finding.evidence.map((reference) => reference.sourceId)),
  ).size;
  return {
    inputs: [
      {
        id: 'patient',
        label: 'Patient record',
        detail:
          sources === null
            ? 'Original not loaded'
            : `${sources} source ${sources === 1 ? 'passage' : 'passages'}`,
        available: sources !== null && sources > 0,
      },
      {
        id: 'criteria',
        label: 'Trial criteria',
        detail: `${criteria} ${criteria === 1 ? 'criterion' : 'criteria'} · ${report.trials.length} ${report.trials.length === 1 ? 'trial' : 'trials'}`,
        available: criteria > 0,
      },
      {
        id: 'citations',
        label: 'Source citations',
        detail: `${citedSources} cited ${citedSources === 1 ? 'source' : 'sources'}`,
        available: citedSources > 0,
      },
    ],
    findings: findings.length,
  };
}
