import styled, { keyframes } from 'styled-components';
const arrive = keyframes`from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}`;
export const SelectRoot = styled.div`
  display: grid;
  gap: 9px;
  min-width: 0;
  font-size: 14px;
  > label {
    color: #303940;
    font-weight: 500;
    white-space: nowrap;
  }
  > div {
    width: 100%;
  }
  && .trial-select__control {
    min-height: 46px;
    height: 46px;
    border: 1px solid #d5dce0;
    border-radius: 7px;
    background: #fff;
    cursor: pointer;
    padding: 0 11px;
    transition:
      border-color 140ms,
      box-shadow 140ms;
  }
  && .trial-select__control--is-focused {
    border-color: #59656e;
    box-shadow: 0 0 0 3px #20272d0c;
  }
  .trial-select__value-container {
    padding: 0;
  }
  .trial-select__single-value {
    font-size: 14px;
    font-weight: 500;
    color: #252c31;
  }
  .trial-select__dropdown-indicator {
    padding-left: 8px;
    color: #687780;
  }
  .trial-select__menu {
    z-index: 30;
    background: #fff;
    border: 1px solid #dfe4e7;
    border-radius: 8px;
    box-shadow: 0 12px 32px #17232d1c;
    padding: 5px;
    margin-block: 7px;
    animation: ${arrive} 160ms ease-out;
  }
  .trial-select__option {
    font-size: 14px;
    padding: 10px 11px;
    border-radius: 4px;
    cursor: pointer;
    color: #3d4850;
  }
  .trial-select__option--is-focused {
    background: #f0f3f4;
  }
  .trial-select__option--is-selected {
    background: #242b30;
    color: white;
  }
  .trial-select__control--is-disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  @media (prefers-reduced-motion: reduce) {
    .trial-select__menu {
      animation: none;
    }
  }
`;
