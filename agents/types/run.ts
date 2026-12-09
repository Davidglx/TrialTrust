import type { ScreeningPayment } from './screening-payment.js';
import type { PatientProfile, PatientRecord } from './patient.js';
import type { ModelUsage, ScreeningResult } from './screening.js';
import type { TrialSnapshot } from './trial.js';
import type { CreateRun } from '../modules/runs/dto/create-run.dto.js';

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
export interface RunEvent {
  sequence: number;
  stage: RunStage;
  message: string;
  at: string;
}
export interface SignedReceipt {
  algorithm: 'Ed25519';
  reportDigest: string;
  signature: string;
  publicKey: string;
  keyId: string;
  anchoring: 'not_anchored' | 'queued' | 'pending' | 'failed' | 'anchored';
  anchor?: ReportAnchorProof;
  payment: ScreeningPayment | null;
}
export interface ReportAnchorProof {
  network: string;
  publisher: string;
  transaction: string;
}

export interface ReportAnchorAttempt extends ReportAnchorProof {
  digest: string;
  expiresAt: number;
  signedTransaction: string;
}

export interface ScreeningReport {
  version: '1';
  runId: string;
  patientId: string;
  provenance: PatientRecord['provenance'];
  createdAt: string;
  model: string;
  promptDigests?: { intake: string; screening: string };
  usage: ModelUsage;
  profile: PatientProfile;
  trials: TrialSnapshot[];
  results: ScreeningResult[];
  requiresHumanReview: true;
  payment?: ScreeningPayment;
}
export interface AgentRun {
  id: string;
  input: CreateRun;
  registrySnapshots?: TrialSnapshot[];
  stage: RunStage;
  createdAt: string;
  updatedAt: string;
  events: RunEvent[];
  report: ScreeningReport | null;
  receipt: SignedReceipt | null;
  payment?: ScreeningPayment;
  error: { code: string; message: string } | null;
}
export const terminalStages = new Set<RunStage>([
  'completed',
  'failed',
  'cancelled',
]);
