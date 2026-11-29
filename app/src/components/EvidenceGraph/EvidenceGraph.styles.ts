import styled from 'styled-components';

export const GraphRoot = styled.div`
  &.evidence-map {
    padding: 1.75rem;
    border: 0;
    border-radius: 12px;
    background: #181c21;
    box-shadow: none;
  }
  & .evidence-map-heading {
    display: flex;
    justify-content: space-between;
    align-items: start;
    gap: 1rem;
    margin-bottom: 1.75rem;
  }
  & .evidence-map-heading h3 {
    color: #f1f3f5;
    font-size: 1rem;
    font-weight: 500;
    letter-spacing: -0.02em;
  }
  & .evidence-map-heading p {
    font-size: 0.8125rem;
    color: #9da8b3;
    margin-top: 0.375rem;
    line-height: 1.6;
  }
  & .evidence-map-scroll {
    overflow-x: auto;
    padding: 2px 1px 4px;
    scrollbar-color: #57616b transparent;
  }
  & .evidence-map-canvas {
    min-width: 680px;
  }
  & .evidence-map-labels,
  & .evidence-map-flow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 56px minmax(0, 1fr) 80px minmax(0, 0.95fr);
  }
  & .evidence-map-labels {
    margin-bottom: 0.75rem;
  }
  & .evidence-map-labels span {
    font-size: 0.75rem;
    color: #98a4b0;
  }
  & .evidence-map-labels span:nth-child(2) {
    grid-column: 3;
  }
  & .evidence-map-labels span:nth-child(3) {
    grid-column: 5;
  }
  & .evidence-map-stack {
    display: grid;
    gap: 12px;
  }
  & .evidence-map-node {
    height: 60px;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0 1rem;
    border: 0;
    border-radius: 6px;
    background: #252c33;
    color: #acb9c5;
    transition:
      background 0.25s,
      box-shadow 0.25s;
  }
  & .evidence-map-node:hover {
    background: #2d353e;
    box-shadow: none;
  }
  & .evidence-map-node span:not(.evidence-map-status) {
    display: block;
    color: #a0acb8;
    font-size: 0.6875rem;
    margin-bottom: 0.25rem;
  }
  & .evidence-map-node strong {
    display: block;
    font-size: 0.875rem;
    font-weight: 400;
    color: #edf1f4;
    line-height: 1.4;
  }
  & .evidence-map-node.is-missing {
    background: #252c33;
  }
  & .evidence-map-node.is-missing strong {
    color: #c4cbd1;
  }
  & .evidence-map-check {
    background: #2b333c;
  }
  & .evidence-map-check.is-missing {
    background: #2b333c;
  }
  & .evidence-map-status {
    display: flex;
    align-items: center;
    color: #9cbbac;
    flex-shrink: 0;
  }
  & .evidence-map-node.is-missing .evidence-map-status {
    color: #b8a28a;
  }
  & .evidence-map-links {
    display: block;
    width: 100%;
    height: 204px;
    overflow: visible;
  }
  & .evidence-map-links path {
    fill: none;
    stroke-width: 1.25;
    vector-effect: non-scaling-stroke;
  }
  & .evidence-map-links .map-track {
    stroke: #434f5b;
  }
  & .evidence-map-links .map-trace {
    stroke: #859da7;
  }
  & .evidence-map-links .is-missing .map-track {
    stroke: #7d827f;
    stroke-dasharray: 3 5;
  }
  & .evidence-map-links .is-missing .map-trace {
    visibility: hidden;
  }
  & .map-packet {
    fill: #d2e1e6;
  }
  & .evidence-map-outcome {
    align-self: center;
    border: 0;
    border-radius: 8px;
    padding: 1.25rem;
    background: #343e48;
    color: #9cbbac;
    box-shadow: none;
  }
  & .evidence-map-outcome.is-missing {
    background: #343e48;
    color: #b8a28a;
  }
  & .evidence-map-outcome strong {
    display: block;
    margin-top: 0.75rem;
    font-size: 0.9375rem;
    line-height: 1.4;
    font-weight: 500;
    color: #f0f3f5;
  }
  & .evidence-map-outcome.is-missing strong {
    color: #f0f3f5;
  }
  & .evidence-map-outcome p {
    font-size: 0.8125rem;
    line-height: 1.7;
    color: #b2bec9;
    margin-top: 0.5rem;
  }
  & .evidence-map-outcome.is-missing p {
    color: #b2bec9;
  }
  & .evidence-map-scroll-hint {
    display: none;
  }
  @media (max-width: 820px) {
    & .evidence-map-scroll-hint {
      display: block;
      font-size: 0.6875rem;
      color: #9ba8b4;
      margin-top: 0.75rem;
    }
  }
  @media (max-width: 820px) {
    & .evidence-map-node {
      padding-inline: 0.75rem;
      gap: 0.5rem;
    }
  }
  @media (max-width: 820px) {
    & .evidence-map-outcome {
      padding: 1rem;
    }
  }
  @media (max-width: 820px) {
    & .evidence-map-heading p {
      max-width: 230px;
    }
  }
  @media (max-width: 600px) {
    &.evidence-map {
      padding: 1.25rem;
      margin-inline: -4px;
    }
  }
  @media (max-width: 600px) {
    & .evidence-map-heading {
      margin-bottom: 1.25rem;
      gap: 0.75rem;
    }
  }
  @media (max-width: 600px) {
    & .evidence-map-heading h3 {
      font-size: 0.9375rem;
    }
  }
  @media (max-width: 600px) {
    & .evidence-map-heading p {
      font-size: 0.75rem;
      max-width: 195px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .evidence-map-node {
      transition: none;
    }
  }

  & .evidence-map-controls {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    flex-shrink: 0;
  }
  & .evidence-map-pause {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 5px;
    background: #ffffff09;
    color: #bac4cd;
    transition: background 0.2s;
  }
  & .evidence-map-pause:hover {
    background: #ffffff12;
    color: #edf1f4;
  }
`;
