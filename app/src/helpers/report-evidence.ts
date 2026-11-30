import type { AgentReport, Finding } from '../types/api-run';
import type { PatientRecord } from '../types/api-patient';
import type { FindingDistribution, ReportCitation } from '../types/report-evidence';
export function countFindings(findings: Finding[]): FindingDistribution {
  return findings.reduce(
    (counts, finding) => {
      counts[finding.status]++;
      counts.total++;
      return counts;
    },
    { met: 0, unknown: 0, not_met: 0, total: 0 },
  );
}
export function reportCitations(
  report: AgentReport,
  patient?: PatientRecord | null,
): ReportCitation[] {
  const ids = [
    ...new Set(
      report.results.flatMap((result) =>
        result.findings.flatMap((finding) =>
          finding.evidence.map((reference) => reference.sourceId),
        ),
      ),
    ),
  ];
  return ids.map((sourceId, index) => {
    const source =
      patient?.id === report.patientId
        ? (patient.sources.find((item) => item.id === sourceId) ?? null)
        : null;
    return {
      number: index + 1,
      sourceId,
      label: source?.label ?? 'Original source unavailable',
      source,
    };
  });
}
export function formatEvidenceText(text: string, citations: ReportCitation[] = []): string {
  let value = text
    .replace(/\\([<>[\]_*])/g, '$1')
    .replace(/^\s*[*-]\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1');
  for (const citation of [...citations].sort((a, b) => b.sourceId.length - a.sourceId.length)) {
    const escaped = citation.sourceId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    value = value.replace(
      new RegExp(`(?<![\\w:])${escaped}(?![\\w:])`, 'g'),
      `[${citation.number}]`,
    );
  }
  return value;
}
