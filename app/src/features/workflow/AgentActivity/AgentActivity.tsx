import type { CaseId, RunStatus } from '../../../types/workflow';
import { ActivityRoot } from './AgentActivity.styles';
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronRight, Circle, LoaderCircle, Pause } from 'lucide-react';
import { activityStages } from '../activity-data';
import { steps } from '../workflow-data';
import { ACTIONS_PER_STAGE } from '../../../helpers/workflow-timeline';
import { jobLogs } from '../../../helpers/workflow-logs';

export function AgentActivity({
  selectedIndex,
  activeIndex,
  eventIndex,
  eventProgress,
  completedActions,
  status,
  caseId,
  onSelect,
}: {
  selectedIndex: number;
  activeIndex: number;
  eventIndex: number;
  eventProgress: number;
  completedActions: number;
  status: RunStatus;
  caseId: CaseId;
  onSelect: (index: number) => void;
}) {
  const reduce = useReducedMotion();
  const current = activityStages[selectedIndex];
  const busy = status === 'running' || status === 'paused';
  const activeStage = busy && selectedIndex === activeIndex;
  const jobDone = completedActions >= (selectedIndex + 1) * ACTIONS_PER_STAGE;
  const [disclosures, setDisclosures] = useState<Record<string, boolean>>({});
  const state = jobDone
    ? 'Completed'
    : activeStage
      ? status === 'paused'
        ? 'Paused'
        : 'In progress'
      : 'Queued';
  return (
    <ActivityRoot className="agent-activity" aria-label="Job execution log">
      <header className="activity-heading">
        <div>
          <h4>{steps[selectedIndex].title}</h4>
          <span>{current.actor}</span>
        </div>
        {busy && selectedIndex !== activeIndex && (
          <button className="follow-active-job" onClick={() => onSelect(activeIndex)}>
            Follow active job
          </button>
        )}
        <span className={`activity-state ${jobDone ? 'is-done' : ''}`} role="status">
          {state}
        </span>
      </header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="job-execution"
          key={`${selectedIndex}-${caseId}`}
          initial={reduce ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.16 }}
        >
          <p className="job-description">{current.summary}</p>
          <div className="execution-steps">
            {current.events.map((event, index) => {
              const done = completedActions > selectedIndex * ACTIONS_PER_STAGE + index;
              const active = activeStage && index === eventIndex;
              const id = `${caseId}-${selectedIndex}-${index}`;
              const open = disclosures[id] ?? (active || (jobDone && index === 2));
              const lines = jobLogs(selectedIndex, index, caseId);
              const visible = done
                ? lines.length
                : active
                  ? Math.min(lines.length, Math.floor(eventProgress * lines.length) + 1)
                  : 0;
              const label =
                selectedIndex === 2 && index === 2 ? 'Check kidney-function evidence' : event.label;
              return (
                <div
                  className={`execution-step ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
                  key={id}
                >
                  <button
                    className="execution-step-toggle"
                    aria-expanded={open}
                    aria-controls={`log-${selectedIndex}-${index}`}
                    onClick={() => setDisclosures((previous) => ({ ...previous, [id]: !open }))}
                  >
                    <ChevronRight size={14} className={open ? 'is-open' : ''} />
                    <span className="execution-step-state">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={done ? 'done' : active ? status : 'queued'}
                          initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.12 }}
                        >
                          {done ? (
                            <Check size={15} aria-label="Completed" />
                          ) : active ? (
                            status === 'paused' ? (
                              <Pause size={15} aria-label="Paused" />
                            ) : (
                              <LoaderCircle size={15} className="spin" aria-label="Working" />
                            )
                          ) : (
                            <Circle size={14} aria-label="Queued" />
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                    <span>{label}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        id={`log-${selectedIndex}-${index}`}
                        className="execution-log"
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div
                          className="execution-log-lines"
                          role="log"
                          aria-label={`${label} output`}
                          aria-live="off"
                        >
                          {visible === 0 ? (
                            <p className="queued-log">Waiting for this job to start.</p>
                          ) : (
                            lines.slice(0, visible).map((line, lineIndex) => (
                              <motion.p
                                key={`${id}-${lineIndex}`}
                                initial={reduce ? false : { opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2 }}
                              >
                                <span className="log-prefix" aria-hidden="true">
                                  ›
                                </span>
                                {line}
                                {active && status === 'running' && lineIndex === visible - 1 && (
                                  <span className="log-caret" aria-hidden="true" />
                                )}
                              </motion.p>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          <div className="job-handoff" role="status">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={`${selectedIndex}-${state}`}
                initial={reduce ? false : { opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {jobDone ? (
                  <>
                    <Check size={14} />
                    {current.handoff}
                  </>
                ) : activeStage ? (
                  status === 'paused' ? (
                    'Run paused. Resume to continue.'
                  ) : (
                    current.working
                  )
                ) : (
                  'This job will run when the previous job finishes.'
                )}
              </motion.span>
            </AnimatePresence>
          </div>
        </motion.div>
      </AnimatePresence>
    </ActivityRoot>
  );
}
