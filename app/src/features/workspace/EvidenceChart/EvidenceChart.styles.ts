import styled from 'styled-components';

export const ChartRoot = styled.section`
  border: 1px solid #dde3e6;
  border-radius: 8px;
  background: #fff;
  color: #27343c;
  padding: 20px 24px 16px;
  .chart-title {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
  }
  && .chart-title h3 {
    font-size: 17px;
    font-weight: 600;
    color: #27343c;
    letter-spacing: -0.3px;
  }
  .overview-total {
    font-size: 13px;
    color: #69757e;
    margin: 0;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .overview-total strong {
    color: #34444e;
    font-size: inherit;
    font-weight: 500;
  }
  .summary-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: 14px;
    padding-bottom: 14px;
    border-bottom: 1px solid #e7ebed;
  }
  .summary-stat {
    position: relative;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    border-radius: 0;
    padding: 10px 16px 10px 0;
    text-align: left;
    cursor: pointer;
    transition: background 130ms;
  }
  .summary-stat + .summary-stat {
    padding-left: 20px;
    border-left: 1px solid #e7ebed;
  }
  .summary-stat:hover {
    background: #f7f9fa;
  }
  .summary-stat[aria-pressed='true'] {
    border-bottom-color: #344a55;
  }
  .summary-label {
    display: flex;
    gap: 7px;
    align-items: center;
    font-size: 13px;
    color: #52616a;
  }
  .summary-label i {
    width: 7px;
    height: 7px;
    border-radius: 2px;
    flex-shrink: 0;
  }
  .summary-value {
    display: flex;
    gap: 10px;
    align-items: baseline;
    margin-top: 6px;
    font-variant-numeric: tabular-nums;
  }
  .summary-value strong {
    font-size: 25px;
    letter-spacing: -0.8px;
    line-height: 1.2;
    font-weight: 500;
    color: #27343c;
  }
  .summary-value small {
    color: #74818a;
    font-size: 12px;
  }
  .trial-comparison {
    margin-top: 20px;
  }
  .comparison-heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 15px;
  }
  && .comparison-heading h4 {
    font-size: 14px;
    font-weight: 500;
    color: #3f505b;
  }
  .comparison-heading > span {
    font-size: 12px;
    color: #75828b;
  }
  .comparison-axis,
  .comparison-row {
    display: grid;
    grid-template-columns: minmax(0, 36fr) minmax(0, 60fr) 30px;
    gap: 18px;
    align-items: center;
  }
  .axis-scale {
    display: flex;
    justify-content: space-between;
    color: #82909a;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
  .comparison-row {
    padding: 8px 0;
    min-height: 54px;
  }
  .comparison-row + .comparison-row {
    border-top: 1px solid #f0f2f3;
  }
  .trial-label {
    min-width: 0;
  }
  .trial-label small {
    display: block;
    color: #798892;
    font-size: 11px;
    font-family: var(--mono);
    margin-bottom: 4px;
  }
  .trial-label > span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 1;
    overflow: hidden;
    color: #455761;
    font-size: 13px;
    line-height: 1.5;
  }
  .comparison-row svg {
    display: block;
    width: 100%;
    height: 42px;
    overflow: visible;
  }
  .grid-line {
    stroke: #dce3e7;
    stroke-width: 1;
    stroke-dasharray: 2 4;
    vector-effect: non-scaling-stroke;
  }
  .comparison-row rect {
    cursor: pointer;
    outline: none;
    transition: opacity 120ms;
  }
  .comparison-row rect:hover {
    opacity: 0.82;
  }
  .comparison-row rect:focus-visible {
    stroke: #334d5a;
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }
  .comparison-row rect[aria-pressed='true'] {
    stroke: #546b77;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .bar-count {
    font-size: 12px;
    fill: #24343d;
    font-weight: 500;
    pointer-events: none;
  }
  .trial-total {
    text-align: right;
    color: #566872;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }
  .chart-note {
    margin: 14px 0 0;
    padding-top: 12px;
    border-top: 1px solid #e7ebed;
    color: #74818a;
    font-size: 12px;
    line-height: 1.6;
  }
  .empty-distribution {
    padding: 18px 0 0;
    font-size: 14px;
    color: #697a85;
  }
  @media (max-width: 650px) {
    padding: 20px 18px 15px;
    .chart-title {
      display: block;
    }
    .overview-total {
      margin-top: 6px;
    }
    .summary-stat {
      padding-right: 8px;
    }
    .summary-stat + .summary-stat {
      padding-left: 10px;
    }
    .summary-label {
      align-items: start;
      font-size: 12px;
      gap: 5px;
      min-height: 32px;
    }
    .summary-label i {
      margin-top: 4px;
    }
    .summary-value {
      gap: 6px;
    }
    .summary-value strong {
      font-size: 25px;
    }
    .comparison-axis {
      grid-template-columns: minmax(0, 1fr) 26px;
      gap: 12px;
    }
    .comparison-axis > span:first-child {
      display: none;
    }
    .comparison-row {
      grid-template-columns: minmax(0, 1fr) 26px;
      gap: 5px 12px;
      padding: 12px 0;
    }
    .trial-label {
      grid-column: 1 / -1;
    }
    .trial-label > span {
      -webkit-line-clamp: 2;
    }
    .comparison-row svg {
      height: 36px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .summary-stat,
    .comparison-row rect {
      transition: none;
    }
  }
`;
