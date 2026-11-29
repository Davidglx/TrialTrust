import styled from 'styled-components';

export const SampleAnchor = styled.a`
  &.sample-link {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    min-height: 3.25rem;
    padding: 0.75rem 1.5rem;
    border: 1px solid transparent;
    border-radius: 4px;
    background: var(--accent);
    color: #202226;
    font-size: 0.9375rem;
    font-weight: 500;
    white-space: nowrap;
    transition:
      background 0.2s,
      transform 0.2s;
  }
  &.sample-link:hover {
    background: #f5cf0b;
    transform: translateY(-2px);
  }
  &.sample-link:active {
    transform: translateY(0);
  }
  @media (max-width: 600px) {
    &.sample-link {
      font-size: 0.875rem;
    }
  }
`;
