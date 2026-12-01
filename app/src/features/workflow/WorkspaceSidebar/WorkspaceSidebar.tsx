import type { RunStatus } from '../../../types/workflow';
import { SidebarRoot } from './WorkspaceSidebar.styles';
import { Check, Circle, LoaderCircle, Pause } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { TrustMark } from '../../../components/Brand/Brand';

import { WorkflowHelpers } from '../../../helpers/workflow-helpers';
export function WorkspaceSidebar({
  selectedIndex,
  activeIndex,
  elapsed,
  status,
  selectStep,
}: {
  selectedIndex: number;
  activeIndex: number;
  elapsed: number;
  status: RunStatus;
  selectStep: (index: number) => void;
}) {
  const reduce = useReducedMotion();
  const busy = status === 'running' || status === 'paused';
  return (
    <SidebarRoot className="workspace-sidebar" aria-label="Screening jobs">
      <div className="workspace-brand">
        <TrustMark />
        <span>TrialTrust</span>
      </div>
      <div className="workspace-case">
        <strong>Case 014</strong>
        <span>Clinical trial screening</span>
      </div>
      <nav className="workspace-stage-list" aria-label="Screening jobs">
        <p>Jobs</p>
        {WorkflowHelpers.steps.map((step, index) => {
          const done = elapsed >= (index + 1) * WorkflowHelpers.STAGE_MS;
          const active = busy && index === activeIndex;
          const fill = Math.min(
            1,
            Math.max(0, (elapsed - index * WorkflowHelpers.STAGE_MS) / WorkflowHelpers.STAGE_MS),
          );
          return (
            <div
              className={`job-nav-item ${active ? 'is-running' : ''} ${done ? 'is-done' : ''}`}
              key={step.id}
            >
              <span className="job-rail" aria-hidden="true">
                <span style={{ transform: `scaleY(${fill})` }} />
              </span>
              <button aria-pressed={selectedIndex === index} onClick={() => selectStep(index)}>
                {selectedIndex === index && (
                  <motion.span
                    className="sidebar-selection"
                    layoutId="workspace-selection"
                    transition={{ duration: reduce ? 0 : 0.2 }}
                  />
                )}
                <span className="job-nav-status">
                  {done ? (
                    <Check size={15} />
                  ) : active ? (
                    status === 'paused' ? (
                      <Pause size={14} />
                    ) : (
                      <LoaderCircle size={15} className="spin" />
                    )
                  ) : (
                    <Circle size={14} />
                  )}
                </span>
                <span>{step.title}</span>
              </button>
            </div>
          );
        })}
      </nav>
    </SidebarRoot>
  );
}
