import { toast } from 'react-toastify';
import { ReportHelpers } from '../helpers/report-helpers';
import type { RunExportFormat, RunHistoryFilter, RunExportProgress } from '../types/workspace';
import { useCallback, useEffect, useState, useRef } from 'react';
import type { AgentClient, AgentHealth } from '../types/agent-api';
import type { RunSummary, AgentRun, RunEvent, RunInput } from '../types/api-run';
import type { ConnectionStatus } from '../types/workspace';
import { AgentApiError, AgentHelpers } from '../helpers/agent-helpers';
import type { PatientInput, PatientProvenance, PatientRecord } from '../types/api-patient';
import type { TrialSnapshot, TrialRegistry } from '../types/api-trial';
export function useAgentConnection(client: AgentClient, revision: number) {
  const [health, setHealth] = useState<AgentHealth | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('checking');
  const [recentRuns, setRecentRuns] = useState<RunSummary[]>([]);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setStatus('checking');
    void Promise.all([client.health(controller.signal), client.runs.list(controller.signal)])
      .then(([value, runs]) => {
        if (controller.signal.aborted) return;
        setHealth(value);
        setRecentRuns(runs);
        setStatus('online');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setStatus(
          error instanceof AgentApiError && error.status === 401 ? 'unauthorized' : 'offline',
        );
        setHealth(null);
        setRecentRuns([]);
      });
    return () => controller.abort();
  }, [client, revision, attempt]);
  return { health, status, recentRuns, retry };
}

export function useAgentRun(client: AgentClient) {
  const [run, setRun] = useState<AgentRun | null>(null);
  const [liveEvents, setLiveEvents] = useState<RunEvent[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [transport, setTransport] = useState<'connecting' | 'streaming' | 'polling'>('connecting');
  const mutation = useRef<AbortController | null>(null);
  useEffect(() => () => mutation.current?.abort(), [client]);
  const runId = run?.id;
  const terminal = run ? AgentHelpers.isTerminalRun(run.stage) : true;
  useEffect(() => {
    if (!runId || terminal) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let reconnect: ReturnType<typeof setTimeout>;
    let after = 0;
    let finished = false;
    setTransport('connecting');
    async function refresh() {
      if (controller.signal.aborted) return;
      try {
        const value = await client.runs.get(runId!, controller.signal);
        if (controller.signal.aborted) return;
        setRun(value);
        if (AgentHelpers.isTerminalRun(value.stage)) {
          finished = true;
          setRevision((number) => number + 1);
        }
      } catch {
        /* progress polling can recover from a temporary connection loss */
      }
      if (!finished && !controller.signal.aborted) timer = setTimeout(() => void refresh(), 1500);
    }
    async function connect(attempt = 0) {
      try {
        await client.runs.events(
          runId!,
          after,
          (event) => {
            if (controller.signal.aborted) return;
            after = Math.max(after, event.sequence);
            setTransport('streaming');
            setLiveEvents((current) => AgentHelpers.mergeRunEvents(current, [event]));
            if (AgentHelpers.isTerminalRun(event.stage)) {
              clearTimeout(timer);
              void refresh();
            }
          },
          controller.signal,
        );
      } catch {
        /* polling remains available if the event connection drops */
      }
      if (!finished && !controller.signal.aborted) {
        setTransport('polling');
        if (attempt < 3)
          reconnect = setTimeout(() => void connect(attempt + 1), 1000 * (attempt + 1));
      }
    }
    void refresh();
    void connect();
    return () => {
      controller.abort();
      clearTimeout(timer);
      clearTimeout(reconnect);
    };
  }, [client, runId, terminal]);
  const load = useCallback(
    async (id: string, onNotFound?: () => void): Promise<AgentRun | null> => {
      mutation.current?.abort();
      const controller = new AbortController();
      mutation.current = controller;
      setBusy(true);
      setError('');
      try {
        const value = await client.runs.get(id, controller.signal);
        if (controller.signal.aborted) return null;
        setLiveEvents([]);
        setRun(value);
        return value;
      } catch (failure) {
        if (!controller.signal.aborted) {
          if (onNotFound && failure instanceof AgentApiError && failure.status === 404)
            onNotFound();
          else
            setError(failure instanceof Error ? failure.message : 'The run could not be opened.');
        }
        return null;
      } finally {
        if (mutation.current === controller) {
          mutation.current = null;
          setBusy(false);
        }
      }
    },
    [client],
  );
  async function start(input: RunInput): Promise<AgentRun | null> {
    if (mutation.current || (run && !AgentHelpers.isTerminalRun(run.stage))) return null;
    const controller = new AbortController();
    mutation.current = controller;
    setBusy(true);
    setError('');
    try {
      const value = await client.runs.create(input, controller.signal);
      if (controller.signal.aborted) return null;
      setLiveEvents([]);
      setRun(value);
      setRevision((number) => number + 1);
      return value;
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          (failure instanceof Error ? failure.message : 'The run could not be started.') +
            ' Check recent runs before retrying.',
        );
      setRevision((number) => number + 1);
      return null;
    } finally {
      if (mutation.current === controller) {
        mutation.current = null;
        setBusy(false);
      }
    }
  }
  async function cancel() {
    if (!run || AgentHelpers.isTerminalRun(run.stage) || mutation.current) return;
    const controller = new AbortController();
    mutation.current = controller;
    setBusy(true);
    setError('');
    try {
      const value = await client.runs.cancel(run.id, controller.signal);
      if (!controller.signal.aborted) {
        setRun(value);
        setRevision((number) => number + 1);
      }
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          failure instanceof Error ? failure.message : 'Cancellation could not be confirmed.',
        );
    } finally {
      if (mutation.current === controller) {
        mutation.current = null;
        setBusy(false);
      }
    }
  }
  const refreshReportAnchor = useCallback(
    async (id: string, signal: AbortSignal) => {
      const receipt = await client.runs.getReportAnchor(id, signal);
      if (!signal.aborted)
        setRun((current) => (current?.id === id ? { ...current, receipt } : current));
    },
    [client],
  );
  async function anchorReport(id: string, signal: AbortSignal) {
    const receipt = await client.runs.anchorReport(id, signal);
    if (!signal.aborted)
      setRun((current) => (current?.id === id ? { ...current, receipt } : current));
  }
  function clear() {
    mutation.current?.abort();
    mutation.current = null;
    setRun(null);
    setLiveEvents([]);
    setError('');
    setBusy(false);
  }
  return {
    run,
    events: AgentHelpers.mergeRunEvents(run?.events ?? [], liveEvents),
    error,
    busy,
    revision,
    transport,
    start,
    load,
    anchorReport,
    refreshReportAnchor,
    cancel,
    clear,
  };
}

