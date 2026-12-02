import type { ReactNode } from 'react';
import type { WalletApi } from '@concordium/browser-wallet-api-helpers';
import type { AccountTransactionSignature } from '@concordium/web-sdk';
export type BrowserWallet = Pick<
  WalletApi,
  | 'requestAccounts'
  | 'getSelectedChain'
  | 'getMostRecentlySelectedAccount'
  | 'signMessage'
  | 'on'
  | 'removeListener'
> &
  Partial<Pick<WalletApi, 'sendSponsoredTransaction'>>;
export interface WalletSession {
  account: string;
  network: 'testnet';
  expiresAt: number;
}
export interface WalletSessionResponse {
  enabled: boolean;
  genesisHash: string;
  session: WalletSession | null;
}
export interface WalletChallenge {
  id: string;
  message: string;
  expiresAt: number;
}
export interface WalletAuthClient {
  session(signal?: AbortSignal): Promise<WalletSessionResponse>;
  challenge(account: string, genesisHash: string, signal?: AbortSignal): Promise<WalletChallenge>;
  verify(
    id: string,
    signature: AccountTransactionSignature,
    signal?: AbortSignal,
  ): Promise<WalletSession>;
  logout(): Promise<void>;
}
export type WalletStage =
  | 'checking'
  | 'idle'
  | 'connecting'
  | 'choosing'
  | 'signing'
  | 'verifying'
  | 'disconnecting'
  | 'connected';

export interface WalletWalkthroughStep {
  title: string;
  description: string;
}

export type WalletCopyStatus = 'idle' | 'copying' | 'copied' | 'error';
export interface WalletControlProps {
  session: WalletSession;
  onDisconnect: () => void;
}

export interface WalletAccessProps {
  children: (session: WalletSession | null, onDisconnect: () => void) => ReactNode;
  onReady?: () => void;
}
