import assert from 'node:assert/strict';
import {
  createHash,
  generateKeyPairSync,
  randomUUID,
  verify,
} from 'node:crypto';
import { test } from 'node:test';
import Anthropic from '@anthropic-ai/sdk';
import {
  AccountAddress,
  BlockHash,
  buildBasicAccountSigner,
  CcdAmount,
  ConcordiumGRPCClient,
  SequenceNumber,
  Transaction,
  TransactionHash,
  type AccountInfo,
  type ConsensusStatus,
} from '@concordium/web-sdk';
import {
  decodePaymentSignatureHeader,
  encodePaymentSignatureHeader,
} from '@x402/core/http';
import { TESTNET_GENESIS_HASH } from '../config/wallet-network.js';
import { CanonicalJsonHelpers } from '../helpers/canonical-json.js';
import { PaymentTransactionHelpers } from '../helpers/payment-transaction.js';
import { AgentRegistryService } from '../modules/identity/agent-registry.service.js';
import { AgentError } from '../helpers/run-errors.js';
import { IdentityService } from '../modules/identity/identity.service.js';
import { IntelligenceService } from '../modules/intelligence/intelligence.service.js';
import { PatientsService } from '../modules/patients/patients.service.js';
import { ConcordiumPaymentService } from '../modules/payments/concordium-payment.service.js';
import { ScreeningPaymentService } from '../modules/payments/screening-payment.service.js';
import { CoordinatorService } from '../modules/runs/coordinator.service.js';
import { RunsService } from '../modules/runs/runs.service.js';
import { StorageService } from '../modules/storage/storage.service.js';
import type { TrialsService } from '../modules/trials/trials.service.js';
import type { WalletSession } from '../types/wallet-auth.js';
import {
  environment,
  findings,
  modelResponse,
  patient,
  profile,
  trial,
} from './fixtures.js';

const address = (byte: number) =>
  AccountAddress.fromBuffer(new Uint8Array(32).fill(byte).buffer);

