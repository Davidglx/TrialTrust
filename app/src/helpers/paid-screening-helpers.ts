import type { RunInput, ScreeningPayment } from '../types/api-run';
import { WalletHelpers } from './wallet-helpers';

interface PaymentOffer {
  network: ScreeningPayment['network'];
  asset: 'CCD';
  amount: string;
  payTo: string;
  extra: { feePayer: string; expiresAt: number };
}

export interface PaidScreeningAvailability {
  available: boolean;
  reason?: 'disabled' | 'testnet_required' | 'service_wallet';
}

export interface PaidScreeningJob {
  id: string;
  status: 'quoted' | 'browser' | 'pending' | 'settled' | 'rejected';
  expiresAt: number;
  quote?: { accepts: PaymentOffer[] };
  transaction?: string;
  sponsoredTransaction?: string;
  runId?: string;
  studies?: { id: string; title: string }[];
}

const testnetGenesis = '4221332d34e1694168c2a0c0b3fd0f273809612cb13d000d5c2e00e85f50f796';
const base = (import.meta.env.VITE_AGENT_API_BASE ?? '/api').replace(/\/$/, '');
export const paymentHashPattern = /^[a-f0-9]{64}$/;

async function request<T>(path: string, body?: unknown, acceptQuote = false): Promise<T> {
  const response = await fetch(`${base}/screening-payments/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => null);
  if (!data || (!response.ok && !(acceptQuote && response.status === 402 && data.quote))) {
    throw new Error(data?.message || 'The screening payment service is unavailable.');
  }
  return data as T;
}

export const paidScreeningApi = {
  available: () => request<PaidScreeningAvailability>('browser'),
  quote: ({ patientId, trialIds, trials }: RunInput) =>
    request<PaidScreeningJob>(
      crypto.randomUUID(),
      { patientId, ...(trialIds ? { trialIds } : { trial: trials?.[0] }) },
      true,
    ),
  read: (id: string) => request<PaidScreeningJob>(id),
  refresh: (id: string) => request<PaidScreeningJob>(`${id}/refresh`, {}),
  prepare: (id: string) => request<PaidScreeningJob>(`${id}/browser`, {}),
  confirm: (id: string, transaction: string) =>
    request<PaidScreeningJob>(`${id}/browser/confirm`, { transaction }),
};

export async function approvePaidScreening(
  account: string,
  job: PaidScreeningJob,
  confirmedOffer: PaymentOffer,
  signal: AbortSignal,
): Promise<string> {
  const sdk = await import('@concordium/web-sdk');
  const wallet = await WalletHelpers.detectBrowserWallet();
  if (!wallet.sendSponsoredTransaction)
    throw new Error('Update the Concordium Wallet extension to approve sponsored payments.');
  const [chain, connected] = await Promise.all([
    wallet.getSelectedChain(),
    WalletHelpers.hasConnectedAccount(wallet, account),
  ]);
  if (chain !== testnetGenesis || !connected)
    throw new Error('Connect the signed-in Testnet account in Concordium Wallet.');

  const transaction = sdk.Transaction.signableFromJSON(
    JSON.parse(job.sponsoredTransaction ?? 'null'),
  );
  if (
    confirmedOffer.network !== 'ccd:4221332d34e1694168c2a0c0b3fd0f27' ||
    confirmedOffer.asset !== 'CCD' ||
    transaction.version !== 1 ||
    !transaction.header.sponsor ||
    transaction.payload.type !== sdk.AccountTransactionType.TransferWithMemo ||
    transaction.payload.memo.data.toString('hex') !==
      sdk.Cbor.toHexString(sdk.Cbor.encode(job.id)) ||
    sdk.AccountAddress.toBase58(transaction.header.sender) !== account ||
    sdk.AccountAddress.toBase58(transaction.header.sponsor.account) !==
      confirmedOffer.extra.feePayer ||
    sdk.AccountAddress.toBase58(transaction.payload.toAddress) !== confirmedOffer.payTo ||
    sdk.CcdAmount.toMicroCcd(transaction.payload.amount).toString() !== confirmedOffer.amount ||
    sdk.TransactionExpiry.toDate(transaction.header.expiry).getTime() !== job.expiresAt ||
    job.expiresAt <= Date.now()
  ) {
    throw new Error('The wallet transfer does not match the reviewed Testnet quote.');
  }
  signal.throwIfAborted();
  const hash = (await wallet.sendSponsoredTransaction(account, transaction)).toLowerCase();
  if (!paymentHashPattern.test(hash))
    throw new Error('The wallet did not return a transaction hash.');
  return hash;
}
