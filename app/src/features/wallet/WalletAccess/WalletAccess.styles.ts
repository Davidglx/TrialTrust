import styled from 'styled-components';
import { headerFrame } from '../../../components/Header/Header.styles';
export const AccessRoot = styled.div`
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: #f6f7f8;
  color: #252b31;
  font-family: 'Geist', sans-serif;
  .access-header {
    ${headerFrame}
  }
  main {
    flex: 1;
    width: min(968px, 100%);
    margin: 0 auto;
    padding: 48px 28px;
    display: grid;
    align-content: center;
  }
  .access-panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
    align-items: center;
    gap: 40px;
    padding: 40px;
    background: #fff;
    border: 1px solid #e0e4e7;
    border-radius: 12px;
    box-shadow: 0 4px 20px #283a4d04;
  }
  .access-entry {
    min-width: 0;
  }
  h1 {
    font-size: 30px;
    font-weight: 500;
    line-height: 1.2;
    letter-spacing: -1.1px;
    margin-top: 0;
  }
  .intro {
    margin-top: 15px;
    font-size: 13px;
    line-height: 1.8;
    color: #6d7781;
    max-width: 335px;
  }
  .connect-panel {
    margin-top: 28px;
  }
  .wallet-provider {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 16px 0;
    border-top: 1px solid #edf0f2;
    border-bottom: 1px solid #edf0f2;
  }
  .wallet-provider > svg {
    color: #505d69;
  }
  .wallet-provider h2 {
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
  }
  .wallet-provider p {
    font-size: 11px;
    color: #8b949c;
    margin-top: 2px;
  }
  .action-guidance {
    font-size: 11px;
    line-height: 1.8;
    color: #74808b;
    margin-top: 15px;
    min-height: 39px;
  }
  .wallet-account {
    display: grid;
    gap: 6px;
    color: #505d69;
    font-size: 12px;
  }
  .wallet-account select {
    width: 100%;
    min-height: 40px;
    padding: 8px 12px;
    border: 1px solid #d6dfe4;
    border-radius: 5px;
    background: #fff;
    color: #252c31;
  }
  .wallet-account-help {
    margin-top: 12px;
    color: #596875;
    font-size: 12px;
    line-height: 1.6;
  }
  .wallet-account-help button {
    border: 0;
    background: transparent;
    color: inherit;
    padding: 4px 0;
    text-decoration: underline;
  }
  .connect-wallet {
    margin-top: 14px;
    min-height: 46px;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding: 12px 15px;
    border: 1px solid #dfc129;
    border-radius: 5px;
    background: #ffda24;
    color: #292d28;
    font-size: 13px;
    font-weight: 500;
    transition:
      background 150ms,
      border-color 150ms;
  }
  .connect-wallet > span {
    flex: 1;
  }
  .connect-wallet:hover:not(:disabled) {
    background: #f2cd1b;
    border-color: #c7a71a;
  }
  .connect-wallet:disabled {
    color: #707a83;
    background: #f2f4f5;
    border-color: #e0e5e8;
  }
  .wallet-error {
    font-size: 12px;
    line-height: 1.6;
    color: #8b5034;
    background: #fcf5ef;
    border: 1px solid #efdfd3;
    padding: 12px;
    border-radius: 5px;
    margin-top: 14px;
  }
  .wallet-error button {
    border: 0;
    background: none;
    padding: 7px 0 0;
    font-size: 11px;
    color: inherit;
    text-decoration: underline;
  }
  .install-wallet {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 15px;
    color: #526577;
    font-size: 12px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  footer {
    margin: 0 max(28px, calc((100vw - 1120px) / 2));
    padding: 19px 0;
    display: flex;
    justify-content: space-between;
    gap: 20px;
    color: #929ba3;
    font-size: 10px;
  }
  footer > span:last-child {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .spin {
    animation: wallet-spin 1s linear infinite;
  }
  @keyframes wallet-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (max-width: 760px) {
    main {
      max-width: 490px;
      padding: 28px 20px;
    }
    .access-panel {
      grid-template-columns: 1fr;
      gap: 28px;
      padding: 30px;
    }
    footer {
      margin-inline: 24px;
    }
  }
  @media (max-width: 400px) {
    main {
      padding: 20px 16px;
    }
    .access-panel {
      padding: 25px 22px;
    }
    h1 {
      font-size: 27px;
    }
    footer {
      margin-inline: 20px;
      flex-wrap: wrap;
      gap: 8px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spin {
      animation: none;
    }
  }
`;
