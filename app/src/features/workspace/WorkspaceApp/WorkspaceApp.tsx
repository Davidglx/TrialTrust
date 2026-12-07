import { WalletAccess } from '../../wallet/WalletAccess/WalletAccess';
import type { WorkspaceEntryProps } from '../../../types/workspace';
import type { WalletSession } from '../../../types/wallet';
import { WalletControl } from '../../wallet/WalletControl/WalletControl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ChevronRight, LoaderCircle, Plus } from 'lucide-react';
import type { WorkspaceStep, SyntheticCase } from '../../../types/workspace';
import type { PatientInput, PatientProvenance } from '../../../types/api-patient';
import type { RunInput } from '../../../types/api-run';
import { AgentHelpers } from '../../../helpers/agent-helpers';
import { useAgentConnection } from '../../../hooks/workspace-hooks';
import { usePatientIntake } from '../../../hooks/workspace-hooks';
import { useTrialDiscovery } from '../../../hooks/workspace-hooks';
import { useAgentRun } from '../../../hooks/workspace-hooks';
import { RunHistory } from '../RunHistory/RunHistory';
import { WorkspaceSidebar } from '../WorkspaceSidebar/WorkspaceSidebar';
import { PatientIntake } from '../PatientIntake/PatientIntake';
import { usePaidScreening } from '../../../hooks/paid-screening-hooks';
import { PaidScreening } from '../PaidScreening/PaidScreening';
import { TrialDiscovery } from '../TrialDiscovery/TrialDiscovery';
import { AgentRunPanel } from '../AgentRunPanel/AgentRunPanel';
import { EvidenceReport } from '../EvidenceReport/EvidenceReport';
import { ErrorMessage, QuietButton, Row, Tag } from '../WorkspaceUI/WorkspaceUI.styles';
import { WorkspaceRoot } from './WorkspaceApp.styles';
const headings: Record<
  WorkspaceStep,
  {
    eyebrow: string;
    title: string;
    description: string;
  }
