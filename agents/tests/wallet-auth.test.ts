import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import type { Request } from 'express';
import {
  AccountAddress,
  BlockHash,
  ConcordiumGRPCClient,
} from '@concordium/web-sdk';
import type {
  AccountInfo,
  AccountTransactionSignature,
  ConsensusStatus,
} from '@concordium/web-sdk';
import { Test } from '@nestjs/testing';
import { decodePaymentRequiredHeader } from '@x402/core/http';
import type { AddressInfo } from 'node:net';
import { AppModule } from '../app.module.js';
import { configureApplication } from '../config/application.js';
import { ENVIRONMENT } from '../config/environment.js';
import { TESTNET_GENESIS_HASH } from '../config/wallet-network.js';
import {
  WalletAuthService,
  walletSessionLifetime,
} from '../modules/wallet-auth/wallet-auth.service.js';
import { WalletVerifierService } from '../modules/wallet-auth/wallet-verifier.service.js';
import { StorageService } from '../modules/storage/storage.service.js';
import { IdentityService } from '../modules/identity/identity.service.js';
import { CoordinatorService } from '../modules/runs/coordinator.service.js';
import { environment, patient, run, report, pdfBuffer } from './fixtures.js';

const address = AccountAddress.fromBuffer(new Uint8Array(32).fill(1).buffer);
const account = AccountAddress.toBase58(address);
const other = AccountAddress.toBase58(
  AccountAddress.fromBuffer(new Uint8Array(32).fill(2).buffer),
);
const origin = 'http://localhost:4180';
const signature: AccountTransactionSignature = { 0: { 0: 'ab'.repeat(64) } };
const req = (cookie = '', from = origin) =>
  ({ headers: { cookie, origin: from } }) as Request;
function setup(t: { after: (fn: () => void) => void }) {
  const env = environment();
  t.after(env.cleanup);
  const verifier = {
    verify: mock.fn(
      async (
        _account: string,
        _message: string,
        _signature: AccountTransactionSignature,
      ) => true,
    ),
  };
  return {
    env,
    verifier,
    auth: new WalletAuthService(
      env.value,
      verifier as unknown as WalletVerifierService,
    ),
  };
}

test('verifies actual Ed25519 signatures against finalized on-chain keys and the expected network', async (t) => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const verifyKey = publicKey
    .export({ format: 'der', type: 'spki' })
    .subarray(-32)
    .toString('hex');
  const info = {
    accountAddress: address,
    accountThreshold: 1,
    accountCredentials: {
      0: {
        value: {
          contents: {
            credentialPublicKeys: {
              threshold: 1,
              keys: { 0: { schemeId: 'Ed25519', verifyKey } },
            },
          },
        },
      },
    },
  } as unknown as AccountInfo;
  const consensus = {
    genesisBlock: BlockHash.fromHexString(TESTNET_GENESIS_HASH),
    lastFinalizedBlock: BlockHash.fromHexString('a'.repeat(64)),
  } as ConsensusStatus;
  const status = t.mock.method(
    ConcordiumGRPCClient.prototype,
    'getConsensusStatus',
    async () => consensus,
  );
  const lookup = t.mock.method(
    ConcordiumGRPCClient.prototype,
    'getAccountInfo',
    async () => info,
  );
  const verifier = new WalletVerifierService();
  t.after(() => verifier.onModuleDestroy());
  const message = 'synthetic sign-in message';
  const digest = createHash('sha256')
    .update(
      Buffer.concat([
        Buffer.from(AccountAddress.toBuffer(address)),
        Buffer.alloc(8),
        Buffer.from(message),
      ]),
    )
    .digest();
  const signed = { 0: { 0: sign(null, digest, privateKey).toString('hex') } };
  assert.equal(await verifier.verify(account, message, signed), true);
  assert.deepEqual(lookup.mock.calls[0].arguments, [
    address,
    consensus.lastFinalizedBlock,
  ]);
  lookup.mock.mockImplementationOnce(async () => {
    throw Object.assign(new Error('Block missing on this node'), {
      code: 'NOT_FOUND',
    });
  });
  const nextBlock = BlockHash.fromHexString('c'.repeat(64));
  const nextLookup = status.mock.callCount();
  status.mock.mockImplementationOnce(
    async () => ({ ...consensus, lastFinalizedBlock: nextBlock }),
    nextLookup + 1,
  );
  assert.equal(await verifier.verify(account, message, signed), true);
  assert.deepEqual(lookup.mock.calls.at(-1)?.arguments, [address, nextBlock]);
  assert.equal(await verifier.verify(account, 'tampered', signed), false);
  assert.equal(
    await verifier.verify(account, message, { 9: signed[0] }),
    false,
  );
  status.mock.mockImplementation(async () => ({
    ...consensus,
    genesisBlock: BlockHash.fromHexString('b'.repeat(64)),
  }));
  assert.equal(await verifier.verify(account, message, signed), false);
  status.mock.mockImplementation(async () => {
    throw new Error('node unavailable');
  });
  await assert.rejects(
    verifier.verify(account, message, signed),
    /node unavailable/,
  );
});

