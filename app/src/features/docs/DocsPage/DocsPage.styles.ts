import styled from 'styled-components';

const headerHeight = '72px';

export const DocsRoot = styled.div`
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-size: 16px;
  line-height: 1.65;

  .docs-header {
    position: sticky;
    top: 0;
    z-index: 20;
    background: #fafaf9eb;
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }

  .docs-header-inner {
    width: min(1400px, calc(100% - 80px));
    min-height: ${headerHeight};
    margin-inline: auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }

  .docs-brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .docs-badge {
    padding: 2px 9px;
    border: 1px solid var(--line);
    border-radius: 999px;
    color: #555b63;
    font: 12px / 1.5 var(--mono);
  }

  .docs-links {
    display: flex;
    align-items: center;
    gap: 30px;
    font-size: 13px;
  }

  .docs-links a {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding-block: 10px;
    white-space: nowrap;
  }

  .docs-links a::after {
    content: '';
    position: absolute;
    bottom: 4px;
    left: 0;
    width: 100%;
    height: 1px;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.25s;
  }

  .docs-links a:hover::after {
    transform: scaleX(1);
  }

  .docs-links a svg,
  .docs-cards strong svg,
  .docs-pager small svg {
    transition: transform 0.25s ease;
  }

  .docs-links a:hover svg {
    transform: translate(2px, -2px);
  }

  .docs-badge {
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease,
      color 0.2s ease;
  }

  .docs-badge:hover {
    border-color: var(--ink);
    background: var(--accent);
    color: var(--ink);
  }

  .docs-main article a:hover {
    text-decoration-color: var(--ink);
  }

  .docs-menu-toggle {
    display: none;
    align-items: center;
    gap: 7px;
    min-height: 44px;
    padding: 0 14px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    font-size: 13px;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease,
      transform 0.2s ease;
  }

  .docs-menu-toggle:hover {
    border-color: var(--ink);
    background: #2022260d;
  }

  .docs-menu-toggle:active {
    transform: scale(0.97);
  }

  .docs-shell {
    width: min(1400px, calc(100% - 80px));
    margin-inline: auto;
    display: grid;
    grid-template-columns: 248px minmax(0, 1fr) 208px;
    gap: clamp(28px, 4vw, 64px);
  }

  .docs-sidebar,
  .docs-toc {
    position: sticky;
    top: ${headerHeight};
    align-self: start;
    max-height: calc(100vh - ${headerHeight});
    overflow: auto;
    padding-block: 32px 48px;
  }

  .docs-search {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: white;
    color: var(--muted);
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  .docs-search:hover {
    border-color: #a9adb3;
  }

  .docs-search:focus-within {
    border-color: var(--ink);
    box-shadow: 0 0 0 3px #ffda2466;
  }

  .docs-search input {
    width: 100%;
    min-height: 42px;
    border: 0;
    outline: 0;
    background: transparent;
    color: var(--ink);
    font-size: 14px;
  }

  .docs-group {
    margin-top: 26px;
  }

  .docs-group h2,
  .docs-toc h2,
  .docs-eyebrow {
    color: var(--muted);
    font: 12px / 1.4 var(--mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .docs-group h2 {
    margin-bottom: 8px;
  }

  .docs-group a {
    position: relative;
    display: block;
    padding: 7px 12px;
    border-radius: 9px;
    color: #4a4f56;
    font-size: 14.5px;
    line-height: 1.4;
    transition:
      color 0.2s ease,
      background-color 0.2s ease;
  }

  .docs-group a > span:last-child {
    position: relative;
    display: inline-block;
    transition: transform 0.25s ease;
  }

  .docs-group a:hover {
    background: #2022260a;
    color: var(--ink);
  }

  .docs-group a:hover > span:last-child {
    transform: translateX(3px);
  }

  .docs-group a[aria-current='page'] {
    background: transparent;
    color: var(--ink);
    font-weight: 600;
  }

  .docs-group a[aria-current='page'] > span:last-child {
    transform: translateX(6px);
  }

  .docs-current {
    position: absolute;
    inset: 0;
    border: 1px solid var(--line);
    border-radius: 9px;
    background: white;
    box-shadow: 0 4px 14px #2022260d;
  }

  .docs-current::before {
    content: '';
    position: absolute;
    top: 8px;
    bottom: 8px;
    left: 7px;
    width: 3px;
    border-radius: 3px;
    background: var(--accent);
  }

  .docs-group a:focus-visible,
  .docs-toc a:focus-visible {
    outline-offset: 2px;
  }

  .docs-empty {
    margin-top: 22px;
    color: var(--muted);
    font-size: 14px;
  }

  .docs-main {
    min-width: 0;
    padding-block: 48px 96px;
  }

  .docs-main article {
    max-width: 760px;
  }

  .docs-main h1 {
    margin-top: 12px;
    font: 650 clamp(36px, 4.6vw, 56px) / 1.02 var(--display);
    letter-spacing: -0.045em;
    text-wrap: balance;
  }

  .docs-lead {
    margin-top: 18px;
    color: #555b63;
    font-size: clamp(17px, 1.6vw, 19px);
    line-height: 1.55;
  }

  .docs-main h2 {
    margin-top: 52px;
    scroll-margin-top: calc(${headerHeight} + 20px);
    font: 650 clamp(23px, 2.4vw, 28px) / 1.15 var(--display);
    letter-spacing: -0.03em;
  }

  .docs-main article > p:not(.docs-eyebrow, .docs-lead),
  .docs-main ul,
  .docs-main ol {
    margin-block: 16px 0;
    color: #3a3e44;
  }

  .docs-main ul {
    padding-left: 20px;
  }

  .docs-main li {
    margin-block: 6px;
  }

  .docs-main article a:not(.docs-pager a, .docs-cards a) {
    font-weight: 500;
    text-decoration: underline;
    text-decoration-color: var(--accent);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
  }

  .docs-main :not(pre) > code {
    padding: 1px 5px;
    border: 1px solid #e3e4e2;
    border-radius: 5px;
    background: #f0f0ee;
    font: 0.86em / 1.5 var(--mono);
    overflow-wrap: anywhere;
  }

  .docs-steps {
    padding: 0;
    list-style: none;
    counter-reset: docs-step;
  }

  .docs-steps li {
    position: relative;
    margin-block: 16px;
    padding-left: 44px;
    counter-increment: docs-step;
  }

  .docs-steps li::before {
    content: counter(docs-step);
    position: absolute;
    top: -1px;
    left: 0;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--accent);
    font: 12px / 1 var(--mono);
  }

  .docs-code {
    margin-top: 18px;
    padding: 8px;
    border-radius: 16px;
    background: #171c23;
    color: #e9eef2;
    box-shadow: 0 14px 30px #171c2314;
  }

  .docs-code-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 40px;
    padding: 0 4px 6px;
  }

  .docs-code-label {
    padding-left: 6px;
    color: #ffdf74;
    font: 12px / 1.3 var(--mono);
  }

  .docs-tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 3px;
    padding: 3px;
    border-radius: 10px;
    background: #252c36;
  }

  .docs-code button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 11px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #e4e9ee;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }

  .docs-code button:hover {
    background: #ffffff13;
  }

  .docs-code button:focus-visible,
  .docs-code pre:focus-visible {
    outline-offset: 2px;
  }

  .docs-tabs button {
    position: relative;
    transition: color 0.2s ease;
  }

  .docs-tabs button span:last-child {
    position: relative;
  }

  .docs-tabs button[aria-selected='true'] {
    color: #171c23;
  }

  .docs-tabs button[aria-selected='true']:hover {
    background: transparent;
  }

  .docs-tab-highlight {
    position: absolute;
    inset: 0;
    border-radius: 7px;
    background: var(--accent);
  }

  .docs-copy button {
    transition:
      background-color 0.2s ease,
      transform 0.15s ease;
  }

  .docs-copy button:active {
    transform: scale(0.95);
  }

  .docs-copy-status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .docs-code pre {
    margin: 0;
    padding: 16px 18px;
    overflow: auto;
    border-radius: 10px;
    background: #212934;
    font: 13.5px / 1.65 var(--mono);
    tab-size: 2;
  }

  .docs-code pre code {
    font: inherit;
  }

  .docs-note {
    margin-top: 22px;
    padding: 14px 18px;
    border: 1px solid var(--line);
    border-left: 4px solid var(--accent);
    border-radius: 12px;
    background: white;
    font-size: 15px;
  }

  .docs-note strong {
    font-weight: 600;
  }

  .docs-note p {
    margin-top: 2px;
    color: #4a4f56;
  }

  .docs-cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    margin-top: 24px;
  }

  .docs-cards a {
    display: grid;
    gap: 4px;
    padding: 18px 20px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: white;
    transition:
      border-color 0.25s ease,
      box-shadow 0.25s ease,
      transform 0.25s ease;
  }

  .docs-cards a:hover {
    border-color: var(--ink);
    box-shadow: 0 12px 26px #20222614;
    transform: translateY(-3px);
    text-decoration: none;
  }

  .docs-cards a:active {
    transform: translateY(-1px);
  }

  .docs-cards a:hover strong svg {
    transform: translateX(4px);
  }

  .docs-figure {
    margin: 24px 0 0;
  }

  .docs-figure img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 18px;
    transition:
      box-shadow 0.3s ease,
      transform 0.3s ease;
  }

  .docs-figure:hover img {
    box-shadow: 0 14px 30px #2022261a;
    transform: translateY(-3px);
  }

  .docs-cards strong {
    display: flex;
    align-items: center;
    gap: 6px;
    font: 600 17px / 1.3 var(--display);
    letter-spacing: -0.015em;
  }

  .docs-cards span {
    color: #5d636b;
    font-size: 14.5px;
    line-height: 1.5;
  }

  .docs-table {
    margin-top: 18px;
    overflow-x: auto;
  }

  .docs-table table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14.5px;
    line-height: 1.5;
  }

  .docs-table th {
    padding: 9px 12px 9px 0;
    border-bottom: 1px solid var(--ink);
    color: var(--muted);
    font: 12px / 1.4 var(--mono);
    letter-spacing: 0.05em;
    text-align: left;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .docs-table td {
    padding: 11px 12px 11px 0;
    border-bottom: 1px solid var(--line);
    vertical-align: top;
  }

  .docs-table tbody tr {
    transition: background-color 0.2s ease;
  }

  .docs-table tbody tr:hover {
    background: #2022260a;
  }

  .docs-note {
    transition: box-shadow 0.25s ease;
  }

  .docs-note:hover {
    box-shadow: 0 8px 20px #2022260f;
  }

  .docs-steps li::before {
    transition: transform 0.25s ease;
  }

  .docs-steps li:hover::before {
    transform: scale(1.12);
  }

  .docs-endpoints td:first-child {
    white-space: nowrap;
  }

  .docs-method {
    display: inline-block;
    min-width: 46px;
    margin-right: 8px;
    padding: 2px 6px;
    border: 1px solid var(--ink);
    border-radius: 5px;
    background: white;
    font: 11px / 1.5 var(--mono);
    text-align: center;
  }

  .docs-method[data-method='POST'] {
    background: var(--accent);
  }

  .docs-method[data-method='SSE'] {
    background: var(--ink);
    color: white;
  }

  .docs-access {
    padding: 2px 8px;
    border: 1px solid var(--line);
    border-radius: 999px;
    color: #5d636b;
    font: 11px / 1.5 var(--mono);
  }

  .docs-pager {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    margin-top: 64px;
    padding-top: 24px;
    border-top: 1px solid var(--line);
  }

  .docs-pager a {
    display: grid;
    gap: 2px;
    padding: 14px 18px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: white;
    font: 600 16px / 1.3 var(--display);
  }

  .docs-pager a {
    transition:
      border-color 0.25s ease,
      box-shadow 0.25s ease,
      transform 0.25s ease;
  }

  .docs-pager a:hover {
    border-color: var(--ink);
    box-shadow: 0 10px 22px #20222612;
    transform: translateY(-2px);
    text-decoration: none;
  }

  .docs-pager a:hover small svg {
    transform: translateX(-3px);
  }

  .docs-pager a.docs-pager-next:hover small svg {
    transform: translateX(3px);
  }

  .docs-pager small {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--muted);
    font: 12px / 1.4 var(--mono);
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .docs-pager-next {
    text-align: right;
  }

  .docs-pager-next small {
    justify-content: flex-end;
  }

  .docs-toc {
    padding-top: 56px;
    font-size: 13.5px;
  }

  .docs-toc h2 {
    margin-bottom: 10px;
  }

  .docs-toc a {
    position: relative;
    display: block;
    padding: 5px 0 5px 14px;
    border-left: 1px solid var(--line);
    color: #6a7078;
    line-height: 1.4;
    transition:
      color 0.2s ease,
      padding-left 0.25s ease;
  }

  .docs-toc a:hover,
  .docs-toc a[data-active='true'] {
    color: var(--ink);
  }

  .docs-toc a:hover {
    padding-left: 18px;
  }

  .docs-toc-marker {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: -2px;
    width: 3px;
    border-radius: 3px;
    background: var(--accent);
  }

  @media (max-width: 1180px) {
    .docs-shell {
      grid-template-columns: 232px minmax(0, 1fr);
    }

    .docs-toc {
      display: none;
    }
  }

  @media (max-width: 820px) {
    .docs-header-inner,
    .docs-shell {
      width: calc(100% - 40px);
    }

    .docs-links {
      display: none;
    }

    .docs-menu-toggle {
      display: inline-flex;
    }

    .docs-shell {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }

    .docs-sidebar {
      position: static;
      display: none;
      max-height: none;
      padding-block: 20px 28px;
      border-bottom: 1px solid var(--line);
    }

    .docs-sidebar[data-open='true'] {
      display: block;
      animation: docs-menu 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes docs-menu {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
    }

    .docs-main {
      padding-block: 32px 72px;
    }

    .docs-cards,
    .docs-pager {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;
