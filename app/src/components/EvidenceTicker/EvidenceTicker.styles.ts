import styled from 'styled-components';

export const TickerRoot = styled.section`
  &.evidence-ticker {
    display: block;
    border: 1px solid #dce0e4;
    background: #ffffff;
    margin-bottom: 5rem;
    overflow: hidden;
    border-radius: 8px;
  }
  & .ticker-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1.5rem;
    background: #ffffff;
    padding: 1.25rem 1.75rem;
  }
  & .ticker-heading > div {
    display: flex;
    align-items: baseline;
    gap: 1rem;
    flex-wrap: wrap;
  }
  & .ticker-heading strong {
    font-size: 1rem;
    font-weight: 500;
    letter-spacing: -0.025em;
  }
  & .ticker-heading > div > span {
    font-size: 0.8125rem;
    color: #757b83;
  }
  & .ticker-heading > a {
    font-size: 0.875rem;
    white-space: nowrap;
    text-decoration: underline;
    text-underline-offset: 5px;
    text-decoration-color: #a8adb4;
  }
  & .ticker-heading > a:hover {
    text-decoration-color: #202226;
  }
  & .ticker-findings {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  & .ticker-finding {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1.75rem 1.5rem;
    transition: background 0.25s;
  }
  & .ticker-finding + .ticker-finding {
    border-left: 1px solid #e3e6e9;
  }
  & .ticker-finding:hover {
    background: #f8fafb;
  }
  & .finding-illustration {
    width: 88px;
    height: 88px;
    color: #202226;
    flex-shrink: 0;
  }
  & .finding-copy {
    min-width: 0;
  }
  & .finding-copy > strong {
    display: block;
    font-size: 1rem;
    line-height: 1.4;
    font-weight: 500;
    letter-spacing: -0.025em;
  }
  & .finding-copy > span:not(.finding-status) {
    display: block;
    font-size: 0.875rem;
    line-height: 1.55;
    color: #6a6b60;
    margin-top: 0.375rem;
  }
  & .finding-status {
    display: inline-flex;
    gap: 0.375rem;
    align-items: center;
    margin-top: 0.875rem;
    font-size: 0.8125rem;
    line-height: 1.4;
    color: #725b17;
  }
  & .finding-status.is-supported {
    color: #45644f;
  }
  @media (max-width: 1150px) {
    & .ticker-finding {
      padding: 1.5rem 1rem;
      gap: 0.5rem;
    }
  }
  @media (max-width: 1150px) {
    & .finding-illustration {
      width: 68px;
      height: 76px;
    }
  }
  @media (max-width: 900px) {
    & .ticker-heading {
      padding: 1.125rem 1.25rem;
    }
  }
  @media (max-width: 900px) {
    & .ticker-heading > div {
      display: block;
    }
  }
  @media (max-width: 900px) {
    & .ticker-heading > div > span {
      display: block;
      margin-top: 0.375rem;
    }
  }
  @media (max-width: 900px) {
    & .ticker-finding {
      flex-direction: column;
      align-items: start;
      padding: 1.25rem;
      gap: 0.875rem;
    }
  }
  @media (max-width: 900px) {
    & .finding-illustration {
      width: 80px;
      height: 80px;
    }
  }
  @media (max-width: 600px) {
    &.evidence-ticker {
      margin-bottom: 3rem;
    }
  }
  @media (max-width: 600px) {
    & .ticker-heading {
      flex-direction: column;
      align-items: start;
      gap: 0.875rem;
      padding: 1.25rem;
    }
  }
  @media (max-width: 600px) {
    & .ticker-findings {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 600px) {
    & .ticker-finding {
      flex-direction: row;
      align-items: center;
      gap: 1rem;
      padding: 1.25rem;
    }
  }
  @media (max-width: 600px) {
    & .ticker-finding + .ticker-finding {
      border-left: 0;
      border-top: 1px solid #e3e6e9;
    }
  }
  @media (max-width: 600px) {
    & .finding-illustration {
      width: 78px;
      height: 84px;
    }
  }
  @media (max-width: 600px) {
    & .finding-copy > strong {
      font-size: 1rem;
    }
  }
  @media (max-width: 600px) {
    & .finding-copy > span:not(.finding-status) {
      font-size: 0.875rem;
    }
  }

  & .ticker-heading {
    border-bottom: 1px solid #e3e6e9;
  }
  & .ticker-findings {
    position: relative;
    overflow: hidden;
  }
  & .evidence-scanner {
    position: absolute;
    pointer-events: none;
    top: 0;
    bottom: 0;
    width: 2px;
    background: #edca23;
    box-shadow:
      -12px 0 25px 10px #ffda2412,
      10px 0 25px 8px #ffda2410;
    z-index: 2;
    transition: left 0.18s ease-out;
  }

  & .finding-illustration {
    transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
  }
  & .ticker-finding:hover .finding-illustration {
    transform: translateY(-4px) rotate(-2deg);
  }
`;
