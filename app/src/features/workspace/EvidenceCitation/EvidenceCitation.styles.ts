import styled from 'styled-components';
export const CitationRoot = styled.figure`
  margin: 0;
  background: #f4f6f7;
  border-radius: 6px;
  padding: 17px 18px 12px;
  border: 1px solid #e7ebed;
  position: relative;
  .quote-symbol {
    position: absolute;
    left: 16px;
    top: 19px;
    color: #82929d;
  }
  blockquote {
    margin: 0 0 14px 27px;
    color: #35434d;
    font-size: 15px;
    line-height: 1.75;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  footer {
    padding-top: 11px;
    border-top: 1px solid #dde4e8;
  }
  button {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 2px 0;
    border: 0;
    background: none;
    color: #536c7c;
    text-align: left;
    font-size: 13px;
    max-width: 100%;
    transition: color 150ms;
  }
  button:hover:not(:disabled) {
    color: #172d3c;
  }
  button:disabled {
    cursor: default;
    color: #7f898f;
  }
  .reference-number {
    font-family: var(--mono);
    font-size: 12px;
    color: #263d4c;
    font-weight: 500;
  }
  .reference-action {
    margin-left: 16px;
    text-decoration: underline;
    text-underline-offset: 4px;
    font-size: 12px;
    color: #627d8e;
  }
  @media (max-width: 600px) {
    padding: 15px 14px 12px;
    .quote-symbol {
      display: none;
    }
    blockquote {
      margin-left: 0;
    }
    .reference-action {
      display: none;
    }
    button {
      flex-wrap: wrap;
    }
  }
`;
