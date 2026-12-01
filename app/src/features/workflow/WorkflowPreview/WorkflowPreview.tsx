import { WorkflowHelpers } from '../../../helpers/workflow-helpers';
import { ReportHelpers } from '../../../helpers/report-helpers';
import type { CaseId } from '../../../types/workflow';
import { WorkflowRoot } from './WorkflowPreview.styles';
import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Reveal } from '../../../components/motion/Reveal/Reveal';
import { ScrollSurface } from '../../../components/motion/ScrollSurface/ScrollSurface';
import { Play, Pause, RotateCcw, Check, Circle, LoaderCircle } from 'lucide-react';
import { AgentActivity } from '../AgentActivity/AgentActivity';
import { WorkflowGraph } from '../WorkflowGraph/WorkflowGraph';
import { WorkspaceSidebar } from '../WorkspaceSidebar/WorkspaceSidebar';
import { ScreeningFindings } from '../ScreeningFindings/ScreeningFindings';
import { useWorkflowPreview } from '../../../hooks/workflow-hooks';

export function WorkflowPreview({
  caseId: selectedCase,
  onCaseChange,
}: {
  caseId: CaseId;
  onCaseChange: (id: CaseId) => void;
}) {
  const reduce = useReducedMotion();
  const {
    caseId,
    runId,
    status,
    busy,
    selectedIndex,
    activeIndex,
    eventIndex,
    eventProgress,
    completedActions,
    elapsed,
    selectCase,
    selectStep,
    start,
    togglePause,
    reset,
  } = useWorkflowPreview(selectedCase, onCaseChange);
  const sample = WorkflowHelpers.sampleCases[caseId];
  const workspaceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = workspaceRef.current;
    if (!element) return;
    let wasVisible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        if (visible && !wasVisible) start();
        if (!visible && wasVisible) reset();
        wasVisible = visible;
      },
      { rootMargin: '-10% 0px -10% 0px', threshold: 0 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [start, reset]);
  function downloadExample() {
    ReportHelpers.downloadScreeningReport(caseId, sample);
  }
  return (
    <WorkflowRoot
      className="workflow-section container"
      id="workflow"
      aria-labelledby="workflow-title"
    >
      <div className="section-index">
        <span>Workflow</span>
      </div>
      <Reveal className="section-heading">
        <h2 id="workflow-title">
          Follow the work.
          <br />
          <span>Keep the evidence.</span>
        </h2>
        <p>
          A screening run, from patient record
          <br className="desktop-break" /> to a report your team can review.
        </p>
      </Reveal>
      <div ref={workspaceRef}>
        <ScrollSurface className="workflow-window">
          <WorkspaceSidebar
            selectedIndex={selectedIndex}
            activeIndex={activeIndex}
            elapsed={elapsed}
            status={status}
            selectStep={selectStep}
          />
          <div className="workspace-main">
            <div className="window-bar">
              <span className="window-title">
                Case 014 <span>/</span> Screening run
              </span>
            </div>
            <div className="run-header">
              <div>
                <h3>
                  {status === 'complete'
                    ? 'Screening complete'
                    : status === 'paused'
                      ? 'Screening paused'
                      : status === 'running'
                        ? 'Screening case 014'
                        : 'Screening case 014'}
                </h3>
                <p className="run-patient">55 years · Type 2 diabetes · HbA1c 8.2%</p>
              </div>
              <div className="run-controls">
                <motion.button
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  className="replay-button"
                  onClick={busy ? togglePause : start}
                >
                  {status === 'running' ? (
                    <Pause size={14} />
                  ) : status === 'complete' ? (
                    <RotateCcw size={14} />
                  ) : (
                    <Play size={14} />
                  )}
                  {status === 'running'
                    ? 'Pause'
                    : status === 'paused'
                      ? 'Resume'
                      : status === 'complete'
                        ? 'Run again'
                        : 'Start run'}
                </motion.button>
                {busy && (
                  <button className="reset-run" onClick={reset} aria-label="Reset screening">
                    <RotateCcw size={15} />
                  </button>
                )}
              </div>
            </div>
            <div className="run-context">
              <span role="status">
                {status === 'running' ? (
                  <LoaderCircle size={14} className="spin" />
                ) : status === 'complete' ? (
                  <Check size={14} />
                ) : status === 'paused' ? (
                  <Pause size={14} />
                ) : (
                  <Circle size={14} />
                )}
                {status === 'complete'
                  ? 'Ready for study-team review'
                  : status === 'paused'
                    ? 'Run paused'
                    : status === 'running'
                      ? 'Agents are working'
                      : 'Waiting to start'}
              </span>
              <span>Patient record and trial criteria</span>
            </div>
            <WorkflowGraph
              selectedIndex={selectedIndex}
              activeIndex={activeIndex}
              elapsed={elapsed}
              status={status}
              onSelect={selectStep}
            />
            <div className="run-bottom">
              <AgentActivity
                key={runId}
                caseId={caseId}
                selectedIndex={selectedIndex}
                activeIndex={activeIndex}
                eventIndex={eventIndex}
                eventProgress={eventProgress}
                completedActions={completedActions}
                status={status}
                onSelect={selectStep}
              />
              <ScreeningFindings
                caseId={caseId}
                status={status}
                completedActions={completedActions}
                eventProgress={eventProgress}
                selectCase={selectCase}
                download={downloadExample}
              />
            </div>
          </div>
        </ScrollSurface>
      </div>
    </WorkflowRoot>
  );
}
