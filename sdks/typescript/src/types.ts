export type TrialRegistry = "clinicaltrials.gov" | "isrctn";
export type PatientProvenance = "synthetic" | "real";

export interface TrialSearch {
  condition: string;
  registry?: TrialRegistry;
  location?: string;
  pageSize?: number;
  pageToken?: string;
}

export interface TrialCriterion {
  id: string;
  kind: "inclusion" | "exclusion" | "unspecified";
  text: string;
}

export type ScreeningRule = {
  criterionId: string;
  criterionText: string;
  factId: string;
  operator: "lt" | "lte" | "eq" | "gte" | "gt";
} & (
  | { kind: "age_years"; threshold: number }
  | { kind: "calendar_date"; threshold: string }
  | { kind: "lab_quantity"; threshold: number; unit: string }
);

export interface TrialSnapshot {
  id: string;
  title: string;
  conditions: string[];
  status: string;
  eligibilityText: string;
  criteria: TrialCriterion[];
  rules?: ScreeningRule[];
  source: TrialRegistry | "provided";
  sourceUrl: string | null;
  retrievedAt: string;
  lastUpdated: string | null;
  digest: string;
}

export interface TrialRetrieval {
  mode: "bm25" | "semantic" | "hybrid" | "learned";
  corpusDigest: string;
  modelRevisions: Record<string, string>;
  scope: "supplied_candidates";
}

export interface TrialSearchResult {
  trials: TrialSnapshot[];
  nextPageToken: string | null;
  retrieval?: TrialRetrieval;
}

export interface ProvidedTrial {
  id: string;
  title: string;
  conditions: string[];
  eligibilityText: string;
  rules?: ScreeningRule[];
}

export type RunStage =
  | "queued"
  | "intake"
  | "discovery"
  | "verification"
  | "screening"
  | "report"
  | "completed"
  | "failed"
  | "cancelled";

export interface RunInput {
  patientId: string;
  maxTrials: number;
  search?: {
    conditions?: string[];
    location?: string;
    registry?: TrialRegistry;
  };
  trialIds?: string[];
  trials?: ProvidedTrial[];
}

export interface RunEvent {
  sequence: number;
  stage: RunStage;
  message: string;
  at: string;
}

export interface RunSummary {
  id: string;
  stage: RunStage;
  createdAt: string;
  updatedAt: string;
  error: { code: string; message: string } | null;
}

export interface AgentRun extends RunSummary {
  input: RunInput;
  registrySnapshots?: TrialSnapshot[];
  events: RunEvent[];
  payment?: ScreeningPayment;
  report: AgentReport | null;
  receipt: SignedReceipt | null;
}

export interface ScreeningPayment {
  scheme: "exact";
  network: string;
  asset: "CCD";
  amount: string;
  payer: string;
  payTo: string;
  transaction: string;
}

export interface EvidenceReference {
  sourceId: string;
  quote: string;
}

export interface PatientFact {
  label: string;
  value: string;
  evidence: EvidenceReference[];
}

export interface PatientProfile {
  conditions: string[];
  ageYears: number | null;
  facts: PatientFact[];
}

export interface Finding {
  criterionId: string;
  status: "met" | "not_met" | "unknown";
  explanation: string;
  evidence: EvidenceReference[];
  missingInformation: string[];
  method?: "deterministic_rule" | "model_proposal";
}

export interface ScreeningResult {
  trialId: string;
  trialDigest: string;
  findings: Finding[];
  reviewStatus:
    "criteria_supported" | "potential_conflict" | "more_information_needed";
}

export interface AgentReport {
  version: "1";
  runId: string;
  patientId: string;
  provenance: PatientProvenance;
  createdAt: string;
  model: string;
  promptDigests?: { intake: string; screening: string };
  usage: { inputTokens: number; outputTokens: number; calls: number };
  profile: PatientProfile;
  trials: TrialSnapshot[];
  results: ScreeningResult[];
  requiresHumanReview: true;
  payment?: ScreeningPayment;
}

export interface SignedReceipt {
  algorithm: "Ed25519";
  reportDigest: string;
  signature: string;
  publicKey: string;
  keyId: string;
  anchoring: "not_anchored" | "queued" | "pending" | "failed" | "anchored";
  anchor?: { network: string; publisher: string; transaction: string };
  payment: ScreeningPayment | null;
}

export interface ReportEnvelope {
  report: AgentReport;
  receipt: SignedReceipt;
}