test('binds a single-use challenge to the browser, origin, account and expiry', async (t) => {
  const { auth, verifier } = setup(t);
  assert.throws(
    () => auth.origin(req('', 'https://untrusted.example')),
    /origin/,
  );
  assert.throws(() => auth.origin({ headers: {} } as Request), /origin/);
  assert.equal(auth.origin(req()), origin);
  assert.throws(
    () => auth.challenge(account, 'a'.repeat(64), origin),
    /Testnet/,
  );
  assert.throws(
    () => auth.challenge('not-an-account', TESTNET_GENESIS_HASH, origin),
    /Invalid/,
  );
  const pending = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  assert.match(pending.message, /authorizes no transactions or payments/);
  assert.match(pending.message, new RegExp(pending.id));
  await assert.rejects(
    auth.verify(pending.id, undefined, origin, signature),
    /expired/,
  );
  await assert.rejects(
    auth.verify(pending.id, pending.id, 'https://other.example', signature),
    /expired/,
  );
  const { session, token } = await auth.verify(
    pending.id,
    pending.id,
    origin,
    signature,
  );
  assert.equal(session.account, account);
  assert.equal(verifier.verify.mock.calls[0].arguments[1], pending.message);
  assert.equal(
    auth.session(req(`irrelevant=1; tt_wallet_session=${token}`))?.owner,
    session.owner,
  );
  assert.equal(auth.session(req()), null);
  assert.equal(auth.session(req('tt_wallet_session=forged')), null);
  await assert.rejects(
    auth.verify(pending.id, pending.id, origin, signature),
    /expired/,
  );
  auth.logout(req(`tt_wallet_session=${token}`));
  assert.equal(auth.session(req(`tt_wallet_session=${token}`)), null);
  auth.logout(req());
});

test('rejects invalid proofs, unavailable verification and expiry, and cancels pending sign-in on logout', async (t) => {
  const { auth, verifier } = setup(t);
  let pending = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  verifier.verify.mock.mockImplementationOnce(async () => false);
  await assert.rejects(
    auth.verify(pending.id, pending.id, origin, signature),
    /signature/,
  );
  pending = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  verifier.verify.mock.mockImplementationOnce(async () => {
    throw new Error('private node error');
  });
  await assert.rejects(
    auth.verify(pending.id, pending.id, origin, signature),
    /temporarily unavailable/,
  );
  const now = Date.now();
  pending = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  const clock = t.mock.method(Date, 'now', () => now + 100000);
  await assert.rejects(
    auth.verify(pending.id, pending.id, origin, signature),
    /expired/,
  );
  const next = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  const signed = await auth.verify(next.id, next.id, origin, signature);
  clock.mock.mockImplementation(() => now + 100000 + walletSessionLifetime + 1);
  assert.equal(auth.session(req(`tt_wallet_session=${signed.token}`)), null);
  clock.mock.restore();
  const cancelled = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  auth.logout(req(`tt_wallet_challenge=${cancelled.id}`));
  await assert.rejects(
    auth.verify(cancelled.id, cancelled.id, origin, signature),
    /expired/,
  );
  const active = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  let finish!: (value: boolean) => void;
  verifier.verify.mock.mockImplementationOnce(
    () =>
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
  );
  const waiting = auth.verify(active.id, active.id, origin, signature);
  auth.logout(req(`tt_wallet_challenge=${active.id}`));
  finish(true);
  await assert.rejects(waiting, /expired/);
  const delayed = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  verifier.verify.mock.mockImplementationOnce(async () => {
    delayed.expiresAt = Date.now() - 1;
    return true;
  });
  await assert.rejects(
    auth.verify(delayed.id, delayed.id, origin, signature),
    /expired/,
  );
});

