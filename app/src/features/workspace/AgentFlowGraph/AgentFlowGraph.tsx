import { motion, useReducedMotion } from 'motion/react';
import { Check, FileText, Search, ScanLine, FileCheck2, CircleAlert } from 'lucide-react';
import type { AgentRun, RunEvent } from '../../../types/api-run';
import { AgentHelpers } from '../../../helpers/agent-helpers';
import { FlowRoot } from './AgentFlowGraph.styles';
const icons = [FileText, Search, ScanLine, FileCheck2];
export function AgentFlowGraph({ run, events }: { run: AgentRun; events: RunEvent[] }) {
  const reduced = useReducedMotion();
  const terminal = AgentHelpers.isTerminalRun(run.stage);
  const complete = run.stage === 'completed';
  const current = terminal
    ? ([...events].reverse().find((event) => !AgentHelpers.isTerminalRun(event.stage))?.stage ??
      'queued')
    : (events.at(-1)?.stage ?? run.stage);
  const activeIndex = AgentHelpers.stageIndex(current);
  return (
    <FlowRoot aria-label="Agent workflow graph" $running={!terminal}>
      <div className="flow-caption">
        <span>RECORD TO REPORT</span>
        <span>
          {complete ? 'Evidence prepared' : terminal ? 'Workflow stopped' : 'Live workflow'}
        </span>
      </div>
      <div className="flow-nodes">
        {AgentHelpers.agentStages.map((group, index) => {
          const done = complete || index < activeIndex;
          const active = !terminal && index === activeIndex;
          const stopped = terminal && !complete && index === activeIndex;
          const Icon = icons[index];
          return (
            <motion.div
              key={group.id}
              className={`flow-node ${done ? 'done' : ''} ${active ? 'active' : ''} ${stopped ? 'stopped' : ''}`}
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {index > 0 && (
                <svg
                  className="flow-link"
                  viewBox="0 0 100 6"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path className="link-base" d="M0 3H100" />
                  <path
                    className={`link-trace ${done || active || stopped ? 'reached' : ''} ${active ? 'flowing' : ''}`}
                    d="M0 3H100"
                  />
                </svg>
              )}
              <div className="flow-symbol">
                {done ? (
                  <Check size={22} />
                ) : stopped ? (
                  <CircleAlert size={22} />
                ) : (
                  <Icon size={22} />
                )}
                <span className="active-orbit" />
              </div>
              <div className="flow-copy">
                <span className="flow-owner">
                  {index < 2 ? 'Coordinator' : 'Screening specialist'}
                </span>
                <h3>{group.label}</h3>
                <p>{group.description}</p>
                <span className="flow-state">
                  {done ? 'Complete' : active ? 'In progress' : stopped ? 'Stopped' : 'Waiting'}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </FlowRoot>
  );
}
