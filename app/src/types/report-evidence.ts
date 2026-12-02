import type { AgentRun } from './api-run';
import type { TrialRegistry } from './api-trial';
import type { FindingStatus } from './api-run';
import type { EvidenceReference, PatientRecord, PatientSource } from './api-patient';
export interface ReportCitation {
  number: number;
  sourceId: string;
  label: string;
  source: PatientSource | null;
}
export type FindingFilter = 'all' | FindingStatus;
export interface FindingDistribution {
  met: number;
  unknown: number;
  not_met: number;
  total: number;
}

export interface SourceDialogProps {
  source: PatientSource;
  reference: EvidenceReference;
  onClose: () => void;
  citationNumber?: number;
  patient?: PatientRecord | null;
}

export interface EvidenceReportProps {
  run: AgentRun;
  patient: PatientRecord | null;
  onNewCase: () => void;
  onFindTrials?: (registry: TrialRegistry) => void;
  registryPaymentHint?: string;
  onReviewRegistry?: () => void;
  onAnchorReport?: (id: string, signal: AbortSignal) => Promise<void>;
  onReadAnchor?: (id: string, signal: AbortSignal) => Promise<void>;
}
