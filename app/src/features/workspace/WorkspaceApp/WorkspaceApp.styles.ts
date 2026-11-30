import styled from 'styled-components';
export const WorkspaceRoot = styled.div`
  min-height: 100dvh;
  display: flex;
  background: #f7f8f8;
  color: #222629;
  font-family: 'Geist', sans-serif;
  --display: 'Geist', sans-serif;
  button,
  input,
  textarea,
  select {
    font-family: inherit;
  }
  button,
  a {
    outline-offset: 4px;
  }
  button:focus-visible,
  a:focus-visible {
    outline: 2px solid #555e66;
  }
  .workspace-body {
    min-width: 0;
    flex: 1;
  }
  .workspace-topbar {
    height: 64px;
    padding: 0 40px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    background: #fff;
    border-bottom: 1px solid #e8eaeb;
  }
  .workspace-topbar > div:first-child {
    display: flex;
    gap: 12px;
    align-items: center;
    color: #747b80;
    font-size: 14px;
  }
  .workspace-topbar strong {
    font-weight: 500;
    color: #30363b;
  }
  .workspace-topbar .mobile-new {
    display: none;
  }
  main {
    max-width: 1280px;
    padding: 38px 40px 24px;
    margin: 0 auto;
    outline: none;
  }
  .workspace-intro {
    margin-bottom: 30px;
  }
  .workspace-intro > span {
    display: none;
  }
  h1 {
    font-size: 30px;
    font-weight: 600;
    letter-spacing: -1px;
    line-height: 1.2;
  }
  .workspace-intro > p {
    font-size: 15px;
    color: #636b72;
    line-height: 1.7;
    margin-top: 8px;
  }
  .connection-notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    padding: 14px 18px;
    border: 1px solid #d9dee1;
    background: #fff;
    border-radius: 8px;
    font-size: 14px;
    line-height: 1.7;
    color: #4e555c;
    margin-bottom: 20px;
  }
  .connection-notice button {
    background: transparent;
    border: 0;
    text-decoration: underline;
    color: #23282c;
    font-size: 14px;
  }
  .workspace-error {
    margin-bottom: 20px;
  }
  .opening-run {
    display: flex;
    gap: 9px;
    align-items: center;
    color: #636b72;
    font-size: 14px;
    margin: 12px 0 20px;
  }
  .workspace-footer {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 32px 0 4px;
    color: #737a80;
    font-size: 12px;
  }
  .workspace-footer > span:first-child {
    font-weight: 600;
  }
  .workspace-skip {
    position: fixed;
    z-index: 100;
    top: -100px;
    left: 250px;
    background: #202326;
    color: white;
    padding: 12px 18px;
    border-radius: 5px;
    font-size: 14px;
  }
  .workspace-skip:focus {
    top: 16px;
  }
  @media (max-width: 1100px) {
    main {
      padding: 30px 28px 20px;
    }
    .workspace-topbar {
      padding-inline: 28px;
    }
  }
  @media (max-width: 850px) {
    display: block;
    .workspace-topbar {
      height: 56px;
      padding: 0 22px;
    }
    .workspace-topbar .mobile-new {
      display: inline-flex;
    }
    main {
      padding: 28px 22px 18px;
    }
    .workspace-skip {
      left: 16px;
    }
  }
  @media (max-width: 500px) {
    main {
      padding: 24px 16px 16px;
    }
    h1 {
      font-size: 27px;
    }
    .workspace-topbar {
      padding-inline: 16px;
    }
    .workspace-topbar > div:last-child {
      gap: 0;
      flex-wrap: nowrap;
    }
    .workspace-topbar > div:last-child > span,
    .workspace-topbar > div:first-child > span,
    .workspace-topbar > div:first-child > svg {
      display: none;
    }
    .workspace-footer > span:last-child {
      max-width: 180px;
      text-align: right;
      line-height: 1.7;
    }
  }
`;
