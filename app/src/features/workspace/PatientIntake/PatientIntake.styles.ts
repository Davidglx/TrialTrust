import styled from 'styled-components';
export const IntakeLayout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 290px;
  gap: 24px;
  align-items: start;
  .source-count {
    font-size: 13px;
    color: #7a858e;
  }
  .input-note {
    font-size: 13px;
    color: #76818b;
    margin-top: 12px;
    line-height: 1.6;
  }
  label > span {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .provenance {
    padding: 22px 0;
    display: grid;
    gap: 12px;
  }
  .provenance > span {
    font-size: 14px;
    font-weight: 500;
  }
  .provenance label {
    font-size: 13px;
    color: #626f79;
    display: flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;
  }
  .provenance input {
    accent-color: #344856;
  }
  .remove-file {
    display: flex;
    align-items: center;
    gap: 6px;
    background: none;
    border: 0;
    padding: 12px 0 0;
    color: #6c7680;
    font-size: 13px;
  }
  @media (max-width: 1120px) {
    grid-template-columns: 1fr;
    .sample-list {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
  }
  @media (max-width: 700px) {
    .sample-list {
      grid-template-columns: 1fr;
    }
  }
`;
export const DropArea = styled.div<{ $dragging: boolean }>`
  border: 1px dashed ${({ $dragging }) => ($dragging ? '#344856' : '#cbd3d9')};
  border-radius: 6px;
  min-height: 240px;
  background: ${({ $dragging }) => ($dragging ? '#eaf0f3' : '#f8f9fa')};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
  text-align: center;
  transition: background 160ms;
  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    overflow: hidden;
  }
  .upload-icon {
    width: 48px;
    height: 48px;
    border-radius: 6px;
    display: grid;
    place-items: center;
    background: #edf0f2;
    color: #667c8b;
  }
  h3 {
    font-size: 16px;
    font-weight: 500;
    overflow-wrap: anywhere;
  }
  p {
    font-size: 13px;
    color: #77838b;
    margin-bottom: 6px;
  }
`;
export const CaseShelf = styled.aside`
  padding: 8px 0 8px 8px;
  color: #30363b;
  .shelf-heading {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 500;
    color: #667078;
  }
  h2 {
    font-size: 20px;
    line-height: 1.3;
    letter-spacing: -0.5px;
    margin-top: 18px;
    font-weight: 600;
  }
  > p {
    font-size: 14px;
    line-height: 1.7;
    color: #626c73;
    margin-top: 10px;
  }
  .sample-list {
    margin-top: 22px;
  }
  button {
    width: 100%;
    background: #fff;
    border: 1px solid #dfe3e5;
    text-align: left;
    padding: 18px;
    margin-bottom: 10px;
    border-radius: 6px;
    color: #202326;
    transition:
      border-color 140ms,
      box-shadow 140ms;
  }
  button:hover:not(:disabled) {
    border-color: #7e878e;
    box-shadow: 0 2px 4px #18202708;
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  button > span:first-child {
    font-size: 15px;
    font-weight: 600;
  }
  small {
    display: block;
    font-size: 13px;
    line-height: 1.6;
    color: #68727a;
    margin-top: 6px;
  }
  .sample-action {
    display: block;
    color: #414b53;
    font-size: 13px;
    margin-top: 12px;
  }
  .shelf-footnote {
    font-size: 12px;
    line-height: 1.7;
    color: #70787e;
    margin-top: 18px;
  }
`;
export const SavedSources = styled.div`
  display: grid;
  gap: 18px;
  margin-top: 28px;
  max-height: 430px;
  overflow: auto;
  > div {
    background: #f6f8f9;
    padding: 14px 16px;
    border-radius: 8px;
  }
  small {
    color: #83909a;
    font-size: 12px;
  }
  p {
    margin-top: 7px;
    color: #35434d;
    font-size: 14px;
    line-height: 1.8;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
`;
