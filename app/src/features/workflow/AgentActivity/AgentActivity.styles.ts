import styled from 'styled-components';

export const ActivityRoot = styled.section`
  &.agent-activity {
    min-width: 0;
    border-right: 1px solid #292f37;
    background: #0f1318;
  }
  & .activity-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 1.25rem 1.5rem;
    border-bottom: 1px solid #292f37;
  }
  & .activity-heading h4 {
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.5;
  }
  & .activity-heading > div > span {
    display: block;
    font-size: 0.75rem;
    color: #7f8d9a;
    margin-top: 0.25rem;
  }
  & .activity-state {
    font-size: 0.75rem;
    white-space: nowrap;
    color: #97a5b1;
  }
  & .activity-state.is-done {
    color: #98c4a9;
  }
  & .job-execution {
    padding: 1.25rem 1.5rem;
    min-height: 390px;
  }
  & .job-description {
    font-size: 0.875rem;
    color: #9ba8b6;
    line-height: 1.7;
    margin-bottom: 1.25rem;
  }
  & .execution-steps {
    border: 1px solid #2a323c;
    border-radius: 5px;
    overflow: hidden;
  }
  & .execution-step + .execution-step {
    border-top: 1px solid #2a323c;
  }
  & .execution-step-toggle {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    min-height: 48px;
    padding: 0.875rem 0.75rem;
    background: #141a21;
    color: #9aa7b6;
    border: 0;
    text-align: left;
    font-size: 0.8125rem;
    line-height: 1.5;
  }
  & .execution-step-toggle:hover {
    background: #1b232c;
    color: #edf3f7;
  }
  & .execution-step-toggle > svg:first-child {
    color: #6c7b8a;
    transition: transform 0.2s;
    flex-shrink: 0;
  }
  & .execution-step-toggle > svg.is-open {
    transform: rotate(90deg);
  }
  & .execution-step-state {
    display: flex;
    align-items: center;
    width: 16px;
    flex-shrink: 0;
  }
  & .execution-step-state > span {
    display: flex;
  }
  & .execution-step.is-active .execution-step-toggle {
    color: #eef2f6;
    background: #1a222b;
  }
  & .execution-step.is-done .execution-step-state {
    color: #9dc8ad;
  }
  & .execution-step.is-done .execution-step-toggle {
    color: #ccd6df;
  }
  & .execution-log {
    overflow: hidden;
    background: #0a0e13;
  }
  & .execution-log-lines {
    border-top: 1px solid #252d36;
    padding: 0.75rem 1rem 0.875rem;
  }
  & .execution-log-lines p {
    display: block;
    font-family: var(--mono);
    font-size: 0.8125rem;
    line-height: 1.9;
    overflow-wrap: anywhere;
    color: #acb9c8;
  }
  & .log-prefix {
    color: #536171;
    display: inline-block;
    width: 1rem;
  }
  & .execution-log-lines .queued-log {
    color: #6e7b89;
    font-family: inherit;
    font-size: 0.8125rem;
  }
  & .log-caret {
    display: inline-block;
    width: 5px;
    height: 11px;
    vertical-align: -1px;
    margin-left: 5px;
    background: #a7b8c7;
    animation: log-blink 1s step-end infinite;
  }
  & .job-handoff {
    margin-top: 1.25rem;
    min-height: 44px;
    color: #8eaa9a;
    font-size: 0.8125rem;
    line-height: 1.7;
  }
  & .job-handoff > span {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }
  & .job-handoff svg {
    flex-shrink: 0;
  }
  @media (max-width: 1200px) {
    &.agent-activity {
      border-right: 0;
      border-bottom: 1px solid #292f37;
    }
  }
  @media (max-width: 1200px) {
    & .job-execution {
      min-height: 320px;
    }
  }
  @media (max-width: 900px) {
    & .job-execution {
      min-height: 320px;
    }
  }
  @media (max-width: 600px) {
    & .activity-heading {
      padding: 1rem;
    }
  }
  @media (max-width: 600px) {
    & .activity-heading h4 {
      font-size: 0.875rem;
    }
  }
  @media (max-width: 600px) {
    & .job-execution {
      padding: 1rem;
      min-height: 350px;
    }
  }
  @media (max-width: 600px) {
    & .job-description {
      font-size: 0.8125rem;
    }
  }
  @media (max-width: 600px) {
    & .execution-step-toggle {
      font-size: 0.8125rem;
      gap: 0.5rem;
      padding: 0.75rem 0.5rem;
    }
  }
  @media (max-width: 600px) {
    & .execution-log-lines {
      padding: 0.75rem;
    }
  }
  @media (max-width: 600px) {
    & .execution-log-lines p {
      font-size: 0.6875rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .log-caret {
      animation: none;
    }
  }
  & .follow-active-job {
    padding: 0.375rem 0.5rem;
    border: 1px solid #394653;
    border-radius: 4px;
    background: transparent;
    color: #c0d0df;
    font-size: 0.75rem;
    margin-left: auto;
  }
  & .follow-active-job:hover {
    background: #202b36;
  }
`;
