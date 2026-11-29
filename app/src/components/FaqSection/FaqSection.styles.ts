import styled from 'styled-components';

export const FaqRoot = styled.section`
  &.faq-section {
    display: grid;
    grid-template-columns: 1fr 1.3fr;
    gap: 100px;
    padding-bottom: 105px;
  }
  &.faq-section h2 {
    font-family: var(--display);
    font-size: 44px;
    letter-spacing: -0.05em;
    line-height: 1.1;
    font-weight: 500;
    margin-top: 18px;
  }
  @media (max-width: 1150px) {
    &.faq-section {
      gap: 60px;
    }
  }
  @media (max-width: 900px) {
    &.faq-section {
      grid-template-columns: 1fr 1.5fr;
      gap: 40px;
      padding-bottom: 70px;
    }
  }
  @media (max-width: 900px) {
    &.faq-section h2 {
      font-size: 36px;
    }
  }
  @media (max-width: 600px) {
    &.faq-section {
      grid-template-columns: 1fr;
      gap: 25px;
      padding-bottom: 50px;
    }
  }
  @media (max-width: 600px) {
    &.faq-section h2 {
      font-size: 36px;
      margin-top: 12px;
    }
  }
  & .questions {
    align-self: start;
  }
  & .faq-item {
    position: relative;
    border-bottom: 1px solid #dadfe2;
    border-radius: 6px;
    transition:
      background-color 140ms ease-out,
      border-color 140ms ease-out;
  }
  & .faq-item:first-child {
    border-top: 1px solid #dadfe2;
  }
  & .faq-item h3 {
    margin: 0;
    font-size: inherit;
    font-weight: 400;
  }
  & .faq-question {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    width: 100%;
    padding: 18px 14px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #29323a;
    cursor: pointer;
    text-align: left;
    font-size: 14px;
    line-height: 1.6;
    font-weight: 400;
    transition:
      color 120ms ease-out,
      background-color 120ms ease-out;
  }
  & .faq-question > span:first-child {
    flex: 1;
  }
  & .faq-toggle {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 5px;
    color: #74818c;
    background: transparent;
    flex-shrink: 0;
    transition:
      background-color 120ms ease-out,
      color 120ms ease-out,
      transform 100ms ease-out;
  }
  & .faq-item.is-open {
    background: #eef0f1;
    border-color: transparent;
  }
  & .faq-item.is-open .faq-question {
    color: #26333e;
  }
  & .faq-item.is-open .faq-toggle {
    background: #dde3e7;
    color: #445e70;
  }
  & .faq-question:active {
    background: #e1e6e9;
  }
  & .faq-question:active .faq-toggle {
    transform: scale(0.9);
    background: #cfd9e0;
  }
  & .faq-question:focus-visible {
    outline: 2px solid #58758a;
    outline-offset: -2px;
  }
  & .faq-answer {
    overflow: hidden;
  }
  & .faq-answer-content {
    padding: 0 56px 22px 14px;
  }
  & .faq-answer p {
    margin: 0;
    padding: 0;
    font-size: 14px;
    line-height: 1.8;
    color: #616f7a;
  }
  @media (hover: hover) and (pointer: fine) {
    & .faq-item:not(.is-open) .faq-question:hover {
      background: #f0f2f3;
      color: #26333e;
    }
  }
  @media (hover: hover) and (pointer: fine) {
    & .faq-question:hover .faq-toggle {
      color: #445e70;
      background: #e0e6ea;
    }
  }
  @media (max-width: 600px) {
    & .faq-question {
      padding: 17px 12px;
      font-size: 14px;
      gap: 12px;
    }
  }
  @media (max-width: 600px) {
    & .faq-answer-content {
      padding: 0 24px 20px 12px;
    }
  }
  @media (max-width: 600px) {
    & .faq-answer p {
      font-size: 13px;
      line-height: 1.8;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .faq-item,
    & .faq-question,
    & .faq-toggle {
      transition: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .faq-question:active .faq-toggle {
      transform: none;
    }
  }

  & .faq-active-marker {
    position: absolute;
    top: 23px;
    left: 0;
    height: 18px;
    width: 2px;
    border-radius: 2px;
    background: #708795;
    transform-origin: top;
  }
  & .faq-answer p + p {
    margin-top: 0.75rem;
  }
  & .faq-source {
    display: inline-block;
    margin-top: 0.875rem;
    font-size: 12px;
    color: #485e6d;
    text-decoration: underline;
    text-decoration-color: #a9b3bb;
    text-underline-offset: 4px;
  }
  & .faq-source:hover {
    color: #202c35;
    text-decoration-color: currentColor;
  }
`;
