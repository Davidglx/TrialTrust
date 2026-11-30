import { pdf, Font } from '@react-pdf/renderer';
import type { ReportEnvelope } from '../types/api-run';
import type { PatientRecord } from '../types/api-patient';
import { ScreeningReportPdf } from '../features/workspace/ScreeningReportPdf/ScreeningReportPdf';
import { reportFonts, mathFonts } from './report-fonts';
import { verifyReportSignature } from './report-integrity';
Font.register({ family: 'ReportGeist', fonts: reportFonts });
Font.register({ family: 'ReportMath', fonts: mathFonts });
export async function renderAgentReport(
  envelope: ReportEnvelope,
  patient?: PatientRecord | null,
): Promise<Blob> {
  const verified = await verifyReportSignature(envelope);
  return pdf(ScreeningReportPdf({ envelope, patient, verified })).toBlob();
}
