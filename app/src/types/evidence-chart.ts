import type { FindingStatus } from './api-run';
import type { FindingDistribution } from './report-evidence';

export interface EvidenceChartSegment {
  status: FindingStatus;
  label: string;
  color: string;
}
export interface TrialEvidenceRow {
  id: string;
  sourceLabel: string;
  title: string;
  counts: FindingDistribution;
}
export interface EvidenceTooltipAnchor {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export interface EvidenceTooltipPosition {
  left: number;
  top: number;
}
export interface EvidenceChartPreview {
  anchor: EvidenceTooltipAnchor;
  targetId: string;
  status: FindingStatus;
  count: number;
  total: number;
  trial?: string;
}
