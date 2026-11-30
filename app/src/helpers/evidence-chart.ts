import type { AgentReport } from '../types/api-run';
import type { EvidenceChartSegment, TrialEvidenceRow } from '../types/evidence-chart';
import { countFindings, formatEvidenceText } from './report-evidence';

export const evidenceSegments: readonly EvidenceChartSegment[] = [
  { status: 'met', label: 'Supported', color: '#8da995' },
  { status: 'unknown', label: 'Needs information', color: '#d2bc77' },
  { status: 'not_met', label: 'Potential conflicts', color: '#c98e82' },
];
export function trialEvidenceRows(report: AgentReport): TrialEvidenceRow[] {
  return report.results.map((result) => ({
    id: result.trialId,
    sourceLabel: /^NCT\d+$/.test(result.trialId)
      ? result.trialId
      : report.trials.find((trial) => trial.id === result.trialId)?.source === 'provided'
        ? 'Provided protocol'
        : 'Study record',
    title: formatEvidenceText(
      report.trials.find((trial) => trial.id === result.trialId)?.title ?? result.trialId,
    ),
    counts: countFindings(result.findings),
  }));
}
export function evidenceAxisMaximum(rows: TrialEvidenceRow[]): number {
  return Math.max(5, Math.ceil(Math.max(0, ...rows.map((row) => row.counts.total)) / 5) * 5);
}
export function evidencePercentage(count: number, total: number): number {
  return total ? Math.round((count / total) * 100) : 0;
}
