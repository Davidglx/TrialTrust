import styled from 'styled-components';
import type { EvidenceTooltipPosition } from '../../../types/evidence-chart';

export const TooltipRoot = styled.div<{ $position: EvidenceTooltipPosition | null }>`
  position: fixed;
  z-index: 2000;
  left: ${({ $position }) => $position?.left ?? 0}px;
  top: ${({ $position }) => $position?.top ?? 0}px;
  visibility: ${({ $position }) => ($position ? 'visible' : 'hidden')};
  pointer-events: none;
  width: 260px;
  max-width: calc(100vw - 24px);
  padding: 15px 17px;
  border: 1px solid #cad3d9;
  border-radius: 8px;
  background: #fff;
  color: #26333b;
  box-shadow: 0 8px 24px #0b17242b;
  font-family: 'Geist', sans-serif;
  .tooltip-heading {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .tooltip-heading i {
    width: 8px;
    height: 8px;
    border-radius: 2px;
  }
  .tooltip-heading strong {
    font-size: 14px;
    font-weight: 600;
    color: #26333b;
  }
  .tooltip-count {
    margin: 9px 0 0;
    font-size: 14px;
    line-height: 1.5;
    color: #374750;
    font-variant-numeric: tabular-nums;
  }
  .tooltip-count strong {
    font-size: 21px;
    color: #202d35;
    font-weight: 600;
  }
  .tooltip-count span {
    color: #586a75;
  }
  .tooltip-study {
    margin: 9px 0 0;
    font-size: 13px;
    line-height: 1.55;
    color: #586a75;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
  }
`;
