import styled from 'styled-components';
import type { FindingStatus } from '../../../types/api-run';
export const ReportRoot = styled.div`
  display: grid;
  gap: 20px;
  .report-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
  }
  .report-header h2 {
    font-size: 16px;
    letter-spacing: -0.4px;
    font-weight: 600;
  }
  .report-header button {
    font-size: 13px;
    min-height: 38px;
    padding: 10px 14px;
  }
  .report-header button:first-child {
    background: transparent;
    border-color: transparent;
    color: #57626a;
  }
  .report-header p {
    font-size: 13px;
    color: #68727a;
    margin-top: 7px;
  }
  .report-registry-summary {
    padding: 16px 20px;
    background: #fff;
    border: 1px solid #e1e6e9;
    border-radius: 6px;
    font-size: 13px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
  }
  .report-registry-summary strong {
    font-weight: 500;
  }
  .report-registry-summary span {
    color: #516773;
  }
  .report-registry-summary p {
    width: 100%;
    color: #75818a;
    font-size: 12px;
    line-height: 1.7;
  }
  .report-transactions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 24px;
    padding: 12px 16px;
    background: #fff;
    border: 1px solid #dde4e7;
    border-radius: 8px;
  }
  .report-transactions-header {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .report-transactions h3 {
    font-size: 14px;
    font-weight: 600;
  }
  .report-network-mark {
    flex: none;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 6px;
    background: #f7f0d9;
  }
  .report-transaction-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }
  .report-transaction-status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    color: #566670;
    line-height: 1.5;
  }
  .report-transaction-status strong {
    color: #202629;
    font-weight: 500;
  }
  .report-transaction-link {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 36px;
    padding: 6px 11px;
    border: 1px solid #dce4e9;
    border-radius: 6px;
    background: #f7f9fa;
    color: #354d5d;
    font-weight: 500;
    transition:
      background 140ms,
      border-color 140ms,
      color 140ms;
  }
  .report-transaction-link:hover {
    background: #edf2f5;
    border-color: #bdcdd7;
    color: #202629;
  }
  .report-transaction-link:focus-visible {
    outline-offset: 2px;
  }
  @media (max-width: 480px) {
    .report-transaction-actions {
      flex: 1 1 100%;
      align-items: stretch;
      flex-direction: column;
    }
  }
  .more-studies-panel {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 22px;
    flex-wrap: wrap;
  }
  .more-studies-panel > div:first-child {
    flex: 1;
    min-width: 220px;
  }
  .more-studies-panel p {
    font-size: 14px;
    line-height: 1.75;
    color: #6b7780;
    margin-top: 8px;
    max-width: 650px;
  }
  .report-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-top: 8px;
  }
  .report-toolbar h3 {
    font-size: 17px;
    font-weight: 600;
  }
  .finding-filters {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .finding-filters button {
    border: 0;
    background: none;
    border-radius: 5px;
    padding: 10px 12px;
    color: #667078;
    font-size: 14px;
    transition: background 140ms;
  }
  .finding-filters button[aria-pressed='true'] {
    color: #202326;
    background: #e9eced;
    font-weight: 500;
  }
  .finding-filters button:hover {
    background: #eef0f1;
  }
  .trial-report-head {
    padding-bottom: 20px;
  }
  .trial-report-head h3 {
    font-size: 19px;
    line-height: 1.5;
    font-weight: 600;
    margin-top: 16px;
  }
  .trial-report-head > span {
    display: block;
    font-size: 13px;
    color: #6f7880;
    margin-top: 8px;
  }
  .trial-report-head a {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 13px;
    color: #4b606d;
  }
  .no-findings {
    padding: 30px 0;
    color: #68727a;
    font-size: 14px;
  }
  .report-message {
    padding: 14px;
    border: 1px solid #dfc9c2;
    color: #8b5446;
    background: #fff8f5;
    border-radius: 6px;
    font-size: 14px;
  }
  .receipt-panel {
    padding: 20px 24px;
  }
  .payment-record {
    margin-top: 14px;
    font-size: 13px;
    color: #596771;
  }
  .payment-record a {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .receipt-heading {
    display: flex;
    align-items: center;
    gap: 14px;
    color: #62766a;
  }
  .receipt-heading > div {
    flex: 1;
  }
  h3 {
    font-size: 16px;
    font-weight: 500;
    color: #282e32;
  }
  .receipt-heading p {
    font-size: 14px;
    color: #636e76;
    line-height: 1.7;
    margin-top: 4px;
  }
`;
export const FindingRow = styled.article<{ $status: FindingStatus }>`
  padding: 25px 0;
  border-top: 1px solid #e5e8ea;
  .finding-main {
    display: flex;
    align-items: start;
    gap: 13px;
  }
  .finding-main > div {
    flex: 1;
    min-width: 0;
  }
  .finding-symbol {
    width: 26px;
    height: 26px;
    flex-shrink: 0;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: ${({ $status }) => ($status === 'met' ? '#edf4ef' : $status === 'unknown' ? '#f6f1df' : '#f8eeea')};
    color: ${({ $status }) => ($status === 'met' ? '#3d7354' : $status === 'unknown' ? '#91782f' : '#9c5544')};
  }
  .criterion-kind {
    font-size: 12px;
    color: #737d84;
    margin: 2px 0 8px;
  }
  h4 {
    font-size: 16px;
    line-height: 1.6;
    font-weight: 600;
    color: #282f34;
  }
  p {
    font-size: 15px;
    line-height: 1.75;
    color: #5f6b74;
    margin-top: 8px;
  }
  .finding-evidence {
    margin-left: 39px;
    display: grid;
    gap: 8px;
    margin-top: 14px;
  }
  .missing-information {
    padding: 14px 16px;
    border-left: 2px solid #d0b243;
    background: #faf9f5;
    margin-top: 6px;
  }
  strong {
    font-size: 14px;
    font-weight: 500;
    color: #695c37;
  }
  ul {
    padding-left: 17px;
    margin: 6px 0 0;
    color: #6e644b;
    font-size: 14px;
    line-height: 1.8;
  }
  @media (max-width: 650px) {
    .finding-main {
      flex-wrap: wrap;
    }
    .finding-main > span:last-child {
      margin-left: 39px;
    }
    .finding-evidence {
      margin-left: 0;
    }
  }
`;
