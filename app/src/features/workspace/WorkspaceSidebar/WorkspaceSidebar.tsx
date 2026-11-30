import { motion } from 'motion/react';
import { useState } from 'react';
import { Activity, FileText, Search, FileCheck2, Plus, RotateCw, History } from 'lucide-react';
import { TrustMark } from '../../../components/Brand/Brand';
import type { WorkspaceStep, ConnectionStatus } from '../../../types/workspace';
import type { RunSummary } from '../../../types/api-run';
import { formatRunTime, runStageLabels } from '../../../helpers/agent-progress';
import { SidebarRoot } from './WorkspaceSidebar.styles';
const steps = [
  { id: 'patient', label: 'Patient record', Icon: FileText },
  { id: 'trials', label: 'Find trials', Icon: Search },
  { id: 'run', label: 'Agent run', Icon: Activity },
  { id: 'report', label: 'Evidence report', Icon: FileCheck2 },
] as const;
export function WorkspaceSidebar({
  step,
  onStep,
  hasPatient,
  hasRun,
  hasReport,
  locked,
  status,
  recentRuns,
  onResume,
  onNew,
  onRetry,
}: {
  step: WorkspaceStep;
  onStep: (step: WorkspaceStep) => void;
  hasPatient: boolean;
  hasRun: boolean;
  hasReport: boolean;
  locked: boolean;
  status: ConnectionStatus;
  recentRuns: RunSummary[];
  onResume: (id: string) => void;
  onNew: () => void;
  onRetry: () => void;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  return (
    <SidebarRoot $historyOpen={historyOpen}>
      <a className="workspace-brand" href="/" aria-label="TrialTrust website">
        <TrustMark />
        <span>TrialTrust</span>
      </a>
      <button
        className="mobile-history"
        aria-expanded={historyOpen}
        aria-controls="recent-run-list"
        onClick={() => setHistoryOpen((value) => !value)}
      >
        <History size={16} />
        Runs
      </button>
      <span className="workspace-label">SCREENING WORKSPACE</span>
      <button className="new-case" onClick={onNew} disabled={locked}>
        <Plus size={16} />
        New case
      </button>
      <nav aria-label="Workspace navigation">
        {steps.map(({ id, label, Icon }) => (
          <button
            key={id}
            aria-current={step === id ? 'step' : undefined}
            disabled={
              (id === 'trials' && !hasPatient) ||
              (id === 'run' && !hasRun) ||
              (id === 'report' && !hasReport)
            }
            onClick={() => onStep(id)}
          >
            <Icon size={17} />
            {label}
            {step === id && (
              <motion.span
                className="current-mark"
                layoutId="workspace-current-step"
                transition={{ type: 'spring', stiffness: 430, damping: 35 }}
              />
            )}
          </button>
        ))}
      </nav>
      <div className="recent-heading">RECENT RUNS</div>
      <div className="recent-runs" id="recent-run-list">
        {recentRuns.slice(0, 6).map((run) => (
          <button
            key={run.id}
            onClick={() => {
              onResume(run.id);
              setHistoryOpen(false);
            }}
            disabled={locked}
            aria-label={`Open run ${run.id.slice(0, 8)}`}
          >
            <div>
              <span>
                Screening ·{' '}
                {new Date(run.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
              <span className={`run-state ${run.stage}`}>{runStageLabels[run.stage]}</span>
            </div>
            <small>{formatRunTime(run.createdAt)}</small>
          </button>
        ))}
        {!recentRuns.length && (
          <p>
            Your screening runs will
            <br />
            appear here.
          </p>
        )}
      </div>
      <div className="sidebar-bottom">
        <div className="backend-status">
          <span className={`connection-dot ${status}`} />
          <span>
            {status === 'online'
              ? 'Workspace connected'
              : status === 'checking'
                ? 'Checking connection'
                : status === 'unauthorized'
                  ? 'Access restricted'
                  : 'Connection interrupted'}
          </span>
          <button aria-label="Retry connection" onClick={onRetry}>
            <RotateCw size={12} />
          </button>
        </div>
        <a className="return-link" href="/">
          Back to website
        </a>
      </div>
    </SidebarRoot>
  );
}
