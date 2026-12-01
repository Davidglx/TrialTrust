import type { Request } from 'express';
export interface WalletSession {
  account: string;
  owner: string;
  network: 'testnet';
  expiresAt: number;
}
export interface WalletRequest extends Request {
  walletSession?: WalletSession;
}
export interface WalletChallenge {
  id: string;
  account: string;
  origin: string;
  message: string;
  expiresAt: number;
}
