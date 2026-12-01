import styled from 'styled-components';
export const HistoryRoot = styled.div`
  display: grid;
  gap: 20px;
  .history-heading {
    display: flex;
    justify-content: space-between;
    align-items: start;
    gap: 20px;
    flex-wrap: wrap;
  }
  h2 {
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.5px;
  }
  h3 {
    font-size: 18px;
    font-weight: 500;
  }
  p {
    color: #6c7780;
    font-size: 14px;
    line-height: 1.7;
    margin-top: 7px;
  }
  .history-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin: 24px 0;
  }
  .history-stats > div {
    display: grid;
    gap: 5px;
    background: #f5f7f8;
    border: 1px solid #e5e8ea;
    border-radius: 6px;
    padding: 17px;
  }
  .history-stats strong {
    font-size: 27px;
    font-weight: 500;
  }
  .history-stats span {
    font-size: 12px;
    color: #6d7880;
  }
  .history-filters {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 220px;
    gap: 18px;
  }
  .history-filters label > span {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .history-selection {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin: 22px 0 14px;
  }
  .history-selection span {
    font-size: 12px;
    color: #6d7880;
  }
  .history-run {
    display: flex;
    align-items: center;
    gap: 18px;
    border-top: 1px solid #e5e8ea;
    padding: 17px 0;
  }
  .history-run input {
    width: 17px;
    height: 17px;
    accent-color: #20292e;
    flex-shrink: 0;
  }
  .history-run-title {
    display: grid;
    gap: 6px;
    flex: 1;
    min-width: 0;
  }
  .history-run-title strong {
    font-size: 14px;
    font-weight: 500;
  }
  .history-run-title span {
    font-size: 12px;
    color: #78838c;
  }
  .history-caption {
    font-size: 12px;
    width: 100%;
  }
  .export-panel {
    display: flex;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;
  }
  .export-panel > div:first-child {
    flex: 1;
    min-width: 220px;
  }
  .export-controls {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
  }
  .export-controls > div {
    width: 260px;
  }
  .export-controls > button {
    min-height: 46px;
  }
  .export-panel > p,
  .export-panel > progress,
  .export-panel > [role='alert'] {
    width: 100%;
  }
  .export-panel progress {
    accent-color: #a38b26;
    height: 7px;
  }
  @media (max-width: 650px) {
    .export-controls {
      width: 100%;
    }
    .export-controls > div {
      flex: 1;
      min-width: 200px;
    }
    .history-filters {
      grid-template-columns: 1fr;
    }
    .history-run {
      flex-wrap: wrap;
      gap: 12px;
    }
    .history-run > span {
      margin-left: 29px;
    }
    .history-run > button {
      margin-left: auto;
    }
    .history-stats {
      gap: 7px;
    }
    .history-stats > div {
      padding: 12px;
    }
  }
`;
