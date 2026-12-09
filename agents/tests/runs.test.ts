import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { TrialCriteriaHelpers } from '../helpers/trial-criteria.js';
import {
  intakePrompt,
  screeningPrompt,
} from '../modules/intelligence/screening-prompts.js';
import { createRunSchema } from '../modules/runs/dto/create-run.dto.js';
import {
  AccountAddress,
  BlockHash,
  ConcordiumGRPCClient,
  Energy,
  Parameter,
  ReceiveName,
  ReturnValue,
  type ConsensusStatus,
  type InvokeContractResult,
} from '@concordium/web-sdk';
import { TESTNET_GENESIS_HASH } from '../config/wallet-network.js';
import Anthropic from '@anthropic-ai/sdk';
import { StorageService } from '../modules/storage/storage.service.js';
import { PatientsService } from '../modules/patients/patients.service.js';
import { TrialsService } from '../modules/trials/trials.service.js';
import { AgentRegistryService } from '../modules/identity/agent-registry.service.js';
import { IdentityService } from '../modules/identity/identity.service.js';
import { IntelligenceService } from '../modules/intelligence/intelligence.service.js';
import { CoordinatorService } from '../modules/runs/coordinator.service.js';
import { RunsService } from '../modules/runs/runs.service.js';
import { terminalStages } from '../types/run.js';
import {
  environment,
  patient,
  profile,
  findings,
  trial,
  run,
  modelResponse,
} from './fixtures.js';

