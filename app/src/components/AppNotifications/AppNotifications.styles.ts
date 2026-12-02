import styled from 'styled-components';

export const NotificationsRoot = styled.div`
  --toastify-font-family: 'Geist', sans-serif;
  --toastify-toast-width: min(360px, calc(100vw - 32px));
  --toastify-toast-min-height: 54px;
  --toastify-toast-padding: 14px 40px 14px 15px;
  --toastify-toast-bd-radius: 8px;
  --toastify-toast-shadow: 0 8px 28px #20262924;
  --toastify-color-light: #fff;
  --toastify-text-color-light: #202629;
  --toastify-color-info: #4f6776;
  --toastify-color-success: #2d6b4f;
  --toastify-color-warning: #8a6a28;
  --toastify-color-error: #a34332;

  .Toastify__toast {
    border: 1px solid #dde4e7;
    border-inline-start: 3px solid var(--toastify-color-info);
    font-size: 13px;
    line-height: 1.5;
  }
  .Toastify__toast--success {
    border-inline-start-color: var(--toastify-color-success);
  }
  .Toastify__toast--warning {
    border-inline-start-color: var(--toastify-color-warning);
  }
  .Toastify__toast--error {
    border-inline-start-color: var(--toastify-color-error);
  }
  .Toastify__close-button {
    top: 50%;
    right: 13px;
    transform: translateY(-50%);
    color: #52616b;
    opacity: 1;
  }
  @media (max-width: 480px) {
    .Toastify__toast-container--bottom-right {
      width: var(--toastify-toast-width);
      left: auto;
      right: 16px;
      bottom: max(16px, env(safe-area-inset-bottom));
    }
    .Toastify__toast {
      margin-bottom: 8px;
      border-radius: var(--toastify-toast-bd-radius);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .Toastify__toast {
      animation-duration: 1ms;
      transition-duration: 1ms;
    }
  }
`;
