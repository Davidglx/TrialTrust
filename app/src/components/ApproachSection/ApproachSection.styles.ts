import styled from 'styled-components';

export const ApproachRoot = styled.section`
  &.approach-section {
    padding-top: 52px;
    padding-bottom: 90px;
    border-top: 1px solid #ccced1;
  }
  & .approach-heading {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 50px;
    margin-block: 65px 48px;
  }
  & .approach-heading h2 {
    font-family: var(--display);
    font-size: clamp(54px, 6.4vw, 92px);
    font-weight: 500;
    letter-spacing: -0.06em;
    line-height: 0.98;
  }
  & .approach-heading > p {
    font-size: 14px;
    line-height: 1.8;
    color: #828487;
  }
  & .principles {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border-top: 1px solid var(--line);
  }
  & .principle {
    padding: 28px 32px 26px 0;
  }
  & .principle + .principle {
    border-left: 1px solid var(--line);
    padding-left: 32px;
  }
  & .principle-number {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--display);
    font-size: 76px;
    font-weight: 400;
    letter-spacing: -0.07em;
    color: #c6c8cb;
    line-height: 1;
  }
  & .principle-number > span {
    font-family: var(--mono);
    font-size: 23px;
    color: #95979a;
    transition:
      transform 0.35s,
      color 0.35s;
  }
  & .principle:hover .principle-number > span {
    transform: translate(5px, -5px);
    color: var(--accent);
  }
  & .principle h3 {
    font-family: var(--display);
    font-size: 25px;
    font-weight: 500;
    letter-spacing: -0.04em;
    margin-top: 39px;
  }
  & .principle > p {
    font-size: 12px;
    line-height: 1.8;
    color: #838588;
    margin-top: 17px;
    max-width: 300px;
  }
  & .principle-note {
    display: block;
    font-family: var(--mono);
    font-size: 8px;
    color: #97999c;
    margin-top: 30px;
    letter-spacing: 0.04em;
  }
  @media (max-width: 900px) {
    &.approach-section {
      padding-top: 35px;
      padding-bottom: 65px;
    }
  }
  @media (max-width: 900px) {
    & .approach-heading {
      margin-top: 44px;
    }
  }
  @media (max-width: 900px) {
    & .approach-heading h2 {
      font-size: 65px;
    }
  }
  @media (max-width: 900px) {
    & .approach-heading > p {
      font-size: 12px;
    }
  }
  @media (max-width: 900px) {
    & .principle {
      padding-right: 20px;
    }
  }
  @media (max-width: 900px) {
    & .principle + .principle {
      padding-left: 20px;
    }
  }
  @media (max-width: 900px) {
    & .principle-number {
      font-size: 58px;
    }
  }
  @media (max-width: 900px) {
    & .principle h3 {
      font-size: 22px;
    }
  }
  @media (max-width: 900px) {
    & .principle > p {
      font-size: 12px;
    }
  }
  @media (max-width: 900px) {
    & .principle-note {
      font-size: 7px;
      line-height: 1.8;
    }
  }
  @media (max-width: 600px) {
    &.approach-section {
      padding-top: 28px;
      padding-bottom: 50px;
    }
  }
  @media (max-width: 600px) {
    & .approach-heading {
      align-items: start;
      flex-direction: column;
      gap: 23px;
      margin-block: 37px 30px;
    }
  }
  @media (max-width: 600px) {
    & .approach-heading h2 {
      font-size: clamp(48px, 11vw, 65px);
    }
  }
  @media (max-width: 600px) {
    & .principles {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 600px) {
    & .principle,
    & .principle + .principle {
      border-left: 0;
      border-bottom: 1px solid var(--line);
      padding: 25px 0;
      display: grid;
      grid-template-columns: 65px 1fr;
      gap: 0 23px;
    }
  }
  @media (max-width: 600px) {
    & .principle-number {
      grid-row: 1 / 4;
      font-size: 48px;
      align-items: start;
    }
  }
  @media (max-width: 600px) {
    & .principle-number > span {
      display: none;
    }
  }
  @media (max-width: 600px) {
    & .principle h3 {
      margin: 0;
      font-size: 24px;
    }
  }
  @media (max-width: 600px) {
    & .principle p {
      font-size: 12px;
      margin-top: 12px;
      max-width: none;
    }
  }
  @media (max-width: 600px) {
    & .principle-note {
      margin-top: 19px;
      font-size: 7px;
    }
  }

  & .principle-note {
    font-family: 'Geist', sans-serif;
    font-size: 12px;
    letter-spacing: 0;
  }
`;
