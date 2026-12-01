import styled from 'styled-components';
export const WalkthroughRoot = styled.aside`
  min-width: 0;
  padding-left: 36px;
  border-left: 1px solid #e5e7e8;
  h2 {
    font-size: 18px;
    line-height: 1.4;
    letter-spacing: -0.35px;
    font-weight: 500;
  }
  .guide-context {
    margin-top: 7px;
    font-size: 12px;
    line-height: 1.7;
    color: #7b858e;
  }
  .guide-diagram {
    display: block;
    width: 100%;
    height: auto;
    margin: 16px 0 22px;
    overflow: visible;
  }
  ol {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li {
    display: flex;
    align-items: start;
    gap: 12px;
    padding-bottom: 19px;
  }
  li:last-child {
    padding-bottom: 0;
  }
  .guide-step-number {
    display: grid;
    place-items: center;
    width: 21px;
    height: 21px;
    flex-shrink: 0;
    margin-top: 1px;
    border: 1px solid #e3e8ec;
    border-radius: 50%;
    font-size: 10px;
    color: #98a1a9;
    transition:
      color 250ms,
      border-color 250ms,
      background 250ms;
  }
  li[data-reached='true'] .guide-step-number {
    color: #70612b;
    border-color: #e4d79f;
    background: #fffbed;
  }
  h3 {
    font-size: 12px;
    line-height: 1.6;
    font-weight: 500;
    color: #47535e;
  }
  li p {
    font-size: 11px;
    line-height: 1.7;
    color: #85909a;
    margin-top: 3px;
  }
  @media (max-width: 760px) {
    padding: 28px 0 0;
    border-left: 0;
    border-top: 1px solid #e5e7e8;
    .guide-diagram {
      max-width: 340px;
    }
  }
`;
