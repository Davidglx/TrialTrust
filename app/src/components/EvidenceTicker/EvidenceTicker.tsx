import type { EvidenceKind } from '../../types/evidence';
import type { CaseId } from '../../types/workflow';
import { TickerRoot } from './EvidenceTicker.styles';

import { useState } from 'react';
import type { PointerEvent } from 'react';
import { Check } from 'lucide-react';
import { EvidenceIllustration } from '../illustrations/EvidenceIllustration/EvidenceIllustration';

const baseFindings: { kind: EvidenceKind; value: string; criterion: string; supported: boolean }[] =
  [
    {
      kind: 'age',
      value: '55 years old',
      criterion: 'Within the 40–75 age range',
      supported: true,
    },
    {
      kind: 'diagnosis',
      value: 'Type 2 diabetes',
      criterion: 'Diagnosis in the patient record',
      supported: true,
    },
    {
      kind: 'laboratory',
      value: 'eGFR not supplied',
      criterion: 'A lab result is still needed',
      supported: false,
    },
  ];

export function EvidenceTicker({ caseId }: { caseId: CaseId }) {
  const findings = baseFindings.map((item) =>
    item.kind === 'laboratory' && caseId === 'complete'
      ? { ...item, value: 'eGFR 72', criterion: 'Meets the eGFR threshold', supported: true }
      : item,
  );
  const [scanPosition, setScanPosition] = useState(50);
  function move(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    setScanPosition(
      Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100)),
    );
  }
  return (
    <TickerRoot className="evidence-ticker container" aria-label="Patient evidence summary">
      <div className="ticker-heading">
        <div>
          <strong>A closer look at one case</strong>
          <span>Case 014 · Patient record</span>
        </div>
        <a href="#workflow">View screening run</a>
      </div>
      <div
        className="ticker-findings"
        onPointerEnter={move}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={() => setScanPosition(50)}
      >
        {findings.map((item) => (
          <div
            className={`ticker-finding ${item.supported ? '' : 'needs-evidence'}`}
            key={item.kind}
          >
            <EvidenceIllustration kind={item.kind} />
            <div className="finding-copy">
              <strong>{item.value}</strong>
              <span>{item.criterion}</span>
              <span className={`finding-status ${item.supported ? 'is-supported' : ''}`}>
                {item.supported ? (
                  <>
                    <Check size={14} /> Supported
                  </>
                ) : (
                  'Needs evidence'
                )}
              </span>
            </div>
          </div>
        ))}
        <div className="evidence-scanner" aria-hidden="true" style={{ left: scanPosition + '%' }} />
      </div>
    </TickerRoot>
  );
}
