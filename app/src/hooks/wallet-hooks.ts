import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BrowserWallet, WalletSession, WalletStage, WalletCopyStatus } from '../types/wallet';
import { WalletHelpers } from '../helpers/wallet-helpers';
export function useWalletSession() {
  const api = useMemo(() => WalletHelpers.createWalletAuthClient(), []);
  const [session, setSession] = useState<WalletSession | null>(null);
  const [stage, setStage] = useState<WalletStage>('checking');
  const [error, setError] = useState('');
  const [missingWallet, setMissingWallet] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [genesis, setGenesis] = useState('');
  const [accounts, setAccounts] = useState<string[]>([]);
  const [provider, setProvider] = useState<BrowserWallet | null>(null);
  const attempt = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const signingAccount = useRef<string | null>(null);
  const signingOut = useRef(false);
  const logoutPending = useRef(false);
  const current = useRef(session);
  current.current = session;
  const disconnect = useCallback(
    async (message = '') => {
      if (signingOut.current) return;
      signingOut.current = true;
      logoutPending.current = true;
      signingAccount.current = null;
      current.current = null;
      attempt.current++;
      controller.current?.abort();
      busy.current = true;
      setSession(null);
      setAccounts([]);
      setStage('disconnecting');
      setError(message);
      try {
        await api.logout();
        logoutPending.current = false;
      } catch {
        setError(
          'You are disconnected here, but server sign-out could not be confirmed. Please try again.',
        );
      } finally {
        busy.current = false;
        signingOut.current = false;
        setStage('idle');
      }
    },
    [api],
  );
  const restore = useCallback(async () => {
    if (busy.current) return;
    const version = ++attempt.current;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setStage('checking');
    setAccounts([]);
    setError('');
    try {
      if (logoutPending.current) {
        await api.logout();
        logoutPending.current = false;
      }
      const result = await api.session(request.signal);
      if (request.signal.aborted || version !== attempt.current) return;
      setGenesis(result.genesisHash);
      setEnabled(result.enabled);
      if (result.session) {
        try {
          const wallet = await WalletHelpers.detectBrowserWallet(800);
          const [connected, chain] = await Promise.all([
            WalletHelpers.hasConnectedAccount(wallet, result.session.account),
            wallet.getSelectedChain(),
          ]);
          if (request.signal.aborted || version !== attempt.current) return;
          if (!connected || chain !== result.genesisHash) {
            await disconnect('Your wallet account or network changed. Connect again to continue.');
            return;
          }
          setProvider(wallet);
        } catch {
          if (!request.signal.aborted)
            await disconnect('Your wallet could not be checked. Connect again to continue.');
          return;
        }
      }
      setSession(result.session);
      setStage(result.session ? 'connected' : 'idle');
    } catch {
      if (!request.signal.aborted) {
        setSession(null);
        setStage('idle');
        setError('We couldn’t reach the sign-in service. Check your connection and try again.');
      }
    }
  }, [api, disconnect]);
  useEffect(() => {
    void restore();
    return () => {
      attempt.current++;
      controller.current?.abort();
    };
  }, [restore]);
  useEffect(() => {
    let disposed = false;
    void WalletHelpers.detectBrowserWallet(800)
      .then((wallet) => {
        if (!disposed) setProvider(wallet);
      })
      .catch(() => {});
    return () => {
      disposed = true;
    };
  }, []);
  useEffect(() => {
    if (!provider) return;
    const changed = () => {
      if (current.current || signingAccount.current)
        void disconnect('Your wallet account or network changed. Connect again to continue.');
    };
    const accountChanged = (account: string) => {
      if (signingAccount.current === account) return;
      changed();
    };
    provider.on('accountChanged', accountChanged);
    provider.on('accountDisconnected', changed);
    provider.on('chainChanged', changed);
    return () => {
      provider.removeListener('accountChanged', accountChanged);
      provider.removeListener('accountDisconnected', changed);
      provider.removeListener('chainChanged', changed);
    };
  }, [provider, disconnect]);
  useEffect(() => {
    if (!provider || !session) return;
    let disposed = false;
    const reconcile = async () => {
      try {
        const [connected, chain] = await Promise.all([
          WalletHelpers.hasConnectedAccount(provider, session.account),
          provider.getSelectedChain(),
        ]);
        if (!disposed && (!connected || chain !== genesis))
          void disconnect('Your wallet account or network changed. Connect again to continue.');
      } catch {
        if (!disposed)
          void disconnect('Your wallet could not be checked. Connect again to continue.');
      }
    };
    void reconcile();
    window.addEventListener('focus', reconcile);
    return () => {
      disposed = true;
      window.removeEventListener('focus', reconcile);
    };
  }, [provider, session, genesis, disconnect]);
  useEffect(() => {
    const expired = () => {
      if (!current.current && !signingAccount.current) return;
      void disconnect('Your session ended. Connect your wallet to continue.');
    };
    window.addEventListener('wallet-session-expired', expired);
    const timer = session
      ? setTimeout(expired, Math.max(0, session.expiresAt - Date.now()))
      : undefined;
    return () => {
      window.removeEventListener('wallet-session-expired', expired);
      clearTimeout(timer);
    };
  }, [session, disconnect]);
  async function connect() {
    if (busy.current || stage === 'checking' || !genesis) return;
    busy.current = true;
    const version = ++attempt.current;
    const request = new AbortController();
    controller.current = request;
    setError('');
    setMissingWallet(false);
    setAccounts([]);
    setStage('connecting');
    try {
      let wallet: BrowserWallet;
      try {
        wallet = provider ?? (await WalletHelpers.detectBrowserWallet());
      } catch {
        setMissingWallet(true);
        throw new Error('Concordium Wallet was not found. Install it in Chrome, then try again.');
      }
      if (version !== attempt.current) return;
      setProvider(wallet);
      const connected = await wallet.requestAccounts();
      if (version !== attempt.current) return;
      if (!connected.length)
        throw new Error(
          'No accounts were shared. Connect an account in Concordium Wallet and try again.',
        );
      if ((await wallet.getSelectedChain()) !== genesis)
        throw new Error('Switch Concordium Wallet to Testnet, then connect again.');
      if (version !== attempt.current) return;
      setAccounts([...new Set(connected)]);
      setStage('choosing');
    } catch (failure) {
      if (version === attempt.current) {
        setStage('idle');
        setError(
          failure instanceof Error &&
            /Testnet|not found|No accounts were shared/.test(failure.message)
            ? failure.message
            : 'Wallet connection was not completed. Try connecting again.',
        );
      }
    } finally {
      if (version === attempt.current) busy.current = false;
    }
  }
  async function signIn(account: string) {
    if (busy.current || stage !== 'choosing' || !provider || !accounts.includes(account)) return;
    busy.current = true;
    const version = ++attempt.current;
    const request = new AbortController();
    controller.current = request;
    signingAccount.current = account;
    setError('');
    setStage('signing');
    try {
      const chain = await provider.getSelectedChain();
      if (chain !== genesis)
        throw new Error('Switch Concordium Wallet to Testnet, then connect again.');
      if (version !== attempt.current) return;
      const challenge = await api.challenge(account, chain, request.signal);
      if (version !== attempt.current) return;
      const signature = await provider.signMessage(account, challenge.message);
      if (version !== attempt.current) return;
      const [connected, verifiedChain] = await Promise.all([
        WalletHelpers.hasConnectedAccount(provider, account),
        provider.getSelectedChain(),
      ]);
      if (version !== attempt.current) return;
      if (!connected || verifiedChain !== genesis)
        throw new Error('Your wallet changed during sign-in. Connect again.');

      setStage('verifying');
      const result = await api.verify(challenge.id, signature, request.signal);
      if (version !== attempt.current) return;
      if (result.account !== account) {
        await disconnect('The verified account changed. Connect again to continue.');
        return;
      }
      current.current = result;
      signingAccount.current = null;
      setSession(result);
      setStage('connected');
    } catch (failure) {
      if (version === attempt.current) {
        setSession(null);
        setStage('choosing');
        setError(
          failure instanceof Error &&
            /Testnet|not found|cancelled|changed|expired|temporarily|unavailable|verification|signature/i.test(
              failure.message,
            )
            ? failure.message
            : 'Sign-in was not completed. Choose an account and approve the sign-in message to continue.',
        );
      }
    } finally {
      if (version === attempt.current) {
        busy.current = false;
        signingAccount.current = null;
      }
    }
  }
  return {
    session,
    stage,
    error,
    missingWallet,
    enabled,
    accounts,
    connect,
    signIn,
    disconnect,
    retry: restore,
  };
}

export function useWalletAddressCopy(account: string) {
  const [status, setStatus] = useState<WalletCopyStatus>('idle');
  const attempt = useRef(0);
  useEffect(() => {
    setStatus('idle');
    return () => {
      attempt.current++;
    };
  }, [account]);
  useEffect(() => {
    if (status !== 'copied') return;
    const timer = window.setTimeout(() => setStatus('idle'), 1600);
    return () => window.clearTimeout(timer);
  }, [status]);
  const copy = useCallback(async () => {
    const current = ++attempt.current;
    setStatus('copying');
    try {
      await WalletHelpers.copyWalletAddress(account);
      if (attempt.current === current) setStatus('copied');
    } catch {
      if (attempt.current === current) setStatus('error');
    }
  }, [account]);
  return { status, copy };
}
