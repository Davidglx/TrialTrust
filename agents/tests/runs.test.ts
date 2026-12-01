import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import { StorageService } from '../modules/storage/storage.service.js';
import { PatientsService } from '../modules/patients/patients.service.js';
import { TrialsService } from '../modules/trials/trials.service.js';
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

function rig(
  t: TestContext,
  options: {
    maxQueued?: number;
    configured?: boolean;
    hold?: boolean;
    intakeData?: unknown;
  } = {},
) {
  const env = environment();
  env.value.MAX_QUEUED_RUNS = options.maxQueued ?? 10;
  if (options.configured === false) env.value.ANTHROPIC_API_KEY = '';
  const storage = new StorageService(env.value);
  const patients = new PatientsService(storage);
  const identity = new IdentityService(env.value);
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
  storage.savePatient(p);
  t.after(async () => {
    await runs.onModuleDestroy();
    storage.onApplicationShutdown();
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
async function until(condition: () => boolean) {
  const deadline = Date.now() + 3_000;
  while (!condition()) {
    if (Date.now() > deadline)
      throw new Error('Run did not reach expected state');
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

test('coordinator completes a provided protocol with signed report, ordered progress, and honest missing labs', async (t) => {
  const r = rig(t);
  const started = r.runs.create(run(r.patient.id).input);
  assert.equal(started.stage, 'queued');
  assert.throws(() => r.runs.report(started.id), /not ready/);
  await until(() => terminalStages.has(r.runs.get(started.id).stage));
  const completed = r.runs.get(started.id);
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
  const output = r.runs.report(started.id);
  assert.equal(
    output.report.results[0].reviewStatus,
    'more_information_needed',
  );
  assert.equal(output.report.usage.calls, 2);
  assert.equal(output.report.usage.inputTokens, 200);
  assert.equal(output.receipt.anchoring, 'not_anchored');
  assert.equal(output.receipt.payment, null);
  assert.equal(r.runs.list()[0].stage, 'completed');
  assert.ok(!('input' in r.runs.list()[0]));
  assert.equal(r.runs.cancel(started.id).stage, 'completed');
});
test('coordinator accepts trial identifiers, deduplicates, and honors maxTrials', async (t) => {
  const r = rig(t);
  const input = {
    patientId: r.patient.id,
    trialIds: ['NCT12345678', 'NCT12345678', 'NCT87654321'],
    maxTrials: 1,
  };
  const started = r.runs.create(input);
  await until(() => terminalStages.has(r.runs.get(started.id).stage));
  assert.equal(r.runs.report(started.id).report.trials.length, 1);
  assert.equal(r.calls(), 2);
});
test('discovery supports multiple arbitrary conditions and deduplicates registry trials', async (t) => {
  const r = rig(t);
  const conditions: string[] = [];
  t.mock.method(r.registry, 'search', async (input: { condition: string }) => {
    conditions.push(input.condition);
    return {
      trials: [{ ...trial(), id: input.condition }],
      nextPageToken: null,
    };
  });
  const started = r.runs.create({
    patientId: r.patient.id,
    search: { conditions: ['Asthma', 'Breast cancer'], location: 'Lagos' },
    maxTrials: 2,
  });
  await until(() => terminalStages.has(r.runs.get(started.id).stage));
  assert.deepEqual(conditions, ['Asthma', 'Breast cancer']);
  assert.equal(r.runs.report(started.id).report.trials.length, 2);
});
test('discovery uses extracted conditions when search conditions are absent', async (t) => {
  const r = rig(t);
  const started = r.runs.create({ patientId: r.patient.id, maxTrials: 1 });
  await until(() => terminalStages.has(r.runs.get(started.id).stage));
  assert.equal(r.runs.get(started.id).stage, 'completed');
});
test('missing conditions, no registry matches, duplicate protocols, and invalid handoffs fail explicitly', async (t) => {
  for (const scenario of [
    'condition',
    'no-trials',
    'duplicate',
    'signature',
  ] as const) {
    await t.test(scenario, async (t) => {
      const r = rig(t, {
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
      const started = r.runs.create(input);
      await until(() => terminalStages.has(r.runs.get(started.id).stage));
      const failed = r.runs.get(started.id);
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
  const r = rig(t, { hold: true, maxQueued: 1 });
  const first = r.runs.create(run(r.patient.id).input);
  await until(() => r.runs.get(first.id).stage === 'intake');
  const second = r.runs.create(run(r.patient.id).input);
  assert.throws(() => r.runs.create(run(r.patient.id).input), /queue is full/);
  assert.equal(r.calls(), 1);
  assert.equal(r.runs.cancel(second.id).stage, 'cancelled');
  assert.equal(r.runs.cancel(first.id).stage, 'cancelled');
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(r.runs.get(first.id).stage, 'cancelled');
  assert.equal(r.calls(), 1);
  assert.equal(r.runs.cancel(second.id).stage, 'cancelled');
});
test('startup marks interrupted work failed instead of replaying paid requests', (t) => {
  const r = rig(t);
  const interrupted = run(r.patient.id);
  r.storage.saveRun(interrupted);
  r.runs.onModuleInit();
  assert.equal(r.runs.get(interrupted.id).error?.code, 'SERVER_RESTARTED');
  assert.equal(r.calls(), 0);
});
test('runs reject missing patients and unconfigured credentials before starting work', (t) => {
  const r = rig(t);
  assert.throws(() => r.runs.create(run().input), /not found/);
  r.environment.ANTHROPIC_API_KEY = '';
  assert.throws(
    () => r.runs.create(run(r.patient.id).input),
    /Screening is currently unavailable/,
  );
  assert.equal(r.calls(), 0);
});
test('shutdown aborts active work and rejects new requests', async (t) => {
  const r = rig(t, { hold: true });
  const started = r.runs.create(run(r.patient.id).input);
  await until(() => r.runs.get(started.id).stage === 'intake');
  const queued = r.runs.create(run(r.patient.id).input);
  await r.runs.onModuleDestroy();
  assert.equal(r.runs.get(started.id).stage, 'cancelled');
  assert.equal(r.runs.get(queued.id).stage, 'cancelled');
  assert.throws(() => r.runs.create(run(r.patient.id).input), /shutting down/);
});
test('unexpected provider errors are sanitized in saved runs', async (t) => {
  const r = rig(t);
  t.mock.method(r.coordinator, 'execute', async () => {
    throw new Error('patient secret');
  });
  const started = r.runs.create(run(r.patient.id).input);
  await until(() => terminalStages.has(r.runs.get(started.id).stage));
  assert.equal(r.runs.get(started.id).error?.code, 'RUN_FAILED');
  assert.ok(!JSON.stringify(r.runs.get(started.id)).includes('patient secret'));
});

test('automatic discovery skips oversized candidates and screens a complete supported protocol', async (t) => {
  const r = rig(t);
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
  const started = r.runs.create({ patientId: r.patient.id, maxTrials: 1 });
  await until(() => terminalStages.has(r.runs.get(started.id).stage));
  const finished = r.runs.get(started.id);
  assert.equal(finished.stage, 'completed');
  assert.equal(finished.report?.trials.length, 1);
  assert.equal(finished.report?.trials[0].id, trial().id);
  assert.equal(r.calls(), 2);
});
test('automatic discovery reports when all matching protocols exceed the screening limit', async (t) => {
  const r = rig(t);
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
  const started = r.runs.create({ patientId: r.patient.id, maxTrials: 1 });
  await until(() => terminalStages.has(r.runs.get(started.id).stage));
  assert.equal(r.runs.get(started.id).stage, 'failed');
  assert.equal(r.runs.get(started.id).error?.code, 'NO_SCREENABLE_TRIALS');
  assert.equal(r.calls(), 1);
});
