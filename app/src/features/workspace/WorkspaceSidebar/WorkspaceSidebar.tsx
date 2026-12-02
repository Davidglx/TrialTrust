import { motion } from 'motion/react';
import { useState } from 'react';
import {
  Activity,
  FileText,
  Search,
  FileCheck2,
  Plus,
  LogOut,
  History,
  Wallet,
} from 'lucide-react';
import { TrustMark } from '../../../components/Brand/Brand';
import type { WorkspaceStep } from '../../../types/workspace';
import type { RunSummary } from '../../../types/api-run';
import { AgentHelpers } from '../../../helpers/agent-helpers';
import { SidebarRoot } from './WorkspaceSidebar.styles';
const steps = [
  { id: 'patient', label: 'Patient record', Icon: FileText },
  { id: 'trials', label: 'Find trials', Icon: Search },
  { id: 'checkout', label: 'Checkout', Icon: Wallet },
  { id: 'run', label: 'Agent run', Icon: Activity },
  { id: 'report', label: 'Evidence report', Icon: FileCheck2 },
  { id: 'history', label: 'Run history', Icon: History },
] as const;
export function WorkspaceSidebar({
  step,
  onStep,
  hasPatient,
  hasCheckout,
  hasRun,
  hasReport,
  locked,
  recentRuns,
  onResume,
  onNew,
  onDisconnect,
}: {
  step: WorkspaceStep;
  onStep: (step: WorkspaceStep) => void;
  hasPatient: boolean;
  hasCheckout?: boolean;
  hasRun: boolean;
  hasReport: boolean;
  locked: boolean;
  recentRuns: RunSummary[];
  onResume: (id: string) => void;
  onNew: () => void;
  onDisconnect?: () => void;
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
      <span className="workspace-label">Screening workspace</span>
      <button className="new-case" onClick={onNew} disabled={locked}>
        <Plus size={16} />
        New case
      </button>
      <nav aria-label="Workspace navigation">
        {steps
          .filter(({ id }) => id !== 'checkout' || hasCheckout)
          .map(({ id, label, Icon }) => (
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
              <span className={`run-state ${run.stage}`}>
                {AgentHelpers.runStageLabels[run.stage]}
              </span>
            </div>
            <small>{AgentHelpers.formatRunTime(run.createdAt)}</small>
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
      {onDisconnect && (
        <div className="sidebar-bottom">
          <button type="button" className="disconnect-wallet" onClick={onDisconnect}>
            <LogOut size={17} aria-hidden="true" />
            Disconnect
          </button>
        </div>
      )}
    </SidebarRoot>
  );
}