test('paid screening persists a sponsored transfer before submission and resumes one signed report', async (t) => {
  const env = environment();
  const buyer = address(1);
  const payTo = address(2);
  const sponsor = address(3);
  const keys = generateKeyPairSync('ed25519');
  const buyerKey = keys.privateKey
    .export({ format: 'der', type: 'pkcs8' })
    .subarray(-32)
    .toString('hex');
  const verifyKey = keys.publicKey
    .export({ format: 'der', type: 'spki' })
    .subarray(-32)
    .toString('hex');
  Object.assign(env.value, {
    PAID_SCREENING_RECIPIENT: payTo.address,
    PAID_SCREENING_SPONSOR: sponsor.address,
    PAID_SCREENING_SPONSOR_KEY: '11'.repeat(32),
  });
  const owner = 'paid-screening-owner';
  const session: WalletSession = {
    account: buyer.address,
    owner,
    network: 'testnet',
    expiresAt: Date.now() + 900000,
  };
  const id = randomUUID();
  const record = patient();
  const provided = {
    id: 'provided-1',
    title: 'Synthetic protocol',
    conditions: ['Type 2 diabetes'],
    eligibilityText: trial().eligibilityText,
  };
  const chain = new ConcordiumPaymentService(env.value);
  let storage = new StorageService(env.value);
  let modelCalls = 0;
  let failModel = true;
  const model = {
    messages: {
      create: async (request: { system: string }) => {
        modelCalls++;
        if (failModel) throw new Error('Model was unavailable');
        return modelResponse(
          request.system.includes('Extract the patient')
            ? profile()
            : findings(),
        );
      },
    },
  } as unknown as Anthropic;
  const identity = new IdentityService(env.value);
  const registry = new AgentRegistryService(env.value, identity);
  const intelligence = new IntelligenceService(model, env.value);
  function runsFor(database: StorageService) {
    const patients = new PatientsService(database);
    return new RunsService(
      database,
      patients,
      intelligence,
      new CoordinatorService(
        patients,
        {} as TrialsService,
        intelligence,
        identity,
        env.value,
        registry,
      ),
      identity,
      env.value,
    );
  }
  const registryTrial = {
    ...trial(),
    id: 'NCT12345678',
    source: 'clinicaltrials.gov' as const,
  };
  let registryLookups = 0;
  const trials = {
    get: async () => {
      registryLookups++;
      return registryTrial;
    },
  } as unknown as TrialsService;
  let runs = runsFor(storage);
  let payments = new ScreeningPaymentService(
    storage,
    runs,
    chain,
    registry,
    env.value,
    trials,
  );
  t.after(async () => {
    await runs.onModuleDestroy();
    await storage.onApplicationShutdown();
    chain.onModuleDestroy();
    registry.onModuleDestroy();
    env.cleanup();
  });
  await storage.savePatient(record);
  await storage.assignOwner('patient', record.id, owner);
  await assert.rejects(
    async () => await payments.get(id, { ...session, account: payTo.address }),
    /separate from the sponsor and recipient/,
  );
  await assert.rejects(
    async () => await payments.get(id, session),
    /not found/,
  );
  assert.deepEqual(payments.browserAvailability(), {
    available: false,
    reason: 'testnet_required',
  });
  for (const serviceAccount of [sponsor, payTo]) {
    assert.deepEqual(
      payments.browserAvailability({
        ...session,
        account: AccountAddress.getAlias(serviceAccount, 42).address,
      }),
      { available: false, reason: 'service_wallet' },
    );
  }
  const realRecord = { ...patient(), provenance: 'real' as const };
  await storage.savePatient(realRecord);
  await storage.assignOwner('patient', realRecord.id, owner);
  await assert.rejects(
    async () =>
      await payments.quote(randomUUID(), realRecord.id, provided, session),
    /synthetic cases only/,
  );
  const created = await payments.quote(id, record.id, provided, session);
  assert.equal(created.status, 'quoted');
  assert.deepEqual(
    await payments.quote(id, record.id, provided, session),
    created,
  );
  await assert.rejects(
    async () =>
      await payments.quote(
        id,
        record.id,
        { ...provided, title: 'Another protocol' },
        session,
      ),
    /different screening request/,
  );
  await assert.rejects(
    async () =>
      await payments.get(id, { ...session, owner: 'different owner' }),
    /not found/,
  );
  const quote = created.quote!;
  const offer = quote.accepts[0];
  async function proof(memo: string, secret = buyerKey) {
    const transaction = await Transaction.sign(
      PaymentTransactionHelpers.build(memo, offer, buyer.address, 1),
      buildBasicAccountSigner(secret),
    );
    return decodePaymentSignatureHeader(
      encodePaymentSignatureHeader({
        x402Version: 2,
        accepted: offer,
        resource: quote.resource,
        payload: {
          sender: buyer.address,
          signedTransaction: JSON.parse(Transaction.toJSONString(transaction)),
        },
      }),
    );
  }
  const consensus = {
    genesisBlock: BlockHash.fromHexString(TESTNET_GENESIS_HASH),
    lastFinalizedBlock: BlockHash.fromHexString('a'.repeat(64)),
  } as ConsensusStatus;
  const getConsensus = t.mock.method(
    ConcordiumGRPCClient.prototype,
    'getConsensusStatus',
    async () => consensus,
  );
  t.mock.method(
    ConcordiumGRPCClient.prototype,
    'getAccountInfo',
    async () =>
      ({
        accountAddress: buyer,
        accountNonce: SequenceNumber.create(1),
        accountAmount: CcdAmount.fromMicroCcd(1000000n),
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
      }) as unknown as AccountInfo,
  );
  let finalized = false;
  const rpc = ConcordiumGRPCClient.prototype;
  t.mock.method(
    rpc,
    'getBlockItemStatus',
    async (hash: TransactionHash.Type) => {
      const pending = (await storage.findPaymentJob(id))?.state;
      assert.equal(pending?.status, 'pending');
      const transaction = Transaction.finalize(
        Transaction.signableFromJSON(JSON.parse(pending.signedTransaction)),
      );
      assert.equal(
        TransactionHash.toHexString(hash),
        createHash('sha256')
          .update(Transaction.serializeBlockItem(transaction))
          .digest('hex'),
      );
      if (!finalized)
        throw Object.assign(new Error('Not found'), { code: 'NOT_FOUND' });
      return {
        status: 'finalized',
        outcome: {
          summary: {
            type: 'accountTransaction',
            transactionType: 'transferWithMemo',
            sender: buyer,
            sponsor: { sponsor },
            transfer: { to: payTo, amount: CcdAmount.fromMicroCcd(10000n) },
          },
        },
      };
    },
  );
  t.mock.method(rpc, 'getBlockInfo', async () => ({
    blockSlotTime: new Date(),
  }));
  const submissions: {
    savedHash?: string;
    hash: string;
    runExists: boolean;
  }[] = [];
  t.mock.method(
    rpc,
    'sendTransaction',
    async (
      transaction: Parameters<ConcordiumGRPCClient['sendTransaction']>[0],
    ) => {
      const saved = (await storage.findPaymentJob(id))?.state;
      submissions.push({
        savedHash: saved?.status === 'pending' ? saved.transaction : undefined,
        hash: createHash('sha256')
          .update(Transaction.serializeBlockItem(transaction))
          .digest('hex'),
        runExists: Boolean(await storage.findRun(id)),
      });
      throw new Error('Response lost');
    },
  );
  const registryCheck = t.mock.method(registry, 'requireVerifiedSpecialist');
  registryCheck.mock.mockImplementationOnce(async () => {
    throw new AgentError(
      'SPECIALIST_UNVERIFIED',
      'Specialist registry rejected this key',
    );
  });
  await assert.rejects(
    payments.settle(id, await proof(id), session),
    /Specialist registry rejected this key/,
  );
  assert.equal((await payments.get(id, session)).status, 'quoted');
  assert.equal(submissions.length, 0);

  await assert.rejects(
    payments.settle(id, await proof(randomUUID()), session),
    /quoted transfer/,
  );
  assert.equal(getConsensus.mock.callCount(), 0);
  await assert.rejects(
    payments.settle(id, await proof(id, '33'.repeat(32)), session),
    /could not be verified/,
  );
  assert.equal(submissions.length, 0);
  const pending = await payments.settle(id, await proof(id), session);
  assert.equal(pending.status, 'pending');
  assert.equal(pending.runId, undefined);
  assert.deepEqual(submissions, [
    {
      savedHash: pending.transaction,
      hash: pending.transaction,
      runExists: false,
    },
  ]);
  assert.equal(modelCalls, 0);

  // Reconcile a queued payment saved before the V1 block item hash fix.
  const saved = (await storage.findPaymentJob(id))!;
  assert.equal(saved.state.status, 'pending');
  const transaction = Transaction.finalize(
    Transaction.signableFromJSON(JSON.parse(saved.state.signedTransaction)),
  );
  const legacyHash = Buffer.from(
    Transaction.getAccountTransactionHash(transaction),
  ).toString('hex');
  assert.notEqual(legacyHash, pending.transaction);
  assert.ok(
    await storage.updatePaymentJob(saved, {
      ...saved,
      state: { ...saved.state, transaction: legacyHash },
    }),
  );

  await runs.onModuleDestroy();
  await storage.onApplicationShutdown();
  storage = new StorageService(env.value);
  runs = runsFor(storage);
  payments = new ScreeningPaymentService(
    storage,
    runs,
    chain,
    registry,
    env.value,
    trials,
  );
  assert.deepEqual(await payments.get(id, session), {
    ...pending,
    transaction: legacyHash,
  });
  finalized = true;
  const settled = await payments.settle(id, undefined, session);
  assert.equal(settled.status, 'settled');
  assert.equal(settled.runId, id);
  assert.equal(settled.payment?.transaction, pending.transaction);
  await waitForRun('failed');
  failModel = false;
  await payments.settle(id, undefined, session);
  await waitForRun('completed');
  const { report, receipt } = await runs.report(id, owner);
  assert.equal(report.runId, id);
  assert.deepEqual(report.payment, settled.payment);
  assert.deepEqual(receipt.payment, settled.payment);
  assert.equal(receipt.reportDigest, CanonicalJsonHelpers.digest(report));
  assert.ok(
    verify(
      null,
      Buffer.from(receipt.reportDigest),
      receipt.publicKey,
      Buffer.from(receipt.signature, 'base64'),
    ),
  );
  const calls = modelCalls;
  await payments.settle(id, undefined, session);
  assert.equal(modelCalls, calls);
  assert.equal(submissions.length, 1);
  assert.equal((await runs.list(owner)).length, 1);

  const browserId = randomUUID();
  const nextBuyer = address(4);
  const nextOwner = 'another-paid-screening-owner';
  const nextSession = {
    ...session,
    account: nextBuyer.address,
    owner: nextOwner,
  };
  const nextPatient = patient();
  await storage.savePatient(nextPatient);
  await storage.assignOwner('patient', nextPatient.id, nextOwner);
  assert.deepEqual(payments.browserAvailability(session), { available: true });
  assert.deepEqual(payments.browserAvailability(nextSession), {
    available: true,
  });
  const registryQuote = await payments.quoteRegistry(
    browserId,
    nextPatient.id,
    [registryTrial.id],
    nextSession,
  );
  assert.deepEqual(registryQuote.studies, [
    { id: registryTrial.id, title: registryTrial.title },
  ]);
  assert.deepEqual(
    await payments.quoteRegistry(
      browserId,
      nextPatient.id,
      [registryTrial.id],
      nextSession,
    ),
    registryQuote,
  );
  assert.equal(registryLookups, 1);
  t.mock.method(rpc, 'getNextAccountNonce', async () => ({
    nonce: SequenceNumber.create(2),
    allFinal: true,
  }));
  let available = 0n;
  t.mock.method(rpc, 'getAccountInfo', async (account: AccountAddress.Type) => {
    assert.equal(account.address, nextBuyer.address);
    return {
      accountAvailableBalance: CcdAmount.fromMicroCcd(available),
    } as AccountInfo;
  });
  await assert.rejects(
    payments.prepareBrowser(browserId, nextSession),
    /enough available CCD/,
  );
  assert.equal((await payments.get(browserId, nextSession)).status, 'quoted');
  available = 10000n;
  await assert.rejects(
    async () => await payments.refreshQuote(browserId, nextSession),
    /Only expired quotes/,
  );
  const original = (await storage.findPaymentJob(browserId))!;
  assert.ok(
    await storage.updatePaymentJob(original, {
      ...original,
      expiresAt: Date.now() - 1,
    }),
  );
  await assert.rejects(
    async () => await payments.refreshQuote(browserId, session),
    /not found/,
  );
  const renewed = await payments.refreshQuote(browserId, nextSession);
  assert.notEqual(renewed.id, browserId);
  assert.ok(renewed.expiresAt > Date.now());
  assert.deepEqual(renewed.studies, registryQuote.studies);
  assert.equal(renewed.quote?.accepts[0].extra.memo, renewed.id);
  await assert.rejects(
    payments.prepareBrowser(browserId, nextSession),
    /expired/,
  );
  assert.ok(
    await storage.updatePaymentJob(
      (await storage.findPaymentJob(browserId))!,
      original,
    ),
  );
  const prepared = await payments.prepareBrowser(browserId, nextSession);
  assert.equal(prepared.status, 'browser');
  await assert.rejects(
    async () => await payments.refreshQuote(browserId, nextSession),
    /not reached the wallet/,
  );
  assert.equal((await payments.get(browserId, nextSession)).runId, undefined);
  assert.deepEqual(
    await payments.prepareBrowser(browserId, nextSession),
    prepared,
  );
  registryCheck.mock.mockImplementationOnce(async () => {
    throw new AgentError(
      'SPECIALIST_UNVERIFIED',
      'The specialist badge was revoked',
    );
  });
  await assert.rejects(
    payments.prepareBrowser(browserId, nextSession),
    /badge was revoked/,
  );
  assert.equal((await payments.get(browserId, nextSession)).status, 'browser');
  const sponsored = Transaction.signableFromJSON(
    JSON.parse(prepared.sponsoredTransaction),
  );
  assert.equal(sponsored.version, 1);
  assert.ok(sponsored.signatures.sponsor);
  assert.equal(sponsored.header.sender.address, nextBuyer.address);
  const signed = await Transaction.sign(
    sponsored,
    buildBasicAccountSigner(buyerKey),
  );
  const browserHash = PaymentTransactionHelpers.hash(
    Transaction.finalize(signed),
  );

  let browserStatus: 'pending' | 'wrong-memo' | 'wrong-wallet' | 'confirmed' =
    'pending';
  t.mock.method(
    rpc,
    'getBlockItemStatus',
    async (hash: TransactionHash.Type) => {
      assert.equal(TransactionHash.toHexString(hash), browserHash);
      if (browserStatus === 'pending')
        throw Object.assign(new Error('Not found'), { code: 'NOT_FOUND' });
      return {
        status: 'finalized',
        outcome: {
          summary: {
            type: 'accountTransaction',
            transactionType: 'transferWithMemo',
            sender: browserStatus === 'wrong-wallet' ? buyer : nextBuyer,
            sponsor: { sponsor },
            transfer: { to: payTo, amount: CcdAmount.fromMicroCcd(10000n) },
            memo: {
              memo: Buffer.from(
                PaymentTransactionHelpers.memo(
                  browserStatus === 'wrong-memo' ? id : browserId,
                ),
              ).toString('hex'),
            },
          },
        },
      };
    },
  );
  assert.equal(
    (await payments.confirmBrowser(browserId, browserHash, nextSession)).runId,
    undefined,
  );
  browserStatus = 'wrong-memo';
  await assert.rejects(
    payments.confirmBrowser(browserId, browserHash, nextSession),
    /does not match the screening quote/,
  );
  assert.equal((await payments.get(browserId, nextSession)).runId, undefined);
  await assert.rejects(
    payments.confirmBrowser(browserId, browserHash, session),
    /not found/,
  );
  browserStatus = 'wrong-wallet';
  await assert.rejects(
    payments.confirmBrowser(browserId, browserHash, nextSession),
    /does not match the screening quote/,
  );
  browserStatus = 'confirmed';
  await Promise.all([
    payments.confirmBrowser(browserId, browserHash, nextSession),
    payments.confirmBrowser(browserId, browserHash, nextSession),
  ]);
  await waitForRun('completed', browserId, nextOwner);
  assert.equal(
    (await payments.confirmBrowser(browserId, browserHash, nextSession)).runId,
    browserId,
  );
  const browserReport = (await runs.report(browserId, nextOwner)).report;
  assert.equal(browserReport.payment?.transaction, browserHash);
  assert.equal(browserReport.payment?.payer, nextBuyer.address);
  assert.deepEqual(browserReport.trials, [registryTrial]);
  assert.equal(submissions.length, 1);
  assert.equal((await runs.list(owner)).length, 1);
  assert.equal((await runs.list(nextOwner)).length, 1);

  async function waitForRun(
    stage: 'failed' | 'completed',
    runId = id,
    runOwner = owner,
  ) {
    for (let attempt = 0; attempt < 100; attempt++) {
      if ((await runs.get(runId, runOwner)).stage === stage) return;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    assert.equal((await runs.get(runId, runOwner)).stage, stage);
  }
});
