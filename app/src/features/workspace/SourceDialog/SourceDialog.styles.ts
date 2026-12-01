import styled, { keyframes } from 'styled-components';
const enter = keyframes`from{opacity:0;transform:translateX(32px)}to{opacity:1;transform:translateX(0)}`;
export const SourceDialogRoot = styled.dialog`
  position: fixed;
  inset: 16px 16px 16px auto;
  margin: 0;
  border: 1px solid #dce3e7;
  border-radius: 12px;
  width: min(620px, calc(100vw - 32px));
  max-width: none;
  height: calc(100dvh - 32px);
  max-height: none;
  overflow: auto;
  padding: 0;
  box-shadow: -16px 0 80px #111b2930;
  color: #2f3c45;
  background: #fff;
  &[open] {
    animation: ${enter} 300ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  &::backdrop {
    background: #17252e66;
    backdrop-filter: blur(3px);
  }
  .source-dialog-head {
    padding: 28px;
    display: flex;
    align-items: start;
    justify-content: space-between;
    gap: 20px;
    border-bottom: 1px solid #e7ecef;
  }
  h2 {
    font-size: 23px;
    font-weight: 550;
    letter-spacing: -0.6px;
    margin-top: 15px;
    line-height: 1.4;
  }
  .source-record-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    padding: 18px 28px 0;
    color: #737d84;
    font-size: 12px;
  }
  .source-context-note {
    font-size: 13px;
    line-height: 1.6;
    color: #6d7880;
    margin-bottom: 18px;
  }
  .source-line {
    padding: 16px;
    border-bottom: 1px solid #e7ecef;
  }
  .source-line > span {
    display: block;
    font-size: 11px;
    color: #73818a;
    margin-bottom: 6px;
  }
  .source-line.cited {
    background: #faf8ee;
    border-left: 3px solid #c4af48;
    border-radius: 4px;
  }
  .source-line p {
    font-size: 14px;
    line-height: 1.85;
  }
  .source-quote {
    background: #f2f5f6;
    margin: 26px 28px 0;
    padding: 23px;
    border-left: 3px solid #c4af48;
  }
  .source-quote > span {
    font-size: 11px;
    letter-spacing: 1px;
    color: #687b87;
    font-family: var(--mono);
  }
  blockquote {
    margin: 12px 0 0;
    font-size: 17px;
    line-height: 1.8;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .source-body {
    padding: 28px;
  }
  h3 {
    font-size: 14px;
    color: #5d6f7c;
    font-weight: 500;
    margin-bottom: 18px;
  }
  p {
    font-size: 16px;
    line-height: 1.95;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  mark {
    background: #f2df88;
    color: #3b3625;
    border-radius: 2px;
    padding: 2px 0;
  }
  .quote-not-found {
    font-size: 13px;
    line-height: 1.7;
    color: #80643c;
    background: #faf6ed;
    padding: 12px;
    margin-bottom: 20px;
  }
  @media (max-width: 600px) {
    inset: 8px;
    width: calc(100vw - 16px);
    height: calc(100dvh - 16px);
    .source-dialog-head,
    .source-body {
      padding: 22px;
    }
    .source-quote {
      margin: 22px 22px 0;
      padding: 20px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    &[open] {
      animation: none;
    }
  }
`;
