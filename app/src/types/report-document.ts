import type { ReportEnvelope } from './api-run';
import type { PatientRecord } from './api-patient';
export interface ReportDocumentProps {
  envelope: ReportEnvelope;
  patient?: PatientRecord | null;
  verified: boolean;
}
