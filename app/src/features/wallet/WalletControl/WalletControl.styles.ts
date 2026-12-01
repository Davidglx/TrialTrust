import styled from 'styled-components';
export const ControlRoot = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #5a7180;
  padding: 6px 9px;
  border: 1px solid #e0e7eb;
  border-radius: 5px;
  font-size: 12px;
  background: #fff;
  button {
    display: grid;
    place-items: center;
    padding: 4px;
    border: 0;
    background: transparent;
    color: #738792;
    cursor: pointer;
  }
  button:hover {
    color: #243d4d;
  }
  @media (max-width: 500px) {
    font-size: 11px;
    gap: 5px;
  }
`;
