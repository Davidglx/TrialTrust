import type { EvidenceReference, PatientProfile, PatientProvenance } from './api-patient';
import type { ProvidedTrial, TrialSnapshot, TrialRegistry } from './api-trial';
export type RunStage =
  | 'queued'
  | 'intake'
  | 'discovery'
  | 'verification'
  | 'screening'
  | 'report'
  | 'completed'
  | 'failed'
  | 'cancelled';
export type FindingStatus = 'met' | 'not_met' | 'unknown';
export interface Finding {
  criterionId: string;
  status: FindingStatus;
  explanation: string;
  evidence: EvidenceReference[];
  missingInformation: string[];
  method?: 'deterministic_rule' | 'model_proposal';
}
export interface ScreeningResult {
  trialId: string;
  trialDigest: string;
  findings: Finding[];
  reviewStatus: 'criteria_supported' | 'potential_conflict' | 'more_information_needed';
}
export interface RunEvent {
  sequence: number;
  stage: RunStage;
  message: string;
  at: string;
}
export interface RunInput {
  patientId: string;
  maxTrials: number;
  search?: { conditions?: string[]; location?: string; registry?: TrialRegistry };
  trialIds?: string[];
  trials?: ProvidedTrial[];
}
export interface ScreeningPayment {
  scheme: 'exact';
  network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27';
  asset: 'CCD';
  amount: string;
  payer: string;
  payTo: string;
  transaction: string;
}
export interface AgentReport {
  version: '1';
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
  algorithm: 'Ed25519';
  reportDigest: string;
  signature: string;
  publicKey: string;
  keyId: string;
  anchoring: 'not_anchored' | 'queued' | 'pending' | 'failed' | 'anchored';
  anchor?: { network: string; publisher: string; transaction: string };
  payment: ScreeningPayment | null;
}
export interface AgentRun {
  id: string;
  input: RunInput;
  stage: RunStage;
  createdAt: string;
  updatedAt: string;
  events: RunEvent[];
  payment?: ScreeningPayment;
  report: AgentReport | null;
  receipt: SignedReceipt | null;
  error: { code: string; message: string } | null;
}
export type RunSummary = Pick<AgentRun, 'id' | 'stage' | 'createdAt' | 'updatedAt' | 'error'>;
export interface ReportEnvelope {
  report: AgentReport;
  receipt: SignedReceipt;
}
