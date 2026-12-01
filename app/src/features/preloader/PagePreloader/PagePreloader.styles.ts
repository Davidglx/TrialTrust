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
