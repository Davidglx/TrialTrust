import styled from 'styled-components';
export const FlowGraphRoot = styled.section`
  display: grid;
  grid-template-columns: minmax(170px, 0.7fr) minmax(0, 1.6fr);
  gap: 28px;
  align-items: center;
  padding: 24px;
  border: 1px solid #dde3e6;
  border-radius: 8px;
  background: #f9fbfc;
  .flow-overline {
    font-family: var(--mono);
    font-size: 10px;
    letter-spacing: 0.8px;
    color: #798c99;
  }
  && h3 {
    font-size: 19px;
    line-height: 1.4;
    font-weight: 500;
    color: #2c414e;
    letter-spacing: -0.4px;
    margin-top: 8px;
  }
  .flow-introduction p {
    max-width: 265px;
    margin: 10px 0 0;
    color: #6a7d89;
    font-size: 14px;
    line-height: 1.75;
  }
  .evidence-flow {
    display: grid;
    grid-template-columns: minmax(0, 220px) minmax(38px, 120px) minmax(0, 160px);
    max-width: 500px;
    width: 100%;
    margin-left: auto;
    align-items: center;
    height: 196px;
  }
  .flow-inputs {
    display: grid;
    gap: 14px;
  }
  .flow-input {
    display: flex;
    gap: 10px;
    align-items: center;
    height: 56px;
    border: 1px solid #e2e9ee;
    border-radius: 5px;
    background: #f0f4f7;
    padding: 8px 12px;
  }
  .flow-input > svg {
    flex-shrink: 0;
    color: #728b9a;
  }
  .flow-input strong {
    display: block;
    color: #3a5260;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.5;
  }
  .flow-input span {
    display: block;
    color: #758994;
    font-size: 12px;
    line-height: 1.6;
  }
  .flow-input[data-available='false'] {
    background: #f5f7f8;
    border-style: dashed;
  }
  .flow-connectors {
    width: 100%;
    height: 196px;
    overflow: visible;
  }
  .connection-track {
    stroke: #dce5eb;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .connection-line {
    stroke: #8ca3b2;
    stroke-width: 1.3;
    vector-effect: non-scaling-stroke;
  }
  .flow-document {
    position: relative;
    height: 196px;
    padding: 45px 18px 14px;
    display: flex;
    flex-direction: column;
  }
  .document-outline {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .document-outline path {
    vector-effect: non-scaling-stroke;
  }
  .flow-document > :not(.document-outline) {
    position: relative;
  }
  .document-title {
    font-size: 13px;
    color: #425b6a;
    font-weight: 500;
  }
  .document-finding-count {
    display: flex;
    align-items: baseline;
    gap: 7px;
    margin-top: 8px;
  }
  .document-finding-count strong {
    color: #314b5b;
    font-size: 29px;
    font-weight: 500;
    letter-spacing: -1px;
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
  }
  .document-finding-count span {
    font-size: 12px;
    color: #798e9b;
  }
  .document-rules {
    display: grid;
    gap: 6px;
    margin-top: 12px;
  }
  .document-rules span {
    height: 2px;
    border-radius: 1px;
    background: #b7c8d2;
    transform-origin: left;
  }
  .document-review {
    margin-top: auto;
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 11px;
    color: #6b8276;
  }
  @media (max-width: 1000px) {
    grid-template-columns: 1fr;
    gap: 20px;
    .flow-introduction p {
      max-width: none;
      margin-top: 5px;
    }
    .evidence-flow {
      max-width: 500px;
      width: 100%;
      margin: 0 auto;
    }
  }
  @media (max-width: 500px) {
    padding: 20px 16px;
    .evidence-flow {
      grid-template-columns: minmax(0, 1fr) 38px minmax(0, 1fr);
    }
    .flow-input {
      padding: 6px 8px;
      gap: 7px;
    }
    .flow-input > svg {
      display: none;
    }
    .flow-input strong {
      font-size: 12px;
    }
    .flow-input span {
      font-size: 10px;
    }
    .flow-document {
      padding: 40px 12px 12px;
    }
    .document-title {
      font-size: 12px;
    }
    .document-review {
      align-items: start;
      line-height: 1.5;
      font-size: 10px;
    }
  }
`;
