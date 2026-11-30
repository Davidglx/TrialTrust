import type { AgentClient, AgentHealth } from '../types/agent-api';
import type { AgentRun, RunSummary } from '../types/api-run';
import type { PatientRecord } from '../types/api-patient';
import type { TrialSearchResult } from '../types/api-trial';
import { consumeProgressStream } from './agent-event-stream';
export class AgentApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'AgentApiError';
  }
}
export function createAgentClient(
  options: { baseUrl?: string; getToken?: () => string; fetch?: typeof fetch } = {},
): AgentClient {
  const base = (options.baseUrl ?? '/api').replace(/\/$/, '');
  const transport = options.fetch ?? globalThis.fetch.bind(globalThis);
  function headers(body?: BodyInit): Headers {
    const result = new Headers({ Accept: 'application/json' });
    const token = options.getToken?.().trim();
    if (token) result.set('Authorization', `Bearer ${token}`);
    if (typeof body === 'string') result.set('Content-Type', 'application/json');
    return result;
  }
  async function checked(response: Response): Promise<Response> {
    if (response.ok) return response;
    let message = `The request could not be completed (${response.status}).`;
    if (response.status === 401)
      message = 'Workspace access is restricted. Contact your administrator.';
    else
      try {
        const body = await response.json();
        if (typeof body.message === 'string') message = body.message;
      } catch {
        /* keep the status message when the response is not json */
      }
    throw new AgentApiError(message, response.status);
  }
  async function request<T>(
    path: string,
    method: string,
    body?: BodyInit,
    signal?: AbortSignal,
  ): Promise<T> {
    try {
      const response = await checked(
        await transport(base + path, {
          method,
          body,
          headers: headers(body),
          signal: signal
            ? AbortSignal.any([signal, AbortSignal.timeout(30_000)])
            : AbortSignal.timeout(30_000),
        }),
      );
      if (!response.headers.get('content-type')?.includes('application/json'))
        throw new AgentApiError(
          'The workspace received an unexpected response. Please try again.',
          502,
        );
      return (await response.json()) as T;
    } catch (error) {
      if (signal?.aborted || error instanceof AgentApiError) throw error;
      throw new AgentApiError('We couldn’t connect to the workspace. Please try again.', 0);
    }
  }
  return {
    health: (signal) => request<AgentHealth>('/health', 'GET', undefined, signal),
    patients: {
      create: (input, signal) =>
        request<PatientRecord>('/patients', 'POST', JSON.stringify(input), signal),
      get: (id, signal) =>
        request<PatientRecord>(`/patients/${encodeURIComponent(id)}`, 'GET', undefined, signal),
      upload: (file, provenance, signal) => {
        const form = new FormData();
        form.set('file', file);
        form.set('provenance', provenance);
        return request<PatientRecord>('/patients/upload', 'POST', form, signal);
      },
    },
    trials: {
      search: (input, signal) => {
        const query = new URLSearchParams({
          condition: input.condition,
          pageSize: String(input.pageSize ?? 5),
        });
        if (input.location) query.set('location', input.location);
        if (input.pageToken) query.set('pageToken', input.pageToken);
        return request<TrialSearchResult>(`/trials?${query}`, 'GET', undefined, signal);
      },
    },
    runs: {
      create: (input, signal) => request<AgentRun>('/runs', 'POST', JSON.stringify(input), signal),
      get: (id, signal) =>
        request<AgentRun>(`/runs/${encodeURIComponent(id)}`, 'GET', undefined, signal),
      list: async (signal) =>
        (await request<{ runs: RunSummary[] }>('/runs', 'GET', undefined, signal)).runs,
      cancel: (id, signal) =>
        request<AgentRun>(`/runs/${encodeURIComponent(id)}/cancel`, 'POST', undefined, signal),
      events: async (id, after, onEvent, signal) => {
        const streamHeaders = headers();
        streamHeaders.set('Accept', 'text/event-stream');
        if (after) streamHeaders.set('Last-Event-ID', String(after));
        const response = await checked(
          await transport(`${base}/runs/${encodeURIComponent(id)}/events`, {
            headers: streamHeaders,
            signal,
          }),
        );
        if (!response.headers.get('content-type')?.includes('text/event-stream'))
          throw new AgentApiError('Progress streaming is unavailable.', 502);
        await consumeProgressStream(response, onEvent, signal);
      },
    },
  };
}
