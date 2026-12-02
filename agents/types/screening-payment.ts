import type { TrialSnapshot } from './trial.js';
import type { PaymentRequired } from '@x402/core/types';
import type { CreateRun } from '../modules/runs/dto/create-run.dto.js';

export interface ScreeningPayment {
  scheme: 'exact';
  network: 'ccd:4221332d34e1694168c2a0c0b3fd0f27';
  asset: 'CCD';
  amount: string;
  payer: string;
  payTo: string;
  transaction: string;
}

export type PaymentState =
  | { status: 'quoted' }
  | {
      status: 'pending';
      signedTransaction: string;
      transaction: string;
    }
  | { status: 'browser'; sponsoredTransaction: string }
  | { status: 'settled'; payment: ScreeningPayment }
  | { status: 'rejected'; transaction: string };

export interface ScreeningPaymentJob {
  id: string;
  owner: string;
  buyer: string;
  input: CreateRun;
  registrySnapshots?: TrialSnapshot[];
  expiresAt: number;
  quote: PaymentRequired;
  state: PaymentState;
}
