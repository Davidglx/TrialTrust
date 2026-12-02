import type {
  WalletAuthClient,
  BrowserWallet,
  WalletStage,
  WalletWalkthroughStep,
} from '../types/wallet';
export abstract class WalletHelpers {
  public static createWalletAuthClient(
    transport: typeof fetch = globalThis.fetch.bind(globalThis),
  ): WalletAuthClient {
    const base = (import.meta.env.VITE_AGENT_API_BASE ?? '/api').replace(/\/$/, '');
    async function request<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
      const response = await transport(`${base}/auth/${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(20000)])
          : AbortSignal.timeout(20000),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          typeof data.message === 'string'
            ? data.message
            : 'Wallet sign-in could not be completed. Please try again.',
        );
      }
      if (!response.headers.get('content-type')?.includes('application/json'))
        throw new Error('The sign-in service is unavailable. Please try again.');
      return response.json() as Promise<T>;
    }
    return {
      session: (signal) => request('session', undefined, signal),
      challenge: (account, genesisHash, signal) =>
        request('challenge', { account, genesisHash }, signal),
      verify: (id, signature, signal) => request('verify', { id, signature }, signal),
      logout: async () => {
        await request('logout', {});
      },
    };
  }
  public static async detectBrowserWallet(timeout = 1500): Promise<BrowserWallet> {
    const { detectConcordiumProvider } = await import('@concordium/browser-wallet-api-helpers');
    return detectConcordiumProvider(timeout);
  }
  public static async hasConnectedAccount(
    wallet: BrowserWallet,
    account: string,
  ): Promise<boolean> {
    const selected = await wallet.getMostRecentlySelectedAccount();
    if (selected === account) return true;
    return Boolean(selected && (await wallet.requestAccounts()).includes(account));
  }
  public static async copyWalletAddress(account: string): Promise<void> {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard is unavailable');
    await navigator.clipboard.writeText(account);
  }
  public static walletAccountLabel(account: string): string {
    return `${account.slice(0, 6)}…${account.slice(-4)}`;
  }
  public static readonly walletWalkthroughSteps: readonly WalletWalkthroughStep[] = [
    {
      title: 'Connect wallet',
      description: 'Share your accounts from the extension, then choose one here.',
    },
    {
      title: 'Sign message',
      description: 'Approve the TrialTrust sign-in request in your wallet.',
    },
    { title: 'Open workspace', description: 'Your saved cases are ready to review.' },
  ];
  public static readonly walletStageInstructions: Record<WalletStage, string> = {
    idle: 'Use the Concordium Wallet extension in Chrome.',
    checking: 'Checking whether you are already signed in.',
    connecting: 'Choose your account and approve the connection in the wallet popup.',
    choosing: 'Choose an account before approving the sign-in message.',
    signing: 'Approve the TrialTrust sign-in message in the wallet popup.',
    verifying: 'Checking your signature. Your workspace will open automatically.',
    disconnecting: 'Closing your current session.',
    connected: 'Your workspace is ready.',
  };
}