async function rig(
  t: TestContext,
  options: {
    maxQueued?: number;
    configured?: boolean;
    hold?: boolean;
    intakeData?: unknown;
    registryOwner?: string;
  } = {},
) {
  const env = environment();
  env.value.MAX_QUEUED_RUNS = options.maxQueued ?? 10;
  if (options.configured === false) env.value.ANTHROPIC_API_KEY = '';
  if (options.registryOwner) {
    env.value.SPECIALIST_REGISTRY_CONTRACT = '15,0';
    env.value.SPECIALIST_REGISTRY_OWNER = options.registryOwner;
  }
  const storage = new StorageService(env.value);
  const patients = new PatientsService(storage);
  const identity = new IdentityService(env.value);
  const specialistRegistry = new AgentRegistryService(env.value, identity);
  let calls = 0;
  const client = {
    messages: {
      create: async (
        request: { system: string },
        context: { signal: AbortSignal },
      ) => {
        calls++;
        if (options.hold)
          await new Promise((_, reject) =>
            context.signal.addEventListener(
              'abort',
              () => reject(new Error('aborted')),
              { once: true },
            ),
          );
        return modelResponse(
          request.system.includes('Extract the patient')
            ? (options.intakeData ?? profile())
            : findings(),
        );
      },
    },
  } as unknown as Anthropic;
  const intelligence = new IntelligenceService(client, env.value);
  const registry = {
    get: async (id: string) => ({ ...trial(), id }),
    search: async () => ({ trials: [trial()], nextPageToken: null }),
  } as unknown as TrialsService;
  const coordinator = new CoordinatorService(
    patients,
    registry,
    intelligence,
    identity,
    env.value,
    specialistRegistry,
  );
  const runs = new RunsService(
    storage,
    patients,
    intelligence,
    coordinator,
    identity,
    env.value,
  );
  const p = patient();
  await storage.savePatient(p);
  t.after(async () => {
    await runs.onModuleDestroy();
    specialistRegistry.onModuleDestroy();
    await storage.onApplicationShutdown();
    env.cleanup();
  });
  return {
    runs,
    storage,
    patients,
    identity,
    registry,
    intelligence,
    coordinator,
    patient: p,
    environment: env.value,
    calls: () => calls,
  };
}
async function until(condition: () => boolean | Promise<boolean>) {
  const deadline = Date.now() + 3_000;
  while (!(await condition())) {
    if (Date.now() > deadline)
      throw new Error('Run did not reach expected state');
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

test('checks the finalized registry binding before sending anything to the specialist', async (t) => {
  const owner = AccountAddress.fromBuffer(new Uint8Array(32).fill(1).buffer);
  const r = await rig(t, { registryOwner: owner.address });
  const finalized = BlockHash.fromHexString('a'.repeat(64));
  const consensus = {
    genesisBlock: BlockHash.fromHexString(TESTNET_GENESIS_HASH),
    lastFinalizedBlock: finalized,
  } as ConsensusStatus;
  const status = t.mock.method(
    ConcordiumGRPCClient.prototype,
    'getConsensusStatus',
    async () => consensus,
  );
  let verification = '01';
  const invoke = t.mock.method(
    ConcordiumGRPCClient.prototype,
    'invokeContract',
    async (
      ...[context, block]: Parameters<ConcordiumGRPCClient['invokeContract']>
    ): Promise<InvokeContractResult> => {
      assert.deepEqual(block, finalized);
      assert.equal(context.contract.index, 15n);
      assert.equal(context.contract.subindex, 0n);
      assert.equal(
        ReceiveName.toString(context.method),
        'trialtrust_registry.verify',
      );
      assert.equal(
        Parameter.toHexString(context.parameter!),
        '01'.repeat(32) + r.identity.specialistRegistration().parameter,
      );
      return {
        tag: 'success',
        usedEnergy: Energy.create(10n),
        events: [],
        returnValue: ReturnValue.fromHexString(verification),
      };
    },
  );
  const first = await r.runs.create(run(r.patient.id).input);
  await until(async () =>
    terminalStages.has((await r.runs.get(first.id)).stage),
  );
  assert.equal((await r.runs.get(first.id)).stage, 'completed');
  assert.equal(r.calls(), 2);

  for (const returned of ['00', '0100']) {
    verification = returned;
    const blocked = await r.runs.create(run(r.patient.id).input);
    await until(async () =>
      terminalStages.has((await r.runs.get(blocked.id)).stage),
    );
    assert.equal(
      (await r.runs.get(blocked.id)).error?.code,
      'SPECIALIST_UNVERIFIED',
    );
    assert.ok(
      !(await r.runs.get(blocked.id)).events.some(
        (event) => event.stage === 'screening',
      ),
    );
  }
  assert.equal(r.calls(), 4);
  status.mock.mockImplementation(async () => ({
    ...consensus,
    genesisBlock: finalized,
  }));
  const wrongNetwork = await r.runs.create(run(r.patient.id).input);
  await until(async () =>
    terminalStages.has((await r.runs.get(wrongNetwork.id)).stage),
  );
  assert.equal(
    (await r.runs.get(wrongNetwork.id)).error?.code,
    'SPECIALIST_REGISTRY_UNAVAILABLE',
  );
  assert.equal(invoke.mock.callCount(), 3);
  assert.equal(r.calls(), 5);
});

test('coordinator completes a provided protocol with signed report, ordered progress, and honest missing labs', async (t) => {
  const r = await rig(t);
  const started = await r.runs.create(run(r.patient.id).input);
  assert.equal(started.stage, 'queued');
  await assert.rejects(
    async () => await r.runs.report(started.id),
    /not ready/,
  );
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  const completed = await r.runs.get(started.id);
  assert.equal(completed.stage, 'completed');
  assert.deepEqual(
    completed.events.map((item) => item.stage),
    [
      'queued',
      'intake',
      'discovery',
      'verification',
      'screening',
      'report',
      'completed',
    ],
  );
  assert.deepEqual(
    completed.events.map((item) => item.sequence),
    [1, 2, 3, 4, 5, 6, 7],
  );
  const output = await r.runs.report(started.id);
  assert.equal(
    output.report.results[0].reviewStatus,
    'more_information_needed',
  );
  assert.equal(output.report.usage.calls, 2);
  assert.equal(output.report.usage.inputTokens, 200);
  assert.equal(output.receipt.anchoring, 'not_anchored');
  assert.equal(output.receipt.payment, null);
  assert.equal((await r.runs.list())[0].stage, 'completed');
  assert.ok(!('input' in (await r.runs.list())[0]));
  assert.equal((await r.runs.cancel(started.id)).stage, 'completed');
});
test('a newly signed report is saved with a durable anchor queue entry when a publisher is configured', async (t) => {
  const r = await rig(t);
  r.environment.REPORT_ANCHOR_ACCOUNT = 'test-publisher';
  const started = await r.runs.create(run(r.patient.id).input);
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  const completed = await r.runs.report(started.id);
  assert.equal(completed.receipt.anchoring, 'queued');
  assert.ok(completed.receipt.signature);
  assert.equal((await r.storage.nextReportAnchor())?.id, started.id);
  assert.equal(await r.storage.findReportAnchorAttempt(started.id), undefined);
});
test('coordinator accepts trial identifiers, deduplicates, and honors maxTrials', async (t) => {
  const r = await rig(t);
  const input = {
    patientId: r.patient.id,
    trialIds: ['NCT12345678', 'NCT12345678', 'NCT87654321'],
    maxTrials: 1,
  };
  const started = await r.runs.create(input);
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  assert.equal((await r.runs.report(started.id)).report.trials.length, 1);
  assert.equal(r.calls(), 2);
});
test('discovery supports multiple arbitrary conditions and deduplicates registry trials', async (t) => {
  const r = await rig(t);
  const conditions: string[] = [];
  t.mock.method(r.registry, 'search', async (input: { condition: string }) => {
    conditions.push(input.condition);
    return {
      trials: [{ ...trial(), id: input.condition }],
      nextPageToken: null,
    };
  });
  const started = await r.runs.create({
    patientId: r.patient.id,
    search: { conditions: ['Asthma', 'Breast cancer'], location: 'Lagos' },
    maxTrials: 2,
  });
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  assert.deepEqual(conditions, ['Asthma', 'Breast cancer']);
  assert.equal((await r.runs.report(started.id)).report.trials.length, 2);
});
test('discovery uses extracted conditions when search conditions are absent', async (t) => {
  const r = await rig(t);
  const started = await r.runs.create({
    patientId: r.patient.id,
    maxTrials: 1,
  });
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  assert.equal((await r.runs.get(started.id)).stage, 'completed');
});
test('missing conditions, no registry matches, duplicate protocols, and invalid handoffs fail explicitly', async (t) => {
  for (const scenario of [
    'condition',
    'no-trials',
    'duplicate',
    'signature',
  ] as const) {
    await t.test(scenario, async (t) => {
      const r = await rig(t, {
        intakeData:
          scenario === 'condition'
            ? { ...profile(), conditions: [] }
            : undefined,
      });
      if (scenario === 'no-trials')
        t.mock.method(r.registry, 'search', async () => ({
          trials: [],
          nextPageToken: null,
        }));
      if (scenario === 'signature')
        t.mock.method(r.identity, 'verifyHandoff', () => false);
      const input = run(r.patient.id).input;
      if (scenario === 'condition' || scenario === 'no-trials')
        delete input.trials;
      if (scenario === 'duplicate') input.trials!.push(input.trials![0]);
      const started = await r.runs.create(input);
      await until(async () =>
        terminalStages.has((await r.runs.get(started.id)).stage),
      );
      const failed = await r.runs.get(started.id);
      assert.equal(failed.stage, 'failed');
      assert.equal(failed.report, null);
      assert.equal(
        failed.error?.code,
        {
          condition: 'CONDITION_REQUIRED',
          'no-trials': 'NO_TRIALS_FOUND',
          duplicate: 'DUPLICATE_TRIAL',
          signature: 'HANDOFF_INVALID',
        }[scenario],
      );
    });
  }
});
test('queue limits concurrent work; queued/active cancellation prevents later completion', async (t) => {
  const r = await rig(t, { hold: true, maxQueued: 1 });
  const first = await r.runs.create(run(r.patient.id).input);
  await until(async () => (await r.runs.get(first.id)).stage === 'intake');
  const second = await r.runs.create(run(r.patient.id).input);
  await assert.rejects(
    async () => await r.runs.create(run(r.patient.id).input),
    /queue is full/,
  );
  assert.equal(r.calls(), 1);
  assert.equal((await r.runs.cancel(second.id)).stage, 'cancelled');
  assert.equal((await r.runs.cancel(first.id)).stage, 'cancelled');
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal((await r.runs.get(first.id)).stage, 'cancelled');
  assert.equal(r.calls(), 1);
  assert.equal((await r.runs.cancel(second.id)).stage, 'cancelled');
});
test('startup marks interrupted work failed instead of replaying paid requests', async (t) => {
  const r = await rig(t);
  const interrupted = run(r.patient.id);
  await r.storage.saveRun(interrupted);
  await r.runs.onModuleInit();
  assert.equal(
    (await r.runs.get(interrupted.id)).error?.code,
    'SERVER_RESTARTED',
  );
  assert.equal(r.calls(), 0);
});
test('runs reject missing patients and unconfigured credentials before starting work', async (t) => {
  const r = await rig(t);
  await assert.rejects(
    async () => await r.runs.create(run().input),
    /not found/,
  );
  r.environment.ANTHROPIC_API_KEY = '';
  await assert.rejects(
    async () => await r.runs.create(run(r.patient.id).input),
    /Screening is currently unavailable/,
  );
  assert.equal(r.calls(), 0);
});
test('shutdown aborts active work and rejects new requests', async (t) => {
  const r = await rig(t, { hold: true });
  const started = await r.runs.create(run(r.patient.id).input);
  await until(async () => (await r.runs.get(started.id)).stage === 'intake');
  const queued = await r.runs.create(run(r.patient.id).input);
  await r.runs.onModuleDestroy();
  assert.equal((await r.runs.get(started.id)).stage, 'cancelled');
  assert.equal((await r.runs.get(queued.id)).stage, 'cancelled');
  await assert.rejects(
    async () => await r.runs.create(run(r.patient.id).input),
    /shutting down/,
  );
});
test('unexpected provider errors are sanitized in saved runs', async (t) => {
  const r = await rig(t);
  t.mock.method(r.coordinator, 'execute', async () => {
    throw new Error('patient secret');
  });
  const started = await r.runs.create(run(r.patient.id).input);
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  assert.equal((await r.runs.get(started.id)).error?.code, 'RUN_FAILED');
  assert.ok(
    !JSON.stringify(await r.runs.get(started.id)).includes('patient secret'),
  );
});

test('automatic discovery skips oversized candidates and screens a complete supported protocol', async (t) => {
  const r = await rig(t);
  r.registry.search = async (input) => {
    assert.equal(input.pageSize, 20);
    return {
      trials: [
        {
          ...trial(),
          id: 'long-protocol',
          criteria: Array.from({ length: 81 }, (_, index) => ({
            id: `long:${index}`,
            kind: 'inclusion' as const,
            text: `Requirement ${index}`,
          })),
        },
        trial(),
      ],
      nextPageToken: null,
    };
  };
  const started = await r.runs.create({
    patientId: r.patient.id,
    maxTrials: 1,
  });
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  const finished = await r.runs.get(started.id);
  assert.equal(finished.stage, 'completed');
  assert.equal(finished.report?.trials.length, 1);
  assert.equal(finished.report?.trials[0].id, trial().id);
  assert.equal(r.calls(), 2);
});
test('automatic discovery reports when all matching protocols exceed the screening limit', async (t) => {
  const r = await rig(t);
  r.registry.search = async () => ({
    trials: [
      {
        ...trial(),
        criteria: Array.from({ length: 81 }, (_, index) => ({
          id: `long:${index}`,
          kind: 'inclusion' as const,
          text: `Requirement ${index}`,
        })),
      },
    ],
    nextPageToken: null,
  });
  const started = await r.runs.create({
    patientId: r.patient.id,
    maxTrials: 1,
  });
  await until(async () =>
    terminalStages.has((await r.runs.get(started.id)).stage),
  );
  assert.equal((await r.runs.get(started.id)).stage, 'failed');
  assert.equal(
    (await r.runs.get(started.id)).error?.code,
    'NO_SCREENABLE_TRIALS',
  );
  assert.equal(r.calls(), 1);
});

test('signs prompt digests and keeps deterministic age, date, and lab findings separate', async (t) => {
  const r = await rig(t);
  const synthetic = await r.patients.create({
    provenance: 'synthetic',
    text: r.patient.sources.map(({ text }) => text).join('\n'),
    structured: {
      trialTrustFacts: [
        { id: 'age', kind: 'age_years', value: 55 },
        { id: 'visit', kind: 'calendar_date', value: '2026-12-09' },
        { id: 'lab', kind: 'lab_quantity', value: 60, unit: 'mg/dL' },
        { id: 'duplicate', kind: 'age_years', value: 54 },
        { id: 'duplicate', kind: 'age_years', value: 55 },
      ],
    },
  });
  const input = createRunSchema.parse({
    patientId: synthetic.id,
    maxTrials: 1,
    trials: [
      {
        id: 'structured-test',
        title: 'Synthetic structured criteria',
        eligibilityText: [
          'Inclusion criteria:',
          'Age at least 55 years',
          'Visit strictly before December 9',
          'Lab at least 60 mg/dL',
          'Second lab at least 60 mmol/L',
          'Second age documented',
          'Exclusion criteria:',
          'Age at least 55 years',
        ].join('\n'),
        rules: [
          {
            criterionId: 'criterion:1',
            criterionText: 'Age at least 55 years',
            factId: 'age',
            kind: 'age_years',
            operator: 'gte',
            threshold: 55,
          },
          {
            criterionId: 'criterion:2',
            criterionText: 'Visit strictly before December 9',
            factId: 'visit',
            kind: 'calendar_date',
            operator: 'lt',
            threshold: '2026-12-09',
          },
          {
            criterionId: 'criterion:3',
            criterionText: 'Lab at least 60 mg/dL',
            factId: 'lab',
            kind: 'lab_quantity',
            operator: 'gte',
            threshold: 60,
            unit: 'mg/dL',
          },
          {
            criterionId: 'criterion:4',
            criterionText: 'Second lab at least 60 mmol/L',
            factId: 'lab',
            kind: 'lab_quantity',
            operator: 'gte',
            threshold: 60,
            unit: 'mmol/L',
          },
          {
            criterionId: 'criterion:5',
            criterionText: 'Second age documented',
            factId: 'duplicate',
            kind: 'age_years',
            operator: 'eq',
            threshold: 55,
          },
          {
            criterionId: 'criterion:6',
            criterionText: 'Age at least 55 years',
            factId: 'age',
            kind: 'age_years',
            operator: 'gte',
            threshold: 55,
          },
        ],
      },
    ],
  });
  const provided = input.trials![0];
  assert.throws(
    () =>
      TrialCriteriaHelpers.providedTrial({
        ...provided,
        eligibilityText: provided.eligibilityText.replace(
          'Age at least 55 years',
          'Age at least 56 years',
        ),
      }),
    /include its exact text/,
  );
  const created = await r.runs.create(input);
  await until(async () =>
    terminalStages.has((await r.runs.get(created.id)).stage),
  );
  const completed = await r.runs.get(created.id);
  assert.equal(completed.stage, 'completed');
  assert.ok(completed.report && completed.receipt);
  assert.equal(r.calls(), 1, 'only intake should use the model');
  assert.deepEqual(
    completed.report.results[0].findings.map(({ status }) => status),
    ['met', 'not_met', 'met', 'unknown', 'unknown', 'not_met'],
  );
  assert.ok(
    completed.report.results[0].findings.every(
      ({ method }) => method === 'deterministic_rule',
    ),
  );
  assert.ok(
    completed.report.results[0].findings[2].evidence[0].quote.includes('mg/dL'),
  );
  assert.equal(completed.report.trials[0].rules?.length, 6);
  const hash = (s: string) =>
    createHash('sha256').update(s, 'utf8').digest('hex');
  assert.deepEqual(completed.report.promptDigests, {
    intake: hash(intakePrompt),
    screening: hash(screeningPrompt),
  });
  assert.equal(
    r.identity.receipt(completed.report).reportDigest,
    completed.receipt.reportDigest,
  );
  const changed = {
    ...completed.report,
    promptDigests: {
      ...completed.report.promptDigests,
      screening: '0'.repeat(64),
    },
  };
  assert.notEqual(
    r.identity.receipt(changed).reportDigest,
    completed.receipt.reportDigest,
  );
  assert.equal(completed.report.requiresHumanReview, true);
});
