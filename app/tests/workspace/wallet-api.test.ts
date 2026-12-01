import { expect, it, vi } from 'vitest';
import { WalletHelpers } from '../../src/helpers/wallet-helpers';
import { detectConcordiumProvider } from '@concordium/browser-wallet-api-helpers';
import { AgentHelpers } from '../../src/helpers/agent-helpers';
vi.mock('@concordium/browser-wallet-api-helpers', () => ({
  detectConcordiumProvider: vi.fn(async () => ({ connected: true })),
}));
it('sends cookie credentials and the server challenge proof without storing a token in javascript', async () => {
  const transport = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
    Response.json({ enabled: true }),
  );
  const client = WalletHelpers.createWalletAuthClient(transport);
  const controller = new AbortController();
  await client.session(controller.signal);
  await client.challenge('account', 'genesis');
  await client.verify('challenge', { 0: { 0: 'signed' } }, controller.signal);
  await client.logout();
  expect(transport.mock.calls.map(([url]) => url)).toEqual([
    '/api/auth/session',
    '/api/auth/challenge',
    '/api/auth/verify',
    '/api/auth/logout',
  ]);
  for (const [, init] of transport.mock.calls as unknown as [string, RequestInit][]) {
    expect(init.credentials).toBe('include');
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  }
  expect((transport.mock.calls as unknown as [string, RequestInit][])[2][1].body).toBe(
    JSON.stringify({ id: 'challenge', signature: { 0: { 0: 'signed' } } }),
  );
});
it('uses the default fetch transport and surfaces server errors or generic non-json failures', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ session: null })),
  );
  await WalletHelpers.createWalletAuthClient().session();
  expect(fetch).toHaveBeenCalled();
  await expect(
    WalletHelpers.createWalletAuthClient(
      vi.fn(async () => Response.json({ message: 'Sign-in expired' }, { status: 401 })),
    ).session(),
  ).rejects.toThrow('Sign-in expired');
  await expect(
    WalletHelpers.createWalletAuthClient(
      vi.fn(async () => new Response('proxy down', { status: 502 })),
    ).session(),
  ).rejects.toThrow('could not be completed');
  await expect(
    WalletHelpers.createWalletAuthClient(
      vi.fn(
        async () =>
          new Response('<html>fallback</html>', { headers: { 'Content-Type': 'text/html' } }),
      ),
    ).session(),
  ).rejects.toThrow('unavailable');
  await expect(
    WalletHelpers.createWalletAuthClient(
      vi.fn(async () => Response.json({}, { status: 403 })),
    ).session(),
  ).rejects.toThrow('could not be completed');
});
it('loads the browser wallet helper only when needed and passes the detection timeout', async () => {
  expect(await WalletHelpers.detectBrowserWallet()).toEqual({ connected: true });
  expect(detectConcordiumProvider).toHaveBeenCalledWith(1500);
  await WalletHelpers.detectBrowserWallet(800);
  expect(detectConcordiumProvider).toHaveBeenCalledWith(800);
  expect(WalletHelpers.walletAccountLabel('12345678901234567890')).toBe('123456…7890');
});
it('notifies the wallet gate when an API or live stream session expires', async () => {
  const listener = vi.fn();
  window.addEventListener('wallet-session-expired', listener);
  const client = AgentHelpers.createAgentClient({
    fetch: vi.fn(async () => new Response('', { status: 401 })),
  });
  await expect(client.runs.list()).rejects.toThrow();
  await expect(
    client.runs.events('id', 0, vi.fn(), new AbortController().signal),
  ).rejects.toThrow();
  expect(listener).toHaveBeenCalledTimes(2);
  window.removeEventListener('wallet-session-expired', listener);
});
