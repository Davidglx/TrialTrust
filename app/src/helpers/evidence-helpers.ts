import type { AgentReport } from '../types/api-run';
import type {
  EvidenceChartSegment,
  TrialEvidenceRow,
  EvidenceTooltipAnchor,
  EvidenceTooltipPosition,
} from '../types/evidence-chart';
import { ReportHelpers } from './report-helpers';
import type { PatientRecord } from '../types/api-patient';
import type { EvidenceFlowSummary } from '../types/evidence-flow';
import type { Point3, SculptureProjection } from '../types/geometry';
export abstract class EvidenceHelpers {
  public static readonly evidenceSegments: readonly EvidenceChartSegment[] = [
    { status: 'met', label: 'Supported', color: '#8da995' },
    { status: 'unknown', label: 'Needs information', color: '#d2bc77' },
    { status: 'not_met', label: 'Potential conflicts', color: '#c98e82' },
  ];
  public static trialEvidenceRows(report: AgentReport): TrialEvidenceRow[] {
    return report.results.map((result) => ({
      id: result.trialId,
      sourceLabel: /^NCT\d+$/.test(result.trialId)
        ? result.trialId
        : report.trials.find((trial) => trial.id === result.trialId)?.source === 'provided'
          ? 'Provided protocol'
          : 'Study record',
      title: ReportHelpers.formatEvidenceText(
        report.trials.find((trial) => trial.id === result.trialId)?.title ?? result.trialId,
      ),
      counts: ReportHelpers.countFindings(result.findings),
    }));
  }
  public static evidenceAxisMaximum(rows: TrialEvidenceRow[]): number {
    return Math.max(5, Math.ceil(Math.max(0, ...rows.map((row) => row.counts.total)) / 5) * 5);
  }
  public static evidencePercentage(count: number, total: number): number {
    return total ? Math.round((count / total) * 100) : 0;
  }
  public static evidenceFlowSummary(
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
  public static getKnotPoint(t: number, v: number): Point3 {
    const ring = 2 + Math.cos(t * 3);
    const radius = 0.17;
    return {
      x: (ring + radius * Math.cos(v)) * Math.cos(t * 2),
      y: (ring + radius * Math.cos(v)) * Math.sin(t * 2),
      z: Math.sin(t * 3) + radius * Math.sin(v),
    };
  }
  public static projectSculpturePoint(
    point: Point3,
    { width, height, rotation, angleX, angleY }: SculptureProjection,
  ): Point3 {
    const x = point.x * Math.cos(rotation) - point.y * Math.sin(rotation);
    const y = point.x * Math.sin(rotation) + point.y * Math.cos(rotation);
    const vertical = y * Math.cos(angleX) - point.z * Math.sin(angleX);
    const depth = y * Math.sin(angleX) + point.z * Math.cos(angleX);
    const horizontal = x * Math.cos(angleY) + depth * Math.sin(angleY);
    const scale = (width * 0.145 * 8) / (8 - depth);
    return { x: width / 2 + horizontal * scale, y: height / 2 + vertical * scale, z: depth };
  }
  public static evidenceTooltipPosition(
    anchor: EvidenceTooltipAnchor,
    width: number,
    height: number,
    viewportWidth: number,
    viewportHeight: number,
  ): EvidenceTooltipPosition {
    const margin = 12;
    const gap = 10;
    const left = Math.max(
      margin,
      Math.min((anchor.left + anchor.right - width) / 2, viewportWidth - width - margin),
    );
    const preferredTop = anchor.top - height - gap;
    const top = preferredTop >= margin ? preferredTop : anchor.bottom + gap;
    return { left, top: Math.max(margin, Math.min(top, viewportHeight - height - margin)) };
  }
}
