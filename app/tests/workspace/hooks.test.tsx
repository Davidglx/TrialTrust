import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AgentApiError } from '../../src/helpers/agent-helpers';
import { useAgentConnection } from '../../src/hooks/workspace-hooks';
import { usePatientIntake } from '../../src/hooks/workspace-hooks';
import { useTrialDiscovery } from '../../src/hooks/workspace-hooks';
import { useAgentRun } from '../../src/hooks/workspace-hooks';
import {
  completedRun,
  event,
  fakeClient,
  patient,
  patientId,
  queuedRun,
  runId,
  trial,
} from './fixtures';
describe('backend connection', () => {
  it('loads health and history, supports retries, and distinguishes auth from offline failures', async () => {
    const client = fakeClient();
    vi.mocked(client.runs.list).mockResolvedValue([queuedRun()]);
    const { result, rerender } = renderHook(
      ({ revision }) => useAgentConnection(client, revision),
      { initialProps: { revision: 0 } },
    );
    await waitFor(() => expect(result.current.status).toBe('online'));
    expect(result.current.recentRuns).toHaveLength(1);
    vi.mocked(client.runs.list).mockRejectedValueOnce(new AgentApiError('auth', 401));
    rerender({ revision: 1 });
    await waitFor(() => expect(result.current.status).toBe('unauthorized'));
    vi.mocked(client.health).mockRejectedValueOnce(new Error('offline'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('offline'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('online'));
  });
  it('ignores stale responses after unmount', async () => {
    const client = fakeClient();
    let resolve: (value: Awaited<ReturnType<typeof client.health>>) => void = () => {};
    vi.mocked(client.health).mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const { unmount } = renderHook(() => useAgentConnection(client, 0));
    unmount();
    await act(async () => {
      resolve({
        status: 'ok',
        service: 'test',
        model: 'haiku',
        aiConfigured: true,
        registry: 'registry',
        identity: 'local',
        payments: 'none',
      });
    });
  });
});
describe('patient intake hook', () => {
  it('saves both text and file inputs and clears saved state', async () => {
    const client = fakeClient();
    const { result } = renderHook(() => usePatientIntake(client));
    await act(async () => {
      await result.current.save({ text: 'asthma', provenance: 'real' });
    });
    expect(result.current.patient?.id).toBe(patientId);
    await act(async () => {
      await result.current.save({
        file: new File(['record'], 'patient.txt'),
        provenance: 'synthetic',
      });
    });
    expect(client.patients.upload).toHaveBeenCalledTimes(1);
    act(() => result.current.clear());
    expect(result.current.patient).toBeNull();
    expect(result.current.error).toBe('');
  });
  it('rejects duplicate submissions, handles errors, and aborts pending work on clear', async () => {
    const client = fakeClient();
    let done: (value: typeof patient) => void = () => {};
    vi.mocked(client.patients.create).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          done = resolve;
        }),
    );
    const { result } = renderHook(() => usePatientIntake(client));
    let pending: Promise<unknown>;
    act(() => {
      pending = result.current.save({ text: 'case', provenance: 'synthetic' });
    });
    await act(async () => {
      expect(await result.current.save({ text: 'duplicate', provenance: 'synthetic' })).toBeNull();
    });
    expect(client.patients.create).toHaveBeenCalledTimes(1);
    act(() => result.current.clear());
    await act(async () => {
      done(patient);
      await pending;
    });
    expect(result.current.patient).toBeNull();
    vi.mocked(client.patients.create).mockRejectedValueOnce(new Error('Invalid record'));
    await act(async () => {
      await result.current.save({ text: 'case', provenance: 'synthetic' });
    });
    expect(result.current.error).toBe('Invalid record');
  });
});
describe('trial discovery hook', () => {
  it('validates search, paginates with the original query, deduplicates, and bounds selections', async () => {
    const client = fakeClient();
    const { result } = renderHook(() => useTrialDiscovery(client));
    await act(async () => {
      await result.current.search();
    });
    expect(result.current.error).toMatch(/condition/);
    act(() => {
      result.current.setCondition('Asthma');
      result.current.setLocation('Lagos');
    });
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [trial],
      nextPageToken: 'page-two',
    });
    await act(async () => {
      await result.current.search();
    });
    expect(result.current.nextPage).toBe('page-two');
    act(() => {
      result.current.toggle(trial);
      result.current.setCondition('different draft');
    });
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [trial, { ...trial, id: 'NCT87654321' }],
      nextPageToken: null,
    });
    await act(async () => {
      await result.current.search(true);
    });
    expect(client.trials.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ condition: 'Asthma', location: 'Lagos', pageToken: 'page-two' }),
      expect.any(AbortSignal),
    );
    expect(result.current.trials).toHaveLength(2);
    expect(result.current.selected.map(({ id }) => id)).toEqual([trial.id]);
    for (const id of ['b', 'c', 'd', 'e', 'f']) act(() => result.current.toggle({ ...trial, id }));
    expect(result.current.selected).toHaveLength(5);
    expect(result.current.error).toMatch(/five/);
    act(() => result.current.toggle(trial));
    expect(result.current.selected).toHaveLength(4);
    act(() => result.current.reset('Oncology'));
    expect(result.current.trials).toEqual([]);
    expect(result.current.condition).toBe('Oncology');
    expect(result.current.selected).toEqual([]);
  });
  it('shows relevance provenance only for ranked result pages and clears it on reset or registry changes', async () => {
    const client = fakeClient();
    const { result } = renderHook(() => useTrialDiscovery(client));
    const retrieval = {
      mode: 'learned' as const,
      corpusDigest: 'a'.repeat(64),
      modelRevisions: {},
      scope: 'supplied_candidates' as const,
    };
    act(() => result.current.setCondition('Asthma'));
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [trial],
      nextPageToken: 'page-two',
      retrieval,
    });
    await act(async () => {
      await result.current.search();
    });
    expect(result.current.relevanceRanked).toBe(true);
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [],
      nextPageToken: 'page-three',
    });
    await act(async () => {
      await result.current.search(true);
    });
    expect(result.current.relevanceRanked).toBe(true);
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [{ ...trial, id: 'NCT87654321' }],
      nextPageToken: null,
    });
    await act(async () => {
      await result.current.search(true);
    });
    expect(result.current.relevanceRanked).toBe(false);
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [trial],
      nextPageToken: null,
      retrieval,
    });
    await act(async () => {
      await result.current.search();
    });
    expect(result.current.relevanceRanked).toBe(true);
    act(() => result.current.setRegistry('isrctn'));
    expect(result.current.relevanceRanked).toBe(false);
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [trial],
      nextPageToken: null,
      retrieval,
    });
    await act(async () => {
      await result.current.search();
    });
    expect(result.current.relevanceRanked).toBe(true);
    act(() => result.current.reset());
    expect(result.current.relevanceRanked).toBe(false);
  });
  it('keeps search errors visible and aborts stale search results', async () => {
    const client = fakeClient();
    const { result } = renderHook(() => useTrialDiscovery(client));
    act(() => result.current.setCondition('Asthma'));
    vi.mocked(client.trials.search).mockRejectedValueOnce(new Error('Registry unavailable'));
    await act(async () => {
      await result.current.search();
    });
    expect(result.current.error).toBe('Registry unavailable');
    let done: (value: { trials: (typeof trial)[]; nextPageToken: null }) => void = () => {};
    vi.mocked(client.trials.search).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          done = resolve;
        }),
    );
    let pending: Promise<void>;
    act(() => {
      pending = result.current.search();
    });
    act(() => result.current.reset());
    await act(async () => {
      done({ trials: [trial], nextPageToken: null });
      await pending;
    });
    expect(result.current.trials).toEqual([]);
  });
});
describe('agent run hook', () => {
  it('starts once, reads the completed report, and clears run state', async () => {
    const client = fakeClient();
    const { result } = renderHook(() => useAgentRun(client));
    await act(async () => {
      await result.current.start({ patientId, maxTrials: 1 });
    });
    await waitFor(() => expect(result.current.run?.stage).toBe('completed'));
    expect(client.runs.create).toHaveBeenCalledTimes(1);
    expect(result.current.events.map((value) => value.sequence)).toEqual([1, 2, 3, 4]);
    act(() => result.current.clear());
    expect(result.current.run).toBeNull();
  });
  it('loads saved runs, surfaces resume failures, and preserves terminal reports', async () => {
    const client = fakeClient();
    const { result } = renderHook(() => useAgentRun(client));
    await act(async () => {
      await result.current.load(runId);
    });
    expect(result.current.run?.receipt).toBeTruthy();
    vi.mocked(client.runs.get).mockRejectedValueOnce(new Error('Run not found'));
    await act(async () => {
      await result.current.load('missing');
    });
    expect(result.current.error).toBe('Run not found');
    await act(async () => {
      await result.current.cancel();
    });
    expect(client.runs.cancel).not.toHaveBeenCalled();
  });
  it('cancels active work, prevents new paid runs while active, and reports cancellation failures', async () => {
    const client = fakeClient();
    vi.mocked(client.runs.get).mockResolvedValue({ ...queuedRun(), stage: 'screening' });
    vi.mocked(client.runs.events).mockImplementation(async (_id, _after, onEvent, signal) => {
      onEvent(event(2));
      await new Promise<void>((resolve) =>
        signal.addEventListener('abort', () => resolve(), { once: true }),
      );
    });
    const { result } = renderHook(() => useAgentRun(client));
    await act(async () => {
      await result.current.start({ patientId, maxTrials: 1 });
    });
    await waitFor(() => expect(result.current.transport).toBe('streaming'));
    await act(async () => {
      expect(await result.current.start({ patientId, maxTrials: 1 })).toBeNull();
    });
    expect(client.runs.create).toHaveBeenCalledTimes(1);
    vi.mocked(client.runs.cancel).mockRejectedValueOnce(new Error('Could not cancel'));
    await act(async () => {
      await result.current.cancel();
    });
    expect(result.current.error).toBe('Could not cancel');
    await act(async () => {
      await result.current.cancel();
    });
    expect(result.current.run?.stage).toBe('cancelled');
  });
  it('uses polling when progress streaming drops and reports creation errors without retrying', async () => {
    const client = fakeClient();
    vi.mocked(client.runs.get).mockResolvedValue(queuedRun());
    vi.mocked(client.runs.events).mockRejectedValue(new Error('Stream dropped'));
    const { result } = renderHook(() => useAgentRun(client));
    await act(async () => {
      await result.current.start({ patientId, maxTrials: 1 });
    });
    await waitFor(() => expect(result.current.transport).toBe('polling'));
    act(() => result.current.clear());
    vi.mocked(client.runs.create).mockRejectedValueOnce(new Error('Connection lost'));
    await act(async () => {
      await result.current.start({ patientId, maxTrials: 1 });
    });
    expect(result.current.error).toMatch(/Check recent runs/);
    expect(client.runs.create).toHaveBeenCalledTimes(2);
  });
  it('ignores a cancelled load and pending run creation after clear', async () => {
    const client = fakeClient();
    let done: (value: ReturnType<typeof completedRun>) => void = () => {};
    vi.mocked(client.runs.get).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          done = resolve;
        }),
    );
    const { result } = renderHook(() => useAgentRun(client));
    let pending: Promise<unknown>;
    act(() => {
      pending = result.current.load(runId);
    });
    act(() => result.current.clear());
    await act(async () => {
      done(completedRun());
      await pending;
    });
    expect(result.current.run).toBeNull();
    vi.mocked(client.runs.create).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          done = resolve;
        }),
    );
    act(() => {
      pending = result.current.start({ patientId, maxTrials: 1 });
    });
    act(() => result.current.clear());
    await act(async () => {
      done(completedRun());
      await pending;
    });
    expect(result.current.run).toBeNull();
  });
});
