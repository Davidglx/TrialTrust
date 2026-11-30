import type { ReportEnvelope } from '../types/api-run';
import type { PatientRecord } from '../types/api-patient';
export async function downloadAgentReport(
  envelope: ReportEnvelope,
  patient?: PatientRecord | null,
): Promise<void> {
  const { renderAgentReport } = await import('./render-agent-report');
  const url = URL.createObjectURL(await renderAgentReport(envelope, patient));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `TrialTrust-Screening-Report-${envelope.report.runId.slice(0, 8)}.pdf`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
