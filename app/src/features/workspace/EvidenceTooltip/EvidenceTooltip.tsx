import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EvidenceChartPreview, EvidenceTooltipPosition } from '../../../types/evidence-chart';
import { evidenceSegments, evidencePercentage } from '../../../helpers/evidence-chart';
import { evidenceTooltipPosition } from '../../../helpers/evidence-tooltip';
import { TooltipRoot } from './EvidenceTooltip.styles';

export function EvidenceTooltip({ id, preview }: { id: string; preview: EvidenceChartPreview }) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<EvidenceTooltipPosition | null>(null);
  const segment = evidenceSegments.find((item) => item.status === preview.status)!;
  useLayoutEffect(() => {
    const bounds = ref.current!.getBoundingClientRect();
    setPosition(
      evidenceTooltipPosition(
        preview.anchor,
        bounds.width,
        bounds.height,
        window.innerWidth,
        window.innerHeight,
      ),
    );
  }, [preview]);
  return createPortal(
    <TooltipRoot ref={ref} id={id} role="tooltip" $position={position}>
      <div className="tooltip-heading">
        <i style={{ backgroundColor: segment.color }} />
        <strong>{segment.label}</strong>
      </div>
      <p className="tooltip-count">
        <strong>{preview.count}</strong> of {preview.total} criteria{' '}
        <span>· {evidencePercentage(preview.count, preview.total)}%</span>
      </p>
      <p className="tooltip-study">{preview.trial ?? 'All reviewed trials'}</p>
    </TooltipRoot>,
    document.body,
  );
}
