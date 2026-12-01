import type { RunStatus } from '../../../types/workflow';
import { PipelineRoot } from './WorkflowGraph.styles';
import { motion, useReducedMotion } from 'motion/react';
import {
  Check,
  Circle,
  LoaderCircle,
  Pause,
  Search,
  Fingerprint,
  ListChecks,
  FileCheck2,
} from 'lucide-react';

import { WorkflowHelpers } from '../../../helpers/workflow-helpers';
const icons = [Search, Fingerprint, ListChecks, FileCheck2];
export function WorkflowGraph({
  selectedIndex,
  activeIndex,
  elapsed,
  status,
  onSelect,
}: {
  selectedIndex: number;
  activeIndex: number;
  elapsed: number;
  status: RunStatus;
  onSelect: (index: number) => void;
}) {
  const reduce = useReducedMotion();
  const busy = status === 'running' || status === 'paused';
  return (
    <PipelineRoot className="pipeline-panel" aria-label="Workflow graph">
      <div className="pipeline-label">Workflow</div>
      <div className="pipeline-scroll">
        <div className="pipeline-graph">
          {WorkflowHelpers.steps.map((step, index) => {
            const Icon = icons[index];
            const progress = Math.min(
              1,
              Math.max(0, (elapsed - index * WorkflowHelpers.STAGE_MS) / WorkflowHelpers.STAGE_MS),
            );
            const done = progress === 1;
            const active = busy && index === activeIndex;
            const state = done
              ? 'Completed'
              : active
                ? status === 'paused'
                  ? 'Paused'
                  : 'Running'
                : 'Queued';
            return (
              <div
                className={`pipeline-stage ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}`}
                key={step.id}
              >
                <button
                  className={`pipeline-node ${selectedIndex === index ? 'is-selected' : ''}`}
                  aria-pressed={selectedIndex === index}
                  aria-label={`${step.title}: ${state}`}
                  onClick={() => onSelect(index)}
                >
                  <Icon size={16} className="pipeline-job-icon" />
                  <span>{step.title}</span>
                  <span className="pipeline-status">
                    {done ? (
                      <motion.span
                        initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                      >
                        <Check size={14} aria-label="Completed" />
                      </motion.span>
                    ) : active ? (
                      status === 'paused' ? (
                        <Pause size={14} aria-label="Paused" />
                      ) : (
                        <LoaderCircle size={15} className="spin" aria-label="Running" />
                      )
                    ) : (
                      <Circle size={14} aria-label="Queued" />
                    )}
                  </span>
                </button>
                <span className="pipeline-actor">{index < 2 ? 'Coordinator' : 'Specialist'}</span>
                {index < WorkflowHelpers.steps.length - 1 && (
                  <svg className="pipeline-edge" viewBox="0 0 24 16" aria-hidden="true">
                    <path d="M0 8H24" className="pipeline-track" />
                    {(done || active) && (
                      <path
                        d="M0 8H24"
                        className="pipeline-trace"
                        pathLength="1"
                        strokeDasharray="1"
                        strokeDashoffset={1 - progress}
                      />
                    )}
                    {active && (
                      <circle cx={progress * 24} cy="8" r="2" className="pipeline-signal" />
                    )}
                  </svg>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PipelineRoot>
  );
}
