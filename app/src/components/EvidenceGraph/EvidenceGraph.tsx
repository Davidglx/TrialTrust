import type { CaseId } from '../../types/workflow';
import { GraphRoot } from './EvidenceGraph.styles';
import { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { Check, CircleAlert, FileText, FlaskConical, Pause, Play } from 'lucide-react';

export function EvidenceGraph({ caseId }: { caseId: CaseId }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [flowPaused, setFlowPaused] = useState(false);
  const supplied = caseId === 'complete';
  const branches = [
    { source: 'Patient summary', value: '55 years old', criterion: 'Age 40–75', supported: true },
    {
      source: 'Patient summary',
      value: 'Type 2 diabetes',
      criterion: 'Diagnosis documented',
      supported: true,
    },
    {
      source: 'Laboratory record',
      value: supplied ? 'eGFR 72' : 'eGFR not supplied',
      criterion: 'eGFR ≥60',
      supported: supplied,
    },
  ];
  const active = inView || !!reduce;
  const duration = reduce ? 0 : 0.65;
  return (
    <GraphRoot className="evidence-map" ref={ref}>
      <div className="evidence-map-heading">
        <div>
          <h3>How the evidence connects</h3>
          <p>Follow each record through the criterion it supports.</p>
        </div>
        <div className="evidence-map-controls">
          {!reduce && (
            <button
              className="evidence-map-pause"
              onClick={() => setFlowPaused((value) => !value)}
              aria-label={
                flowPaused ? 'Resume evidence flow animation' : 'Pause evidence flow animation'
              }
              title={flowPaused ? 'Resume motion' : 'Pause motion'}
            >
              {flowPaused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          )}
        </div>
      </div>
      <div
        className="evidence-map-scroll"
        tabIndex={0}
        aria-label="Evidence map. Patient records connect to trial criteria and the review outcome."
      >
        <div className="evidence-map-canvas" key={caseId}>
          <div className="evidence-map-labels" aria-hidden="true">
            <span>Patient record</span>
            <span>Trial criteria</span>
            <span>Review outcome</span>
          </div>
          <div className="evidence-map-flow">
            <div className="evidence-map-stack">
              {branches.map((branch, i) => (
                <motion.div
                  className={`evidence-map-node ${branch.supported ? '' : 'is-missing'}`}
                  key={i}
                  initial={false}
                  animate={{ y: active ? 0 : 5, opacity: active ? 1 : 0.65 }}
                  transition={{ duration: reduce ? 0 : 0.45, delay: reduce ? 0 : i * 0.12 }}
                >
                  {i === 2 ? <FlaskConical size={17} /> : <FileText size={17} />}
                  <div>
                    <span>{branch.source}</span>
                    <strong>{branch.value}</strong>
                  </div>
                </motion.div>
              ))}
            </div>
            <svg
              className="evidence-map-links"
              viewBox="0 0 56 204"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {branches.map((branch, i) => (
                <g key={i} className={branch.supported ? 'is-supported' : 'is-missing'}>
                  <path className="map-track" d={`M0 ${30 + i * 72} H56`} />
                  <motion.path
                    className="map-trace"
                    d={`M0 ${30 + i * 72} H56`}
                    strokeDasharray={branch.supported ? undefined : '3 5'}
                    initial={{ pathLength: reduce ? 1 : 0 }}
                    animate={{ pathLength: active ? 1 : 0 }}
                    transition={{ duration, delay: reduce ? 0 : i * 0.2 }}
                  />
                  {active && !reduce && !flowPaused && branch.supported && (
                    <EvidencePacket path={`M0 ${30 + i * 72} H56`} delay={0.8 + i * 0.25} />
                  )}
                </g>
              ))}
            </svg>
            <div className="evidence-map-stack">
              {branches.map((branch, i) => (
                <div
                  className={`evidence-map-node evidence-map-check ${branch.supported ? 'is-supported' : 'is-missing'}`}
                  key={i}
                >
                  <motion.span
                    className="evidence-map-status"
                    initial={{ opacity: reduce ? 1 : 0, scale: reduce ? 1 : 0.6 }}
                    animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.6 }}
                    transition={{ duration: reduce ? 0 : 0.25, delay: reduce ? 0 : 0.6 + i * 0.2 }}
                  >
                    {branch.supported ? <Check size={15} /> : <CircleAlert size={15} />}
                  </motion.span>
                  <strong>{branch.criterion}</strong>
                </div>
              ))}
            </div>
            <svg
              className="evidence-map-links"
              viewBox="0 0 80 204"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {branches.map((branch, i) => (
                <g key={i} className={branch.supported ? 'is-supported' : 'is-missing'}>
                  <path
                    className="map-track"
                    d={`M0 ${30 + i * 72} C40 ${30 + i * 72} 40 102 80 102`}
                  />
                  <motion.path
                    className="map-trace"
                    d={`M0 ${30 + i * 72} C40 ${30 + i * 72} 40 102 80 102`}
                    strokeDasharray={branch.supported ? undefined : '3 5'}
                    initial={{ pathLength: reduce ? 1 : 0 }}
                    animate={{ pathLength: active ? 1 : 0 }}
                    transition={{ duration, delay: reduce ? 0 : 0.85 + i * 0.2 }}
                  />
                  {active && !reduce && !flowPaused && branch.supported && (
                    <EvidencePacket
                      path={`M0 ${30 + i * 72} C40 ${30 + i * 72} 40 102 80 102`}
                      delay={1.6 + i * 0.25}
                    />
                  )}
                </g>
              ))}
            </svg>
            <motion.div
              className={`evidence-map-outcome ${supplied ? 'is-supported' : 'is-missing'}`}
              initial={{ opacity: reduce ? 1 : 0.45 }}
              animate={{ opacity: active ? 1 : 0.45 }}
              transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 1.7 }}
            >
              {supplied ? <Check size={20} /> : <CircleAlert size={20} />}
              <strong>{supplied ? 'Criteria supported' : 'Lab evidence needed'}</strong>
              <p>
                {supplied
                  ? 'All three checks have evidence. Study-team review is next.'
                  : 'Age and diagnosis are supported. Kidney function is still unconfirmed.'}
              </p>
            </motion.div>
          </div>
        </div>
      </div>
      <span className="evidence-map-scroll-hint">Scroll to follow the connections</span>
    </GraphRoot>
  );
}

function EvidencePacket({ path, delay }: { path: string; delay: number }) {
  return (
    <circle className="map-packet" r="2.5" opacity="0">
      <animateMotion path={path} dur="3.4s" begin={`${delay}s`} repeatCount="indefinite" />
      <animate
        attributeName="opacity"
        values="0;0.95;0.95;0"
        keyTimes="0;0.12;0.8;1"
        dur="3.4s"
        begin={`${delay}s`}
        repeatCount="indefinite"
      />
    </circle>
  );
}
