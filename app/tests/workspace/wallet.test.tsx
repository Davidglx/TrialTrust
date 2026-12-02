import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { WalletHelpers } from '../../src/helpers/wallet-helpers';
import { WalletAccess } from '../../src/features/wallet/WalletAccess/WalletAccess';
import { WalletControl } from '../../src/features/wallet/WalletControl/WalletControl';
import { useWalletSession } from '../../src/hooks/wallet-hooks';
import type {
  BrowserWallet,
  WalletAuthClient,
  WalletSessionResponse,
} from '../../src/types/wallet';
vi.mock('../../src/helpers/wallet-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/wallet-helpers')>();
  return {
    ...actual,
    WalletHelpers: Object.assign(actual.WalletHelpers, {
      createWalletAuthClient: vi.fn(),
      detectBrowserWallet: vi.fn(),
    }),
  };
});
const account = 'synthetic-concordium-account-for-wallet-test';
const genesis = 'a'.repeat(64);
const session = () => ({ account, network: 'testnet' as const, expiresAt: Date.now() + 60000 });
let api: WalletAuthClient;
let provider: BrowserWallet;
let emit: (name: string, value?: string) => void;
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (value: Error) => void;
  const promise = new Promise<T>((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
beforeEach(() => {
  vi.mocked(WalletHelpers.createWalletAuthClient).mockReset();
  vi.mocked(WalletHelpers.detectBrowserWallet).mockReset();
  api = {
    session: vi.fn(async () => ({ enabled: true, genesisHash: genesis, session: null })),
    challenge: vi.fn(async () => ({
      id: 'b'.repeat(64),
      message: 'Sign in without a transaction',
      expiresAt: Date.now() + 90000,
    })),
    verify: vi.fn(async () => session()),
    logout: vi.fn(async () => {}),
  };
  const handlers = new Map<string, Set<(value?: string) => void>>();
  provider = {
    requestAccounts: vi.fn(async () => [account]),
    getSelectedChain: vi.fn(async () => genesis),
    getMostRecentlySelectedAccount: vi.fn(async () => account),
    signMessage: vi.fn(async () => ({ 0: { 0: 'c'.repeat(128) } })),
    on: vi.fn((name, listener) => {
      if (!handlers.has(name)) handlers.set(name, new Set());
      handlers.get(name)!.add(listener);
    }),
    removeListener: vi.fn((name, listener) => {
      handlers.get(name)?.delete(listener);
    }),
  } as unknown as BrowserWallet;
  emit = (name, value) => handlers.get(name)?.forEach((fn) => fn(value));
  vi.mocked(WalletHelpers.createWalletAuthClient).mockReturnValue(api);
  vi.mocked(WalletHelpers.detectBrowserWallet).mockResolvedValue(provider);
});
function gate() {
  return render(
    <WalletAccess>
      {(value, disconnect) => (
        <>
          <p>Private workspace: {value?.account}</p>
          <button onClick={disconnect}>Leave workspace</button>
        </>
      )}
    </WalletAccess>,
  );
}
async function ready() {
  const hook = renderHook(useWalletSession);
  await waitFor(() => expect(hook.result.current.stage).toBe('idle'));
  return hook;
}
it('shows only the logo loader during session validation and never flashes the sign-in panel for a valid session', async () => {
  const pending = deferred<WalletSessionResponse>();
  vi.mocked(api.session).mockReturnValue(pending.promise);
  const ready = vi.fn();
  render(<WalletAccess onReady={ready}>{() => <h1>Restored workspace</h1>}</WalletAccess>);
  expect(screen.getByRole('status', { name: 'Opening TrialTrust' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Sign in to TrialTrust' })).toBeNull();
  expect(screen.queryByRole('heading', { name: 'Restored workspace' })).toBeNull();
  expect(ready).not.toHaveBeenCalled();
  await act(async () =>
    pending.resolve({ enabled: true, genesisHash: genesis, session: session() }),
  );
  expect(await screen.findByRole('heading', { name: 'Restored workspace' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Sign in to TrialTrust' })).toBeNull();
  expect(ready).toHaveBeenCalled();
});
it('gates private content until the wallet signs the server challenge and the backend verifies it', async () => {
  window.history.replaceState(null, '', '/workspace?run=existing');
  gate();
  await screen.findByRole('button', { name: 'Connect wallet' });
  expect(screen.queryByText('Back to website')).toBeNull();
  expect(screen.queryByText(/testnet/i)).toBeNull();
  expect(screen.queryByText('SCREENING WORKSPACE')).toBeNull();
  expect(screen.queryByText(/No transaction or network fee/)).toBeNull();
  expect(screen.queryByText(/Sign a message to verify ownership/)).toBeNull();
  expect(screen.getByRole('link', { name: 'TrialTrust home' }).getAttribute('href')).toBe('/');
  expect(screen.queryByText(/Private workspace/)).toBeNull();
  expect(provider.requestAccounts).not.toHaveBeenCalled();
  const signed = deferred<{
    0: {
      0: string;
    };
  }>();
  vi.mocked(provider.signMessage).mockReturnValue(signed.promise);
  fireEvent.click(screen.getByRole('button', { name: 'Connect wallet' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Sign in with this account' }));
  await screen.findByRole('button', { name: 'Confirm the sign-in message…' });
  expect(screen.getByRole('status').textContent).toBe(
    'Approve the TrialTrust sign-in message in the wallet popup.',
  );
  expect(api.verify).not.toHaveBeenCalled();
  const verified = deferred<ReturnType<typeof session>>();
  vi.mocked(api.verify).mockReturnValue(verified.promise);
  await act(async () => signed.resolve({ 0: { 0: 'c'.repeat(128) } }));
  await screen.findByRole('button', { name: 'Verifying your wallet…' });
  expect(screen.getByRole('status').textContent).toContain(
    'Your workspace will open automatically.',
  );
  await act(async () => verified.resolve(session()));
  expect(await screen.findByText(/Private workspace/)).toBeTruthy();
  expect(provider.signMessage).toHaveBeenCalledWith(account, 'Sign in without a transaction');
  expect(api.verify).toHaveBeenCalledWith(
    'b'.repeat(64),
    { 0: { 0: 'c'.repeat(128) } },
    expect.any(AbortSignal),
  );
  expect(window.location.search).toBe('?run=existing');
  fireEvent.click(screen.getByRole('button', { name: 'Leave workspace' }));
  await screen.findByRole('button', { name: 'Connect wallet' });
  expect(api.logout).toHaveBeenCalledOnce();
});
it('waits for a customer account to be shared and signs only with the account chosen in TrialTrust', async () => {
  const customer = 'customer-concordium-account-for-wallet-test';
  vi.mocked(provider.requestAccounts).mockResolvedValueOnce([account]);
  vi.mocked(provider.requestAccounts).mockResolvedValue([account, customer]);
  vi.mocked(api.verify).mockResolvedValue({ ...session(), account: customer });
  gate();
  fireEvent.click(await screen.findByRole('button', { name: 'Connect wallet' }));
  await screen.findByRole('combobox', { name: 'Concordium account' });
  expect(provider.signMessage).not.toHaveBeenCalled();
  expect(api.challenge).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Refresh accounts' }));
  const chooser = await screen.findByRole('combobox', { name: 'Concordium account' });
  fireEvent.keyDown(chooser, { key: 'ArrowDown' });
  fireEvent.click(await screen.findByRole('option', { name: 'custom…test' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sign in with this account' }));
  await screen.findByText('Private workspace: ' + customer);
  expect(api.challenge).toHaveBeenCalledWith(customer, genesis, expect.any(AbortSignal));
  expect(provider.signMessage).toHaveBeenCalledExactlyOnceWith(
    customer,
    'Sign in without a transaction',
  );
});
it('signs out if the server returns a different account than the one that signed', async () => {
  vi.mocked(api.verify).mockResolvedValue({ ...session(), account: 'unexpected-wallet' });
  const hook = await ready();
  await act(async () => hook.result.current.connect());
  await act(async () => hook.result.current.signIn(account));
  expect(api.logout).toHaveBeenCalledOnce();
  expect(hook.result.current.session).toBeNull();
  expect(hook.result.current.error).toMatch(/verified account changed/);
});
it('keeps the accounts available after the signature request is rejected', async () => {
  vi.mocked(provider.signMessage).mockRejectedValueOnce(new Error('User rejected'));
  const hook = await ready();
  await act(async () => hook.result.current.connect());
  await act(async () => hook.result.current.signIn(account));
  expect(hook.result.current.stage).toBe('choosing');
  expect(hook.result.current.accounts).toEqual([account]);
  expect(hook.result.current.error).toMatch(/Sign-in was not completed/);
  expect(api.verify).not.toHaveBeenCalled();
});
it('restores an existing session without prompting and disconnects on account changes', async () => {
  vi.mocked(api.session).mockResolvedValue({
    enabled: true,
    genesisHash: genesis,
    session: session(),
  });
  const hook = renderHook(useWalletSession, { wrapper: StrictMode });
  await waitFor(() => expect(hook.result.current.stage).toBe('connected'));
  expect(provider.requestAccounts).not.toHaveBeenCalled();
  act(() => emit('accountChanged'));
  await waitFor(() => expect(hook.result.current.stage).toBe('idle'));
  expect(hook.result.current.session).toBeNull();
  expect(api.logout).toHaveBeenCalledOnce();
  hook.unmount();
  expect(provider.removeListener).toHaveBeenCalled();
});
it('shows install guidance when the browser wallet is missing', async () => {
  vi.mocked(WalletHelpers.detectBrowserWallet).mockRejectedValue(new Error('missing'));
  gate();
  fireEvent.click(await screen.findByRole('button', { name: 'Connect wallet' }));
  expect(await screen.findByRole('link', { name: /Get Concordium Wallet/ })).toBeTruthy();
  expect(api.challenge).not.toHaveBeenCalled();
});
it.each(['cancelled', 'rejected', 'wrong-network'])(
  'keeps the workspace closed for %s connections',
  async (mode) => {
    if (mode === 'cancelled') vi.mocked(provider.requestAccounts).mockResolvedValue([]);
    if (mode === 'rejected')
      vi.mocked(provider.requestAccounts).mockRejectedValue(new Error('provider internal secret'));
    if (mode === 'wrong-network') vi.mocked(provider.getSelectedChain).mockResolvedValue('mainnet');
    const hook = await ready();
    await act(async () => {
      await hook.result.current.connect();
    });
    expect(hook.result.current.session).toBeNull();
    expect(hook.result.current.error).toBeTruthy();
    expect(hook.result.current.error).not.toContain('provider internal secret');
    expect(api.challenge).not.toHaveBeenCalled();
  },
);
it('ignores the first account selection event while connecting, prevents double prompts and handles network changes while signing', async () => {
  vi.mocked(provider.requestAccounts).mockImplementation(async () => {
    emit('accountChanged');
    return [account];
  });
  const proof = deferred<{
    0: {
      0: string;
    };
  }>();
  vi.mocked(provider.signMessage).mockReturnValue(proof.promise);
  const hook = await ready();
  let connecting!: Promise<void>;
  act(() => {
    connecting = hook.result.current.connect();
    void hook.result.current.connect();
  });
  await waitFor(() => expect(hook.result.current.stage).toBe('choosing'));
  act(() => {
    connecting = hook.result.current.signIn(account);
    void hook.result.current.signIn(account);
  });
  await waitFor(() => expect(hook.result.current.stage).toBe('signing'));
  expect(provider.requestAccounts).toHaveBeenCalledOnce();
  act(() => emit('accountChanged', account));
  expect(api.logout).not.toHaveBeenCalled();
  act(() => {
    emit('chainChanged');
    emit('accountDisconnected');
  });
  await waitFor(() => expect(hook.result.current.stage).toBe('idle'));
  await act(async () => {
    proof.resolve({ 0: { 0: 'c'.repeat(128) } });
    await connecting;
  });
  expect(api.verify).not.toHaveBeenCalled();
  expect(api.logout).toHaveBeenCalledOnce();
});
it('rejects account or network changes detected after signing even if the wallet emitted no event', async () => {
  const hook = await ready();
  await act(async () => hook.result.current.connect());
  vi.mocked(provider.getMostRecentlySelectedAccount).mockResolvedValue('different');
  vi.mocked(provider.requestAccounts).mockResolvedValue(['different']);
  await act(async () => hook.result.current.signIn(account));
  expect(hook.result.current.error).toMatch(/changed/);
  expect(api.verify).not.toHaveBeenCalled();
  vi.mocked(provider.getMostRecentlySelectedAccount).mockResolvedValue(account);
  vi.mocked(provider.getSelectedChain)
    .mockResolvedValueOnce(genesis)
    .mockResolvedValueOnce('other');
  await act(async () => hook.result.current.signIn(account));
  expect(api.verify).not.toHaveBeenCalled();
});
it('invalidates restored sessions for an account unshared while the page was closed', async () => {
  vi.mocked(api.session).mockResolvedValue({
    enabled: true,
    genesisHash: genesis,
    session: session(),
  });
  vi.mocked(provider.getMostRecentlySelectedAccount).mockResolvedValue('different');
  vi.mocked(provider.requestAccounts).mockResolvedValue(['different']);
  const hook = renderHook(useWalletSession);
  await waitFor(() => expect(api.logout).toHaveBeenCalled());
  expect(hook.result.current.session).toBeNull();
});
it('rechecks the account on focus and closes access if the wallet cannot be read', async () => {
  vi.mocked(api.session).mockResolvedValue({
    enabled: true,
    genesisHash: genesis,
    session: session(),
  });
  const hook = renderHook(useWalletSession);
  await waitFor(() => expect(provider.getSelectedChain).toHaveBeenCalled());
  vi.mocked(provider.getSelectedChain).mockRejectedValue(new Error('locked'));
  act(() => window.dispatchEvent(new Event('focus')));
  await waitFor(() => expect(hook.result.current.error).toMatch(/could not be checked/));
});
it('fails closed on backend outage and can retry without leaving the run URL', async () => {
  vi.mocked(api.session).mockRejectedValueOnce(new Error('offline'));
  gate();
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Connect wallet' }));
  expect(provider.requestAccounts).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Check connection' }));
  await waitFor(() => expect(api.session).toHaveBeenCalledTimes(2));
  fireEvent.click(await screen.findByRole('button', { name: 'Connect wallet' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Sign in with this account' }));
  await screen.findByText(/Private workspace/);
});
it('does not resurrect a session after disconnect during verification, and reports a failed server logout', async () => {
  const waiting = deferred<ReturnType<typeof session>>();
  vi.mocked(api.verify).mockReturnValue(waiting.promise);
  const hook = await ready();
  await act(async () => hook.result.current.connect());
  let connecting!: Promise<void>;
  act(() => {
    connecting = hook.result.current.signIn(account);
  });
  await waitFor(() => expect(hook.result.current.stage).toBe('verifying'));
  vi.mocked(api.logout).mockRejectedValue(new Error('offline'));
  await act(async () => {
    await hook.result.current.disconnect();
  });
  await act(async () => {
    waiting.resolve(session());
    await connecting;
  });
  expect(hook.result.current.session).toBeNull();
  expect(hook.result.current.error).toMatch(/could not be confirmed/);
});
it('discards stale startup responses and wallet lookups after unmount', async () => {
  const waiting = deferred<WalletSessionResponse>();
  vi.mocked(api.session).mockReturnValue(waiting.promise);
  const detection = deferred<BrowserWallet>();
  vi.mocked(WalletHelpers.detectBrowserWallet).mockReturnValue(detection.promise);
  const hook = renderHook(useWalletSession);
  await act(async () => {
    await hook.result.current.connect();
  });
  expect(provider.requestAccounts).not.toHaveBeenCalled();
  hook.unmount();
  waiting.resolve({ enabled: true, genesisHash: genesis, session: session() });
  detection.resolve(provider);
  await act(async () => {});
  expect(provider.on).not.toHaveBeenCalled();
});
it('clears expired and unauthorized sessions and respects explicitly disabled local authentication', async () => {
  vi.mocked(api.session).mockResolvedValue({
    enabled: true,
    genesisHash: genesis,
    session: { ...session(), expiresAt: Date.now() - 1 },
  });
  const hook = renderHook(useWalletSession);
  await waitFor(() => expect(api.logout).toHaveBeenCalled());
  hook.unmount();
  vi.mocked(api.session).mockResolvedValue({
    enabled: true,
    genesisHash: genesis,
    session: session(),
  });
  const next = renderHook(useWalletSession);
  await waitFor(() => expect(next.result.current.stage).toBe('connected'));
  act(() => window.dispatchEvent(new Event('wallet-session-expired')));
  await waitFor(() => expect(next.result.current.session).toBeNull());
  next.unmount();
  vi.mocked(api.session).mockResolvedValue({ enabled: false, genesisHash: genesis, session: null });
  gate();
  expect(await screen.findByText(/Private workspace/)).toBeTruthy();
});
it('keeps late wallet connection or challenge responses from opening the workspace', async () => {
  const accountRequest = deferred<string[]>();
  vi.mocked(provider.requestAccounts).mockReturnValue(accountRequest.promise);
  const hook = await ready();
  let connecting!: Promise<void>;
  act(() => {
    connecting = hook.result.current.connect();
  });
  await act(async () => {
    await hook.result.current.disconnect();
    accountRequest.resolve([account]);
    await connecting;
  });
  expect(api.challenge).not.toHaveBeenCalled();
  vi.mocked(provider.requestAccounts).mockResolvedValue([account]);
  const challenge = deferred<{
    id: string;
    message: string;
    expiresAt: number;
  }>();
  vi.mocked(api.challenge).mockReturnValue(challenge.promise);
  await act(async () => hook.result.current.connect());
  act(() => {
    connecting = hook.result.current.signIn(account);
  });
  await waitFor(() => expect(api.challenge).toHaveBeenCalled());
  await act(async () => {
    await hook.result.current.disconnect();
    challenge.resolve({ id: 'b', message: 'test', expiresAt: 0 });
    await connecting;
  });
  expect(provider.signMessage).not.toHaveBeenCalled();
});
it('does not let connection rechecks compete with a wallet prompt', async () => {
  const waiting = deferred<string[]>();
  vi.mocked(provider.requestAccounts).mockReturnValue(waiting.promise);
  const hook = await ready();
  let connecting!: Promise<void>;
  act(() => {
    connecting = hook.result.current.connect();
  });
  await act(async () => {
    await hook.result.current.retry();
  });
  expect(api.session).toHaveBeenCalledOnce();
  await act(async () => {
    waiting.resolve([]);
    await connecting;
  });
});
it('shows a compact account identity and disconnect control in the workspace', () => {
  const disconnect = vi.fn();
  render(<WalletControl session={session()} onDisconnect={disconnect} />);
  expect(screen.getByTitle(account).textContent).toBe('synthe…test');
  fireEvent.click(screen.getByRole('button', { name: 'Disconnect wallet' }));
  expect(disconnect).toHaveBeenCalledOnce();
});
it('checks a restored wallet before rendering any private content', async () => {
  vi.mocked(api.session).mockResolvedValue({
    enabled: true,
    genesisHash: genesis,
    session: session(),
  });
  const selected = deferred<string | undefined>();
  vi.mocked(provider.getMostRecentlySelectedAccount).mockReturnValue(selected.promise);
  gate();
  await waitFor(() => expect(provider.getMostRecentlySelectedAccount).toHaveBeenCalled());
  expect(screen.queryByText(/Private workspace/)).toBeNull();
  vi.mocked(provider.requestAccounts).mockResolvedValue(['different-wallet']);
  await act(async () => selected.resolve('different-wallet'));
  await screen.findByRole('button', { name: 'Connect wallet' });
  expect(screen.queryByText(/Private workspace/)).toBeNull();
});
it('retries an unconfirmed sign-out before restoring a session', async () => {
  vi.mocked(api.logout).mockRejectedValueOnce(new Error('offline'));
  const hook = await ready();
  await act(async () => {
    await hook.result.current.disconnect();
  });
  await act(async () => {
    await hook.result.current.retry();
  });
  expect(api.logout).toHaveBeenCalledTimes(2);
  expect(hook.result.current.session).toBeNull();
});
it('closes restored access when the wallet cannot be detected', async () => {
  vi.mocked(api.session).mockResolvedValue({
    enabled: true,
    genesisHash: genesis,
    session: session(),
  });
  vi.mocked(WalletHelpers.detectBrowserWallet).mockRejectedValue(new Error('missing'));
  const hook = renderHook(useWalletSession);
  await waitFor(() => expect(hook.result.current.error).toMatch(/could not be checked/));
  expect(hook.result.current.session).toBeNull();
});

afterEach(() => vi.useRealTimers());
it('copies the complete wallet account, confirms success briefly, and keeps disconnect separate', async () => {
  vi.useFakeTimers();
  const writeText = vi.fn(async () => {});
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const disconnect = vi.fn();
  render(<WalletControl session={session()} onDisconnect={disconnect} />);
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Copy wallet address' }));
  });
  expect(writeText).toHaveBeenCalledWith(account);
  expect(screen.getByRole('button', { name: 'Copy wallet address' }).textContent).toBe('Copied');
  expect(screen.getByRole('status').textContent).toBe('Wallet address copied.');
  expect(disconnect).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1600));
  expect(screen.getByRole('button', { name: 'Copy wallet address' }).textContent).toBe(
    'synthe…test',
  );
});
it('reports a denied clipboard write without falsely confirming a copy and allows retry', async () => {
  const writeText = vi
    .fn()
    .mockRejectedValueOnce(new Error('denied'))
    .mockResolvedValueOnce(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<WalletControl session={session()} onDisconnect={vi.fn()} />);
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Copy wallet address' }));
  });
  expect(screen.queryByText('Copied')).toBeNull();
  expect(screen.getByRole('status').textContent).toContain('Couldn’t copy');
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Copy wallet address' }));
  });
  expect(screen.getByRole('status').textContent).toBe('Wallet address copied.');
});
it('ignores a late clipboard result when the account changes or the control unmounts', async () => {
  const first = deferred<void>(),
    second = deferred<void>();
  const writeText = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const view = render(<WalletControl session={session()} onDisconnect={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Copy wallet address' }));
  view.rerender(
    <WalletControl session={{ ...session(), account: 'another-account' }} onDisconnect={vi.fn()} />,
  );
  await act(async () => {
    first.resolve();
  });
  expect(screen.getByRole('status').textContent).toBe('');
  fireEvent.click(screen.getByRole('button', { name: 'Copy wallet address' }));
  expect(writeText).toHaveBeenLastCalledWith('another-account');
  view.unmount();
  await act(async () => {
    second.reject(new Error('denied after unmount'));
  });
});
it('handles browsers without clipboard support', async () => {
  vi.stubGlobal('navigator', {});
  render(<WalletControl session={session()} onDisconnect={vi.fn()} />);
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Copy wallet address' }));
  });
  expect(screen.getByRole('status').textContent).toContain('Couldn’t copy');
});
