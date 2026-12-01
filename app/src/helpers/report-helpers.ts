import regular from '@fontsource/geist/files/geist-latin-400-normal.woff?url';
import semibold from '@fontsource/geist/files/geist-latin-600-normal.woff?url';
import math from '@fontsource/noto-sans-math/files/noto-sans-math-latin-400-normal.woff?url';
import type { ReportEnvelope, AgentReport, Finding } from '../types/api-run';
import type { PatientRecord } from '../types/api-patient';
import type { FindingDistribution, ReportCitation } from '../types/report-evidence';
import type { CaseId, SampleCase } from '../types/workflow';
import type { ScreeningReport } from '../types/screening-report';
export abstract class ReportHelpers {
  private static fontsRegistered = false;
  public static readonly mathFonts = [
    { src: math, fontWeight: 400 as const },
    { src: math, fontWeight: 600 as const },
  ];
  public static readonly reportFonts = [
    { src: regular, fontWeight: 400 as const },
    { src: semibold, fontWeight: 600 as const },
  ];
  public static canonicalReportJson(value: unknown): string {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value))
      return '[' + value.map(ReportHelpers.canonicalReportJson).join(',') + ']';
    const object = value as Record<string, unknown>;
    return (
      '{' +
      Object.keys(object)
        .filter((key) => object[key] !== undefined)
        .sort()
        .map((key) => JSON.stringify(key) + ':' + ReportHelpers.canonicalReportJson(object[key]))
        .join(',') +
      '}'
    );
  }
  public static async hashReport(value: unknown): Promise<string> {
    const result = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(ReportHelpers.canonicalReportJson(value)),
    );
    return [...new Uint8Array(result)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  private static decodeBase64(value: string): Uint8Array<ArrayBuffer> {
    return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
  }
  public static async verifyReportSignature({ report, receipt }: ReportEnvelope): Promise<boolean> {
    try {
      if (
        receipt.algorithm !== 'Ed25519' ||
        receipt.reportDigest !== (await ReportHelpers.hashReport(report)) ||
        receipt.keyId !== (await ReportHelpers.hashReport(receipt.publicKey))
      )
        return false;
      const pem = receipt.publicKey.replace(/-----[A-Z ]+-----/g, '').replace(/\s/g, '');
      const key = await crypto.subtle.importKey(
        'spki',
        ReportHelpers.decodeBase64(pem),
        { name: 'Ed25519' },
        false,
        ['verify'],
      );
      return await crypto.subtle.verify(
        'Ed25519',
        key,
        ReportHelpers.decodeBase64(receipt.signature),
        new TextEncoder().encode(receipt.reportDigest),
      );
    } catch {
      return false;
    }
  }
  public static countFindings(findings: Finding[]): FindingDistribution {
    return findings.reduce(
      (counts, finding) => {
        counts[finding.status]++;
        counts.total++;
        return counts;
      },
      { met: 0, unknown: 0, not_met: 0, total: 0 },
    );
  }
  public static reportCitations(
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
  public static formatEvidenceText(text: string, citations: ReportCitation[] = []): string {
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
  public static createScreeningReport(sample: SampleCase): ScreeningReport {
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
  public static downloadScreeningReport(caseId: CaseId, sample: SampleCase) {
    const blob = new Blob([JSON.stringify(ReportHelpers.createScreeningReport(sample), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trialtrust-example-${caseId}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  public static async renderAgentReport(
    envelope: ReportEnvelope,
    patient?: PatientRecord | null,
  ): Promise<Blob> {
    const [{ pdf, Font }, { ScreeningReportPdf }] = await Promise.all([
      import('@react-pdf/renderer'),
      import('../features/workspace/ScreeningReportPdf/ScreeningReportPdf'),
    ]);
    this.registerFonts(Font);
    const verified = await this.verifyReportSignature(envelope);
    return pdf(ScreeningReportPdf({ envelope, patient, verified })).toBlob();
  }
  public static async downloadAgentReport(
    envelope: ReportEnvelope,
    patient?: PatientRecord | null,
  ): Promise<void> {
    const url = URL.createObjectURL(await this.renderAgentReport(envelope, patient));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `TrialTrust-Screening-Report-${envelope.report.runId.slice(0, 8)}.pdf`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  private static registerFonts(fonts: (typeof import('@react-pdf/renderer'))['Font']): void {
    if (this.fontsRegistered) return;
    fonts.register({ family: 'ReportGeist', fonts: this.reportFonts });
    fonts.register({ family: 'ReportMath', fonts: this.mathFonts });
    this.fontsRegistered = true;
  }
}
