// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { AgentApiError, AgentHelpers } from '../../src/helpers/agent-helpers';
import {
  completedRun,
  event,
  health,
  patient,
  patientId,
  queuedRun,
  runId,
  trial,
} from './fixtures';
describe('agent API client', () => {
  it('requests all resource endpoints with encoded values and bearer authentication', async () => {
    const transport = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      return Response.json(
        url.includes('/health')
          ? health
          : url.endsWith('/runs')
            ? { runs: [] }
            : url.includes('/runs/')
              ? completedRun()
              : url.includes('/trials?')
                ? { trials: [trial], nextPageToken: null }
                : patient,
      );
    });
    const client = AgentHelpers.createAgentClient({
      baseUrl: 'http://backend/api/',
      getToken: () => ' opaque-token ',
      fetch: transport,
    });
    expect(await client.health()).toEqual(health);
    await client.patients.create({ provenance: 'real', text: 'asthma' });
    await client.patients.get(patientId);
    await client.patients.upload(new File(['case'], 'patient.txt'), 'synthetic');
    await client.trials.search({
      condition: 'asthma & allergies',
      location: 'Lagos',
      pageToken: 'token+',
      pageSize: 2,
    });
    await client.runs.get(runId);
    await client.runs.list();
    await client.runs.cancel(runId);
    expect(new Headers(transport.mock.calls[0][1]?.headers).get('Authorization')).toBe(
      'Bearer opaque-token',
    );
    expect(new Headers(transport.mock.calls[1][1]?.headers).get('Content-Type')).toBe(
      'application/json',
    );
    expect(new Headers(transport.mock.calls[3][1]?.headers).has('Content-Type')).toBe(false);
    expect((transport.mock.calls[3][1]?.body as FormData).get('provenance')).toBe('synthetic');
    const query = new URL(String(transport.mock.calls[4][0]));
    expect(query.searchParams.get('condition')).toBe('asthma & allergies');
    expect(query.searchParams.get('pageToken')).toBe('token+');
  });
  it('creates runs once and sends no authorization header when no token is configured', async () => {
    const transport = vi.fn<typeof fetch>(async () => Response.json(queuedRun()));
    const client = AgentHelpers.createAgentClient({ fetch: transport });
    await client.runs.create({ patientId, maxTrials: 1 });
    expect(transport).toHaveBeenCalledTimes(1);
    expect(JSON.parse(transport.mock.calls[0][1]?.body as string).maxTrials).toBe(1);
    expect(new Headers(transport.mock.calls[0][1]?.headers).has('Authorization')).toBe(false);
  });
  it('surfaces safe backend errors, authentication failures, HTML responses and network errors', async () => {
    const transport = vi.fn<typeof fetch>();
    const client = AgentHelpers.createAgentClient({ fetch: transport });
    transport.mockResolvedValueOnce(Response.json({ message: 'Queue is full' }, { status: 503 }));
    await expect(client.health()).rejects.toThrow('Queue is full');
    transport.mockResolvedValueOnce(new Response('', { status: 401 }));
    await expect(client.health()).rejects.toThrow(/access is restricted/);
    transport.mockResolvedValueOnce(new Response('not json', { status: 500 }));
    await expect(client.health()).rejects.toThrow(/500/);
    transport.mockResolvedValueOnce(
      new Response('<html>page</html>', { headers: { 'Content-Type': 'text/html' } }),
    );
    await expect(client.health()).rejects.toThrow(/unexpected response/);
    transport.mockRejectedValueOnce(new Error('private network diagnostic'));
    await expect(client.health()).rejects.toThrow(/couldn’t connect/);
    const controller = new AbortController();
    controller.abort();
    transport.mockRejectedValueOnce(new Error('aborted'));
    await expect(client.health(controller.signal)).rejects.toThrow('aborted');
    expect(new AgentApiError('message', 401).status).toBe(401);
  });
  it('streams authenticated progress with resume headers and rejects invalid stream responses', async () => {
    const transport = vi.fn<typeof fetch>(
      async () =>
        new Response('event: progress\ndata: ' + JSON.stringify(event(4, 'completed')) + '\n\n', {
          headers: { 'Content-Type': 'text/event-stream' },
        }),
    );
    const client = AgentHelpers.createAgentClient({ fetch: transport, getToken: () => 'token' });
    const callback = vi.fn();
    await client.runs.events(runId, 3, callback, new AbortController().signal);
    expect(new Headers(transport.mock.calls[0][1]?.headers).get('Last-Event-ID')).toBe('3');
    expect(callback).toHaveBeenCalledWith(event(4, 'completed'));
    transport.mockResolvedValueOnce(Response.json({}));
    await expect(
      client.runs.events(runId, 0, callback, new AbortController().signal),
    ).rejects.toThrow(/unavailable/);
  });
});
