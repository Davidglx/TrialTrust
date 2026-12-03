import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AccountAddress,
  AccountTransactionType,
  BlockHash,
  SequenceNumber,
  TransactionHash,
} from '@concordium/web-sdk';
import { readEnvironment } from '../config/environment.js';
import { TESTNET_GENESIS_HASH } from '../config/wallet-network.js';
import { PaymentTransactionHelpers } from '../helpers/payment-transaction.js';
import { IdentityService } from '../modules/identity/identity.service.js';
import { ReportAnchoringService } from '../modules/runs/report-anchoring.service.js';
import { StorageService } from '../modules/storage/storage.service.js';
import { environment, report, run } from './fixtures.js';

test('report anchoring keeps one exact Testnet transaction across failures and verifies its finalized digest', async (t) => {
  const env = environment();
  const storage = new StorageService(env.value);
  const identity = new IdentityService(env.value);
  const signedReport = report();
  const receipt = identity.receipt(signedReport);
  const completed = {
    ...run(signedReport.patientId),
    id: signedReport.runId,
    stage: 'completed' as const,
    report: signedReport,
    receipt,
  };
  await storage.saveNewRun(completed);
  const service = new ReportAnchoringService(storage, env.value);
  t.after(async () => {
    await service.onModuleDestroy();
    await storage.onApplicationShutdown();
    env.cleanup();
  });
  await assert.rejects(() => service.anchor(run()), /Only completed/);
  await assert.rejects(() => service.anchor(completed), /not configured/);
  assert.throws(
    () => readEnvironment({ REPORT_ANCHOR_KEY: '11'.repeat(32) }),
    /publisher account and key/,
  );
  const publisher = AccountAddress.fromBuffer(
    new Uint8Array(32).fill(1).buffer,
  );
  Object.assign(env.value, {
    REPORT_ANCHOR_ACCOUNT: publisher.address,
    REPORT_ANCHOR_KEY: '11'.repeat(32),
  });
  const chain = service['chain'];
  const testnet = BlockHash.fromHexString(TESTNET_GENESIS_HASH);
  const consensus = t.mock.method(chain, 'getConsensusStatus', async () => ({
    genesisBlock: testnet,
    lastFinalizedBlock: testnet,
  }));
  consensus.mock.mockImplementationOnce(async () => ({
    genesisBlock: BlockHash.fromHexString('00'.repeat(32)),
    lastFinalizedBlock: testnet,
  }));
  await assert.rejects(
    async () => service.anchor(await storage.getRun(completed.id)),
    /Testnet network/,
  );
  await assert.rejects(
    () =>
      service.anchor({
        ...completed,
        report: { ...signedReport, model: 'tampered' },
      }),
    /signature could not be verified/,
  );
  await assert.rejects(
    () =>
      service.anchor({
        ...completed,
        receipt: { ...receipt, publicKey: 'invalid-key' },
      }),
    /signature could not be verified/,
  );
  const nonce = t.mock.method(chain, 'getNextAccountNonce', async () => ({
    nonce: SequenceNumber.create(2),
    allFinal: true,
  }));
  nonce.mock.mockImplementationOnce(async () => ({
    nonce: SequenceNumber.create(2),
    allFinal: false,
  }));
  const queued = await service.queue(await storage.getRun(completed.id));
  assert.equal(queued.anchoring, 'queued');
  assert.equal((await storage.nextReportAnchor())?.id, completed.id);
  assert.equal(
    (await service.anchor(await storage.getRun(completed.id))).anchoring,
    'queued',
  );
  const sent: string[] = [];
  t.mock.method(
    chain,
    'sendTransaction',
    async (
      transaction: import('@concordium/web-sdk').Transaction.Finalized,
    ) => {
      const attempt = await storage.findReportAnchorAttempt(completed.id);
      assert(attempt);
      assert(transaction.payload.type === AccountTransactionType.RegisterData);
      assert.equal(
        transaction.payload.data.data.toString('hex'),
        receipt.reportDigest,
      );
      assert.equal(transaction.header.sender.address, publisher.address);
      const hash = PaymentTransactionHelpers.hash(transaction);
      assert.equal(attempt.transaction, hash);
      sent.push(hash);
      if (sent.length === 1) throw new Error('Response lost after submission');
      return TransactionHash.fromHexString(hash);
    },
  );
  await assert.rejects(
    async () => service.anchor(await storage.getRun(completed.id)),
    /Could not reach/,
  );
  assert.equal(
    (await storage.getRun(completed.id)).receipt?.anchoring,
    'pending',
  );

  let finalized: unknown;
  t.mock.method(chain, 'getBlockItemStatus', async () => {
    if (!finalized)
      throw Object.assign(new Error('Not visible yet'), { code: 'NOT_FOUND' });
    return finalized;
  });
  const pending = await service.anchor(await storage.getRun(completed.id));
  assert.equal(pending.anchoring, 'pending');
  assert.deepEqual(sent, Array(2).fill(pending.anchor?.transaction));
  const result = {
    status: 'finalized',
    outcome: {
      summary: {
        type: 'accountTransaction',
        transactionType: 'registerData',
        sender: publisher,
        dataRegistered: { data: 'ab'.repeat(32) },
      },
    },
  };
  finalized = result;
  await assert.rejects(
    async () => service.anchor(await storage.getRun(completed.id)),
    /does not match this report/,
  );
  result.outcome.summary.dataRegistered.data = receipt.reportDigest;
  service.onModuleInit();
  await service['work'];
  const anchored = (await storage.getRun(completed.id)).receipt!;
  assert.equal(anchored.anchoring, 'anchored');
  assert.equal(anchored.anchor?.transaction, sent[0]);
  assert.equal(anchored.signature, receipt.signature);
  assert.equal(await storage.findReportAnchorAttempt(completed.id), undefined);
  assert.deepEqual(
    await service.anchor(await storage.getRun(completed.id)),
    anchored,
  );
  assert.equal(sent.length, 2);
});
