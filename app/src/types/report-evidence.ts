import type { FindingStatus } from './api-run';
import type { PatientSource } from './api-patient';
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
