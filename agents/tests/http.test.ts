import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Test } from '@nestjs/testing';
import type { AddressInfo } from 'node:net';
import Anthropic from '@anthropic-ai/sdk';
import { AppModule } from '../app.module.js';
import { configureApplication } from '../config/application.js';
import { ENVIRONMENT } from '../config/environment.js';
import { CLAUDE_CLIENT } from '../modules/intelligence/claude.provider.js';
import { TrialsService } from '../modules/trials/trials.service.js';
import { terminalStages, type AgentRun } from '../types/run.js';
import {
  environment,
  findings,
  modelResponse,
  profile,
  pdfBuffer,
  trial,
} from './fixtures.js';

test('HTTP API enforces auth, validates inputs, uploads files, runs agents, and resumes progress events', async (t) => {
  const env = environment();
  const token = 'test-access-token-'.repeat(3);
  env.value.API_ACCESS_TOKEN = token;
  const client = {
    messages: {
      create: async (request: { system: string }) =>
        modelResponse(
          request.system.includes('Extract the patient')
            ? profile()
            : findings(),
        ),
    },
  } as unknown as Anthropic;
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENVIRONMENT)
    .useValue(env.value)
    .overrideProvider(CLAUDE_CLIENT)
    .useValue(client)
    .compile();
  const app = module.createNestApplication({
    bodyParser: false,
    logger: false,
  });
  configureApplication(app);
  await app.listen(0, '127.0.0.1');
  t.after(async () => {
    await app.close();
    env.cleanup();
  });
  const base = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/api`;
  const request = (
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ) =>
    fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  const health = await fetch(base + '/health');
  assert.equal(health.status, 200);
  assert.equal((await health.json()).model, 'claude-haiku-5-5');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await fetch(base + '/patients/unknown')).status, 401);
  assert.equal(
    (await request('/agents', undefined, { Authorization: 'Bearer wrong' }))
      .status,
    401,
  );
  assert.equal(
    (
      await request('/agents', undefined, {
        Authorization: 'X'.repeat(token.length + 7),
      })
    ).status,
    401,
  );
  const agents = await (await request('/agents')).json();
  assert.equal(agents.agents.length, 2);
  assert.equal((await request('/patients', {})).status, 400);
  assert.equal(
    (await request('/patients', { text: 'x', role: 'admin' })).status,
    400,
  );
  assert.equal((await request('/patients/not-a-uuid')).status, 400);
  assert.equal(
    (await request('/patients/11111111-1111-4111-8111-111111111111')).status,
    404,
  );
  const created = await (
    await request('/patients', {
      text: '55 years old\nType 2 diabetes diagnosed in 2018',
      provenance: 'synthetic',
    })
  ).json();
  assert.equal(
    (await (await request(`/patients/${created.id}`)).json()).id,
    created.id,
  );
  const form = new FormData();
  form.append('file', new Blob([pdfBuffer()]), 'summary.pdf');
  form.append('provenance', 'synthetic');
  assert.equal(
    (
      await fetch(base + '/patients/upload', {
        method: 'POST',
        body: form,
        headers: { Authorization: `Bearer ${token}` },
      })
    ).status,
    201,
  );
  const oversized = new FormData();
  oversized.append(
    'file',
    new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)]),
    'large.txt',
  );
  assert.equal(
    (
      await fetch(base + '/patients/upload', {
        method: 'POST',
        body: oversized,
        headers: { Authorization: `Bearer ${token}` },
      })
    ).status,
    413,
  );
  assert.equal(
    (await request('/trials?condition=Asthma&pageSize=100')).status,
    400,
  );
  assert.equal((await request('/trials/invalid')).status, 400);
  t.mock.method(app.get(TrialsService), 'search', async () => ({
    trials: [trial()],
    nextPageToken: null,
  }));
  t.mock.method(app.get(TrialsService), 'get', async () => ({
    ...trial(),
    id: 'NCT12345678',
  }));
  assert.equal(
    (await (await request('/trials?condition=Asthma')).json()).trials.length,
    1,
  );
  assert.equal(
    (await (await request('/trials/NCT12345678')).json()).id,
    'NCT12345678',
  );
  assert.equal(
    (await request('/runs', { patientId: created.id, maxTrials: 50 })).status,
    400,
  );
  const started = (await (
    await request('/runs', {
      patientId: created.id,
      trials: [
        {
          id: 'protocol',
          title: 'Synthetic',
          eligibilityText: trial().eligibilityText,
        },
      ],
      maxTrials: 1,
    })
  ).json()) as AgentRun;
  const deadline = Date.now() + 3_000;
  let current: AgentRun;
  do {
    current = (await (await request(`/runs/${started.id}`)).json()) as AgentRun;
    assert.ok(Date.now() < deadline);
    if (!terminalStages.has(current.stage))
      await new Promise((resolve) => setTimeout(resolve, 10));
  } while (!terminalStages.has(current.stage));
  assert.equal(current.stage, 'completed');
  const output = await (await request(`/runs/${started.id}/report`)).json();
  assert.equal(output.report.requiresHumanReview, true);
  assert.equal(output.report.usage.calls, 2);
  assert.equal(output.receipt.algorithm, 'Ed25519');
  const stream = await request(`/runs/${started.id}/events`, undefined, {
    'Last-Event-ID': '5',
  });
  const events = await stream.text();
  assert.match(events, /id: 6/);
  assert.match(events, /id: 7/);
  assert.ok(!events.includes('id: 1'));
  assert.match(
    await (await request(`/runs/${started.id}/events?after=6`)).text(),
    /completed/,
  );
  assert.equal(
    (await request(`/runs/${started.id}/events?after=-1`)).status,
    400,
  );
  assert.equal(
    (await request('/runs/11111111-1111-4111-8111-111111111111/events')).status,
    404,
  );
  assert.equal((await (await request('/runs')).json()).runs.length, 1);
  assert.equal(
    (await (await request(`/runs/${started.id}/cancel`, {})).json()).stage,
    'completed',
  );
  const cors = await request('/health', undefined, {
    Origin: 'http://localhost:4180',
  });
  assert.equal(
    cors.headers.get('access-control-allow-origin'),
    'http://localhost:4180',
  );
});
