import { useCallback, useEffect, useState } from 'react';
import type { AgentClient, AgentHealth } from '../../../types/agent-api';
import type { RunSummary } from '../../../types/api-run';
import type { ConnectionStatus } from '../../../types/workspace';
import { AgentApiError } from '../../../helpers/agent-api';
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
