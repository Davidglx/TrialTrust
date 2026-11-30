export interface EvidenceFlowInput {
  id: 'patient' | 'criteria' | 'citations';
  label: string;
  detail: string;
  available: boolean;
}
export interface EvidenceFlowSummary {
  inputs: EvidenceFlowInput[];
  findings: number;
}
