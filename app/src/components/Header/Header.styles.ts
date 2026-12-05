import styled, { css } from 'styled-components';

export const headerFrame = css`
  width: min(1400px, calc(100% - 80px));
  min-height: 100px;
  margin-inline: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  @media (max-width: 900px) {
    width: calc(100% - 48px);
    min-height: 85px;
  }
  @media (max-width: 600px) {
    width: calc(100% - 40px);
    min-height: 78px;
  }
`;

export const mobileNavigation = 'max-width: 820px';

export const HeaderRoot = styled.header`
  &.site-header {
    position: relative;
    z-index: 20;
  }
  & .header-inner {
    ${headerFrame}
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

  .navigation a {
    white-space: nowrap;
  }

  .menu-toggle,
  .mobile-dialog {
    display: none;
  }

  @media (max-width: 900px) {
    .navigation {
      gap: 22px;
    }
  }

  @media (${mobileNavigation}) {
    .header-inner {
      min-height: 74px;
    }

    .navigation {
      display: none;
    }

    .menu-toggle {
      position: fixed;
      z-index: 1;
      right: max(16px, env(safe-area-inset-right));
      bottom: max(16px, env(safe-area-inset-bottom));
      display: inline-flex;
      align-items: center;
      gap: 9px;
      min-height: 48px;
      padding-inline: 17px;
      border: 0;
      border-radius: 32px;
      background: var(--accent);
      color: var(--ink);
      box-shadow: 0 5px 25px #1b202330;
      font-size: 14px;
      font-weight: 600;
      transition: transform 0.2s ease;
    }

    .menu-toggle:active {
      transform: scale(0.95);
    }

    .menu-toggle:focus-visible {
      outline-color: var(--ink);
      outline-offset: 3px;
    }

    .mobile-dialog[open] {
      position: fixed;
      inset: auto max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) auto;
      display: block;
      width: min(340px, calc(100% - 28px));
      max-width: none;
      max-height: calc(100dvh - 28px);
      margin: 0;
      padding: 5px;
      border: 0;
      background: transparent;
      color: var(--ink);
      overflow: visible;
    }

    .mobile-dialog::backdrop {
      background: #171c2352;
      animation: menu-backdrop 0.32s ease-out both;
    }

    @keyframes menu-backdrop {
      from {
        opacity: 0;
      }
    }

    .mobile-panel {
      max-height: calc(100dvh - max(14px, env(safe-area-inset-bottom)) - 28px);
      overflow: auto;
      overscroll-behavior: contain;
      padding: 15px;
      border-radius: 20px 20px 11px 20px;
      color: #e9eef2;
      background: #171c23;
      box-shadow: 0 14px 44px #14181f45;
      transform-origin: bottom right;
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 0 0 9px 10px;
      color: #d8e0e7;
      font-size: 13px;
    }

    .panel-header button {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 50%;
      color: #171c23;
      background: var(--accent);
    }

    .mobile-panel nav {
      display: grid;
      gap: 3px;
    }

    .mobile-panel nav a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 46px;
      padding: 9px 10px;
      border-radius: 7px;
      font: 535 clamp(19px, 5.6vw, 25px) / 1.08 var(--display);
      letter-spacing: -0.025em;
    }

    .mobile-panel nav a:hover,
    .mobile-panel nav a:focus-visible {
      color: var(--accent);
      background: #ffffff0c;
    }
  }
`;
