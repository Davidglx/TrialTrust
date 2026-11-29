import styled from 'styled-components';

export const HeaderRoot = styled.header`
  &.site-header {
    position: relative;
    z-index: 20;
  }
  & .header-inner {
    width: min(1400px, calc(100% - 80px));
    min-height: 100px;
    margin-inline: auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 30px;
    border-bottom: 1px solid var(--line);
  }
  & .navigation {
    display: flex;
    align-items: center;
    gap: 34px;
    font-size: 13px;
  }
  & .navigation a {
    position: relative;
    padding-block: 10px;
  }
  & .navigation a::after {
    content: '';
    height: 1px;
    background: currentColor;
    position: absolute;
    bottom: 4px;
    width: 100%;
    left: 0;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.25s;
  }
  & .navigation a:hover::after {
    transform: scaleX(1);
  }
  & .nav-source {
    display: flex;
    gap: 7px;
    align-items: center;
  }
  & .menu-toggle {
    display: none;
    border: 0;
    background: transparent;
    padding: 8px;
  }
  @media (max-width: 900px) {
    & .header-inner {
      width: calc(100% - 48px);
      min-height: 85px;
    }
  }
  @media (max-width: 900px) {
    & .navigation {
      gap: 25px;
      font-size: 12px;
    }
  }
  @media (max-width: 600px) {
    & .header-inner {
      width: calc(100% - 40px);
      min-height: 78px;
    }
  }
  @media (max-width: 600px) {
    & .menu-toggle {
      display: block;
    }
  }
  @media (max-width: 600px) {
    & .navigation {
      display: none;
      position: absolute;
      left: 0;
      top: 78px;
      right: 0;
      padding: 18px 20px;
      background: var(--paper);
      border-bottom: 1px solid var(--line);
    }
  }
  @media (max-width: 600px) {
    & .navigation.is-open {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 0;
    }
  }
  @media (max-width: 600px) {
    & .navigation a {
      padding: 15px 0;
      font-size: 14px;
    }
  }
  @media (max-width: 600px) {
    & .navigation .nav-source {
      justify-content: space-between;
    }
  }
`;
