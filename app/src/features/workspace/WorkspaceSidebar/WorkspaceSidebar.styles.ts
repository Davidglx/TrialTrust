import styled from 'styled-components';
export const SidebarRoot = styled.aside<{ $historyOpen: boolean }>`
  position: sticky;
  top: 0;
  height: 100dvh;
  width: 224px;
  flex-shrink: 0;
  background: #fff;
  color: #565d63;
  padding: 24px 16px;
  border-right: 1px solid #e4e7e9;
  display: flex;
  flex-direction: column;
  .mobile-history {
    display: none;
  }
  .workspace-brand {
    display: flex;
    gap: 9px;
    align-items: center;
    color: #202326;
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.8px;
    padding: 0 8px;
  }
  .workspace-brand svg {
    width: 30px;
    height: 30px;
  }
  .workspace-label {
    font-size: 12px;
    color: #70787e;
    margin: 14px 0 28px;
    padding: 0 8px;
  }
  .new-case {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    width: 100%;
    padding: 11px;
    border: 1px solid #202326;
    border-radius: 6px;
    background: #202326;
    color: #fff;
    font-size: 14px;
    transition:
      background 140ms,
      transform 140ms;
  }
  .new-case:hover:not(:disabled) {
    background: #3d4246;
  }
  .new-case:active:not(:disabled) {
    transform: scale(0.98);
  }
  button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  nav {
    display: grid;
    gap: 5px;
    margin-top: 26px;
  }
  nav button {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    text-align: left;
    background: none;
    border: 0;
    padding: 12px 10px;
    border-radius: 5px;
    color: #555e65;
    font-size: 14px;
    transition:
      background 140ms,
      color 140ms;
  }
  nav button[aria-current] {
    background: #f0f1f1;
    color: #202326;
    font-weight: 600;
  }
  nav button:hover:not(:disabled) {
    background: #f4f5f5;
    color: #202326;
  }
  .current-mark {
    width: 3px;
    height: 18px;
    background: #dac031;
    border-radius: 2px;
    position: absolute;
    left: -16px;
  }
  .recent-heading {
    font-size: 12px;
    font-weight: 500;
    color: #747b81;
    margin: 38px 10px 12px;
  }
  .recent-runs {
    overflow: auto;
    min-height: 40px;
  }
  .recent-runs > p {
    font-size: 13px;
    line-height: 1.8;
    color: #777e84;
    padding: 0 10px;
  }
  .recent-runs > button {
    padding: 12px 10px;
    border: 0;
    background: transparent;
    border-radius: 5px;
    width: 100%;
    text-align: left;
    transition: background 140ms;
  }
  .recent-runs > button:hover:not(:disabled) {
    background: #f2f4f4;
  }
  .recent-runs button > div {
    display: grid;
    gap: 7px;
  }
  .recent-runs button > div > span:first-child {
    font-size: 13px;
    font-weight: 500;
    color: #32383d;
  }
  .run-state {
    font-size: 12px;
    color: #6a737a;
  }
  .run-state.completed {
    color: #397254;
  }
  .run-state.failed {
    color: #a14636;
  }
  .recent-runs small {
    display: block;
    font-size: 12px;
    color: #7a8187;
    margin-top: 5px;
  }
  .sidebar-bottom {
    margin-top: auto;
    padding-top: 24px;
  }
  .backend-status {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    color: #656e75;
    padding: 0 4px;
  }
  .backend-status > button {
    background: none;
    border: 0;
    color: #656e75;
    display: grid;
    place-items: center;
    padding: 8px;
    margin-left: auto;
  }
  .connection-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #8c9297;
  }
  .connection-dot.online {
    background: #55856a;
  }
  .connection-dot.offline,
  .connection-dot.unauthorized {
    background: #b3893c;
  }
  .return-link {
    display: block;
    font-size: 13px;
    color: #5b6369;
    margin-top: 16px;
    padding-left: 4px;
  }
  .return-link:hover {
    color: #202326;
    text-decoration: underline;
  }
  @media (max-width: 850px) {
    position: relative;
    width: 100%;
    height: auto;
    padding: 18px 22px;
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 16px;
    border-right: 0;
    border-bottom: 1px solid #e4e7e9;
    .workspace-label,
    .sidebar-bottom,
    .new-case {
      display: none;
    }
    .mobile-history {
      display: flex;
      align-items: center;
      gap: 7px;
      justify-self: end;
      align-self: center;
      background: #f1f3f3;
      color: #363e44;
      padding: 10px 12px;
      border: 0;
      border-radius: 5px;
      font-size: 14px;
    }
    .recent-heading,
    .recent-runs {
      display: ${({ $historyOpen }) => ($historyOpen ? 'block' : 'none')};
      grid-column: 1/-1;
      margin: 0;
    }
    .recent-heading {
      grid-row: 3;
    }
    .recent-runs {
      max-height: 200px;
      grid-row: 4;
    }
    nav {
      grid-column: 1/-1;
      display: flex;
      margin: 0;
      gap: 4px;
      justify-content: space-between;
    }
    nav button {
      justify-content: center;
      gap: 8px;
      padding: 10px 8px;
      font-size: 13px;
    }
    .workspace-brand {
      padding: 0;
    }
    nav .current-mark {
      display: none;
    }
  }
  @media (max-width: 460px) {
    padding: 16px;
    nav button {
      font-size: 12px;
      gap: 5px;
      padding: 10px 4px;
    }
    nav svg {
      display: none;
    }
  }
`;
