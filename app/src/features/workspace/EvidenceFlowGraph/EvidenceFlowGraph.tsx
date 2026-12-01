import { useId, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { FileText, ClipboardList, Quote, FileCheck2 } from 'lucide-react';
import type { AgentReport } from '../../../types/api-run';
import type { PatientRecord } from '../../../types/api-patient';
import { EvidenceHelpers } from '../../../helpers/evidence-helpers';
import { FlowGraphRoot } from './EvidenceFlowGraph.styles';
const icons = [FileText, ClipboardList, Quote];
export function EvidenceFlowGraph({
  report,
  patient,
}: {
  report: AgentReport;
  patient: PatientRecord | null;
}) {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { once: true, amount: 0.2 });
  const reduced = useReducedMotion();
  const active = visible || Boolean(reduced);
  const id = useId();
  const summary = EvidenceHelpers.evidenceFlowSummary(report, patient);
  return (
    <FlowGraphRoot ref={ref} aria-labelledby={`${id}-heading`}>
      <div className="flow-introduction">
        <span className="flow-overline">EVIDENCE CONNECTIONS</span>
        <h3 id={`${id}-heading`}>From record to report</h3>
        <p>The patient sources, study requirements, and citations behind these findings.</p>
      </div>
      <div
        className="evidence-flow"
        role="img"
        aria-label={`Evidence flow: ${summary.inputs.map((input) => `${input.label}, ${input.detail}`).join('; ')}. Screening report, ${summary.findings} findings for study-team review.`}
      >
        <div className="flow-inputs" aria-hidden="true">
          {summary.inputs.map((input, index) => {
            const Icon = icons[index];
            return (
              <motion.div
                className="flow-input"
                data-available={input.available}
                key={input.id}
                initial={false}
                animate={{ opacity: active ? 1 : 0.5, x: active ? 0 : -8 }}
                transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : index * 0.1 }}
              >
                <Icon size={17} strokeWidth={1.5} />
                <div>
                  <strong>{input.label}</strong>
                  <span>{input.detail}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
        <svg
          key={active ? 'visible' : 'waiting'}
          className="flow-connectors"
          viewBox="0 0 100 196"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          {summary.inputs.map((input, index) => {
            const path = `M0 ${28 + index * 70} C44 ${28 + index * 70} 50 98 100 98`;
            return (
              <g key={input.id} opacity={input.available ? 1 : 0.35}>
                <path d={path} className="connection-track" />
                <motion.path
                  d={path}
                  className="connection-line"
                  initial={false}
                  animate={{ pathLength: active ? 1 : 0 }}
                  transition={{
                    duration: reduced ? 0 : 0.85,
                    delay: reduced ? 0 : 0.2 + index * 0.15,
                  }}
                />
                {active && !reduced && input.available && (
                  <circle r="2.7" fill="#567b8f" opacity="0">
                    <animateMotion
                      path={path}
                      dur="1.5s"
                      begin={`${0.35 + index * 0.18}s`}
                      fill="freeze"
                    />
                    <animate
                      attributeName="opacity"
                      values="0;1;1;0"
                      keyTimes="0;0.08;0.9;1"
                      dur="1.5s"
                      begin={`${0.35 + index * 0.18}s`}
                      fill="freeze"
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
        <div className="flow-document" aria-hidden="true">
          <svg
            className="document-outline"
            viewBox="0 0 196 196"
            preserveAspectRatio="none"
            fill="none"
          >
            <motion.path
              d="M9 1H156L195 40V187Q195 195 187 195H9Q1 195 1 187V9Q1 1 9 1Z"
              fill="#fff"
              stroke="#a2b1bc"
              initial={false}
              animate={{ pathLength: active ? 1 : 0 }}
              transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : 0.3 }}
            />
            <path d="M156 1V31Q156 40 165 40H195" stroke="#a2b1bc" />
          </svg>
          <span className="document-title">Screening report</span>
          <div className="document-finding-count">
            <strong>{summary.findings}</strong>
            <span>findings</span>
          </div>
          <div className="document-rules">
            {[85, 65, 92].map((width, index) => (
              <motion.span
                key={width}
                style={{ width: `${width}%` }}
                initial={false}
                animate={{ scaleX: active ? 1 : 0 }}
                transition={{
                  duration: reduced ? 0 : 0.4,
                  delay: reduced ? 0 : 0.8 + index * 0.14,
                }}
              />
            ))}
          </div>
          <span className="document-review">
            <FileCheck2 size={14} />
            Study-team review
          </span>
        </div>
      </div>
    </FlowGraphRoot>
  );
}
