import type { CaseId } from '../../types/workflow';
import { EvidenceRoot } from './EvidenceSection.styles';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, CircleAlert, FileText, FlaskConical } from 'lucide-react';
import { Reveal } from '../motion/Reveal/Reveal';
import { EvidenceGraph } from '../EvidenceGraph/EvidenceGraph';
import { ScrollSurface } from '../motion/ScrollSurface/ScrollSurface';

export function EvidenceSection({
  caseId,
  onCaseChange,
}: {
  caseId: CaseId;
  onCaseChange: (id: CaseId) => void;
}) {
  const reduce = useReducedMotion();
  const supplied = caseId === 'complete';
  const rows = [
    {
      id: 'age',
      name: 'Age',
      requirement: '40–75 years',
      description: 'Eligible age range',
      record: '55 years old',
      source: 'Patient summary · line 1',
      quote: '55-year-old adult',
      supported: true,
      reason: 'The recorded age is within the required range.',
    },
    {
      id: 'diagnosis',
      name: 'Diagnosis',
      requirement: 'Type 2 diabetes',
      description: 'Documented diagnosis required',
      record: 'Type 2 diabetes, diagnosed in 2018',
      source: 'Patient summary · line 2',
      quote: 'Type 2 diabetes, diagnosed in 2018.',
      supported: true,
      reason: 'The diagnosis is documented in the patient record.',
    },
    {
      id: 'renal',
      name: 'Kidney function',
      requirement: 'eGFR ≥60',
      description: 'mL/min/1.73 m²',
      record: supplied ? 'eGFR 72 mL/min/1.73 m²' : 'No eGFR result supplied',
      source: supplied ? 'Laboratory record · eGFR' : null,
      quote: 'eGFR: 72 mL/min/1.73 m²',
      supported: supplied,
      reason: supplied
        ? 'The supplied result meets the required threshold.'
        : 'A kidney-function lab result is needed to check this criterion.',
    },
  ];
  return (
    <EvidenceRoot
      className="evidence-section container"
      id="evidence"
      aria-labelledby="evidence-title"
    >
      <div className="section-index">
        <span>Evidence</span>
      </div>
      <Reveal className="evidence-intro">
        <h2 id="evidence-title">
          The trial criteria.
          <br />
          <span>The patient record.</span>
        </h2>
        <p>
          See the requirement, the evidence behind each finding, and the information still needed
          for review.
        </p>
      </Reveal>
      <ScrollSurface className="evidence-review">
        <div className="evidence-review-toolbar">
          <div>
            <strong>Case 014</strong>
            <span>Prescreening evidence</span>
          </div>
          <div
            className="evidence-lab-control"
            role="group"
            aria-label="Compare kidney-function evidence"
          >
            <span>
              <FlaskConical size={15} />
              Lab result
            </span>
            <div>
              <button aria-pressed={!supplied} onClick={() => onCaseChange('missing')}>
                Not supplied
              </button>
              <button aria-pressed={supplied} onClick={() => onCaseChange('complete')}>
                Use sample eGFR 72
              </button>
            </div>
          </div>
        </div>
        <EvidenceGraph caseId={caseId} />
        <table className="criteria-evidence-table">
          <caption className="evidence-visually-hidden">
            Case 014: trial requirements compared with patient evidence and criterion findings
          </caption>
          <thead>
            <tr>
              <th scope="col">Trial requirement</th>
              <th scope="col">Patient evidence</th>
              <th scope="col">Finding</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <motion.tr
                key={row.id}
                className={row.supported ? 'is-supported' : 'needs-evidence'}
                initial={false}
                whileInView={reduce ? undefined : { opacity: [0.65, 1], y: [10, 0] }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
              >
                <td data-label="Trial requirement">
                  <span className="criterion-name">{row.name}</span>
                  <strong>{row.requirement}</strong>
                  <p className="criterion-description">{row.description}</p>
                </td>
                <td data-label="Patient evidence">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={row.record}
                      initial={reduce ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.18 }}
                    >
                      <p className="record-value">{row.record}</p>
                      {row.source ? (
                        <details className="record-source">
                          <summary>
                            <FileText size={14} />
                            {row.source}
                          </summary>
                          <blockquote>“{row.quote}”</blockquote>
                        </details>
                      ) : (
                        <button
                          className="supply-evidence"
                          onClick={() => onCaseChange('complete')}
                        >
                          Add sample lab result
                        </button>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </td>
                <td data-label="Finding">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={row.supported ? 'supported' : 'missing'}
                      initial={reduce ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                    >
                      <span
                        className={`criterion-verdict ${row.supported ? 'is-supported' : 'needs-evidence'}`}
                      >
                        {row.supported ? <Check size={16} /> : <CircleAlert size={16} />}
                        {row.supported ? 'Supported' : 'Needs evidence'}
                      </span>
                      <p className="criterion-reason">{row.reason}</p>
                    </motion.div>
                  </AnimatePresence>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        <div className="evidence-next-step" aria-live="polite">
          <div>
            <span>Next step</span>
            <p>
              {supplied
                ? 'Review the full study protocol with the study team.'
                : 'Request the kidney-function result before completing the review.'}
            </p>
          </div>
          <a href="#workflow">Review screening run</a>
        </div>
      </ScrollSurface>
    </EvidenceRoot>
  );
}
