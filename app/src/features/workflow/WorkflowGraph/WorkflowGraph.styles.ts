import styled from 'styled-components';

export const PipelineRoot = styled.section`
  &.pipeline-panel {
    padding: 1rem 1.5rem 1.125rem;
    background: #0d1117;
    border-bottom: 1px solid #292f37;
  }
  & .pipeline-label {
    font-size: 0.75rem;
    color: #8393a3;
    margin-bottom: 0.875rem;
  }
  & .pipeline-scroll {
    overflow-x: auto;
    scrollbar-width: thin;
    scrollbar-color: #46525f #0d1117;
  }
  & .pipeline-graph {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 24px;
    padding: 1px;
  }
  & .pipeline-stage {
    position: relative;
    min-width: 0;
  }
  & .pipeline-node {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    position: relative;
    min-height: 58px;
    width: 100%;
    padding: 0.75rem;
    border: 1px solid #36414e;
    border-radius: 5px;
    background: #151b23;
    text-align: left;
    color: #a8b5c4;
    transition:
      background 0.2s,
      border-color 0.2s;
  }
  & .pipeline-node:hover {
    background: #202a35;
    border-color: #697f8f;
  }
  & .pipeline-node.is-selected {
    background: #1b242e;
    border-color: #7a929e;
  }
  & .pipeline-node > span:first-of-type {
    flex: 1;
    font-size: 0.8125rem;
    line-height: 1.45;
  }
  & .pipeline-job-icon {
    color: #8396a7;
    flex-shrink: 0;
  }
  & .pipeline-status,
  & .pipeline-status > span {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    color: #718395;
  }
  & .pipeline-stage.is-done .pipeline-status {
    color: #9ec7ae;
  }
  & .pipeline-stage.is-active .pipeline-status {
    color: #d6e4ec;
  }
  & .pipeline-stage.is-active .pipeline-node {
    border-color: #91a9b6;
  }
  & .pipeline-actor {
    display: block;
    font-size: 0.6875rem;
    color: #788b9e;
    margin-top: 0.5rem;
  }
  & .pipeline-edge {
    position: absolute;
    left: 100%;
    top: 21px;
    width: 24px;
    height: 16px;
    overflow: visible;
    pointer-events: none;
  }
  & .pipeline-track {
    stroke: #3b4856;
    stroke-width: 1;
  }
  & .pipeline-trace {
    stroke: #96b9a4;
    stroke-width: 1;
    transition: stroke-dashoffset 50ms linear;
  }
  & .pipeline-signal {
    fill: #d5e9df;
    transition: cx 50ms linear;
  }
  @media (max-width: 600px) {
    &.pipeline-panel {
      padding: 1rem;
    }
  }
  @media (max-width: 600px) {
    & .pipeline-graph {
      min-width: 700px;
      padding-bottom: 0.5rem;
    }
  }
  @media (max-width: 600px) {
    & .pipeline-node {
      min-height: 54px;
    }
  }
  @media (max-width: 600px) {
    & .pipeline-edge {
      top: 19px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .pipeline-trace,
    & .pipeline-signal {
      transition: none;
    }
  }
  & .pipeline-graph {
    min-width: 780px;
  }
  & .pipeline-node {
    height: 64px;
    min-height: 64px;
  }
  & .pipeline-node > span:first-of-type {
    min-width: 0;
  }
  & .pipeline-status > span {
    color: inherit;
  }
  & .pipeline-edge {
    top: 24px;
  }
  @media (max-width: 600px) {
    & .pipeline-graph {
      min-width: 780px;
    }
  }
  @media (max-width: 600px) {
    & .pipeline-node {
      height: 64px;
      min-height: 64px;
    }
  }
  @media (max-width: 600px) {
    & .pipeline-edge {
      top: 24px;
    }
  }
`;
