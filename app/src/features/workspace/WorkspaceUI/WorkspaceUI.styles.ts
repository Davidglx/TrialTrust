import styled, { css } from 'styled-components';
export const Panel = styled.section`
  background: #fff;
  border: 1px solid #e5e7e9;
  border-radius: 8px;
  padding: 28px;
  @media (max-width: 650px) {
    padding: 20px;
  }
`;
export const PanelTitle = styled.div`
  margin-bottom: 24px;
  h2 {
    font-size: 22px;
    letter-spacing: -0.6px;
    font-weight: 600;
  }
  p {
    color: #67717b;
    font-size: 15px;
    line-height: 1.65;
    margin-top: 7px;
  }
`;
export const Row = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
`;
export const Stack = styled.div`
  display: grid;
  gap: 20px;
`;
export const Field = styled.label`
  display: grid;
  gap: 9px;
  color: #303940;
  font-size: 14px;
  font-weight: 500;
  input,
  textarea,
  select {
    border: 1px solid #d9dfe3;
    border-radius: 6px;
    padding: 12px 14px;
    color: #252c32;
    background: white;
    font: inherit;
    font-weight: 400;
    outline-offset: 2px;
    min-width: 0;
    width: 100%;
  }
  textarea {
    resize: vertical;
    min-height: 220px;
    line-height: 1.8;
    font-size: 15px;
  }
  input:focus,
  textarea:focus,
  select:focus {
    outline: 2px solid #6f818e;
    border-color: transparent;
  }
  small {
    font-size: 13px;
    font-weight: 400;
    color: #6d7780;
    line-height: 1.6;
  }
`;
const button = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 12px 18px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  min-height: 44px;
  transition:
    background 150ms,
    transform 150ms,
    box-shadow 150ms;
  &:active:not(:disabled) {
    transform: scale(0.98);
  }
  &:disabled {
    opacity: 0.48;
    cursor: not-allowed;
  }
  &:focus-visible {
    outline: 2px solid #8a9baa;
    outline-offset: 3px;
  }
`;
export const PrimaryButton = styled.button`
  ${button} background:#202326;
  color: white;
  &:hover:not(:disabled) {
    background: #39434d;
    box-shadow: 0 3px 8px #14202b14;
  }
`;
export const SecondaryButton = styled.button`
  ${button} background:#fff;
  border-color: #dce1e5;
  color: #38444e;
  &:hover:not(:disabled) {
    background: #f2f4f5;
  }
`;
export const QuietButton = styled.button`
  ${button} background:transparent;
  color: #5f6b75;
  padding: 8px 10px;
  &:hover:not(:disabled) {
    background: #e9edf0;
    color: #202326;
  }
`;
export const Tabs = styled.div`
  display: flex;
  gap: 4px;
  padding: 4px;
  background: #f0f2f4;
  border-radius: 6px;
  margin-bottom: 24px;
  width: fit-content;
  max-width: 100%;
  button {
    border: 0;
    background: transparent;
    color: #69737c;
    padding: 10px 14px;
    border-radius: 4px;
    font-size: 14px;
    transition:
      background 160ms,
      color 160ms;
  }
  button[aria-selected='true'] {
    background: white;
    color: #202326;
    box-shadow: 0 1px 4px #19232d12;
  }
  @media (max-width: 600px) {
    width: 100%;
    button {
      flex: 1;
      padding: 10px 8px;
    }
  }
`;
export const Tag = styled.span<{ $tone?: 'success' | 'warning' | 'neutral' }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  background: ${({ $tone }) => ($tone === 'success' ? '#edf4ef' : $tone === 'warning' ? '#f7f0df' : '#eef1f3')};
  color: ${({ $tone }) => ($tone === 'success' ? '#386249' : $tone === 'warning' ? '#886b30' : '#596773')};
`;
export const ErrorMessage = styled.div`
  border-radius: 6px;
  padding: 13px 16px;
  background: #faf0ee;
  border: 1px solid #ead5cf;
  color: #8b4439;
  font-size: 14px;
  line-height: 1.6;
`;
export const EmptyState = styled.div`
  padding: 40px 16px;
  text-align: center;
  color: #78838d;
  svg {
    margin-bottom: 16px;
  }
  h3 {
    color: #35424d;
    font-size: 18px;
    font-weight: 500;
    margin-bottom: 9px;
  }
  p {
    max-width: 360px;
    margin: auto;
    font-size: 14px;
    line-height: 1.8;
  }
`;
export const BottomBar = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  margin-top: 24px;
  flex-wrap: wrap;
  small {
    color: #6d7780;
    font-size: 13px;
    line-height: 1.6;
  }
`;
