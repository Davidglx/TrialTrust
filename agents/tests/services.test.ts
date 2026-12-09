import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { verify } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { PDFParse } from 'pdf-parse';
import { StorageService } from '../modules/storage/storage.service.js';
import { PatientsService } from '../modules/patients/patients.service.js';
import { TrialsService } from '../modules/trials/trials.service.js';
import { IdentityService } from '../modules/identity/identity.service.js';
import { IntelligenceService } from '../modules/intelligence/intelligence.service.js';
import { claudeProvider } from '../modules/intelligence/claude.provider.js';
import { CanonicalJsonHelpers } from '../helpers/canonical-json.js';
import {
  environment,
  patient,
  profile,
  findings,
  trial,
  report,
  run,
  study,
  modelResponse,
  pdfBuffer,
  upload,
} from './fixtures.js';
test('SQLite retains patients and runs across restarts, rejects missing records, and protects files', async (t) => {
  const env = environment();
  t.after(env.cleanup);
  let store = new StorageService(env.value);
  const p = patient();
  const r = run(p.id);
  await store.savePatient(p);
  await store.saveRun(r);
  await assert.rejects(
    async () => await store.getPatient('missing'),
    /not found/,
  );
  await assert.rejects(async () => await store.getRun('missing'), /not found/);
  r.stage = 'intake';
  await store.saveRun(r);
  assert.equal((await store.listRuns()).length, 1);
  assert.equal((await store.unfinishedRuns()).length, 1);
  await store.onApplicationShutdown();
  store = new StorageService(env.value);
  assert.deepEqual(await store.getPatient(p.id), p);
  assert.equal((await store.getRun(r.id)).stage, 'intake');
  r.stage = 'completed';
  await store.saveRun(r);
  assert.equal((await store.unfinishedRuns()).length, 0);
  assert.equal(
    statSync(join(env.value.DATA_DIRECTORY, 'trialtrust.sqlite')).mode & 0o777,
    0o600,
  );
  assert.equal(statSync(env.value.DATA_DIRECTORY).mode & 0o777, 0o700);
  await store.onApplicationShutdown();
});
test('agent signatures survive restart and detect tampering, expiration, and replay', (t) => {
  const env = environment();
  t.after(env.cleanup);
  const identity = new IdentityService(env.value);
  assert.equal(identity.cards().length, 2);
  assert.equal(identity.cards()[0].registryVerification, 'not_connected');
  const handoff = identity.handoff('patient', 'trial');
  assert.equal(identity.verifyHandoff(handoff, 'other', 'trial'), false);
  assert.equal(
    identity.verifyHandoff(
      { ...handoff, signature: 'invalid' },
      'patient',
      'trial',
    ),
    false,
  );
  assert.equal(
    identity.verifyHandoff(
      { ...handoff, issuedAt: Date.now() - 90000 },
      'patient',
      'trial',
    ),
    false,
  );
  assert.equal(identity.verifyHandoff(handoff, 'patient', 'trial'), true);
  assert.equal(identity.verifyHandoff(handoff, 'patient', 'trial'), false);
  const content = report();
  const receipt = identity.receipt(content);
  assert.equal(receipt.reportDigest, CanonicalJsonHelpers.digest(content));
  assert.equal(
    verify(
      null,
      Buffer.from(receipt.reportDigest),
      receipt.publicKey,
      Buffer.from(receipt.signature, 'base64'),
    ),
    true,
  );
  assert.equal(
    verify(
      null,
      Buffer.from(
        CanonicalJsonHelpers.digest({ ...content, model: 'tampered' }),
      ),
      receipt.publicKey,
      Buffer.from(receipt.signature, 'base64'),
    ),
    false,
  );
  assert.equal(new IdentityService(env.value).publicKey, identity.publicKey);
  assert.equal(
    statSync(join(env.value.DATA_DIRECTORY, 'agent-signing-key.pem')).mode &
      0o777,
    0o600,
  );
});
test('patient service accepts text, real/synthetic structured FHIR JSON, and text PDFs', async (t) => {
  const env = environment();
  const store = new StorageService(env.value);
  const service = new PatientsService(store);
  t.after(async () => {
    await store.onApplicationShutdown();
    env.cleanup();
  });
  const text = await service.upload(
    upload('patient.txt', Buffer.from('Asthma\nAge 31')),
    { provenance: 'synthetic' },
  );
  assert.equal((await service.get(text.id)).sources.length, 2);
  const json = await service.upload(
    upload('record.json', Buffer.from('{"resourceType":"Bundle","entry":[]}')),
    { provenance: 'real', externalId: 'case-a' },
  );
  assert.equal(json.provenance, 'real');
  assert.match(json.sources[0].text, /Bundle/);
  assert.equal(json.externalId, 'case-a');
  const pdf = await service.upload(upload('summary.pdf', pdfBuffer()), {});
  assert.equal(pdf.sources[0].id, 'pdf:1');
  assert.match(
    pdf.sources.map((source) => source.text).join(' '),
    /Synthetic patient age 55/,
  );
  for (const [file, metadata] of [
    [undefined, {}],
    [upload('empty.txt', Buffer.alloc(0)), {}],
    [upload('bad.pdf', Buffer.from('not a pdf')), {}],
    [upload('bad.pdf', Buffer.from('%PDF-broken')), {}],
    [upload('bad.json', Buffer.from('{oops')), {}],
    [upload('array.json', Buffer.from('[]')), {}],
    [upload('bad.txt', Buffer.from([0xff])), {}],
    [upload('bad.exe', Buffer.from('plain')), {}],
    [upload('large.txt', Buffer.alloc(5 * 1024 * 1024 + 1, 1)), {}],
    [upload('case.txt', Buffer.from('text')), { provenance: 'unknown' }],
  ] as const)
    await assert.rejects(() => service.upload(file, metadata));
});
test('trial registry adapter constructs only fixed-host URLs and preserves snapshot metadata', async (t) => {
  const service = new TrialsService();
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    const url = new URL(String(input));
    assert.equal(url.origin, 'https://clinicaltrials.gov');
    if (url.pathname.endsWith('/studies')) {
      assert.equal(url.searchParams.get('query.cond'), 'Asthma');
      assert.equal(url.searchParams.get('query.locn'), 'Lagos');
      assert.equal(url.searchParams.get('pageToken'), 'next');
      assert.equal(
        url.searchParams.get('filter.overallStatus'),
        'RECRUITING,NOT_YET_RECRUITING',
      );
      return Response.json({ studies: [study()], nextPageToken: 'later' });
    }
    return Response.json(study());
  });
  const result = await service.search({
    condition: 'Asthma',
    location: 'Lagos',
    pageSize: 2,
    pageToken: 'next',
  });
  assert.equal(result.nextPageToken, 'later');
  assert.equal(result.trials[0].lastUpdated, '2026-11-20');
  assert.equal(result.trials[0].criteria.length, 5);
  assert.match(result.trials[0].eligibilityText, /Minimum age/);
  assert.equal(
    (await service.get('NCT12345678')).sourceUrl,
    'https://clinicaltrials.gov/study/NCT12345678',
  );
  await assert.rejects(() => service.get('../secret'), /Invalid/);
  assert.throws(() => service.normalize({}), /eligibility/);
  const minimal = study();
  delete (minimal.protocolSection as Partial<typeof minimal.protocolSection>)
    .conditionsModule;
  assert.deepEqual(service.normalize(minimal).conditions, []);
});
test('registry failures, malformed responses, timeouts, and cancellation are explicit', async (t) => {
  const service = new TrialsService();
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('', { status: 404 }),
  );
  await assert.rejects(() => service.get('NCT12345678'), /not found/);
  mock.mock.mockImplementation(async () => new Response('', { status: 503 }));
  await assert.rejects(() => service.get('NCT12345678'), /unavailable/);
  mock.mock.mockImplementation(async () => Response.json({ studies: 'bad' }));
  await assert.rejects(
    () => service.search({ condition: 'x', pageSize: 1 }),
    /invalid response/,
  );
  mock.mock.mockImplementation(async () => {
    throw new Error('secret connection details');
  });
  await assert.rejects(() => service.get('NCT12345678'), /request failed/);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () => service.get('NCT12345678', controller.signal),
    /secret connection/,
  );
  mock.mock.mockImplementation(async () => Response.json({}));
  assert.deepEqual(await service.search({ condition: 'x', pageSize: 1 }), {
    trials: [],
    nextPageToken: null,
  });
});
test('Claude configuration uses the requested model with no automatic retries', (t) => {
  const env = environment();
  t.after(env.cleanup);
  const client = claudeProvider.useFactory({
    ...env.value,
    ANTHROPIC_WORKSPACE_ID: 'workspace-test',
  });
  assert.equal(client.maxRetries, 0);
  assert.equal(client.timeout, 90000);
});
test('Claude intake and screening enforce schemas, usage, exact citations, and conservative missing evidence', async (t) => {
  const env = environment();
  t.after(env.cleanup);
  const requests: Record<string, unknown>[] = [];
  const client = {
    messages: {
      create: async (request: Record<string, unknown>) => {
        requests.push(request);
        return modelResponse(requests.length === 1 ? profile() : findings());
      },
    },
  } as unknown as Anthropic;
  const intelligence = new IntelligenceService(client, env.value);
  const intake = await intelligence.intake(
    patient(),
    new AbortController().signal,
  );
  const screening = await intelligence.screen(
    patient(),
    trial(),
    new AbortController().signal,
  );
  assert.equal(intake.usage.calls, 1);
  assert.equal(screening.data.reviewStatus, 'more_information_needed');
  assert.ok(
    screening.data.findings.every(({ method }) => method === 'model_proposal'),
  );
  assert.equal(requests[0].model, 'claude-haiku-5-5');
  assert.equal(requests[1].max_tokens, 8000);
  assert.match(String(requests[1].system), /Missing history is unknown/);
  assert.ok(requests[0].output_config);
});
test('screens long protocols in bounded batches with full context and ordered coverage', async (t) => {
  const env = environment();
  t.after(env.cleanup);
  const snapshot = {
    ...trial(),
    criteria: Array.from({ length: 59 }, (_, index) => ({
      id: `criterion:${index + 1}`,
      kind: 'inclusion' as const,
      text: `Documented requirement ${index + 1}`,
    })),
  };
  const batches: string[][] = [];
  const client = {
    messages: {
      create: async (request: {
        max_tokens: number;
        messages: { content: string }[];
      }) => {
        const input = JSON.parse(request.messages[0].content);
        assert.deepEqual(input.trial, snapshot);
        assert.equal(request.max_tokens, 8000);
        batches.push(input.criterionIds);
        if (input.criterionIds.length > 16)
          return modelResponse({}, 'max_tokens');
        return modelResponse({
          findings: [...input.criterionIds].reverse().map((criterionId) => ({
            criterionId,
            status: 'unknown',
            explanation: 'No source documents this requirement.',
            evidence: [],
            missingInformation: [],
          })),
        });
      },
    },
  } as unknown as Anthropic;
  const service = new IntelligenceService(client, env.value);
  const result = await service.screen(
    patient(),
    snapshot,
    new AbortController().signal,
  );
  assert.deepEqual(
    batches.map(({ length }) => length),
    [16, 16, 16, 11],
  );
  assert.deepEqual(
    result.data.findings.map(({ criterionId }) => criterionId),
    snapshot.criteria.map(({ id }) => id),
  );
  assert.equal(result.data.trialDigest, snapshot.digest);
  assert.deepEqual(result.usage, {
    inputTokens: 400,
    outputTokens: 320,
    calls: 4,
  });
});
test('Claude failure modes never retry, upgrade, or expose provider errors', async (t) => {
  const env = environment();
  t.after(env.cleanup);
  let response: unknown = modelResponse(profile(), 'max_tokens');
  let failure: unknown;
  let count = 0;
  const client = {
    messages: {
      create: async () => {
        count++;
        if (failure) throw failure;
        return response;
      },
    },
  } as unknown as Anthropic;
  const service = new IntelligenceService(client, env.value);
  await assert.rejects(
    () => service.intake(patient(), new AbortController().signal),
    { code: 'AI_INCOMPLETE' },
  );
  response = modelResponse({ wrong: true });
  await assert.rejects(
    () => service.intake(patient(), new AbortController().signal),
    { code: 'AI_INVALID_OUTPUT' },
  );
  response = {
    content: [{ type: 'text', text: 'bad json' }],
    stop_reason: 'end_turn',
  };
  await assert.rejects(
    () => service.intake(patient(), new AbortController().signal),
    { code: 'AI_REQUEST_FAILED' },
  );
  failure = new Anthropic.AuthenticationError(
    401,
    undefined,
    'secret provider error',
    new Headers(),
  );
  await assert.rejects(
    () => service.intake(patient(), new AbortController().signal),
    { code: 'AI_AUTHENTICATION_FAILED' },
  );
  failure = new Anthropic.RateLimitError(
    429,
    undefined,
    'secret rate error',
    new Headers(),
  );
  await assert.rejects(
    () => service.intake(patient(), new AbortController().signal),
    { code: 'AI_RATE_LIMITED' },
  );
  failure = new Error('raw credentials');
  await assert.rejects(
    () => service.intake(patient(), new AbortController().signal),
    { code: 'AI_REQUEST_FAILED' },
  );
  assert.equal(count, 6);
  const disabled = new IntelligenceService(client, {
    ...env.value,
    ANTHROPIC_API_KEY: '',
  });
  await assert.rejects(
    () => disabled.intake(patient(), new AbortController().signal),
    { code: 'AI_NOT_CONFIGURED' },
  );
  assert.equal(count, 6);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () => service.intake(patient(), controller.signal),
    /raw credentials/,
  );
});
test('PDF limits reject excessive pages before extraction and reject scanned/empty documents', async (t) => {
  const env = environment();
  const store = new StorageService(env.value);
  const service = new PatientsService(store);
  t.after(async () => {
    await store.onApplicationShutdown();
    env.cleanup();
  });
  const info = t.mock.method(
    PDFParse.prototype,
    'getInfo',
    async () => ({ total: 51 }) as Awaited<ReturnType<PDFParse['getInfo']>>,
  );
  await assert.rejects(
    () => service.upload(upload('pages.pdf', pdfBuffer()), {}),
    /50 pages/,
  );
  info.mock.mockImplementation(
    async () => ({ total: 1 }) as Awaited<ReturnType<PDFParse['getInfo']>>,
  );
  const text = t.mock.method(
    PDFParse.prototype,
    'getText',
    async () =>
      ({ total: 1, text: '', pages: [] }) as unknown as Awaited<
        ReturnType<PDFParse['getText']>
      >,
  );
  await assert.rejects(
    () => service.upload(upload('scanned.pdf', pdfBuffer()), {}),
    /OCR/,
  );
  text.mock.mockImplementation(
    async () =>
      ({ total: 1, text: 'text', pages: [] }) as unknown as Awaited<
        ReturnType<PDFParse['getText']>
      >,
  );
  await assert.rejects(
    () => service.upload(upload('empty-pages.pdf', pdfBuffer()), {}),
    /page text/,
  );
});
