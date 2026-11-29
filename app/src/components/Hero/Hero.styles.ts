import styled from 'styled-components';

export const HeroRoot = styled.section`
  &.hero {
    padding-top: 3.25rem;
    overflow: clip;
  }
  & .hero-inner {
    position: relative;
  }
  & .hero-index {
    font-size: 0.875rem;
    color: #60646b;
    line-height: 1.6;
  }
  &.hero h1 {
    font-family: var(--display);
    font-size: clamp(4.75rem, 10.8vw, 9.75rem);
    font-weight: 550;
    line-height: 1.02;
    letter-spacing: -0.055em;
    margin-top: 2.5rem;
    padding-bottom: 1.5rem;
  }
  & .headline-mask {
    display: block;
    overflow: hidden;
    padding-bottom: 0.12em;
    margin-bottom: -0.12em;
  }
  & .headline-mask > span {
    display: block;
    transform-origin: left bottom;
  }
  & .why-word {
    position: relative;
    display: inline-block;
    color: var(--ink);
    isolation: isolate;
  }
  & .why-word::before {
    content: '';
    position: absolute;
    inset: 17% -0.025em 11%;
    z-index: -1;
    background: var(--accent);
    transform: rotate(-1.5deg);
  }
  & .why-word > svg {
    position: absolute;
    left: -3%;
    bottom: -0.12em;
    width: 106%;
    height: 0.2em;
  }
  & .hero-baseline {
    padding: 1.5rem 0 3.75rem;
  }
  & .hero-description {
    max-width: 37rem;
  }
  & .hero-description p {
    font-size: 1.125rem;
    line-height: 1.65;
    letter-spacing: -0.02em;
    color: #60646b;
  }
  & .hero-actions {
    display: flex;
    align-items: center;
    gap: 1.75rem;
    flex-wrap: wrap;
    margin-top: 1.75rem;
  }
  & .hero-secondary {
    display: inline-flex;
    align-items: center;
    min-height: 3.25rem;
    font-size: 0.9375rem;
    text-decoration: underline;
    text-decoration-color: #b9bbc0;
    text-underline-offset: 6px;
    transition: text-decoration-color 0.2s;
  }
  & .hero-secondary:hover {
    text-decoration-color: #202226;
  }
  @media (min-width: 1600px) {
    &.hero h1 {
      font-size: 10.25rem;
    }
  }
  @media (max-width: 1150px) {
    &.hero h1 {
      font-size: 11.5vw;
    }
  }
  @media (max-width: 900px) {
    &.hero {
      padding-top: 2.5rem;
    }
  }
  @media (max-width: 900px) {
    &.hero h1 {
      font-size: 12.7vw;
    }
  }
  @media (max-width: 900px) {
    & .hero-description {
      max-width: 33rem;
    }
  }
  @media (max-width: 600px) {
    &.hero {
      padding-top: 2rem;
    }
  }
  @media (max-width: 600px) {
    & .hero-index {
      font-size: 0.8125rem;
    }
  }
  @media (max-width: 600px) {
    &.hero h1 {
      font-size: 12.8vw;
      margin-top: 2rem;
    }
  }
  @media (max-width: 600px) {
    & .hero-baseline {
      padding: 1rem 0 2.5rem;
    }
  }
  @media (max-width: 600px) {
    & .hero-description p {
      font-size: 1rem;
      line-height: 1.7;
    }
  }
  @media (max-width: 600px) {
    & .hero-actions {
      gap: 1.25rem;
      margin-top: 1.375rem;
    }
  }
  @media (max-width: 600px) {
    & .hero-secondary {
      font-size: 0.875rem;
    }
  }
`;
