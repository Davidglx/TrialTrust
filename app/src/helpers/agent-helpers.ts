import type { RunEvent, RunStage, AgentRun, RunSummary, SignedReceipt } from '../types/api-run';
import type { AgentStage } from '../types/workspace';
import type { AgentClient, AgentHealth } from '../types/agent-api';
import type { PatientRecord } from '../types/api-patient';
import type { TrialSearchResult } from '../types/api-trial';
export class AgentApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'AgentApiError';
  }
}
export abstract class AgentHelpers {
  public static readonly terminalRunStages: RunStage[] = ['completed', 'failed', 'cancelled'];
  public static readonly runStageLabels: Record<RunStage, string> = {
    queued: 'Queued',
    intake: 'Reading patient record',
    discovery: 'Finding trials',
    verification: 'Verifying handoff',
    screening: 'Screening criteria',
    report: 'Preparing report',
    completed: 'Ready for review',
    failed: 'Run failed',
    cancelled: 'Cancelled',
  };
  public static readonly agentStages: AgentStage[] = [
    {
      id: 'intake',
      label: 'Read the record',
      description: 'Extract documented facts with source references.',
      stages: ['queued', 'intake'],
    },
    {
      id: 'discovery',
      label: 'Collect the criteria',
      description: 'Attach trial protocols and verify the local handoff.',
      stages: ['discovery', 'verification'],
    },
    {
      id: 'screening',
      label: 'Check the evidence',
      description: 'Compare every criterion with the patient sources.',
      stages: ['screening'],
    },
    {
      id: 'report',
      label: 'Sign the report',
      description: 'Return cited findings for study-team review.',
      stages: ['report', 'completed'],
    },
  ];
  public static isTerminalRun(stage: RunStage): boolean {
    return AgentHelpers.terminalRunStages.includes(stage);
  }
  public static stageIndex(stage: RunStage): number {
    return AgentHelpers.agentStages.findIndex((group) => group.stages.includes(stage));
  }
  public static mergeRunEvents(...collections: RunEvent[][]): RunEvent[] {
    return [...new Map(collections.flat().map((event) => [event.sequence, event])).values()].sort(
      (a, b) => a.sequence - b.sequence,
    );
  }
  public static readRunId(search: string): string | null {
    const id = new URLSearchParams(search).get('run');
    return id && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
      ? id
      : null;
  }
  public static formatRunTime(value: string): string {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  }
  public static parseProgressEvent(frame: string): RunEvent | null {
    const lines = frame.split(/\r?\n/);
    const type = lines
      .find((line) => line.startsWith('event:'))
      ?.slice(6)
      .trim();
    if (type !== 'progress') return null;
    const data = lines
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart())
      .join('\n');
    let value: unknown;
    try {
      value = JSON.parse(data);
    } catch {
      return null;
    }
    if (!value || typeof value !== 'object') return null;
    const event = value as RunEvent;
    return Number.isSafeInteger(event.sequence) &&
      event.sequence > 0 &&
      Object.hasOwn(AgentHelpers.runStageLabels, event.stage) &&
      typeof event.message === 'string' &&
      typeof event.at === 'string'
      ? event
      : null;
  }
  public static async consumeProgressStream(
    response: Response,
    onEvent: (event: RunEvent) => void,
    signal: AbortSignal,
  ): Promise<void> {
    if (!response.body) throw new Error('Progress stream is unavailable.');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = '';
    try {
      while (true) {
        signal.throwIfAborted();
        const { done, value } = await reader.read();
        pending += decoder.decode(value, { stream: !done });
        pending = pending.replace(/\r\n/g, '\n');
        if (pending.length > 65536) throw new Error('Progress event exceeds the supported size.');
        let end = pending.indexOf('\n\n');
        while (end >= 0) {
          const event = AgentHelpers.parseProgressEvent(pending.slice(0, end));
          if (event) onEvent(event);
          pending = pending.slice(end + 2);
          end = pending.indexOf('\n\n');
        }
        if (done) break;
      }
    } finally {
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
  }
  private static readonly failures: Record<string, string> = {
    AI_INCOMPLETE: 'Screening ended before all findings were returned. No report was issued.',
    AI_INVALID_OUTPUT: 'The screening result could not be validated. No report was issued.',
    AI_NOT_CONFIGURED: 'Screening is currently unavailable. Contact your workspace administrator.',
    AI_AUTHENTICATION_FAILED:
      'Screening is currently unavailable. Contact your workspace administrator.',
    AI_RATE_LIMITED: 'Screening is busy. Please try again later.',
    AI_REQUEST_FAILED: 'The screening service could not complete this request. Please try again.',
  };
  public static agentMessage(message: string, code?: string): string {
    if (code && AgentHelpers.failures[code]) return AgentHelpers.failures[code];
    return message.replace(/Claude|Anthropic|OpenAI|Gemini/gi, 'the screening service');
  }
  public static createAgentClient(
    options: {
      baseUrl?: string;
      getToken?: () => string;
      fetch?: typeof fetch;
    } = {},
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
      if (response.status === 401) {
        if (typeof window !== 'undefined')
          window.dispatchEvent(new Event('wallet-session-expired'));
        message = 'Workspace access is restricted. Contact your administrator.';
      } else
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
            credentials: 'include',
            body,
            headers: headers(body),
            signal: signal
              ? AbortSignal.any([signal, AbortSignal.timeout(30000)])
              : AbortSignal.timeout(30000),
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
          if (input.registry) query.set('registry', input.registry);
          if (input.location) query.set('location', input.location);
          if (input.pageToken) query.set('pageToken', input.pageToken);
          return request<TrialSearchResult>(`/trials?${query}`, 'GET', undefined, signal);
        },
      },
      runs: {
        create: (input, signal) =>
          request<AgentRun>('/runs', 'POST', JSON.stringify(input), signal),
        get: (id, signal) =>
          request<AgentRun>(`/runs/${encodeURIComponent(id)}`, 'GET', undefined, signal),
        list: async (signal) =>
          (
            await request<{
              runs: RunSummary[];
            }>('/runs', 'GET', undefined, signal)
          ).runs,
        getReportAnchor: (id, signal) =>
          request<SignedReceipt>(
            `/runs/${encodeURIComponent(id)}/report/anchor`,
            'GET',
            undefined,
            signal,
          ),
        anchorReport: (id, signal) =>
          request<SignedReceipt>(
            `/runs/${encodeURIComponent(id)}/report/anchor`,
            'POST',
            undefined,
            signal,
          ),
        cancel: (id, signal) =>
          request<AgentRun>(`/runs/${encodeURIComponent(id)}/cancel`, 'POST', undefined, signal),
        events: async (id, after, onEvent, signal) => {
          const streamHeaders = headers();
          streamHeaders.set('Accept', 'text/event-stream');
          if (after) streamHeaders.set('Last-Event-ID', String(after));
          const response = await checked(
            await transport(`${base}/runs/${encodeURIComponent(id)}/events`, {
              headers: streamHeaders,
              credentials: 'include',
              signal,
            }),
          );
          if (!response.headers.get('content-type')?.includes('text/event-stream'))
            throw new AgentApiError('Progress streaming is unavailable.', 502);
          await AgentHelpers.consumeProgressStream(response, onEvent, signal);
        },
      },
    };
  }
}
