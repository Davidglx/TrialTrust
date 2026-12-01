import styled from 'styled-components';
export const PreloaderRoot = styled.div`
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #1d2125;
  color: #f5f5ef;
  isolation: isolate;
  font-family: 'Geist', sans-serif;
  .preloader-stage {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px;
    margin-top: -24px;
  }
  .preloader-flask {
    position: relative;
  }
  .preloader-wordmark {
    display: flex;
    overflow: hidden;
    padding: 0 4px 6px;
    margin-top: 25px;
    font-size: clamp(36px, 4.5vw, 48px);
    line-height: 1.15;
    letter-spacing: -0.065em;
    font-weight: 500;
  }
  .preloader-wordmark > span {
    display: inline-block;
  }
  .preloader-caption {
    position: absolute;
    bottom: max(32px, 7vh);
    font-size: 12px;
    color: #a9b0b4;
    letter-spacing: -0.1px;
  }
  @media (max-width: 600px) {
    .preloader-wordmark {
      font-size: 38px;
      margin-top: 20px;
    }
  }
  @media (max-height: 500px) {
    .preloader-wordmark {
      font-size: 30px;
      margin-top: 10px;
    }
    .preloader-caption {
      bottom: 16px;
      font-size: 11px;
    }
  }
`;

export const MixerRoot = styled.svg`
  display: block;
  width: 210px;
  height: auto;
  overflow: visible;
  filter: drop-shadow(0 10px 25px #00000013);
  @media (max-width: 600px) {
    width: 175px;
  }
  @media (max-height: 500px) {
    width: 125px;
  }
`;
export const SceneRoot = styled.div`
  width: 340px;
  height: 370px;
  display: grid;
  place-items: center;
  canvas {
    width: 100%;
    height: 100%;
    display: block;
  }
  canvas[hidden] {
    display: none;
  }
  @media (max-width: 600px) {
    width: 280px;
    height: 320px;
  }
  @media (max-height: 500px) {
    width: 210px;
    height: 220px;
  }
`;

export const QuickPreloaderRoot = styled.div`
  position: fixed;
  inset: 0;
  z-index: 10000;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  background: #f6f7f8;
  color: #20292e;
  .quick-loader-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px;
  }
  .quick-loader-mark {
    position: relative;
    width: 64px;
    height: 64px;
    margin-bottom: 18px;
  }
  .quick-loader-mark::after {
    content: '';
    position: absolute;
    bottom: -8px;
    left: 12px;
    right: 12px;
    height: 4px;
    border-radius: 50%;
    background: #20292e12;
    animation: quick-shadow 1.1s ease-in-out infinite;
  }
  .quick-loader-mark svg {
    width: 64px;
    height: 64px;
    overflow: visible;
    animation: quick-mix 1.1s ease-in-out infinite;
    transform-origin: 50% 80%;
  }
  .quick-loader-mark circle {
    transform-box: fill-box;
    transform-origin: center;
    animation: quick-bubble 1.1s ease-in-out infinite;
  }
  .quick-loader-mark circle:nth-child(2) {
    animation-delay: -0.18s;
  }
  .quick-loader-mark circle:nth-child(3) {
    animation-delay: -0.36s;
  }
  .quick-loader-name {
    font-size: 24px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -1px;
  }
  .quick-loader-caption {
    margin-top: 9px;
    font-size: 13px;
    color: #74818a;
  }
  @keyframes quick-mix {
    0%,
    100% {
      transform: translateY(0) rotate(-3deg);
    }
    50% {
      transform: translateY(-3px) rotate(3deg);
    }
  }
  @keyframes quick-bubble {
    0%,
    100% {
      transform: translateY(0) scale(1);
    }
    45% {
      transform: translateY(-2px) scale(0.88);
    }
    70% {
      transform: translateY(0.5px) scale(1.05);
    }
  }
  @keyframes quick-shadow {
    0%,
    100% {
      transform: scaleX(1);
      opacity: 1;
    }
    50% {
      transform: scaleX(0.85);
      opacity: 0.55;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .quick-loader-mark svg,
    .quick-loader-mark circle,
    .quick-loader-mark::after {
      animation: none;
    }
  }
`;
