import styled, { keyframes } from 'styled-components';
const trace = keyframes`to{stroke-dashoffset:-30}`;
const orbit = keyframes`from{transform:rotate(0deg)}to{transform:rotate(360deg)}`;
const breath = keyframes`0%,100%{opacity:.4;transform:scale(1)}50%{opacity:.8;transform:scale(1.18)}`;
export const FlowRoot = styled.section<{ $running: boolean }>`
  margin-top: 30px;
  background: #20272c;
  color: #e6edf1;
  border-radius: 12px;
  padding: 26px 28px 30px;
  overflow: hidden;
  .flow-caption {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    font-family: var(--mono);
    font-size: 11px;
    letter-spacing: 0.6px;
    color: #a7b8c4;
  }
  .flow-caption > span:last-child {
    font-family: inherit;
    letter-spacing: 0;
    color: #d3dde3;
  }
  .flow-nodes {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 30px;
    margin-top: 34px;
  }
  .flow-node {
    position: relative;
    min-width: 0;
  }
  .flow-symbol {
    width: 62px;
    height: 62px;
    display: grid;
    place-items: center;
    border: 1px solid #53616b;
    background: #2b353d;
    border-radius: 50%;
    color: #9bafb9;
    position: relative;
    z-index: 2;
  }
  .flow-symbol:after {
    content: '';
    position: absolute;
    inset: -7px;
    border: 1px solid #819d8d50;
    border-radius: 50%;
    opacity: 0;
  }
  .done .flow-symbol {
    border-color: #749483;
    color: #b8d5c5;
    background: #2a3b35;
  }
  .active .flow-symbol {
    border-color: #dfcb6b;
    color: #f1de85;
    background: #3a392c;
  }
  .active .flow-symbol:after {
    opacity: 1;
    animation: ${breath} 2.2s ease-in-out infinite;
  }
  .active-orbit {
    display: none;
    position: absolute;
    inset: -4px;
    border: 1px solid transparent;
    border-top-color: #f4dc6e;
    border-radius: 50%;
  }
  .active .active-orbit {
    display: block;
    animation: ${orbit} 2.8s linear infinite;
  }
  .stopped .flow-symbol {
    color: #dba394;
    border-color: #a77468;
  }
  .flow-link {
    position: absolute;
    left: calc(-100% + 62px - 30px);
    top: 28px;
    width: calc(100% - 32px);
    height: 6px;
    overflow: visible;
  }
  .flow-link path {
    fill: none;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .link-base {
    stroke: #55616b;
  }
  .link-trace {
    stroke: #a3c0af;
    opacity: 0;
  }
  .link-trace.reached {
    opacity: 1;
  }
  .link-trace.flowing {
    stroke: #e5ce69;
    stroke-width: 2;
    stroke-dasharray: 4 11;
    animation: ${trace} 1.4s linear infinite;
  }
  .flow-owner {
    display: block;
    font-size: 12px;
    color: #a2b2bc;
    margin-top: 24px;
  }
  h3 {
    font-size: 16px;
    font-weight: 500;
    color: #f0f4f6;
    margin-top: 7px;
    line-height: 1.5;
  }
  p {
    font-size: 14px;
    color: #b4c0c8;
    line-height: 1.7;
    margin-top: 9px;
  }
  .flow-state {
    display: block;
    font-size: 12px;
    margin-top: 18px;
    color: #9baebc;
  }
  .done .flow-state {
    color: #b0cdbd;
  }
  .active .flow-state {
    color: #ead878;
  }
  .stopped .flow-state {
    color: #dfae9f;
  }
  @media (max-width: 1050px) {
    .flow-nodes {
      gap: 18px;
    }
    p {
      font-size: 13px;
    }
    .flow-link {
      left: calc(-100% + 62px - 18px);
      width: calc(100% - 44px);
    }
  }
  @media (max-width: 700px) {
    padding: 24px 20px;
    .flow-nodes {
      grid-template-columns: 1fr;
      gap: 26px;
    }
    .flow-node {
      display: flex;
      gap: 20px;
    }
    .flow-symbol {
      flex-shrink: 0;
      width: 48px;
      height: 48px;
    }
    .flow-owner {
      margin-top: 0;
    }
    .flow-state {
      margin-top: 8px;
    }
    .flow-link {
      left: 23px;
      top: -26px;
      width: 1px;
      height: 26px;
      transform: none;
    }
    .flow-link {
      display: none;
    }
    .flow-node:not(:first-child):before {
      content: '';
      position: absolute;
      left: 23px;
      bottom: calc(100% + 3px);
      height: 22px;
      border-left: 1px solid #667b89;
    }
    h3 {
      margin-top: 4px;
    }
    p {
      margin-top: 6px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .active .active-orbit,
    .active .flow-symbol:after,
    .link-trace.flowing {
      animation: none;
    }
  }
`;
