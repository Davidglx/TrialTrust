import type { CaseId, RunStatus } from '../types/workflow';
import { useCallback, useEffect, useRef, useState } from 'react';
import { WorkflowHelpers } from '../helpers/workflow-helpers';
export function useWorkflowPreview(caseId: CaseId, onCaseChange: (id: CaseId) => void) {
  const [runId, setRunId] = useState(0);
  const previousCase = useRef(caseId);
  const [selected, setSelected] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState<RunStatus>('ready');
  const timeline = WorkflowHelpers.readTimeline(elapsed);
  const busy = status === 'running' || status === 'paused';
  useEffect(() => {
    if (status !== 'running') return;
    const origin = performance.now() - elapsed;
    const timer = window.setInterval(() => {
      const next = Math.min(WorkflowHelpers.TOTAL_MS, performance.now() - origin);
      setElapsed(next);
      if (next >= WorkflowHelpers.TOTAL_MS) {
        setStatus('complete');
        setSelected(3);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [status, runId]);
  useEffect(() => {
    if (busy) setSelected(timeline.activeIndex);
  }, [busy, timeline.activeIndex]);
  const reset = useCallback(() => {
    setElapsed(0);
    setStatus('ready');
    setSelected(0);
  }, []);
  function selectCase(nextCase: CaseId) {
    if (busy || nextCase === caseId) return;
    onCaseChange(nextCase);
  }
  const start = useCallback(() => {
    setRunId((id) => id + 1);
    setElapsed(0);
    setSelected(0);
    setStatus('running');
  }, []);
  useEffect(() => {
    if (previousCase.current === caseId) return;
    previousCase.current = caseId;
    start();
  }, [caseId, start]);
  function togglePause() {
    setStatus((current) =>
      current === 'running' ? 'paused' : current === 'paused' ? 'running' : current,
    );
  }
  function selectStep(index: number) {
    setSelected(index);
  }
  return {
    caseId,
    runId,
    status,
    busy,
    ...timeline,
    selectedIndex: selected,
    selectStep,
    selectCase,
    start,
    togglePause,
    reset,
  };
}
