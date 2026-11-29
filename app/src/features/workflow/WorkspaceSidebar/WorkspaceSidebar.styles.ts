import styled from 'styled-components';

export const SidebarRoot = styled.aside`
  &.workspace-sidebar {
    display: flex;
    flex-direction: column;
    background: #0d1116;
    border-right: 1px solid #292f37;
    padding: 1.5rem 0.75rem;
    min-width: 0;
  }
  & .workspace-brand {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    padding: 0 0.625rem;
    font-size: 1rem;
    font-weight: 500;
    letter-spacing: -0.035em;
  }
  & .workspace-brand svg {
    width: 28px;
    height: 28px;
  }
  & .workspace-case {
    padding: 1.75rem 0.625rem;
  }
  & .workspace-case strong {
    display: block;
    font-size: 0.875rem;
    font-weight: 500;
  }
  & .workspace-case span {
    display: block;
    margin-top: 0.375rem;
    color: #89939f;
    font-size: 0.75rem;
    line-height: 1.5;
  }
  & .workspace-stage-list > p {
    padding: 0 0.625rem 0.75rem;
    color: #8c96a2;
    font-size: 0.75rem;
  }
  & .job-nav-item {
    position: relative;
  }
  & .workspace-stage-list button {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
    gap: 0.625rem;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: #a2abb6;
    padding: 0.75rem 0.625rem;
    width: 100%;
    text-align: left;
    font-size: 0.875rem;
    line-height: 1.4;
    min-height: 44px;
    transition: color 0.18s;
  }
  & .workspace-stage-list button > span:not(.sidebar-selection) {
    position: relative;
    z-index: 1;
  }
  & .workspace-stage-list button:hover {
    color: #fff;
  }
  & .workspace-stage-list button[aria-pressed='true'] {
    color: #f0f3f6;
  }
  & .sidebar-selection {
    position: absolute;
    inset: 0;
    background: #1c222a;
    border-radius: 5px;
    z-index: 0;
  }
  & .job-nav-status {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #75808b;
    width: 16px;
  }
  & .is-done .job-nav-status {
    color: #9ec7ae;
  }
  & .is-running .job-nav-status {
    color: #e0e8ed;
  }
  & .job-rail {
    position: absolute;
    left: 17px;
    top: 30px;
    bottom: -15px;
    width: 1px;
    background: #2d353e;
    overflow: hidden;
  }
  & .job-nav-item:last-child .job-rail {
    display: none;
  }
  & .job-rail > span {
    position: absolute;
    inset: 0;
    background: #7da58e;
    transform-origin: top;
    transition: transform 50ms linear;
  }
  @media (max-width: 900px) {
    &.workspace-sidebar {
      padding: 1rem;
      border-right: 0;
      border-bottom: 1px solid #292f37;
    }
  }
  @media (max-width: 900px) {
    & .workspace-brand {
      padding: 0;
      font-size: 0.9375rem;
    }
  }
  @media (max-width: 900px) {
    & .workspace-brand svg {
      width: 26px;
      height: 26px;
    }
  }
  @media (max-width: 900px) {
    & .workspace-case {
      display: none;
    }
  }
  @media (max-width: 900px) {
    & .workspace-stage-list {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 0.25rem;
      margin-top: 1rem;
    }
  }
  @media (max-width: 900px) {
    & .workspace-stage-list > p,
    & .job-rail {
      display: none;
    }
  }
  @media (max-width: 900px) {
    & .workspace-stage-list button {
      font-size: 0.75rem;
      padding: 0.625rem 0.5rem;
      gap: 0.5rem;
      align-items: start;
    }
  }
  @media (max-width: 900px) {
    & .job-nav-status {
      margin-top: 1px;
    }
  }
  @media (max-width: 600px) {
    & .workspace-stage-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.25rem;
    }
  }
  @media (max-width: 600px) {
    & .workspace-stage-list button {
      min-height: 40px;
      font-size: 0.75rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .job-rail > span {
      transition: none;
    }
  }
  & .workspace-stage-list button {
    height: 56px;
    min-height: 56px;
    padding-block: 8px;
  }
  & .job-nav-status {
    height: 20px;
  }
  & .job-rail {
    left: 17.5px;
    top: 39px;
    bottom: auto;
    height: 34px;
    z-index: 2;
    pointer-events: none;
  }
  & .job-rail > span {
    background: #719681;
  }
  @media (max-width: 900px) {
    & .workspace-stage-list button {
      height: 48px;
      min-height: 48px;
    }
  }
  @media (max-width: 900px) {
    & .job-rail {
      display: none;
    }
  }
`;
