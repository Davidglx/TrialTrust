import styled from 'styled-components';
import { Panel, PrimaryButton } from '../WorkspaceUI/WorkspaceUI.styles';

export const Checkout = styled(Panel)`
  margin-bottom: 24px;
  padding: 0;
  border-color: #dce2e6;
  min-width: 0;

  &:focus-visible {
    outline: 2px solid #8899a5;
    outline-offset: 3px;
  }

  .checkout-header,
  .checkout-status,
  .checkout-recovery {
    padding: 20px 24px;
  }
  .checkout-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px 18px;
    border-bottom: 1px solid #e5e9eb;
  }
  .checkout-title {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .checkout-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 7px;
    background: #f7f0d9;
    color: #66531f;
  }
  h2 {
    font-size: 19px;
    font-weight: 600;
    letter-spacing: -0.45px;
  }
  h3 {
    font-size: 14px;
    font-weight: 600;
  }
  .checkout-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(280px, 340px);
  }
  .checkout-order,
  .checkout-summary {
    padding: 24px;
    min-width: 0;
  }
  .checkout-summary {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
    background: #f5f7f8;
    border-left: 1px solid #e5e9eb;
    border-radius: 0 0 7px 0;
  }
  .checkout-order-heading {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 12px;
    margin-bottom: 12px;
  }
  .checkout-study-count {
    color: #626e78;
    font-size: 13px;
    line-height: 1.55;
  }
  .checkout-studies {
    display: grid;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .checkout-studies li {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 13px 0;
    border-top: 1px solid #e8ecef;
    min-width: 0;
  }
  .checkout-studies li > svg {
    margin-top: 3px;
    flex: none;
    color: #677b88;
  }
  .checkout-studies p {
    font-size: 14px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }
  .checkout-studies code,
  .checkout-breakdown code {
    font-family: var(--mono);
    font-size: 12px;
    color: #526573;
  }
  .checkout-amount {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .checkout-amount img {
    flex: none;
  }
  .checkout-total {
    color: #202629;
    font-size: clamp(28px, 4vw, 36px);
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -1.35px;
    font-variant-numeric: tabular-nums;
    gap: 8px;
    margin-top: 3px;
  }
  .checkout-breakdown {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 13px 0 0;
    border-top: 1px solid #dee5e9;
    font-size: 13px;
  }
  .checkout-breakdown div {
    display: flex;
    justify-content: space-between;
    gap: 8px 14px;
    flex-wrap: wrap;
  }
  .checkout-breakdown dt {
    color: #586671;
  }
  .checkout-breakdown dd {
    margin: 0;
    text-align: right;
    font-weight: 500;
    color: #303b43;
  }
  .checkout-actions {
    display: grid;
    gap: 6px;
  }
  .checkout-status p {
    font-size: 14px;
    color: #57656f;
    line-height: 1.6;
  }
  .checkout-status > button {
    margin-top: 14px;
  }
  .checkout-recovery {
    border-top: 1px solid #e5e9eb;
    display: grid;
    gap: 12px;
  }
  .checkout-recovery label {
    max-width: 560px;
  }
  @media (max-width: 800px) {
    .checkout-body {
      grid-template-columns: 1fr;
    }
    .checkout-summary {
      border-left: 0;
      border-top: 1px solid #e5e9eb;
      border-radius: 0 0 7px 7px;
    }
  }
  @media (max-width: 450px) {
    .checkout-header,
    .checkout-order,
    .checkout-summary,
    .checkout-status,
    .checkout-recovery {
      padding: 16px;
    }
  }
`;

export const PayButton = styled(PrimaryButton)`
  width: 100%;
  justify-content: center;
  color: #202326;
  background: #ffda24;
  border-color: #e3c01c;
  &:hover:not(:disabled) {
    background: #f2cd1b;
  }
`;
