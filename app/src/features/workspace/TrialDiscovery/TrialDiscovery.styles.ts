import styled from 'styled-components';
import { Tabs } from '../WorkspaceUI/WorkspaceUI.styles';

export const DiscoveryRoot = styled.div`
  .registry-note {
    font-size: 12px;
    line-height: 1.7;
    color: #6c757d;
    margin: 0 0 18px;
  }
  .protocol-fields {
    display: grid;
    gap: 22px;
  }
  .results-heading {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin: 0 0 14px;
    font-size: 14px;
    color: #394751;
  }
  .results-heading small {
    font-size: 12px;
    color: #6c757d;
  }
  .results-heading .ranking-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 8px;
    border-radius: 5px;
    background: #eef2f4;
    color: #4f6675;
  }
  .ranking-note {
    margin: 0 0 14px;
    font-size: 12px;
    line-height: 1.7;
    color: #6c757d;
  }
  .trial-list {
    display: grid;
    gap: 12px;
    margin-bottom: 18px;
  }
`;
export const SearchFields = styled.div`
  display: grid;
  grid-template-columns: minmax(160px, 1fr) minmax(140px, 0.8fr) auto;
  gap: 14px;
  align-items: end;
  margin-bottom: 18px;
  label > span {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  @media (max-width: 900px) {
    grid-template-columns: 1fr 1fr;
    button {
      grid-column: 1/-1;
    }
  }
  @media (max-width: 550px) {
    grid-template-columns: 1fr;
  }
`;
export const TrialCard = styled.article<{ $selected: boolean }>`
  border: 1px solid ${({ $selected }) => ($selected ? '#747f87' : '#e1e6e9')};
  background: ${({ $selected }) => ($selected ? '#f6f7f7' : 'white')};
  border-radius: 6px;
  padding: 20px;
  transition:
    border-color 160ms,
    background 160ms;
  .screening-limit {
    padding: 10px 12px;
    background: #faf7ed;
    border-radius: 4px;
    color: #756237;
  }
  .trial-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  label {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
  }
  input {
    width: 16px;
    height: 16px;
    accent-color: #354b5c;
  }
  .trial-id {
    font-family: var(--mono);
    font-size: 12px;
    color: #596b78;
  }
  h3 {
    font-size: 17px;
    line-height: 1.5;
    font-weight: 500;
    margin: 15px 0 9px;
    letter-spacing: -0.25px;
  }
  p {
    font-size: 13px;
    line-height: 1.7;
    color: #626f78;
    margin-bottom: 12px;
  }
  a {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #4f6675;
    font-size: 12px;
  }
  a:hover {
    text-decoration: underline;
  }
  .search-matches {
    display: grid;
    gap: 8px;
    margin-bottom: 14px;
    padding: 10px 12px;
    border-left: 2px solid #9babb5;
    background: #edf1f3;
    color: #394751;
    h4 {
      margin: 0;
      font-size: 13px;
      font-weight: 600;
    }
    blockquote {
      margin: 0;
      font-size: 12px;
      line-height: 1.6;
      overflow-wrap: anywhere;
    }
    span {
      display: block;
      font-weight: 600;
    }
    mark {
      background: #f8e9a8;
      color: inherit;
    }
  }
  .criterion-count {
    color: #6a757d;
    font-size: 12px;
  }
`;
export const SourceTabs = styled(Tabs)`
  gap: 5px;
  margin-bottom: 22px;

  button[aria-selected='true'] {
    box-shadow:
      inset 0 -2px #e0bd36,
      0 1px 4px #18232c0c;
  }

  @media (max-width: 550px) {
    width: 100%;
    flex-wrap: wrap;

    button {
      flex: 1 0 auto;
      padding-inline: 10px;
    }
  }
`;

export const ResultsLayout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(264px, 32%);
  grid-template-areas: 'results shortlist';
  align-items: start;
  gap: 20px;
  margin-top: 24px;

  .registry-results {
    grid-area: results;
    min-width: 0;
  }

  @media (max-width: 980px) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'shortlist' 'results';
    gap: 16px;
  }
`;

export const ScreeningShortlist = styled.aside`
  grid-area: shortlist;
  position: sticky;
  top: 16px;
  border: 1px solid #dce2e5;
  border-radius: 8px;
  background: #fbfcfc;

  .shortlist-header {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 13px 14px;
    background: #f2f4f4;
    border-radius: 7px 7px 0 0;
  }

  .shortlist-icon {
    display: grid;
    flex: 0 0 32px;
    height: 32px;
    place-items: center;
    color: #685417;
    background: #f6edce;
    border-radius: 7px;
  }

  h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
  }

  .shortlist-count {
    margin-left: auto;
    padding: 4px 7px;
    border-radius: 4px;
    background: white;
    color: #485761;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
  }

  .shortlist-studies {
    margin: 0;
    padding: 0;
    list-style: none;
    max-height: min(310px, 44dvh);
    overflow: auto;
    border-block: 1px solid #e1e6e9;
    background: white;
  }

  .shortlist-studies li {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    padding: 11px 10px 11px 14px;
  }

  .shortlist-studies li + li {
    border-top: 1px solid #e8ecee;
  }

  .shortlist-studies button {
    flex: none;
    min-height: 36px;
    padding: 8px;
  }

  .shortlist-source {
    display: block;
    color: #526775;
    font-size: 11px;
    overflow-wrap: anywhere;
  }

  .shortlist-title {
    display: block;
    margin-top: 4px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .shortlist-footer {
    display: grid;
    gap: 10px;
    padding: 14px;
  }

  .shortlist-footer p {
    margin: 0;
    color: #53616d;
    font-size: 12px;
    line-height: 1.55;
  }

  @media (max-width: 980px) {
    position: static;

    .shortlist-studies {
      max-height: none;
    }
  }
`;
