import { WorkflowHelpers } from '../../../helpers/workflow-helpers';
import type { RunStatus, CaseId } from '../../../types/workflow';
import { FindingsRoot } from './ScreeningFindings.styles';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Circle, FlaskConical, Info, Download, LoaderCircle, Pause } from 'lucide-react';

export function ScreeningFindings({
  caseId,
  status,
  completedActions,
  eventProgress,
  selectCase,
  download,
}: {
  caseId: CaseId;
  status: RunStatus;
  completedActions: number;
  eventProgress: number;
  selectCase: (id: CaseId) => void;
  download: () => void;
}) {
  const reduce = useReducedMotion();
  const busy = status === 'running' || status === 'paused';
  const complete = status === 'complete';
  const sample = WorkflowHelpers.sampleCases[caseId];
  const findings = [
    {
      name: 'Age',
      value: '55 years',
      criterion: 'Required: 40–75 years',
      resolved: completedActions >= 7,
      gap: false,
    },
    {
      name: 'Diagnosis',
      value: 'Type 2 diabetes',
      criterion: 'Diagnosis documented',
      resolved: completedActions >= 8,
      gap: false,
    },
    {
      name: 'Kidney function',
      value: caseId === 'complete' ? 'eGFR 72' : 'No result supplied',
      criterion: 'Required: eGFR ≥60',
      resolved: completedActions >= 9,
      gap: caseId === 'missing',
    },
  ];
  return (
    <FindingsRoot className="finding-panel" aria-label="Patient evidence and findings">
      <div className="finding-heading">
        <h4>Patient evidence</h4>
        <span>Case 014</span>
      </div>
      <div className="clinical-findings">
        {findings.map((finding, index) => (
          <div
            key={finding.name}
            className={`clinical-finding ${finding.resolved ? (finding.gap ? 'needs-evidence' : 'is-supported') : ''} ${busy && completedActions === 6 + index ? 'is-checking' : ''}`}
          >
            <span className="finding-symbol">
              {finding.resolved ? (
                finding.gap ? (
                  <Info size={17} />
                ) : (
                  <Check size={17} />
                )
              ) : busy && completedActions === 6 + index ? (
                status === 'paused' ? (
                  <Pause size={16} />
                ) : (
                  <LoaderCircle size={16} className="spin" />
                )
              ) : (
                <Circle size={16} />
              )}
            </span>
            <div>
              <span>{finding.name}</span>
              <strong>{finding.value}</strong>
              <small>{finding.criterion}</small>
            </div>
            <AnimatePresence>
              {busy && completedActions === 6 + index && (
                <motion.span
                  className="finding-verdict"
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {status === 'paused' ? 'Paused' : 'Checking'}
                </motion.span>
              )}
              {finding.resolved && (
                <motion.span
                  className="finding-verdict"
                  initial={reduce ? false : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  {finding.gap ? 'Missing' : 'Supported'}
                </motion.span>
              )}
            </AnimatePresence>
            {busy && completedActions === 6 + index && (
              <span
                className="evidence-check-progress"
                style={{ transform: `scaleX(${eventProgress})` }}
              />
            )}
          </div>
        ))}
      </div>
      <button
        className="lab-toggle"
        aria-pressed={caseId === 'complete'}
        disabled={busy}
        onClick={() => selectCase(caseId === 'missing' ? 'complete' : 'missing')}
      >
        <FlaskConical size={16} />
        {caseId === 'missing' ? 'Add sample lab result' : 'Remove sample lab result'}
      </button>
      <p className="lab-help">
        {busy
          ? 'Evidence is locked during this run.'
          : 'Changing the lab evidence starts a new run.'}
      </p>
      <div className="result-card" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${status}-${caseId}`}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            <span className="result-label">Screening result</span>
            <div
              className={`sample-outcome ${complete && caseId === 'complete' ? 'is-complete' : ''}`}
            >
              {status === 'running' ? (
                <LoaderCircle size={18} className="spin" />
              ) : status === 'paused' ? (
                <Pause size={18} />
              ) : complete ? (
                caseId === 'complete' ? (
                  <Check size={18} />
                ) : (
                  <Info size={18} />
                )
              ) : (
                <FileReady />
              )}
              <h4>
                {complete
                  ? sample.outcome
                  : busy
                    ? status === 'paused'
                      ? 'Screening paused'
                      : 'Reviewing evidence'
                    : 'Ready to screen'}
              </h4>
            </div>
            <p className="finding-detail">
              {complete
                ? sample.detail
                : busy
                  ? 'Findings appear as the specialist checks each source.'
                  : 'Start the run to check this case against the sample trial criteria.'}
            </p>
          </motion.div>
        </AnimatePresence>
        {complete ? (
          <motion.button
            initial={reduce ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="download-example"
            onClick={download}
          >
            <Download size={15} />
            Download sample report
          </motion.button>
        ) : (
          <p className="report-pending">Report available after screening</p>
        )}
      </div>
    </FindingsRoot>
  );
}
function FileReady() {
  return <Circle size={18} />;
}
