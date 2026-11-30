import type { EvidenceTooltipAnchor, EvidenceTooltipPosition } from '../types/evidence-chart';

export function evidenceTooltipPosition(
  anchor: EvidenceTooltipAnchor,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
): EvidenceTooltipPosition {
  const margin = 12;
  const gap = 10;
  const left = Math.max(
    margin,
    Math.min((anchor.left + anchor.right - width) / 2, viewportWidth - width - margin),
  );
  const preferredTop = anchor.top - height - gap;
  const top = preferredTop >= margin ? preferredTop : anchor.bottom + gap;
  return { left, top: Math.max(margin, Math.min(top, viewportHeight - height - margin)) };
}