test('bounds outstanding challenges and sessions, pruning expired entries', async (t) => {
  const { auth } = setup(t);
  const now = Date.now();
  for (let i = 0; i < 500; i++)
    auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  assert.throws(
    () => auth.challenge(account, TESTNET_GENESIS_HASH, origin),
    /Too many/,
  );
  const clock = t.mock.method(Date, 'now', () => now + 100000);
  for (let i = 0; i < 2000; i++) {
    const c = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
    await auth.verify(c.id, c.id, origin, signature);
  }
  let c = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  await assert.rejects(auth.verify(c.id, c.id, origin, signature), /busy/);
  clock.mock.mockImplementation(() => now + 100000 + walletSessionLifetime + 1);
  c = auth.challenge(account, TESTNET_GENESIS_HASH, origin);
  assert.ok(await auth.verify(c.id, c.id, origin, signature));
});

test('authenticates HTTP sessions and isolates patients, uploads, runs, reports, cancellation and streams between wallets', async (t) => {
  const env = environment();
  env.value.WALLET_AUTH_ENABLED = 'true';
  env.value.WALLET_ALLOWED_ORIGINS += ',https://trusted.example';
  env.value.PAID_SCREENING_RECIPIENT = AccountAddress.fromBuffer(
    new Uint8Array(32).fill(4).buffer,
  ).address;
  env.value.PAID_SCREENING_SPONSOR = AccountAddress.fromBuffer(
    new Uint8Array(32).fill(3).buffer,
  ).address;
  env.value.PAID_SCREENING_SPONSOR_KEY = 'aa'.repeat(32);
  let release!: () => void;
  const running = new Promise<void>((resolve) => {
    release = resolve;
  });
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENVIRONMENT)
    .useValue(env.value)
    .overrideProvider(WalletVerifierService)
    .useValue({ verify: async () => true })
    .overrideProvider(CoordinatorService)
    .useValue({
      execute: async () => {
        await running;
        return report();
      },
    })
    .compile();
  const app = module.createNestApplication({
    bodyParser: false,
    logger: false,
  });
  configureApplication(app);
  await app.listen(0, '127.0.0.1');
  t.after(async () => {
    release();
    await app.close();
    env.cleanup();
  });
  const base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api`;
  const request = (path: string, body?: unknown, cookie = '', from = origin) =>
    fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Origin: from,
        Cookie: cookie,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  assert.equal((await request('/health')).status, 200);
  const initial = await request('/auth/session');
  assert.equal(initial.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await initial.json(), {
    enabled: true,
    genesisHash: TESTNET_GENESIS_HASH,
    session: null,
  });
  for (const path of [
    '/runs',
    '/patients/11111111-1111-4111-8111-111111111111',
    '/agents',
    '/trials?condition=asthma',
  ])
    assert.equal((await request(path)).status, 401);
  assert.equal(
    (
      await request(
        '/auth/challenge',
        { account, genesisHash: TESTNET_GENESIS_HASH },
        '',
        'https://evil.example',
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await request('/auth/challenge', {
        account,
        genesisHash: TESTNET_GENESIS_HASH,
        role: 'admin',
      })
    ).status,
    400,
  );
  assert.equal(
    (await request('/auth/verify', { id: 'a'.repeat(64), signature: {} }))
      .status,
    400,
  );
  for (const index of ['00', '256'])
    assert.equal(
      (
        await request('/auth/verify', {
          id: 'a'.repeat(64),
          signature: { [index]: { 0: 'ab'.repeat(64) } },
        })
      ).status,
      400,
    );
  const login = async (user = account, from = origin) => {
    const c = await request(
      '/auth/challenge',
      { account: user, genesisHash: TESTNET_GENESIS_HASH },
      '',
      from,
    );
    const challenge = await c.json();
    const cookie = c.headers.getSetCookie()[0].split(';')[0];
    assert.match(c.headers.getSetCookie()[0], /HttpOnly/);
    assert.match(c.headers.getSetCookie()[0], /SameSite=Strict/);
    const result = await request(
      '/auth/verify',
      { id: challenge.id, signature },
      cookie,
      from,
    );
    assert.equal(result.status, 201);
    const publicSession = await result.json();
    assert.equal(publicSession.account, user);
    assert.equal(publicSession.owner, undefined);
    const sessionCookie = result.headers
      .getSetCookie()
      .find((value) => value.startsWith('tt_wallet_session='))!;
    if (from.startsWith('https:')) assert.match(sessionCookie, /Secure/);
    return sessionCookie.split(';')[0];
  };
  const first = await login();
  const second = await login(other, 'https://trusted.example');
  assert.equal(
    (await (await request('/auth/session', undefined, first)).json()).session
      .account,
    account,
  );
  const created = await request(
    '/patients',
    { text: 'Synthetic patient age 55' },
    first,
  );
  assert.equal(created.status, 201);
  const saved = await created.json();
  const browserAvailability = await request(
    '/screening-payments/browser',
    undefined,
    first,
  );
  assert.equal(browserAvailability.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await browserAvailability.json(), {
    available: true,
  });
  assert.deepEqual(
    await (
      await request(
        '/screening-payments/browser',
        undefined,
        second,
        'https://trusted.example',
      )
    ).json(),
    { available: true },
  );
  const paymentPath = `/screening-payments/${randomUUID()}`;
  const paymentRequest = {
    patientId: saved.id,
    trial: run(saved.id).input.trials![0],
  };
  assert.equal((await request(paymentPath, paymentRequest)).status, 401);
  assert.equal(
    (
      await request(
        paymentPath,
        paymentRequest,
        second,
        'https://trusted.example',
      )
    ).status,
    404,
  );
  const quote = await request(paymentPath, paymentRequest, first);
  assert.equal(quote.status, 402);
  assert.equal(quote.headers.get('cache-control'), 'no-store');
  const quoted = decodePaymentRequiredHeader(
    quote.headers.get('payment-required')!,
  );
  assert.equal(quoted.accepts[0].payTo, env.value.PAID_SCREENING_RECIPIENT);
  assert.equal(quoted.resource.url, `${origin}/api${paymentPath}/settle`);
  assert.equal((await request(paymentPath, undefined, first)).status, 200);
  assert.equal(
    (await request(paymentPath, undefined, second, 'https://trusted.example'))
      .status,
    404,
  );
  const customerRecord = await (
    await request(
      '/patients',
      { text: 'Second synthetic sample' },
      second,
      'https://trusted.example',
    )
  ).json();
  const customerQuote = await request(
    `/screening-payments/${randomUUID()}`,
    { ...paymentRequest, patientId: customerRecord.id },
    second,
    'https://trusted.example',
  );
  assert.equal(customerQuote.status, 402);
  assert.equal(
    (
      await request(
        paymentPath + '/browser/confirm',
        { transaction: 'invalid' },
        first,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await request(
        paymentPath + '/browser/confirm',
        { transaction: 'a'.repeat(64) },
        first,
      )
    ).status,
    409,
  );
  const stillValid = await request(paymentPath + '/refresh', {}, first);
  assert.equal(stillValid.status, 409);
  assert.equal(stillValid.headers.get('cache-control'), 'no-store');
  const invalidProof = await fetch(base + paymentPath + '/settle', {
    method: 'POST',
    headers: {
      Origin: origin,
      Cookie: first,
      'Payment-Signature': 'invalid-proof',
    },
  });
  assert.equal(invalidProof.status, 400);
  assert.equal((await request(paymentPath + '/settle', {}, first)).status, 402);

  assert.equal(
    (await request(`/patients/${saved.id}`, undefined, second)).status,
    404,
  );
  assert.equal(
    (
      await request(
        '/patients',
        { text: 'forged origin' },
        first,
        'https://evil.example',
      )
    ).status,
    403,
  );
  assert.equal(
    (await request(`/patients/${saved.id}`, undefined, first)).status,
    200,
  );
  const form = new FormData();
  form.append('file', new Blob([pdfBuffer()]), 'synthetic.pdf');
  const uploaded = await fetch(base + '/patients/upload', {
    method: 'POST',
    headers: { Origin: origin, Cookie: first },
    body: form,
  });
  assert.equal(uploaded.status, 201);
  const upload = await uploaded.json();
  assert.equal(
    (await request(`/patients/${upload.id}`, undefined, second)).status,
    404,
  );
  assert.equal(
    (await request(`/patients/${upload.id}`, undefined, first)).status,
    200,
  );
  const storage = app.get(StorageService);
  const legacy = patient();
  await storage.savePatient(legacy);
  const legacyRun = run(legacy.id);
  await storage.saveRun(legacyRun);
  assert.equal(
    (await request(`/patients/${legacy.id}`, undefined, first)).status,
    404,
  );
  assert.equal((await storage.getPatient(legacy.id)).id, legacy.id);
  assert.equal(
    (await request('/runs', { patientId: saved.id }, first)).status,
    402,
  );
  assert.equal(
    (
      await request(
        '/runs',
        { patientId: saved.id, trialIds: ['NCT12345678'] },
        first,
      )
    ).status,
    402,
  );
  const provided = {
    patientId: saved.id,
    trials: [run(saved.id).input.trials![0]],
  };
  assert.equal((await request('/runs', provided, second)).status, 404);
  const createdRun = await (await request('/runs', provided, first)).json();
  assert.equal(
    (await request(`/runs/${createdRun.id}`, undefined, first)).status,
    200,
  );
  for (const suffix of ['', '/report', '/events'])
    assert.equal(
      (await request(`/runs/${createdRun.id}${suffix}`, undefined, second))
        .status,
      404,
    );
  assert.equal(
    (await request(`/runs/${createdRun.id}/cancel`, {}, second)).status,
    404,
  );
  assert.equal(
    (await (await request('/runs', undefined, first)).json()).runs.length,
    1,
  );
  assert.deepEqual(
    (await (await request('/runs', undefined, second)).json()).runs,
    [],
  );
  assert.equal(
    (await request(`/runs/${createdRun.id}/report`, undefined, first)).status,
    409,
  );
  const stream = await request(
    `/runs/${createdRun.id}/events`,
    undefined,
    first,
  );
  const reader = stream.body!.getReader();
  let received = '';
  while (!received.includes('Run accepted')) {
    const chunk = await reader.read();
    assert.equal(chunk.done, false);
    received += new TextDecoder().decode(chunk.value);
  }
  const logout = await request('/auth/logout', {}, first);
  assert.equal(logout.status, 201);
  assert.equal(
    await Promise.race([
      (async () => {
        while (!(await reader.read()).done) {}
        return 'closed';
      })(),
      new Promise((resolve) => setTimeout(() => resolve('timeout'), 1500)),
    ]),
    'closed',
  );
  assert.equal(
    (await request(`/patients/${saved.id}`, undefined, first)).status,
    401,
  );
  assert.equal((await request('/auth/logout', {})).status, 201);
  const reconnect = await login();
  assert.equal(
    (await request(`/patients/${saved.id}`, undefined, reconnect)).status,
    200,
  );
  assert.equal(
    (await request(`/runs/${createdRun.id}/cancel`, {}, reconnect)).status,
    201,
  );
  const finished = await storage.getRun(createdRun.id);
  finished.stage = 'completed';
  finished.report = report();
  finished.receipt = app.get(IdentityService).receipt(finished.report);
  await storage.saveRun(finished);
  assert.equal(
    (await request(`/runs/${createdRun.id}/report`, undefined, reconnect))
      .status,
    200,
  );
  assert.equal(
    (await request(`/runs/${createdRun.id}/report`, undefined, second)).status,
    404,
  );
  assert.equal(
    (await request(`/runs/${createdRun.id}/report/anchor`, {}, second)).status,
    404,
  );
  assert.equal(
    (await request(`/runs/${createdRun.id}/report/anchor`, undefined, second))
      .status,
    404,
  );
  assert.equal(
    (await request(`/runs/${createdRun.id}/report/anchor`, {}, reconnect))
      .status,
    503,
  );
  const ended = await request(
    `/runs/${createdRun.id}/events`,
    undefined,
    reconnect,
  );
  await ended.text();
  const alias = Buffer.from(AccountAddress.toBuffer(address));
  alias[31] = 7;
  const aliasCookie = await login(
    AccountAddress.toBase58(
      AccountAddress.fromBuffer(Uint8Array.from(alias).buffer),
    ),
  );
  assert.equal(
    (await request(`/patients/${saved.id}`, undefined, aliasCookie)).status,
    200,
  );
  assert.equal(
    (await request(`/runs/${legacyRun.id}`, undefined, reconnect)).status,
    404,
  );
});
