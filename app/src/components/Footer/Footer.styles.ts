import styled from 'styled-components';

export const FooterRoot = styled.footer`
  &.site-footer {
    background: #ffda24;
    color: #212326;
    padding-top: 33px;
  }
  & .footer-overline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--mono);
    font-size: 9px;
    letter-spacing: 0.03em;
  }
  & .footer-bottom {
    display: flex;
    align-items: center;
    gap: 30px;
    padding-block: 25px 30px;
    border-top: 1px solid #2f31344d;
  }
  & .footer-bottom > span {
    font-family: var(--mono);
    font-size: 8px;
    opacity: 0.7;
  }
  & .footer-bottom > span:first-of-type {
    margin-right: auto;
  }
  & .footer-bottom > a:not(.brand) {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 11px;
  }
  @media (max-width: 900px) {
    & .footer-bottom > span:first-of-type {
      display: none;
    }
  }
  @media (max-width: 900px) {
    & .footer-bottom > a:not(.brand) {
      margin-left: auto;
    }
  }
  @media (max-width: 600px) {
    &.site-footer {
      padding-top: 25px;
    }
  }
  @media (max-width: 600px) {
    & .footer-overline {
      font-size: 7px;
    }
  }
  @media (max-width: 600px) {
    & .footer-overline > svg {
      width: 22px;
    }
  }
  @media (max-width: 600px) {
    & .footer-bottom > span:last-child {
      width: 100%;
      font-size: 8px;
    }
  }
  @media (max-width: 600px) {
    & .footer-bottom > a:not(.brand) {
      font-size: 10px;
      gap: 7px;
    }
  }

  & .footer-overline {
    font-family: 'Geist', sans-serif;
    font-size: 12px;
    letter-spacing: 0;
  }
  & .footer-bottom .brand {
    font-size: 1.5rem;
  }
  & .footer-bottom .brand svg {
    width: 36px;
    height: 36px;
  }
  & .footer-overline > svg {
    width: 42px;
    height: 42px;
  }
  @media (max-width: 600px) {
    & .footer-bottom .brand {
      font-size: 1.375rem;
    }
  }
  &.site-footer .sample-link {
    background: #202226;
    color: #fff;
  }
  &.site-footer .sample-link:hover {
    background: #3b3e43;
  }
  &.site-footer {
    background: #181c21;
    color: #eef1f3;
    padding-top: 2rem;
    overflow: hidden;
  }
  &.site-footer .footer-overline {
    font-family: 'Geist', sans-serif;
    font-size: 12px;
    letter-spacing: 0;
    color: #a8b2bd;
  }
  & .footer-overline > span:last-child {
    font-size: 11px;
    color: #788692;
  }
  & .footer-close {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    align-items: center;
    gap: 5rem;
    padding: 3.5rem 0 4rem;
  }
  & .footer-message h2 {
    font-family: var(--display);
    font-weight: 500;
    font-size: clamp(3.5rem, 6vw, 5.75rem);
    letter-spacing: -0.055em;
    line-height: 1.04;
  }
  & .footer-headline-line {
    display: block;
    overflow: hidden;
    padding-bottom: 0.08em;
  }
  & .footer-headline-line > span {
    display: block;
  }
  & .footer-headline-line:last-child {
    color: #91a2b0;
  }
  & .footer-message p {
    color: #aab7c2;
    max-width: 380px;
    font-size: 15px;
    line-height: 1.75;
    margin-top: 1.5rem;
  }
  & .footer-workspace-link {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: 1.75rem;
    padding: 0.875rem 1.125rem;
    color: #202a32;
    background: #e2e8ec;
    border-radius: 5px;
    overflow: hidden;
    font-size: 14px;
    line-height: 1.5;
    transition:
      background 140ms,
      transform 140ms;
  }
  & .footer-workspace-link:hover {
    background: #f5f8fa;
    transform: translateY(-2px);
  }
  & .footer-workspace-link:active {
    transform: translateY(0);
    background: #cbd6dd;
  }
  & .footer-cta-rule {
    position: absolute;
    height: 2px;
    background: #667e8f;
    bottom: 0;
    left: 0;
    right: 0;
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  & .footer-workspace-link:hover .footer-cta-rule,
  & .footer-workspace-link:focus-visible .footer-cta-rule {
    transform: scaleX(1);
  }
  & .footer-report {
    width: 100%;
    max-width: 450px;
    justify-self: end;
  }
  & .footer-report-label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: #aab7c2;
    font-size: 12px;
  }
  & .footer-report > svg {
    display: block;
    width: 100%;
    margin-top: 0.5rem;
  }
  & .footer-report > p {
    font-size: 11px;
    color: #7f909e;
    margin-top: 0.25rem;
    text-align: right;
  }
  &.site-footer .footer-bottom {
    padding-block: 1.5rem;
    gap: 1.5rem;
    border-top: 1px solid #ffffff12;
  }
  &.site-footer .footer-bottom > span {
    font-family: 'Geist', sans-serif;
    font-size: 11px;
    color: #8f9ca7;
    opacity: 1;
  }
  &.site-footer .footer-bottom > a:not(.brand) {
    font-size: 12px;
    color: #bdc7cf;
    text-decoration: underline;
    text-underline-offset: 5px;
    text-decoration-color: transparent;
    transition:
      color 140ms,
      text-decoration-color 140ms;
  }
  &.site-footer .footer-bottom > a:not(.brand):hover {
    color: #fff;
    text-decoration-color: #8294a2;
  }
  &.site-footer .brand-inverse {
    color: #ecf1f4;
  }
  &.site-footer :focus-visible {
    outline: 2px solid #a7becd;
    outline-offset: 5px;
  }
  @media (max-width: 900px) {
    & .footer-close {
      gap: 2rem;
      padding-block: 3rem;
    }
  }
  @media (max-width: 900px) {
    & .footer-message h2 {
      font-size: clamp(2.875rem, 6vw, 4rem);
    }
  }
  @media (max-width: 900px) {
    &.site-footer .footer-bottom > span:first-of-type {
      display: none;
    }
  }
  @media (max-width: 600px) {
    & .footer-overline > span:last-child {
      display: none;
    }
  }
  @media (max-width: 600px) {
    & .footer-close {
      grid-template-columns: 1fr;
      gap: 2.5rem;
      padding-block: 2.5rem;
    }
  }
  @media (max-width: 600px) {
    & .footer-message h2 {
      font-size: clamp(2.625rem, 11vw, 4rem);
    }
  }
  @media (max-width: 600px) {
    & .footer-message p {
      font-size: 14px;
      margin-top: 1rem;
    }
  }
  @media (max-width: 600px) {
    & .footer-workspace-link {
      margin-top: 1.25rem;
    }
  }
  @media (max-width: 600px) {
    & .footer-report {
      max-width: 420px;
      justify-self: center;
    }
  }
  @media (max-width: 600px) {
    &.site-footer .footer-bottom {
      flex-wrap: wrap;
      gap: 1.25rem;
      padding-block: 1.25rem;
    }
  }
  @media (max-width: 600px) {
    &.site-footer .footer-bottom .brand {
      width: 100%;
    }
  }
  @media (max-width: 600px) {
    &.site-footer .footer-bottom > span:last-child {
      width: auto;
      font-size: 11px;
      margin-left: auto;
    }
  }
  @media (max-width: 600px) {
    &.site-footer .footer-bottom > a:not(.brand) {
      margin-left: 0;
      font-size: 12px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .footer-workspace-link,
    & .footer-cta-rule {
      transition: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .footer-workspace-link:hover {
      transform: none;
    }
  }
`;