export function usePatientIntake(client: AgentClient) {
  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [client],
  );
  async function save(
    input: PatientInput | { file: File; provenance: PatientProvenance },
  ): Promise<PatientRecord | null> {
    if (active.current) return null;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    try {
      const result =
        'file' in input
          ? await client.patients.upload(input.file, input.provenance, controller.signal)
          : await client.patients.create(input, controller.signal);
      if (controller.signal.aborted) return null;
      setPatient(result);
      return result;
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(
          failure instanceof Error ? failure.message : 'The patient record could not be saved.',
        );
        toast.error('Patient record needs attention.', { toastId: 'patient-save-error' });
      }
      return null;
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  function clear() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setPatient(null);
    setError('');
  }
  return { patient, setPatient, busy, error, save, clear };
}

type ShortlistedTrial = Pick<TrialSnapshot, 'id' | 'title' | 'source'>;
const maxSelectedTrials = 5;

export function useTrialDiscovery(client: AgentClient) {
  const [registry, updateRegistry] = useState<TrialRegistry>('clinicaltrials.gov');
  const [condition, setCondition] = useState('');
  const [location, setLocation] = useState('');
  const [trials, setTrials] = useState<TrialSnapshot[]>([]);
  const [resultsCondition, setResultsCondition] = useState('');
  const [relevanceRanked, setRelevanceRanked] = useState(false);
  const [selected, setSelected] = useState<ShortlistedTrial[]>([]);
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  const lastQuery = useRef<{ condition: string; location: string; registry: TrialRegistry } | null>(
    null,
  );
  useEffect(() => () => active.current?.abort(), [client]);
  async function search(more = false) {
    const query = more
      ? lastQuery.current
      : { condition: condition.trim(), location: location.trim(), registry };
    if (!query?.condition) {
      setError('Enter a condition to search the trial registry.');
      return;
    }
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    try {
      const result = await client.trials.search(
        {
          condition: query.condition,
          ...(query.registry === 'isrctn' ? { registry: query.registry } : {}),
          location: query.location || undefined,
          pageSize: 5,
          pageToken: more ? (nextPage ?? undefined) : undefined,
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      lastQuery.current = query;
      setResultsCondition(query.condition);
      setTrials((current) => [
        ...new Map(
          [...(more ? current : []), ...result.trials].map((trial) => [trial.id, trial]),
        ).values(),
      ]);
      setRelevanceRanked((current) => {
        if (more && !result.trials.length) return current;
        return result.retrieval?.scope === 'supplied_candidates' && (!more || current);
      });
      setNextPage(result.nextPageToken);
      setSearched(true);
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof Error ? failure.message : 'Trial search failed.');
        toast.error('Couldn’t load trial results.', { toastId: 'trial-search-error' });
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  function setRegistry(value: TrialRegistry) {
    active.current?.abort();
    active.current = null;
    updateRegistry(value);
    setTrials([]);
    setResultsCondition('');
    setRelevanceRanked(false);
    lastQuery.current = null;
    setNextPage(null);
    setSearched(false);
    setBusy(false);
    setError('');
  }
  function toggle(trial: ShortlistedTrial) {
    if (selected.length >= maxSelectedTrials && !selected.some((entry) => entry.id === trial.id)) {
      setError('Select up to five trials for one run.');
      return;
    }
    setError('');
    setSelected((current) => {
      if (current.some((entry) => entry.id === trial.id))
        return current.filter((entry) => entry.id !== trial.id);
      if (current.length >= maxSelectedTrials) return current;
      return [...current, { id: trial.id, title: trial.title, source: trial.source }];
    });
  }
  function reset(nextCondition = '') {
    active.current?.abort();
    active.current = null;
    setCondition(nextCondition);
    setLocation('');
    setTrials([]);
    setResultsCondition('');
    setRelevanceRanked(false);
    lastQuery.current = null;
    setSelected([]);
    setNextPage(null);
    setSearched(false);
    setError('');
    setBusy(false);
  }
  return {
    condition,
    setCondition,
    registry,
    setRegistry,
    location,
    setLocation,
    trials,
    resultsCondition,
    selected,
    relevanceRanked,
    nextPage,
    busy,
    searched,
    error,
    search,
    toggle,
    reset,
  };
}

export function useRunHistory(client: AgentClient, runs: RunSummary[]) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RunHistoryFilter>('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [format, setFormat] = useState<RunExportFormat>('pdf');
  const [progress, setProgress] = useState<RunExportProgress | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), [client]);
  const visible = runs.filter((run) => {
    const matches =
      filter === 'all' ||
      (filter === 'active' ? !AgentHelpers.isTerminalRun(run.stage) : run.stage === filter);
    return (
      matches &&
      `${run.id} ${AgentHelpers.runStageLabels[run.stage]} ${new Date(run.createdAt).toLocaleDateString()}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  });
  const eligible = visible.filter((run) => run.stage === 'completed');
  function toggle(id: string) {
    if (active.current || !runs.some((run) => run.id === id && run.stage === 'completed')) return;
    setMessage('');
    setError('');
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : current.length < 20
          ? [...current, id]
          : current,
    );
  }
  function selectVisible() {
    if (active.current) return;
    const ids = eligible.map((run) => run.id);
    setSelected((current) =>
      ids.every((id) => current.includes(id))
        ? current.filter((id) => !ids.includes(id))
        : [...new Set([...current, ...ids])].slice(0, 20),
    );
  }
  async function download() {
    if (active.current || !selected.length) return;
    const controller = new AbortController();
    active.current = controller;
    setProgress({ completed: 0, total: selected.length });
    setMessage('');
    setError('');
    try {
      const blob = await ReportHelpers.createRunArchive(
        client,
        selected,
        format,
        controller.signal,
        (value) => {
          if (!controller.signal.aborted) setProgress(value);
        },
      );
      if (!controller.signal.aborted) {
        ReportHelpers.saveDownload(
          blob,
          `TrialTrust-Runs-${new Date().toISOString().slice(0, 10)}.zip`,
        );
        setMessage(
          `${selected.length} run${selected.length === 1 ? '' : 's'} downloaded. The ZIP includes a summary CSV.`,
        );
      }
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(
          failure instanceof Error ? failure.message : 'The export failed. Please try again.',
        );
    } finally {
      if (active.current === controller) {
        active.current = null;
        setProgress(null);
      }
    }
  }
  function cancelExport() {
    active.current?.abort();
    active.current = null;
    setProgress(null);
    setMessage('Export cancelled. No download was created.');
  }
  return {
    query,
    setQuery,
    filter,
    setFilter,
    selected,
    visible,
    eligible,
    format,
    setFormat,
    progress,
    message,
    error,
    toggle,
    selectVisible,
    clearSelection: () => setSelected([]),
    download,
    cancelExport,
  };
}
