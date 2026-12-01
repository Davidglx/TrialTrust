import styled from 'styled-components';
export const ControlRoot = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #5a7180;
  padding: 6px 9px;
  border: 1px solid #e0e7eb;
  border-radius: 5px;
  font-size: 12px;
  background: #fff;
  button {
    display: grid;
    place-items: center;
    padding: 4px;
    border: 0;
    background: transparent;
    color: #738792;
    cursor: pointer;
  }
  button:hover {
    color: #243d4d;
  }
  .wallet-copy {
    display: flex;
    align-items: center;
    gap: 8px;
    color: inherit;
    border-radius: 3px;
  }
  .wallet-copy > span {
    min-width: 88px;
    text-align: left;
  }
  .wallet-copy:hover {
    background: #f3f6f7;
  }
  .wallet-copy[data-copied='true'] {
    color: #346249;
  }
  .copy-feedback {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .copy-feedback[data-error='true'] {
    top: calc(100% + 8px);
    right: 0;
    z-index: 5;
    width: 220px;
    height: auto;
    padding: 10px 12px;
    border: 1px solid #efdfd3;
    border-radius: 5px;
    background: #fcf5ef;
    color: #8b5034;
    line-height: 1.5;
    clip-path: none;
    white-space: normal;
  }
  @media (max-width: 500px) {
    font-size: 11px;
    gap: 5px;
  }
`;
