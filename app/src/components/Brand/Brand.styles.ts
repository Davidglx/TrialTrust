import styled from 'styled-components';

export const BrandLink = styled.a`
  &.brand {
    display: inline-flex;
    align-items: center;
    gap: 0.75rem;
    font-family: 'Geist', sans-serif;
    font-size: 1.625rem;
    line-height: 1;
    letter-spacing: -0.055em;
    font-weight: 600;
  }
  &.brand svg {
    width: 42px;
    height: 42px;
  }
  @media (max-width: 600px) {
    &.brand {
      gap: 0.625rem;
      font-size: 1.375rem;
    }
  }
  @media (max-width: 600px) {
    &.brand svg {
      width: 36px;
      height: 36px;
    }
  }
`;
