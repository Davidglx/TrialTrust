import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import { TrialsService } from '../modules/trials/trials.service.js';
import { IntelligenceService } from '../modules/intelligence/intelligence.service.js';
import { TrialCriteriaHelpers } from '../helpers/trial-criteria.js';
import { environment, patient, trial } from './fixtures.js';
const text = Array.from(
  { length: 81 },
  (_, index) => `Requirement ${index + 1}`,
).join('\n');
test('registry discovery retains long NCT and ISRCTN protocols without truncating or failing the search', async (t) => {
  const service = new TrialsService();
  const record = {
    protocolSection: {
      identificationModule: {
        nctId: 'NCT12345678',
        briefTitle: 'Long protocol',
      },
      statusModule: { overallStatus: 'RECRUITING' },
      eligibilityModule: { eligibilityCriteria: text },
    },
  };
  const mock = t.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response(
        JSON.stringify({
          studies: [
            record,
            {
              ...record,
              protocolSection: {
                ...record.protocolSection,
                identificationModule: {
                  nctId: 'NCT87654321',
                  briefTitle: 'Short protocol',
                },
                eligibilityModule: { eligibilityCriteria: 'Age over 18' },
              },
            },
          ],
        }),
      ),
  );
  const result = await service.search({ condition: 'Diabetes', pageSize: 5 });
  assert.equal(result.trials.length, 2);
  assert.equal(result.trials[0].criteria.length, 81);
  assert.equal(result.trials[0].criteria.at(-1)?.text, 'Requirement 81');
  assert.equal(result.trials[0].eligibilityText, text);
  mock.mock.mockImplementation(
    async () =>
      new Response(
        `<trials><trial><main><trial_id>ISRCTN12345678</trial_id><public_title>Long diabetes protocol</public_title><recruitment_status>Recruiting</recruitment_status></main><criteria><inclusion_criteria>${text}</inclusion_criteria><exclusion_criteria></exclusion_criteria></criteria></trial></trials>`,
      ),
  );
  const isrctn = await service.search({
    registry: 'isrctn',
    condition: 'Diabetes',
    pageSize: 5,
  });
  assert.equal(isrctn.trials.length, 1);
  assert.equal(isrctn.trials[0].criteria.length, 81);
  assert.equal(isrctn.trials[0].criteria.at(-1)?.text, 'Requirement 81');
  assert.match(isrctn.trials[0].eligibilityText, /Requirement 81/);
});
test('oversized selected protocols fail before any specialist model request', async (t) => {
  const env = environment();
  t.after(env.cleanup);
  let calls = 0;
  const client = {
    messages: {
      create: async () => {
        calls++;
        throw new Error('must not call');
      },
    },
  } as unknown as Anthropic;
  const service = new IntelligenceService(client, env.value);
  const oversized = {
    ...trial(),
    criteria: TrialCriteriaHelpers.parseCriteria(text),
  };
  await assert.rejects(
    () => service.screen(patient(), oversized, new AbortController().signal),
    /Automatic screening supports/,
  );
  assert.equal(calls, 0);
  assert.throws(
    () => TrialCriteriaHelpers.assertScreenable({ ...trial(), criteria: [] }),
    /supports/,
  );
  assert.throws(() => TrialCriteriaHelpers.splitCriteria(text), /80/);
});
