import styled from 'styled-components';

export const WorkflowRoot = styled.section`
  &.workflow-section.container {
    width: 100%;
    max-width: none;
    background: #191c20;
    color: #eef0f3;
    padding: 48px max(56px, calc((100% - 1280px) / 2)) 44px;
  }
  & .section-heading {
    display: flex;
    justify-content: space-between;
    align-items: end;
    gap: 50px;
    margin: 65px 0 39px;
  }
  & .section-heading h2 {
    font-family: var(--display);
    font-size: clamp(40px, 4.5vw, 66px);
    font-weight: 500;
    letter-spacing: -0.055em;
    line-height: 1.04;
    margin-top: 15px;
  }
  & .section-heading h2 span {
    color: #96989b;
  }
  & .section-heading > p {
    font-size: 13px;
    line-height: 1.8;
    color: #9fa1a4;
    max-width: 270px;
    padding-bottom: 3px;
  }
  & .workflow-window {
    border: 1px solid #4a4c4f;
    background: #23272d;
    overflow: hidden;
    border-radius: 0;
  }
  & .window-bar {
    display: flex;
    justify-content: space-between;
    gap: 15px;
    align-items: center;
    padding: 15px 23px;
    border-bottom: 1px solid #45474a;
    background: #2a2f36;
  }
  & .window-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 11px;
    color: #d5d7da;
  }
  & .run-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding: 28px 28px 18px;
  }
  & .run-header > div {
    min-width: 0;
  }
  & .run-header h3 {
    font-size: 18px;
    font-weight: 450;
    letter-spacing: -0.025em;
    margin-top: 10px;
  }
  & .replay-button {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #f0f1f2;
    border: 1px solid #f0f1f2;
    border-radius: 2px;
    color: #2d2f32;
    padding: 10px 15px;
    font-size: 11px;
    flex-shrink: 0;
    transition:
      background 0.2s,
      color 0.2s;
  }
  & .replay-button:hover {
    background: var(--accent);
    border-color: var(--accent);
    color: white;
  }
  & .run-bottom {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
  }
  & .log-line {
    color: #696b6e;
  }
  @media (max-width: 1150px) {
    &.workflow-section.container {
      padding-inline: 40px;
    }
  }
  @media (max-width: 900px) {
    &.workflow-section.container {
      padding: 35px 32px 35px;
    }
  }
  @media (max-width: 900px) {
    & .section-heading {
      margin-top: 45px;
      gap: 35px;
      align-items: start;
    }
  }
  @media (max-width: 900px) {
    & .section-heading h2 {
      font-size: 43px;
    }
  }
  @media (max-width: 900px) {
    & .section-heading > p {
      max-width: 190px;
      font-size: 11px;
      margin-top: 18px;
    }
  }
  @media (max-width: 900px) {
    & .run-bottom {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 600px) {
    &.workflow-section.container {
      padding: 28px 20px;
    }
  }
  @media (max-width: 600px) {
    & .section-heading {
      flex-direction: column;
      gap: 18px;
      margin: 38px 0 28px;
    }
  }
  @media (max-width: 600px) {
    & .section-heading h2 {
      font-size: 42px;
      margin-top: 11px;
    }
  }
  @media (max-width: 600px) {
    & .section-heading > p {
      margin: 0;
      max-width: 270px;
      font-size: 12px;
    }
  }
  @media (max-width: 600px) {
    & .window-bar {
      padding: 13px 15px;
    }
  }
  @media (max-width: 600px) {
    & .window-title {
      gap: 6px;
      font-size: 10px;
    }
  }
  @media (max-width: 600px) {
    & .run-header {
      padding: 22px 16px 17px;
      align-items: start;
      gap: 12px;
    }
  }
  @media (max-width: 600px) {
    & .run-header h3 {
      font-size: 14px;
      line-height: 1.4;
    }
  }
  @media (max-width: 600px) {
    & .replay-button {
      font-size: 10px;
      padding: 9px;
      gap: 5px;
    }
  }
  &.workflow-section.container {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    background: #fafaf9;
    color: #202226;
    padding-top: 4rem;
    padding-bottom: 5rem;
  }
  &.workflow-section .section-index {
    color: #6c706e;
  }
  &.workflow-section .section-heading {
    margin: 2rem 0 3rem;
    align-items: end;
  }
  &.workflow-section .section-heading h2 {
    font-size: clamp(2.5rem, 4.2vw, 4rem);
    line-height: 1.08;
    letter-spacing: -0.055em;
    font-weight: 500;
  }
  &.workflow-section .section-heading h2 span {
    color: #858984;
  }
  &.workflow-section .section-heading > p {
    color: #676d68;
    font-size: 1rem;
    line-height: 1.7;
    max-width: 330px;
  }
  & .workflow-window {
    display: grid;
    grid-template-columns: 200px minmax(0, 1fr);
    overflow: hidden;
    border: 1px solid #30363d;
    border-radius: 9px;
    background: #0f1318;
    color: #e6e9ed;
    box-shadow: 0 12px 36px #18212812;
  }
  & .workspace-main {
    min-width: 0;
  }
  .workspace-main & .window-bar {
    padding: 0.875rem 1.5rem;
    background: #11161c;
    border-bottom: 1px solid #292f37;
    gap: 1rem;
  }
  .workspace-main & .window-title {
    color: #c5cdd7;
    font-size: 0.8125rem;
  }
  & .window-title > span {
    color: #687481;
    padding-inline: 0.375rem;
  }
  .workspace-main & .run-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.5rem;
  }
  .workspace-main & .run-header h3 {
    font-size: 1.375rem;
    line-height: 1.4;
    letter-spacing: -0.035em;
    font-weight: 500;
    margin: 0;
  }
  & .run-patient {
    font-size: 0.8125rem;
    color: #8e9baa;
    margin-top: 0.5rem;
    line-height: 1.6;
  }
  & .run-controls {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-shrink: 0;
  }
  .workspace-main & .replay-button {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    justify-content: center;
    min-height: 36px;
    padding: 0.5rem 0.75rem;
    border: 1px solid #4b5561;
    border-radius: 5px;
    background: #202730;
    color: #e6edf3;
    font-size: 0.8125rem;
    transition:
      background 0.18s,
      border-color 0.18s;
  }
  .workspace-main & .replay-button:hover {
    background: #2a333e;
    border-color: #6a7684;
    color: #fff;
  }
  & .reset-run {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 1px solid #343f4b;
    border-radius: 5px;
    background: transparent;
    color: #a8b4c1;
  }
  & .reset-run:hover {
    background: #252c35;
  }
  & .run-context {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    border-top: 1px solid #292f37;
    border-bottom: 1px solid #292f37;
    padding: 0.75rem 1.5rem;
    color: #8e9ca9;
    font-size: 0.75rem;
    line-height: 1.5;
  }
  & .run-context > span:first-child {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: #bac9c1;
  }
  .workspace-main & .run-bottom {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(280px, 0.85fr);
    align-items: stretch;
  }
  @keyframes log-blink {
    50% {
      opacity: 0;
    }
  }
  @media (max-width: 1200px) {
    & .workflow-window {
      grid-template-columns: 180px minmax(0, 1fr);
    }
  }
  @media (max-width: 1200px) {
    .workspace-main & .run-bottom {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 900px) {
    & .workflow-window {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 600px) {
    &.workflow-section.container {
      padding-top: 2.5rem;
      padding-bottom: 3rem;
    }
  }
  @media (max-width: 600px) {
    &.workflow-section .section-heading {
      margin: 1.5rem 0 2rem;
    }
  }
  @media (max-width: 600px) {
    &.workflow-section .section-heading h2 {
      font-size: 2.5rem;
    }
  }
  @media (max-width: 600px) {
    &.workflow-section .section-heading > p {
      font-size: 0.9375rem;
    }
  }
  @media (max-width: 600px) {
    .workspace-main & .window-bar {
      padding: 0.75rem 1rem;
      flex-wrap: wrap;
      gap: 0.375rem;
    }
  }
  @media (max-width: 600px) {
    .workspace-main & .window-title {
      font-size: 0.75rem;
    }
  }
  @media (max-width: 600px) {
    .workspace-main & .run-header {
      padding: 1.25rem 1rem;
      gap: 1rem;
      align-items: start;
      flex-wrap: wrap;
    }
  }
  @media (max-width: 600px) {
    .workspace-main & .run-header h3 {
      font-size: 1.25rem;
    }
  }
  @media (max-width: 600px) {
    & .run-patient {
      font-size: 0.75rem;
    }
  }
  @media (max-width: 600px) {
    & .run-controls {
      margin-left: auto;
    }
  }
  @media (max-width: 600px) {
    .workspace-main & .replay-button {
      font-size: 0.75rem;
    }
  }
  @media (max-width: 600px) {
    & .run-context {
      padding: 0.75rem 1rem;
    }
  }
  @media (max-width: 600px) {
    & .run-context > span:last-child {
      display: none;
    }
  }
  &.workflow-section.container {
    background: linear-gradient(180deg, var(--paper), #f1f5f6 18%, #edf2f2 78%, var(--paper));
  }
`;