> = {
  history: {
    eyebrow: 'SCREENING HISTORY',
    title: 'Run history',
    description: 'Find previous reviews and download your reports together.',
  },
  patient: {
    eyebrow: 'PATIENT INTAKE',
    title: 'New screening',
    description: 'Add a patient record, then choose the studies you want to screen.',
  },
  trials: {
    eyebrow: 'TRIAL DISCOVERY',
    title: 'Find trials',
    description: 'Find candidate studies and attach their requirements.',
  },
  checkout: {
    eyebrow: 'PAID SCREENING',
    title: 'Checkout',
    description: 'Payment starts a separate screening run for the studies in this order.',
  },
  run: {
    eyebrow: 'AGENT WORKFLOW',
    title: 'Screening progress',
    description: 'Every handoff and screening stage, in one activity trail.',
  },
  report: {
    eyebrow: 'EVIDENCE REVIEW',
    title: 'Evidence report',
    description: 'Review each finding against the record before making a decision.',
  },
};
export default function WorkspaceApp({
  walletSession = null,
  onDisconnectWallet = () => {},
}: {
  walletSession?: WalletSession | null;
  onDisconnectWallet?: () => void;
} = {}) {
  const [draft, setDraft] = useState(0);
  const [step, setStep] = useState<WorkspaceStep>('patient');
  const currentStep = useRef(step);
  currentStep.current = step;
  const [restoreError, setRestoreError] = useState('');
  const [runUnavailable, setRunUnavailable] = useState(false);
  const client = useMemo(
    () =>
      AgentHelpers.createAgentClient({
        baseUrl: import.meta.env.VITE_AGENT_API_BASE ?? '/api',
      }),
    [],
  );
  const intake = usePatientIntake(client);
  const discovery = useTrialDiscovery(client);
  const agent = useAgentRun(client);
  const payment = usePaidScreening(walletSession?.account);
  const hasPendingCheckout = Boolean(payment.job && !payment.canReplace);
  const registryPaymentHint =
    intake.patient?.provenance === 'real'
      ? 'This case uses a real patient record. Testnet checkout requires synthetic data.'
      : hasPendingCheckout
        ? 'Continue the existing checkout before starting another paid screening.'
        : payment.available
          ? 'Review the Testnet payment before screening the selected studies.'
          : payment.unavailableReason === 'service_wallet'
            ? 'Switch to a customer wallet to pay. The sponsor and recipient wallets are reserved for settlement.'
            : 'Testnet checkout is currently unavailable.';
  const connection = useAgentConnection(client, agent.revision);
  const initialRun = useRef(AgentHelpers.readRunId(window.location.search));
  const resumeCheckout = useRef(!initialRun.current);
  const restore = useRef<AbortController | null>(null);
  const locked = Boolean(agent.run && !AgentHelpers.isTerminalRun(agent.run.stage));
  const canRetryPaidRun = Boolean(
    payment.available &&
    agent.run?.payment?.payer === walletSession?.account &&
    (agent.run?.stage === 'failed' || agent.run?.stage === 'cancelled'),
  );
  function rememberRun(id: string | null) {
    initialRun.current = id;
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('run', id);
    else url.searchParams.delete('run');
    window.history.replaceState(null, '', url);
  }
  function navigate(next: WorkspaceStep) {
    currentStep.current = next;
    setRunUnavailable(false);
    resumeCheckout.current = false;
    if (next === 'checkout') rememberRun(null);
    if (next === 'report' || next === 'run') rememberRun(agent.run?.id ?? null);
    setStep(next);
  }
  async function openRun(id: string, fromCheckout = false) {
    if (locked && agent.run?.id !== id) return;
    resumeCheckout.current = false;
    setRestoreError('');
    setRunUnavailable(false);
    restore.current?.abort();
    const controller = new AbortController();
    restore.current = controller;
    const value = await agent.load(id, () => {
      if (initialRun.current === id) rememberRun(null);
      setRunUnavailable(true);
    });
    if (!value || controller.signal.aborted || (fromCheckout && currentStep.current !== 'checkout'))
      return;
    rememberRun(value.id);
    setStep(value.stage === 'completed' ? 'report' : 'run');
    try {
      const patient = await client.patients.get(value.input.patientId, controller.signal);
      if (!controller.signal.aborted) {
        intake.setPatient(patient);
        discovery.reset();
      }
    } catch (failure) {
      if (!controller.signal.aborted)
        setRestoreError(
          failure instanceof Error ? failure.message : 'The patient sources could not be loaded.',
        );
    }
    return !controller.signal.aborted;
  }
  useEffect(() => {
    const id = initialRun.current;
    if (id) {
      void openRun(id);
    }
    return () => restore.current?.abort();
  }, [client]);
  const hasCheckout = Boolean(payment.job);
  useEffect(() => {
    if (hasCheckout && resumeCheckout.current && step === 'patient') {
      resumeCheckout.current = false;
      setStep('checkout');
    }
  }, [hasCheckout, step]);
  useEffect(() => {
    const previous = document.title;
    document.title = 'TrialTrust - Screening workspace';
    return () => {
      document.title = previous;
    };
  }, []);
  useEffect(() => {
    if (step === 'checkout') return;
    document.getElementById('workspace-main')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [step]);
  function newCase() {
    if (locked || agent.busy) return;
    resumeCheckout.current = false;
    setDraft((value) => value + 1);
    restore.current?.abort();
    intake.clear();
    agent.clear();
    discovery.reset();
    setRestoreError('');
    setRunUnavailable(false);
    setStep('patient');
    rememberRun(null);
  }
  async function save(
    input:
      | PatientInput
      | {
          file: File;
          provenance: PatientProvenance;
        },
  ) {
    const patient = await intake.save(input);
    if (patient) {
      agent.clear();
      setRunUnavailable(false);
      rememberRun(null);
      setStep('trials');
    }
  }
  async function start(input: RunInput) {
    const value = await agent.start(input);
    if (value) {
      rememberRun(value.id);
      setStep('run');
    }
  }
  function sample(value: SyntheticCase) {
    discovery.reset(value.condition);
    void save({ provenance: 'synthetic', text: value.text });
  }
  const heading = headings[step];
  return (
    <MotionConfig reducedMotion="user">
      <WorkspaceRoot>
        <a className="workspace-skip" href="#workspace-main">
          Skip to workspace content
        </a>
        <WorkspaceSidebar
          step={step}
          onStep={navigate}
          hasPatient={Boolean(intake.patient)}
          hasCheckout={hasCheckout}
          hasRun={Boolean(agent.run)}
          hasReport={Boolean(agent.run?.report)}
          locked={locked || agent.busy}
          recentRuns={connection.recentRuns}
          onResume={(id) => void openRun(id)}
          onNew={newCase}
          onDisconnect={walletSession ? onDisconnectWallet : undefined}
        />
        <div className="workspace-body">
          <header className="workspace-topbar">
            <div>
              <span>Workspace</span>
              <ChevronRight size={12} />
              <strong>
                {step === 'history'
                  ? 'Run history'
                  : step === 'patient'
                    ? 'Patient record'
                    : step === 'trials'
                      ? 'Trial discovery'
                      : step === 'checkout'
                        ? 'Checkout'
                        : step === 'run'
                          ? 'Screening run'
                          : 'Evidence report'}
              </strong>
            </div>
            <Row>
              {walletSession && (
                <WalletControl session={walletSession} onDisconnect={onDisconnectWallet} />
              )}
              {intake.patient && (
                <Tag>
                  {intake.patient.provenance === 'synthetic'
                    ? 'Synthetic record'
                    : 'Real patient record'}
                </Tag>
              )}
              <QuietButton
                className="mobile-new"
                aria-label="Start a new case"
                onClick={newCase}
                disabled={locked || agent.busy}
              >
                <Plus size={17} />
              </QuietButton>
            </Row>
          </header>
          <main id="workspace-main" tabIndex={-1}>
            <div className="workspace-intro">
              <span>{heading.eyebrow}</span>
              <h1>{heading.title}</h1>
              <p>{heading.description}</p>
            </div>
            {connection.status !== 'online' && connection.status !== 'checking' && (
              <div className="connection-notice" role="status">
                <span>
                  {connection.status === 'unauthorized'
                    ? 'Workspace access is restricted. Contact your administrator.'
                    : 'We couldn’t connect. You can keep preparing your record and try again.'}
                </span>
                {connection.status !== 'unauthorized' && (
                  <button onClick={connection.retry}>Try again</button>
                )}
              </div>
            )}
            {connection.health && !connection.health.aiConfigured && (
              <div className="connection-notice" role="status">
                Screening is temporarily unavailable. Please contact your workspace administrator.
              </div>
            )}
            {runUnavailable && (
              <div className="connection-notice" role="status">
                <span>This saved run is unavailable for the connected wallet.</span>
                <button type="button" onClick={() => navigate('history')}>
                  Open run history
                </button>
              </div>
            )}
            {(agent.error || restoreError) && (
              <ErrorMessage role="alert" className="workspace-error">
                {AgentHelpers.agentMessage(agent.error || restoreError)}
              </ErrorMessage>
            )}
            {agent.busy && !agent.run && step === 'patient' && (
              <p className="opening-run" role="status">
                <LoaderCircle size={14} className="spin" />
                Opening saved run…
              </p>
            )}
            {payment.error && !payment.job && (
              <ErrorMessage role="alert" className="workspace-error">
                {payment.error}
              </ErrorMessage>
            )}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step === 'checkout' && intake.patient ? 'trials' : step}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              >
                {step === 'history' && (
                  <RunHistory
                    client={client}
                    runs={connection.recentRuns}
                    onOpen={(id) => void openRun(id)}
                    onRefresh={connection.retry}
                    locked={locked || agent.busy}
                  />
                )}
                {step === 'patient' && (
                  <PatientIntake
                    key={draft}
                    patient={intake.patient}
                    busy={intake.busy}
                    error={intake.error}
                    onSave={save}
                    onContinue={() => setStep('trials')}
                    onReplace={() => {
                      intake.clear();
                      agent.clear();
                      discovery.reset();
                      rememberRun(null);
                      setDraft((value) => value + 1);
                    }}
                    onSample={sample}
                    locked={locked || agent.busy}
                  />
                )}
                {(step === 'trials' || step === 'checkout') && intake.patient && (
                  <div hidden={step === 'checkout'}>
                    <TrialDiscovery
                      patient={intake.patient}
                      discovery={discovery}
                      busy={agent.busy}
                      locked={locked || agent.busy}
                      onStart={(input) => void start(input)}
                      onPaidStart={
                        payment.available &&
                        !hasPendingCheckout &&
                        intake.patient.provenance === 'synthetic'
                          ? (input) =>
                              void payment.quote(input, () => {
                                if (currentStep.current === 'trials') navigate('checkout');
                              })
                          : undefined
                      }
                      onResumePayment={hasPendingCheckout ? () => navigate('checkout') : undefined}
                      onStartSampleCase={intake.patient.provenance === 'real' ? newCase : undefined}
                      paidBusy={payment.busy}
                      registryPaymentHint={registryPaymentHint}
                    />
                  </div>
                )}
                {step === 'checkout' && payment.job && (
                  <PaidScreening
                    payment={payment}
                    locked={locked || agent.busy}
                    onOpen={async (id) => {
                      if (currentStep.current === 'checkout' && (await openRun(id, true)))
                        payment.clear();
                    }}
                    onCancel={() => {
                      if (payment.clear()) navigate(intake.patient ? 'trials' : 'patient');
                    }}
                  />
                )}
                {step === 'run' && agent.run && (
                  <AgentRunPanel
                    run={agent.run}
                    events={agent.events}
                    transport={agent.transport}
                    busy={agent.busy}
                    onCancel={() => void agent.cancel()}
                    onReport={() => setStep('report')}
                    onRetryPayment={
                      canRetryPaidRun
                        ? () => {
                            const run = agent.run;
                            if (run?.payment)
                              void payment.retryRun(run.id, run.payment.transaction, openRun);
                          }
                        : undefined
                    }
                    retryingPayment={payment.busy}
                    onTrials={() => setStep('trials')}
                  />
                )}
                {step === 'report' && agent.run && (
                  <EvidenceReport
                    key={agent.run.id}
                    run={agent.run}
                    patient={intake.patient}
                    onAnchorReport={
                      connection.health?.reportAnchoring ? agent.anchorReport : undefined
                    }
                    onReadAnchor={
                      connection.health?.reportAnchoring ? agent.refreshReportAnchor : undefined
                    }
                    onNewCase={newCase}
                    registryPaymentHint={
                      walletSession && !payment.job ? registryPaymentHint : undefined
                    }
                    onReviewRegistry={
                      payment.available && intake.patient?.provenance === 'synthetic'
                        ? () => setStep('trials')
                        : undefined
                    }
                    onFindTrials={
                      intake.patient?.id === agent.run.input.patientId
                        ? (registry) => {
                            discovery.reset(agent.run?.report?.profile.conditions[0] ?? '');
                            discovery.setRegistry(registry);
                            setStep('trials');
                          }
                        : undefined
                    }
                  />
                )}
              </motion.div>
            </AnimatePresence>
            <footer className="workspace-footer">
              <span>TrialTrust</span>
              <span>Evidence-led screening. Study-team decisions.</span>
            </footer>
          </main>
        </div>
      </WorkspaceRoot>
    </MotionConfig>
  );
}

export function WorkspaceEntry({ onReady }: WorkspaceEntryProps) {
  return (
    <WalletAccess onReady={onReady}>
      {(session, onDisconnect) => (
        <WorkspaceApp
          key={session?.account ?? 'local'}
          walletSession={session}
          onDisconnectWallet={onDisconnect}
        />
      )}
    </WalletAccess>
  );
}
