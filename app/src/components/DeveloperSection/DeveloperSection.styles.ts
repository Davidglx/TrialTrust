import styled from 'styled-components';

export const DeveloperContent = styled.section`
  && {
    display: grid;
    grid-template-columns: minmax(0, 0.72fr) minmax(0, 1.28fr);
    align-items: center;
    gap: clamp(24px, 5.6vw, 86px);
    padding-block: clamp(46px, 8vw, 114px);
    margin-block-end: clamp(28px, 4vw, 48px);
    border-block: 1px solid var(--line);
  }

  .developer-intro h2 {
    max-width: 8.5ch;
    font: 650 clamp(47px, 6.3vw, 91px) / 0.96 var(--display);
    letter-spacing: -0.06em;
    text-wrap: balance;
  }

  .developer-intro p {
    max-width: 34ch;
    margin-top: 18px;
    color: #555b63;
    font-size: clamp(15px, 1.65vw, 19px);
    line-height: 1.55;
  }

  a,
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  a:hover {
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  .developer-intro a {
    margin-top: 12px;
    min-height: 44px;
    font-size: 14px;
    font-weight: 600;
  }

  .sdk-console {
    min-width: 0;
    padding: clamp(11px, 1.8vw, 22px);
    border-radius: clamp(15px, 2vw, 25px);
    background: #171c23;
    color: #e9eef2;
    box-shadow: 0 18px 38px #171c231d;
    transform-origin: center bottom;
  }

  button {
    min-height: 44px;
    padding: 0 9px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    font-size: 12px;
    white-space: nowrap;
  }

  button:hover {
    background: #ffffff13;
  }

  :is(a, button, pre):focus-visible {
    outline-offset: 2px;
  }

  .sdk-tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 3px;
    width: min(100%, 320px);
    padding: 3px;
    border-radius: 11px;
    background: #252c36;
  }

  .sdk-tabs button {
    position: relative;
    min-width: 0;
    padding: 0 4px;
    color: #e4e9ee;
    font-weight: 600;
  }

  .sdk-tabs button[aria-selected='true'] {
    color: #171c23;
  }

  .sdk-tabs button span:last-child {
    position: relative;
  }

  .sdk-tab-highlight {
    position: absolute;
    inset: 0;
    border-radius: 8px;
    background: var(--accent);
  }

  .console-toolbar,
  .console-footer {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 2px 8px;
  }

  .console-toolbar {
    min-height: 55px;
    margin-top: 6px;
  }

  .console-toolbar button[aria-pressed='true'] {
    color: var(--accent);
  }

  .console-filename {
    margin-right: auto;
    color: #ffdf74;
    font: 12px / 1.3 var(--mono);
  }

  .console-editor,
  .console-setup {
    min-width: 0;
    border-radius: 12px;
    background: #212934;
  }

  pre {
    margin: 0;
    padding: clamp(12px, 2.2vw, 24px);
    overflow: auto;
    color: #e9eef2;
    font: clamp(11px, 1.16vw, 14px) / 1.6 var(--mono);
    tab-size: 4;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  pre code,
  .console-setup code {
    font: inherit;
  }

  .code-line {
    display: block;
    min-height: 1lh;
  }

  .console-editor[data-expanded='true'] pre {
    max-height: 24rem;
  }

  .console-setup {
    padding: clamp(12px, 2.2vw, 24px);
    font-size: 14px;
    line-height: 1.55;
  }

  .console-setup code {
    color: #ffe293;
    font-family: var(--mono);
    font-size: 0.86em;
    overflow-wrap: anywhere;
  }

  .console-command {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 2px 8px;
    margin-top: 10px;
  }

  .console-command > span:first-child {
    grid-column: 1 / -1;
    color: #c7d0d9;
    font-size: 12px;
  }

  .console-footer {
    justify-content: flex-end;
    margin-top: 7px;
    font-size: 13px;
  }

  .console-footer a {
    min-height: 44px;
    padding-inline: 5px;
  }

  .console-footer button {
    margin-right: auto;
    padding-left: 0;
  }

  .console-footer button[aria-expanded='true'] svg {
    rotate: 180deg;
  }

  .copy-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 850px) {
    && {
      grid-template-columns: minmax(0, 1fr);
    }

    .developer-intro h2 {
      max-width: 12ch;
    }
  }

  @media (max-width: 390px) {
    .console-toolbar {
      gap: 2px 4px;
    }

    .console-toolbar button {
      padding-inline: 5px;
    }
  }
`;
