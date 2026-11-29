import styled from 'styled-components';

export const FindingsRoot = styled.aside`
  &.finding-panel {
    background: #282e35;
    padding: 23px 28px;
  }
  & .sample-outcome {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #ffe77b;
    margin-top: 17px;
  }
  & .sample-outcome h4 {
    font-size: 14px;
    font-weight: 450;
    letter-spacing: -0.015em;
  }
  & .sample-outcome.is-complete {
    color: #c2d6ca;
  }
  & .finding-detail {
    color: #a8aaad;
    font-size: 12px;
    line-height: 1.75;
    margin-top: 9px;
  }
  & .download-example {
    display: flex;
    align-items: center;
    gap: 8px;
    border: 0;
    border-bottom: 1px solid #6d6f72;
    padding: 0 0 5px;
    margin-top: 20px;
    background: transparent;
    font-size: 10px;
    color: #cfd1d4;
  }
  & .download-example:hover {
    color: #fff;
  }
  @media (max-width: 900px) {
    & .finding-detail {
      max-width: 500px;
    }
  }
  @media (max-width: 600px) {
    &.finding-panel {
      padding: 23px 16px;
    }
  }
  @media (max-width: 600px) {
    & .finding-detail {
      font-size: 12px;
    }
  }
  @media (max-width: 600px) {
    & .sample-outcome h4 {
      font-size: 13px;
    }
  }
  .workspace-main &.finding-panel {
    padding: 1.25rem;
    background: #11171e;
    min-width: 0;
  }
  & .finding-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }
  & .finding-heading h4 {
    font-size: 0.875rem;
    font-weight: 500;
  }
  & .finding-heading > span {
    font-size: 0.75rem;
    color: #7f8e9c;
  }
  & .clinical-finding {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0.875rem 0;
    border-bottom: 1px solid #2a323c;
    overflow: hidden;
    transition: background 0.25s;
  }
  & .finding-symbol {
    width: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #657787;
  }
  & .is-supported .finding-symbol {
    color: #9ac4aa;
  }
  & .needs-evidence .finding-symbol {
    color: #c6b19e;
  }
  & .clinical-finding > div {
    flex: 1;
    min-width: 0;
  }
  & .clinical-finding > div > span {
    display: block;
    font-size: 0.75rem;
    color: #8b9baa;
    line-height: 1.5;
  }
  & .clinical-finding strong {
    display: block;
    font-size: 0.875rem;
    line-height: 1.5;
    font-weight: 500;
    margin: 0.125rem 0;
    color: #dbe4ec;
  }
  & .clinical-finding small {
    font-size: 0.6875rem;
    line-height: 1.5;
    color: #7f92a4;
  }
  & .finding-verdict {
    font-size: 0.6875rem;
    color: #99b9a5;
    flex-shrink: 0;
  }
  & .needs-evidence .finding-verdict {
    color: #c6b19e;
  }
  & .clinical-finding.is-checking {
    background: #ffffff04;
  }
  & .clinical-finding.is-checking .finding-symbol {
    color: #b7c9d4;
  }
  & .evidence-check-progress {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 1px;
    background: #839b91;
    transform-origin: left;
    transition: transform 50ms linear;
  }
  & .lab-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    width: 100%;
    min-height: 36px;
    margin-top: 1rem;
    padding: 0.5rem;
    border: 1px solid #3e4c5a;
    border-radius: 5px;
    background: transparent;
    color: #c2ceda;
    font-size: 0.8125rem;
    transition: background 0.18s;
  }
  & .lab-toggle:hover:not(:disabled) {
    background: #202a34;
  }
  & .lab-toggle:disabled {
    opacity: 0.45;
    cursor: default;
  }
  & .lab-help {
    font-size: 0.6875rem;
    line-height: 1.6;
    color: #7e8f9f;
    margin-top: 0.625rem;
  }
  & .result-card {
    margin-top: 1.5rem;
    padding-top: 1.125rem;
    border-top: 1px solid #303946;
  }
  & .result-label {
    font-size: 0.75rem;
    color: #7f91a3;
  }
  .workspace-main & .sample-outcome {
    display: flex;
    align-items: start;
    gap: 0.5rem;
    margin-top: 0.625rem;
    color: #c1cbd4;
  }
  .workspace-main & .sample-outcome > svg {
    flex-shrink: 0;
    margin-top: 3px;
  }
  .workspace-main & .sample-outcome h4 {
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.5;
    letter-spacing: -0.025em;
  }
  .workspace-main & .sample-outcome.is-complete {
    color: #aacdb7;
  }
  .workspace-main & .finding-detail {
    font-size: 0.8125rem;
    line-height: 1.7;
    color: #92a3b4;
    margin-top: 0.5rem;
    min-height: 0;
  }
  .workspace-main & .download-example {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: 1rem;
    font-size: 0.8125rem;
    color: #c8d7e3;
    background: none;
    border: 0;
    padding: 0;
    line-height: 1.5;
  }
  .workspace-main & .download-example:hover {
    color: #fff;
  }
  & .report-pending {
    font-size: 0.6875rem;
    color: #677e91;
    margin-top: 1rem;
    line-height: 1.5;
  }
  @media (max-width: 1200px) {
    & .clinical-findings {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
    }
  }
  @media (max-width: 1200px) {
    & .clinical-finding {
      align-items: start;
      flex-wrap: wrap;
      border: 0;
    }
  }
  @media (max-width: 1200px) {
    & .finding-verdict {
      display: none;
    }
  }
  @media (max-width: 1200px) {
    & .result-card {
      margin-top: 1rem;
    }
  }
  @media (max-width: 600px) {
    .workspace-main &.finding-panel {
      padding: 1.25rem 1rem;
    }
  }
  @media (max-width: 600px) {
    & .clinical-findings {
      display: block;
    }
  }
  @media (max-width: 600px) {
    & .clinical-finding {
      align-items: center;
      flex-wrap: nowrap;
      border-bottom: 1px solid #2a323c;
    }
  }
  @media (max-width: 600px) {
    & .finding-verdict {
      display: block;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .evidence-check-progress {
      transition: none;
    }
  }
`;
