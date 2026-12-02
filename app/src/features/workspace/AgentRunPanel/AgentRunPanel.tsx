import { Check, Circle, CircleAlert, FileCheck2, LoaderCircle, Square } from 'lucide-react';
import { motion } from 'motion/react';
import { AgentFlowGraph } from '../AgentFlowGraph/AgentFlowGraph';
import { WorkspaceReveal } from '../WorkspaceReveal/WorkspaceReveal';
import { AgentHelpers } from '../../../helpers/agent-helpers';
import type { AgentRun, RunEvent } from '../../../types/api-run';
import { Panel, PrimaryButton, SecondaryButton, Row, Tag } from '../WorkspaceUI/WorkspaceUI.styles';
import { RunRoot, EventList } from './AgentRunPanel.styles';
export function AgentRunPanel({
  run,
  events,
  transport,
  busy,
  onCancel,
  onReport,
  onTrials,
  onRetryPayment,
  retryingPayment,
}: {
  run: AgentRun;
  events: RunEvent[];
  transport: 'connecting' | 'streaming' | 'polling';
  busy: boolean;
  onCancel: () => void;
  onReport: () => void;
  onTrials: () => void;
  onRetryPayment?: () => void;
  retryingPayment?: boolean;
}) {
  const terminal = AgentHelpers.isTerminalRun(run.stage);
  const stage = terminal ? run.stage : (events.at(-1)?.stage ?? run.stage);
  const complete = run.stage === 'completed';
  return (
    <RunRoot>
      <Panel>
        <div className="run-heading">
          <div>
            <div className="eyebrow">COORDINATOR + SCREENING SPECIALIST</div>
            <h2>
              {complete
                ? 'The evidence is ready.'
                : run.stage === 'cancelled'
                  ? 'Run cancelled.'
                  : run.stage === 'failed'
                    ? 'This run needs attention.'
                    : 'Follow the agents at work.'}
            </h2>
            <p>
              Run <span>{run.id.slice(0, 8)}</span> · {AgentHelpers.formatRunTime(run.createdAt)}
            </p>
          </div>
          <Tag $tone={complete ? 'success' : run.stage === 'failed' ? 'warning' : 'neutral'}>
            {complete ? (
              <Check size={13} />
            ) : !terminal ? (
              <LoaderCircle size={13} className="spin" />
            ) : (
              <Circle size={11} />
            )}{' '}
            {AgentHelpers.runStageLabels[stage]}
          </Tag>
        </div>
        <AgentFlowGraph run={run} events={events} />
        <div className="run-actions">
          <span>
            {terminal
              ? 'Run finished'
              : transport === 'streaming'
                ? 'Receiving live agent events'
                : transport === 'polling'
                  ? 'Checking for updates'
                  : 'Connecting to agent events'}
          </span>
          <Row>
            {!terminal ? (
              <SecondaryButton disabled={busy} onClick={onCancel}>
                <Square size={13} className="cancel-icon" aria-hidden="true" />
                {busy ? 'Cancelling…' : 'Cancel run'}
              </SecondaryButton>
            ) : complete ? (
              <PrimaryButton onClick={onReport}>
                <FileCheck2 size={16} />
                Review evidence report
              </PrimaryButton>
            ) : (
              <>
                <SecondaryButton onClick={onTrials}>Back to trials</SecondaryButton>
                {onRetryPayment && (
                  <PrimaryButton onClick={onRetryPayment} disabled={retryingPayment}>
                    {retryingPayment ? 'Retrying…' : 'Retry paid screening'}
                  </PrimaryButton>
                )}
              </>
            )}
          </Row>
        </div>
      </Panel>
      {run.error && (
        <div role="alert" className="run-failure">
          <CircleAlert size={19} />
          <div>
            <strong>{AgentHelpers.agentMessage(run.error.message, run.error.code)}</strong>
            <p>
              No screening report was issued for this run. Your patient record is still available.
            </p>
          </div>
        </div>
      )}
      <WorkspaceReveal>
        <Panel>
          <div className="events-heading">
            <h3>Activity trail</h3>
            <span>{events.length} events</span>
          </div>
          <EventList aria-label="Run activity">
            {events.map((event, n) => (
              <motion.li
                key={event.sequence}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <span
                  className={`event-marker ${n === events.length - 1 && !terminal ? 'working' : ''}`}
                >
                  {n === events.length - 1 && !terminal ? (
                    <LoaderCircle size={13} className="spin" />
                  ) : (
                    <Check size={12} />
                  )}
                </span>
                <div>
                  <p>
                    {AgentHelpers.agentMessage(
                      event.message,
                      event.stage === 'failed' ? run.error?.code : undefined,
                    )}
                  </p>
                  <span>
                    {event.stage === 'intake' ||
                    event.stage === 'discovery' ||
                    event.stage === 'verification'
                      ? 'Coordinator'
                      : event.stage === 'screening' || event.stage === 'report'
                        ? 'Specialist'
                        : 'Run'}
                  </span>
                </div>
                <time dateTime={event.at}>
                  {new Date(event.at).toLocaleTimeString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </time>
              </motion.li>
            ))}
          </EventList>
        </Panel>
      </WorkspaceReveal>
    </RunRoot>
  );
}
