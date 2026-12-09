import type { AgentClient } from '../types/agent-api';
import type { RunExportFormat, RunExportProgress } from '../types/workspace';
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
  public static readonly findingMethods = {
    deterministic_rule: 'Rule check',
    model_proposal: 'Model proposal',
  };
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
  public static reportAnchorUrl(
    receipt: ReportEnvelope['receipt'],
    verified: boolean,
  ): string | null {
    const anchor = receipt.anchor;
    if (
      !verified ||
      receipt.anchoring !== 'anchored' ||
      anchor?.network !== 'ccd:4221332d34e1694168c2a0c0b3fd0f27' ||
      !/^[a-f0-9]{64}$/.test(anchor.transaction)
    )
      return null;
    return `https://ccdexplorer.io/testnet/transaction/${anchor.transaction}`;
  }

  public static async verifyReportSignature({ report, receipt }: ReportEnvelope): Promise<boolean> {
    try {
      if (
        receipt.algorithm !== 'Ed25519' ||
        ReportHelpers.canonicalReportJson(receipt.payment ?? null) !==
          ReportHelpers.canonicalReportJson(report.payment ?? null) ||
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
    this.saveDownload(
      await this.renderAgentReport(envelope, patient),
      `TrialTrust-Screening-Report-${envelope.report.runId.slice(0, 8)}.pdf`,
    );
  }

  public static async createRunArchive(
    client: AgentClient,
    ids: string[],
    format: RunExportFormat,
    signal: AbortSignal,
    onProgress: (progress: RunExportProgress) => void,
  ): Promise<Blob> {
    const unique = [...new Set(ids)];
    if (!unique.length || unique.length > 20)
      throw new Error('Select between 1 and 20 completed runs.');
    const { zipSync, strToU8 } = await import('fflate');
    const files: Record<string, Uint8Array> = {};
    const rows = ['Run ID,Created UTC,Studies,Supported,Needs information,Potential conflicts'];
    for (let index = 0; index < unique.length; index++) {
      signal.throwIfAborted();
      const run = await client.runs.get(unique[index], signal);
      if (run.id !== unique[index] || run.stage !== 'completed' || !run.report || !run.receipt)
        throw new Error(
          `Run ${unique[index].slice(0, 8)} has no completed report. Refresh the history and try again.`,
        );
      const patient = await client.patients.get(run.input.patientId, signal);
      if (patient.id !== run.report.patientId)
        throw new Error('The patient sources do not match the selected report.');
      const envelope = { report: run.report, receipt: run.receipt };
      const folder = `run-${index + 1}-${run.id.replace(/[^a-zA-Z0-9-]/g, '')}`;
      if (format !== 'json')
        files[`${folder}/report.pdf`] = new Uint8Array(
          await (await this.renderAgentReport(envelope, patient)).arrayBuffer(),
        );
      signal.throwIfAborted();
      if (format !== 'pdf') {
        files[`${folder}/report.json`] = strToU8(JSON.stringify(envelope, null, 2));
        files[`${folder}/patient-sources.json`] = strToU8(JSON.stringify(patient, null, 2));
        files[`${folder}/activity.json`] = strToU8(JSON.stringify(run.events, null, 2));
      }
      const counts = this.countFindings(run.report.results.flatMap((result) => result.findings));
      rows.push(
        [
          run.id,
          run.report.createdAt,
          run.report.trials.length,
          counts.met,
          counts.unknown,
          counts.not_met,
        ]
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(','),
      );
      onProgress({ completed: index + 1, total: unique.length });
    }
    signal.throwIfAborted();
    files['summary.csv'] = strToU8(rows.join('\r\n'));
    files['README.txt'] = strToU8(
      'TrialTrust screening reports. Counts describe evidence, not eligibility. Final decisions remain with the study team. Source JSON includes patient records when selected.',
    );
    return new Blob([new Uint8Array(zipSync(files, { level: 0 })).buffer], {
      type: 'application/zip',
    });
  }
  public static saveDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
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
