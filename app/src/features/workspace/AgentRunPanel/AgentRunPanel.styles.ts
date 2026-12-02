import styled from 'styled-components';
export const RunRoot = styled.div`
  display: grid;
  gap: 24px;
  .run-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    flex-wrap: wrap;
  }
  .eyebrow {
    font-family: var(--mono);
    font-size: 12px;
    letter-spacing: 1px;
    color: #6c757d;
  }
  h2 {
    font-size: 27px;
    font-weight: 500;
    letter-spacing: -0.8px;
    margin-top: 12px;
  }
  .run-heading p {
    font-size: 13px;
    color: #68737b;
    margin-top: 10px;
  }
  .run-heading p span {
    font-family: var(--mono);
  }
  .run-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-top: 28px;
  }
  .cancel-run {
    color: #b74336;
  }
  .cancel-run:hover:not(:disabled) {
    background: #fcf0ed;
    color: #96372c;
  }
  .cancel-run:focus-visible {
    outline: 2px solid #b74336;
    outline-offset: 2px;
  }
  .run-actions > span {
    font-size: 12px;
    color: #68737b;
  }
  .events-heading {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 22px;
  }
  .events-heading h3 {
    font-size: 17px;
    font-weight: 500;
  }
  .events-heading > span {
    color: #6c757d;
    font-size: 12px;
  }
  .run-failure {
    display: flex;
    gap: 13px;
    align-items: start;
    background: #fbf2ed;
    border: 1px solid #ecdccc;
    border-radius: 12px;
    padding: 20px;
    color: #8a633f;
    font-size: 14px;
    line-height: 1.7;
  }
  .run-failure strong {
    font-weight: 500;
  }
  .run-failure p {
    color: #927a66;
    font-size: 13px;
    margin-top: 6px;
  }
`;
export const EventList = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  li {
    display: flex;
    gap: 14px;
    align-items: start;
    padding: 13px 0;
    position: relative;
  }
  li:not(:last-child)::after {
    content: '';
    position: absolute;
    left: 12px;
    top: 37px;
    bottom: -12px;
    width: 1px;
    background: #e4e9ec;
  }
  .event-marker {
    width: 25px;
    height: 25px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #edf2ee;
    color: #72907b;
    flex-shrink: 0;
    z-index: 1;
  }
  .event-marker.working {
    background: #edf0f1;
    color: #607f95;
  }
  p {
    font-size: 14px;
    line-height: 1.65;
    color: #303a42;
  }
  li > div > span {
    font-size: 12px;
    color: #68737b;
    display: block;
    margin-top: 4px;
  }
  time {
    margin-left: auto;
    color: #6a747c;
    font-family: var(--mono);
    font-size: 12px;
    white-space: nowrap;
    padding-top: 6px;
  }
  @media (max-width: 550px) {
    time {
      display: none;
    }
  }
`;
