import styled from 'styled-components';
export const DisclosureRoot = styled.div`
  > button {
    border: 0;
    background: none;
    color: #596f7e;
    padding: 10px 0;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
  }
  > button:hover {
    color: #243d4f;
  }
  svg {
    transition: transform 180ms;
  }
  svg.expanded {
    transform: rotate(180deg);
  }
  > div {
    overflow: hidden;
  }
  .disclosure-content {
    padding: 4px 0 14px;
    font-size: 14px;
    color: #626f7a;
    line-height: 1.8;
    white-space: pre-wrap;
    max-height: 360px;
    overflow: auto;
  }
`;
