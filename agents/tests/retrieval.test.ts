import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readEnvironment } from '../config/environment.js';
import { CanonicalJsonHelpers } from '../helpers/canonical-json.js';
import { RetrievalService } from '../modules/retrieval/retrieval.service.js';
import { TrialsService } from '../modules/trials/trials.service.js';
import { trial } from './fixtures.js';
import type { TrialSearchResult } from '../types/trial.js';
function setup() {
  const environment = readEnvironment({
    ML_SERVICE_URL: 'http://127.0.0.1:3200/',
    ML_SERVICE_TOKEN: 'test-local-token',
    ML_RETRIEVAL_MODE: 'hybrid',
  });
  const first = trial();
  const second = { ...first, id: 'provided-2', title: 'Other diabetes trial' };
  const result: TrialSearchResult = {
    trials: [first, second],
    nextPageToken: 'next',
  };
  const documents = result.trials.map((item) => ({
    id: item.id,
    title: item.title,
    text: [item.conditions.join('; '), item.eligibilityText].join('\n'),
  }));
  const response = {
    version: '1',
    mode: 'hybrid',
    corpus_digest: CanonicalJsonHelpers.digest(documents),
    model_revisions: { model: 'revision' },
    scope: 'supplied_candidates',
    requires_human_review: true,
    ranking: [second, first].map((item, index) => ({
      id: item.id,
      rank: index + 1,
      score: 1 - index * 0.1,
      bm25_score: 0.5,
      semantic_score: 1,
    })),
  };
  return {
    environment,
    result,
    documents,
    response,
    service: new RetrievalService(environment),
  };
}
test('local retrieval validates provenance, preserves original snapshots and page tokens, and does not disclose patient sources', async (t) => {
  const { service, result, documents, response } = setup();
  t.mock.method(
    globalThis,
    'fetch',
    async (url: string | URL | Request, init?: RequestInit) => {
      assert.equal(String(url), 'http://127.0.0.1:3200/v1/rank');
      assert.equal(init?.redirect, 'error');
      assert.equal(
        (init?.headers as Record<string, string>).authorization,
        'Bearer test-local-token',
      );
      assert.deepEqual(JSON.parse(String(init?.body)), {
        query: 'Type 2 diabetes',
        documents,
        mode: 'hybrid',
        top_k: 2,
      });
      return new Response(JSON.stringify(response));
    },
  );
  const ranked = await service.rank('Type 2 diabetes', result);
  assert.equal(ranked.trials[0], result.trials[1]);
  assert.equal(ranked.trials[1], result.trials[0]);
  assert.equal(ranked.nextPageToken, 'next');
  assert.equal(ranked.retrieval?.scope, 'supplied_candidates');
  assert.equal(result.trials[0].id, 'provided-1');
});
test('automatic retrieval returns the actual ranking mode', async (t) => {
  const { environment, service, result, response } = setup();
  environment.ML_RETRIEVAL_MODE = 'auto';
  let mode = 'bm25';
  t.mock.method(
    globalThis,
    'fetch',
    async (_url: unknown, init?: RequestInit) => {
      assert.equal(JSON.parse(String(init?.body)).mode, 'auto');
      return new Response(JSON.stringify({ ...response, mode }));
    },
  );
  for (const supportedMode of ['bm25', 'learned']) {
    mode = supportedMode;
    assert.equal(
      (await service.rank('x', result)).retrieval?.mode,
      supportedMode,
    );
  }
  mode = 'semantic';
  await assert.rejects(
    () => service.rank('x', result),
    /ranking is unavailable/,
  );
});
test('disabled and empty retrieval perform no requests, and tokens remain optional on loopback', async (t) => {
  const { result, service, response, environment } = setup();
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async (_url: unknown, init?: RequestInit) => {
      assert.equal(
        (init?.headers as Record<string, string>).authorization,
        undefined,
      );
      return new Response(JSON.stringify(response));
    },
  );
  assert.equal(
    await new RetrievalService(readEnvironment({})).rank('x', result),
    result,
  );
  const empty = { trials: [], nextPageToken: null };
  assert.equal(await service.rank('x', empty), empty);
  assert.equal(fetch.mock.callCount(), 0);
  environment.ML_SERVICE_TOKEN = '';
  await service.rank('x', result);
});
test('invalid, incomplete, reordered or oversized ML responses fail explicitly without changing registry order', async (t) => {
  const { service, result, response } = setup();
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(''));
  const invalid = [
    {},
    { ...response, mode: 'semantic' },
    { ...response, corpus_digest: 'a'.repeat(64) },
    { ...response, ranking: [] },
    { ...response, ranking: [response.ranking[0], response.ranking[0]] },
    {
      ...response,
      ranking: [{ ...response.ranking[0], id: 'unknown' }, response.ranking[1]],
    },
    {
      ...response,
      ranking: [{ ...response.ranking[0], rank: 2 }, response.ranking[1]],
    },
    {
      ...response,
      ranking: [{ ...response.ranking[0], score: 0 }, response.ranking[1]],
    },
    { ...response, requires_human_review: false },
  ];
  for (const value of invalid) {
    mock.mock.mockImplementation(
      async () => new Response(JSON.stringify(value)),
    );
    await assert.rejects(
      () => service.rank('x', result),
      /ranking is unavailable/,
    );
  }
  for (const response of [
    new Response('broken'),
    new Response('x'.repeat(64001)),
    new Response(null, { status: 204 }),
    new Response('', { status: 503 }),
  ]) {
    mock.mock.mockImplementation(async () => response);
    await assert.rejects(
      () => service.rank('x', result),
      /ranking is unavailable/,
    );
  }
  mock.mock.mockImplementation(async () => {
    throw new Error('internal secret');
  });
  await assert.rejects(
    () => service.rank('x', result),
    /ranking is unavailable/,
  );
  assert.equal(result.trials[0].id, 'provided-1');
});
test('retrieval honors preflight and in-flight cancellation and never follows redirects', async (t) => {
  const { service, result, response } = setup();
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(() => service.rank('x', result, abort.signal), {
    name: 'AbortError',
  });
  const active = new AbortController();
  t.mock.method(globalThis, 'fetch', async () => {
    active.abort();
    return new Response(JSON.stringify(response));
  });
  await assert.rejects(() => service.rank('x', result, active.signal), {
    name: 'AbortError',
  });
});
test('retrieval service configuration permits loopback and the Compose ML origin', () => {
  for (const url of [
    'bad',
    'https://example.com',
    'http://example.com',
    'http://user:pass@localhost:3200',
    'http://localhost:3200/path',
    'http://localhost:3200/?q=x',
    'http://localhost:3200/#fragment',
    'http://ml:3201',
    'http://ml:3200/rank',
    'http://user:pass@ml:3200',
  ]) {
    assert.throws(
      () => readEnvironment({ ML_SERVICE_URL: url }),
      /ML service URL/,
    );
  }
  assert.equal(
    readEnvironment({ ML_SERVICE_URL: 'http://localhost:3200/' })
      .ML_SERVICE_URL,
    'http://localhost:3200',
  );
  assert.equal(
    readEnvironment({ ML_SERVICE_URL: 'http://[::1]:3200' }).ML_SERVICE_URL,
    'http://[::1]:3200',
  );
  assert.equal(
    readEnvironment({ ML_SERVICE_URL: 'http://ml:3200' }).ML_SERVICE_URL,
    'http://ml:3200',
  );
  assert.throws(() => readEnvironment({ ML_RETRIEVAL_MODE: 'invented' }));
});
test('a deployment can supply a private ML hostname while preserving explicit URL configuration', () => {
  const host = 'trialtrust-testnet-ml-8jq3';
  assert.equal(
    readEnvironment({ ML_SERVICE_INTERNAL_HOST: host }).ML_SERVICE_URL,
    `http://${host}:3200`,
  );
  assert.equal(
    readEnvironment({ ML_SERVICE_INTERNAL_HOST: host, ML_SERVICE_URL: '' })
      .ML_SERVICE_URL,
    '',
  );
  for (const invalid of [
    'example.com',
    '169.254.169.254',
    'ml-8jq3:3200',
    'https://ml-8jq3',
  ]) {
    assert.throws(() => readEnvironment({ ML_SERVICE_INTERNAL_HOST: invalid }));
  }
});
test('both registry search paths call retrieval after normalizing snapshots', async (t) => {
  const { service, result } = setup();
  const rank = t.mock.method(
    service,
    'rank',
    async (query: string, original: TrialSearchResult) => {
      assert.equal(query, 'Asthma');
      assert.equal(original.trials[0].conditions[0], 'Asthma');
      return { ...original, nextPageToken: 'ranked' };
    },
  );
  const trials = new TrialsService(service);
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response(
        JSON.stringify({
          studies: [
            {
              protocolSection: {
                identificationModule: {
                  nctId: 'NCT12345678',
                  briefTitle: 'Asthma study',
                },
                statusModule: { overallStatus: 'RECRUITING' },
                conditionsModule: { conditions: ['Asthma'] },
                eligibilityModule: { eligibilityCriteria: 'Documented asthma' },
              },
            },
          ],
        }),
      ),
  );
  assert.equal(
    (await trials.search({ condition: 'Asthma', pageSize: 2 })).nextPageToken,
    'ranked',
  );
  mock.mock.mockImplementation(
    async () =>
      new Response(
        '<trials><trial><main><trial_id>ISRCTN12345678</trial_id><public_title>Asthma trial</public_title><hc_freetext>Asthma</hc_freetext><recruitment_status>Recruiting</recruitment_status></main><criteria><inclusion_criteria>Asthma</inclusion_criteria><exclusion_criteria></exclusion_criteria></criteria></trial></trials>',
      ),
  );
  assert.equal(
    (
      await trials.search({
        condition: 'Asthma',
        registry: 'isrctn',
        pageSize: 2,
      })
    ).nextPageToken,
    'ranked',
  );
  assert.equal(rank.mock.callCount(), 2);
  assert.equal(result.trials.length, 2);
});
