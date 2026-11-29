import styled from 'styled-components';

export const SculptureRoot = styled.div`
  &.evidence-sculpture {
    width: 280px;
    height: 280px;
    position: absolute;
    right: 0;
    top: 110px;
    cursor: grab;
  }
  &.evidence-sculpture canvas {
    width: 280px;
    height: 280px;
    display: block;
  }
  @media (max-width: 1250px) {
    &.evidence-sculpture {
      right: -20px;
      top: 85px;
      width: 230px;
      height: 230px;
    }
  }
  @media (max-width: 1250px) {
    &.evidence-sculpture canvas {
      width: 230px;
      height: 230px;
    }
  }
  @media (max-width: 1050px) {
    &.evidence-sculpture {
      display: none;
    }
  }
`;
