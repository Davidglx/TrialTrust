import type { ProvidedTrial, RunStage, ScreeningPayment } from "./types.js";

export const TESTNET_GENESIS_HASH =
  "4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796";
export const TESTNET_PAYMENT_NETWORK = "ccd:4221332d34e1694168c2a0c0b3fd0f27";

export type WalletSignature = Record<string, Record<string, string>>;

export interface WalletChallenge {
  id: string;
  message: string;
  expiresAt: number;
}

export interface WalletSession {
  account: string;
  network: "testnet";
  expiresAt: number;
}

export interface PaidScreeningAvailability {
  available: boolean;
  reason?: "disabled" | "testnet_required" | "service_wallet";
}

export type PaidScreeningInput = { patientId: string } & (
  | { trialIds: string[]; trial?: never }
  | { trial: ProvidedTrial; trialIds?: never }
);

export interface PaymentOffer {
  scheme: "exact";
  network: typeof TESTNET_PAYMENT_NETWORK;
  asset: "CCD";
  /** Amount in microCCD. */
  amount: string;
  payTo: string;
  maxTimeoutSeconds: number;
  extra: {
    feePayer: string;
    expiresAt: number;
    memo: string;
  };
}

export interface PaymentQuote {
  x402Version: 2;
  resource: { url: string; description: string; mimeType: string };
  accepts: PaymentOffer[];
}

export interface PaidScreeningJob {
  id: string;
  status: "quoted" | "browser" | "pending" | "settled" | "rejected";
  expiresAt: number;
  quote?: PaymentQuote;
  studies?: { id: string; title: string }[];
  /** Serialized sponsored transaction for the calling wallet to review. */
  sponsoredTransaction?: string;
  transaction?: string;
  payment?: ScreeningPayment;
  runId?: string;
  runStage?: RunStage;
}

export interface SyntheticPatient {
  id: string;
  provenance: "synthetic";
  createdAt: string;
  sources: { id: string; label: string; text: string }[];
}
