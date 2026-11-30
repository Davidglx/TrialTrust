import { useEffect, useRef, useState } from 'react';
import type { AgentClient } from '../../../types/agent-api';
import type { TrialSnapshot } from '../../../types/api-trial';
export function useTrialDiscovery(client: AgentClient) {
  const [condition, setCondition] = useState('');
  const [location, setLocation] = useState('');
  const [trials, setTrials] = useState<TrialSnapshot[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  const lastQuery = useRef<{ condition: string; location: string } | null>(null);
  useEffect(() => () => active.current?.abort(), [client]);
  async function search(more = false) {
    const query = more
      ? lastQuery.current
      : { condition: condition.trim(), location: location.trim() };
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
          location: query.location || undefined,
          pageSize: 5,
          pageToken: more ? (nextPage ?? undefined) : undefined,
        },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      lastQuery.current = query;
      setTrials((current) => [
        ...new Map(
          [...(more ? current : []), ...result.trials].map((trial) => [trial.id, trial]),
        ).values(),
      ]);
      if (!more) setSelected([]);
      setNextPage(result.nextPageToken);
      setSearched(true);
    } catch (failure) {
      if (!controller.signal.aborted)
        setError(failure instanceof Error ? failure.message : 'Trial search failed.');
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  function toggle(id: string) {
    setError('');
    setSelected((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      if (current.length >= 5) {
        setError('Select up to five trials for one run.');
        return current;
      }
      return [...current, id];
    });
  }
  function reset(nextCondition = '') {
    active.current?.abort();
    active.current = null;
    setCondition(nextCondition);
    setLocation('');
    setTrials([]);
    setSelected([]);
    setNextPage(null);
    setSearched(false);
    setError('');
    setBusy(false);
  }
  return {
    condition,
    setCondition,
    location,
    setLocation,
    trials,
    selected,
    nextPage,
    busy,
    searched,
    error,
    search,
    toggle,
    reset,
  };
}
