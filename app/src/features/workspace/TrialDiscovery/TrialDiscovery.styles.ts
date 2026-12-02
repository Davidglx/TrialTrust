import styled from 'styled-components';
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
    margin: 28px 0 14px;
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
export const SelectionBar = styled.div<{ $sticky: boolean }>`
  position: ({$sticky}) => ($sticky ? 'sticky': 'relative');
  top: 12px;
  z-index: 2;
  margin-top: 22px;
  border-radius: 6px;
  background: #f1f3f3;
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  strong {
    font-size: 14px;
    font-weight: 500;
  }
  p {
    font-size: 13px;
    color: #626f78;
    line-height: 1.7;
    margin-top: 6px;
    max-width: 430px;
  }
  .shortlist-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .shortlist-actions [aria-expanded='true'] svg {
    transform: rotate(180deg);
  }
  .shortlist-studies {
    width: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
    max-height: min(280px, 35dvh);
    overflow: auto;
    border: 1px solid #e1e6e9;
    border-radius: 6px;
    background: white;
  }
  .shortlist-studies li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
  }
  .shortlist-studies li + li {
    border-top: 1px solid #e1e6e9;
  }
  .shortlist-title {
    display: block;
    font-size: 13px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  .shortlist-source {
    display: block;
    margin-top: 3px;
    font-size: 12px;
    color: #596b78;
  }
  @media (max-width: 550px) {
    position: relative;
    top: auto;
    gap: 12px;
    padding: 14px;
  }
`;
