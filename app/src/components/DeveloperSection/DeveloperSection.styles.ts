import styled from 'styled-components';

export const DeveloperContent = styled.section`
  && {
    padding-block: clamp(62px, 8vw, 106px) clamp(65px, 8vw, 105px);
    border-top: 1px solid var(--line);
  }

  h2,
  h3 {
    font-family: var(--display);
    font-weight: 640;
    letter-spacing: -0.045em;
    line-height: 1.04;
  }

  h2 {
    font-size: clamp(44px, 7.4vw, 88px);
  }

  h3 {
    font-size: clamp(25px, 3.1vw, 38px);
  }

  p {
    line-height: 1.65;
    color: #565b62;
  }

  p code {
    overflow-wrap: anywhere;
    font-family: var(--mono);
    font-size: 0.92em;
    color: var(--ink);
  }

  a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    width: fit-content;
    font-weight: 600;
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .developer-intro > p {
    max-width: 610px;
    margin-top: 22px;
    font-size: clamp(17px, 2.3vw, 22px);
  }

  .quickstart {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2.35fr);
    align-items: start;
    gap: clamp(24px, 6vw, 90px);
    padding-block: 40px 48px;
    margin-top: clamp(36px, 6vw, 72px);
    border-top: 1px solid var(--line);
  }

  .quickstart-intro > p,
  .hosted-api p {
    margin-top: 14px;
  }

  .quickstart-intro > a {
    margin-top: 18px;
  }

  .sdk-examples {
    min-width: 0;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: #fff;
  }

  .sdk-tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
    padding: 8px;
    border-bottom: 1px solid var(--line);
  }

  .sdk-tabs button {
    position: relative;
    min-height: 42px;
    padding: 6px 10px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    font-size: 14px;
    font-weight: 600;
  }

  .sdk-tabs button:hover {
    background: #f3f3ee;
  }

  .sdk-tabs button:focus-visible {
    z-index: 1;
    outline-color: var(--ink);
  }

  .sdk-tab-highlight {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--accent);
  }

  .sdk-tab-label {
    position: relative;
  }

  .sdk-panel {
    padding: clamp(13px, 2.5vw, 24px);
  }

  .sdk-meta {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-bottom: 13px;
    font-size: 13px;
    color: #565b62;
  }

  .code-block {
    min-width: 0;
    border: 1px solid #e0e1dd;
    border-radius: 8px;
    background: #f6f6f3;
  }

  .code-block + .code-block {
    margin-top: 12px;
  }

  .code-block-dark {
    color: #eeeee9;
    border-color: #34373e;
    background: #22242a;
  }

  .code-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 5px 10px 5px 15px;
    border-bottom: 1px solid #e0e1dd;
    font-family: var(--mono);
    font-size: 12px;
  }

  .code-block-dark .code-header {
    border-color: #444750;
    color: #fbde63;
  }

  .code-header button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 5px 8px;
    font-family: 'Geist', sans-serif;
    border: 0;
    border-radius: 5px;
    background: transparent;
  }

  .code-header button:hover {
    background: #80808026;
  }

  pre {
    margin: 0;
    padding: 12px 15px;
    overflow-x: auto;
    font-family: var(--mono);
    font-size: 13px;
    line-height: 1.65;
    tab-size: 4;
  }

  .code-block-dark pre {
    height: 350px;
    overflow: auto;
  }

  pre code {
    font: inherit;
  }

  .copy-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .sdk-guide {
    margin-top: 17px;
    font-size: 14px;
  }

  .hosted-api {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 20px;
    padding-top: 28px;
    border-top: 1px solid var(--line);
  }

  .hosted-api p {
    max-width: 610px;
  }

  @media (max-width: 790px) {
    .quickstart {
      grid-template-columns: minmax(0, 1fr);
    }

    pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  }
`;
