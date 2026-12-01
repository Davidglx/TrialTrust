import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TrialsService } from '../modules/trials/trials.service.js';
import { trialSearchSchema } from '../modules/trials/dto/search-trials.dto.js';
import { createRunSchema } from '../modules/runs/dto/create-run.dto.js';
const record = `<trial><main><trial_id>ISRCTN12345678</trial_id><public_title>Asthma &amp; lung health</public_title><recruitment_status>Recruiting</recruitment_status><hc_freetext>Asthma</hc_freetext></main><criteria><inclusion_criteria>Age over 18\nDocumented asthma</inclusion_criteria><exclusion_criteria>Current smoking</exclusion_criteria><agemin>18 Years</agemin><agemax>65 Years</agemax><gender>Both</gender></criteria></trial>`;
const xml = `<trials>${record}</trials>`;
test('ISRCTN search uses its fixed public API and preserves criteria, identity, and source provenance', async (t) => {
  const service = new TrialsService();
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async (input: string | URL | Request) => {
      const url = new URL(String(input));
      assert.equal(url.origin, 'https://www.isrctn.com');
      assert.equal(url.pathname, '/api/query/format/who');
      assert.equal(url.searchParams.get('limit'), '8');
      assert.match(
        url.searchParams.get('q')!,
        /condition:"Asthma" AND recruitmentCountry:"United Kingdom"/,
      );
      return new Response(xml);
    },
  );
  const result = await service.search({
    registry: 'isrctn',
    condition: 'Asthma',
    location: 'United Kingdom',
    pageSize: 2,
  });
  assert.equal(result.nextPageToken, null);
  const trial = result.trials[0];
  assert.equal(trial.title, 'Asthma & lung health');
  assert.equal(trial.source, 'isrctn');
  assert.equal(trial.sourceUrl, 'https://www.isrctn.com/ISRCTN12345678');
  assert.equal(trial.status, 'RECRUITING');
  assert.equal(trial.lastUpdated, null);
  assert.ok(
    trial.criteria.some(
      (criterion) =>
        criterion.kind === 'exclusion' && criterion.text === 'Current smoking',
    ),
  );
  assert.equal(trial.digest.length, 64);
  mock.mock.mockImplementation(
    async () =>
      new Response(
        `<trials>${record.replace('Recruiting', 'No longer recruiting')}${record.replace('Recruiting', 'Not yet recruiting').replace('ISRCTN12345678', 'ISRCTN87654321')}</trials>`,
      ),
  );
  const filtered = await service.search({
    registry: 'isrctn',
    condition: 'Asthma',
    pageSize: 1,
  });
  assert.equal(filtered.trials.length, 1);
  assert.equal(filtered.trials[0].id, 'ISRCTN87654321');
  mock.mock.mockImplementation(async (input: string | URL | Request) => {
    assert.equal(
      new URL(String(input)).pathname,
      '/api/trial/ISRCTN12345678/format/who',
    );
    return new Response(xml);
  });
  assert.equal((await service.get('ISRCTN12345678')).id, trial.id);
  assert.equal(
    trialSearchSchema.parse({ condition: 'Asthma', registry: 'isrctn' })
      .registry,
    'isrctn',
  );
  assert.ok(
    createRunSchema.safeParse({
      patientId: '11111111-1111-4111-8111-111111111111',
      trialIds: ['ISRCTN12345678'],
    }).success,
  );
  assert.ok(
    !createRunSchema.safeParse({
      patientId: '11111111-1111-4111-8111-111111111111',
      trialIds: ['http://evil.test'],
    }).success,
  );
});
test('ISRCTN distinguishes empty search from missing records and rejects malformed or entity-bearing data', async (t) => {
  const service = new TrialsService();
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response('<trials/>'),
  );
  assert.deepEqual(
    await service.search({
      registry: 'isrctn',
      condition: 'Asthma',
      pageSize: 2,
    }),
    { trials: [], nextPageToken: null },
  );
  await assert.rejects(() => service.get('ISRCTN12345678'), /not found/);
  await assert.rejects(
    () =>
      service.search({
        registry: 'isrctn',
        condition: 'Asthma',
        pageSize: 2,
        pageToken: 'bad',
      }),
    /page tokens/,
  );
  for (const invalid of [
    '<html>Login required</html>',
    '<trials>',
    '<!DOCTYPE trials><trials/>',
    '<trials>' + 'x'.repeat(2000001) + '</trials>',
  ]) {
    mock.mock.mockImplementation(async () => new Response(invalid));
    await assert.rejects(
      () => service.get('ISRCTN12345678'),
      /invalid response/,
    );
  }
  mock.mock.mockImplementation(
    async () =>
      new Response(
        xml.replace(
          '<public_title>Asthma &amp; lung health</public_title>',
          '',
        ),
      ),
  );
  await assert.rejects(() => service.get('ISRCTN12345678'), /eligibility/);
  mock.mock.mockImplementation(
    async () =>
      new Response(
        xml
          .replace('Age over 18\nDocumented asthma', '')
          .replace('Current smoking', ''),
      ),
  );
  await assert.rejects(() => service.get('ISRCTN12345678'), /eligibility/);
  mock.mock.mockImplementation(
    async () =>
      new Response(
        xml
          .replace('<hc_freetext>Asthma</hc_freetext>', '')
          .replace('<agemin>18 Years</agemin>', '')
          .replace('<agemax>65 Years</agemax>', '')
          .replace('<gender>Both</gender>', ''),
      ),
  );
  assert.deepEqual((await service.get('ISRCTN12345678')).conditions, []);
  mock.mock.mockImplementation(
    async () => new Response(xml.replace('ISRCTN12345678', 'ISRCTN87654321')),
  );
  await assert.rejects(() => service.get('ISRCTN12345678'), /different trial/);
  mock.mock.mockImplementation(async () => new Response('', { status: 404 }));
  await assert.rejects(() => service.get('ISRCTN12345678'), /not found/);
  mock.mock.mockImplementation(async () => new Response('', { status: 503 }));
  await assert.rejects(() => service.get('ISRCTN12345678'), /unavailable/);
  mock.mock.mockImplementation(async () => {
    throw new Error('connection detail');
  });
  await assert.rejects(() => service.get('ISRCTN12345678'), /request failed/);
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(
    () => service.get('ISRCTN12345678', abort.signal),
    /connection detail/,
  );
});
