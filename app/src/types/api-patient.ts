export type PatientProvenance = 'synthetic' | 'real';
export interface PatientSource {
  id: string;
  label: string;
  text: string;
}
export interface PatientRecord {
  id: string;
  externalId?: string;
  provenance: PatientProvenance;
  createdAt: string;
  sources: PatientSource[];
}
export interface PatientInput {
  provenance: PatientProvenance;
  externalId?: string;
  text?: string;
  structured?: Record<string, unknown>;
}
export interface PatientFact {
  label: string;
  value: string;
  evidence: EvidenceReference[];
}
export interface EvidenceReference {
  sourceId: string;
  quote: string;
}
export interface PatientProfile {
  conditions: string[];
  ageYears: number | null;
  facts: PatientFact[];
}
