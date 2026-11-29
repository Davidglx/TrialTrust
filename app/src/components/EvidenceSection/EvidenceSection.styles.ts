import styled from 'styled-components';

export const EvidenceRoot = styled.section`
  &.evidence-section {
    padding-block: 65px 95px;
  }
  & .evidence-intro {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 50px;
    margin-top: 72px;
    margin-bottom: 54px;
  }
  & .evidence-intro h2 {
    font-family: var(--display);
    font-size: clamp(40px, 4.6vw, 66px);
    line-height: 1.03;
    font-weight: 500;
    letter-spacing: -0.055em;
  }
  & .evidence-intro h2 > span {
    color: #9b9da0;
  }
  & .evidence-intro > p {
    font-size: 13px;
    line-height: 1.8;
    color: #7e8083;
    max-width: 260px;
    padding-bottom: 3px;
  }
  & .evidence-comparison {
    display: grid;
    grid-template-columns: 1fr 2.5fr;
    border-top: 1px solid #c0c2c5;
  }
  & .comparison-label {
    display: flex;
    flex-direction: column;
    align-items: start;
    gap: 30px;
    padding: 25px 35px 25px 0;
    border-right: 1px solid var(--line);
  }
  & .comparison-label > span {
    font-family: var(--mono);
    font-size: 10px;
    color: #8d8f92;
  }
  & .comparison-label > svg {
    color: var(--accent);
  }
  & .comparison-label > p {
    font-family: var(--display);
    font-size: 30px;
    line-height: 1.12;
    letter-spacing: -0.045em;
    margin-top: auto;
  }
  & .comparison-label > small {
    font-family: var(--mono);
    font-size: 9px;
    line-height: 1.7;
    color: #95979a;
  }
  & .comparison-table {
    padding-left: 35px;
  }
  & .comparison-head {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 25px;
    padding-block: 25px;
    border-bottom: 1px solid var(--line);
    font-family: var(--mono);
    font-size: 9px;
    color: #8c8e91;
  }
  & .comparison-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 25px;
    border-bottom: 1px solid var(--line);
    padding-block: 26px;
  }
  & .comparison-row > div:first-child {
    display: flex;
    align-items: start;
    gap: 22px;
  }
  & .criterion-number {
    font-family: var(--mono);
    font-size: 9px;
    color: #97999c;
    padding-top: 4px;
  }
  & .comparison-row p {
    font-size: 15px;
    line-height: 1.55;
    color: #5f6164;
    letter-spacing: -0.015em;
  }
  & .comparison-row strong {
    font-weight: 500;
    color: #27292c;
  }
  & .evidence-source {
    display: block;
    font-family: var(--mono);
    font-size: 8px;
    color: #8f9194;
    letter-spacing: 0.02em;
    margin-bottom: 10px;
  }
  & .comparison-row > div:nth-child(2) > p {
    color: #383a3d;
  }
  & .supported-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: var(--mono);
    font-size: 8px;
    color: #50695c;
    margin-top: 13px;
  }
  & .row-missing .missing-result {
    color: #9b751c !important;
  }
  & .missing-label {
    display: block;
    font-family: var(--mono);
    font-size: 8px;
    letter-spacing: 0.015em;
    color: #9b7c35;
    margin-top: 13px;
  }
  & .evidence-footnote {
    font-size: 11px;
    color: #909295;
    margin-top: 22px;
    text-align: right;
  }
  @media (max-width: 900px) {
    &.evidence-section {
      padding-block: 45px 65px;
    }
  }
  @media (max-width: 900px) {
    & .evidence-intro {
      margin-top: 45px;
      gap: 35px;
    }
  }
  @media (max-width: 900px) {
    & .evidence-intro h2 {
      font-size: 43px;
    }
  }
  @media (max-width: 900px) {
    & .evidence-intro > p {
      max-width: 190px;
      font-size: 11px;
    }
  }
  @media (max-width: 900px) {
    & .evidence-comparison {
      display: block;
    }
  }
  @media (max-width: 900px) {
    & .comparison-label {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      border-right: 0;
      padding: 20px 0;
      gap: 20px;
      border-bottom: 1px solid var(--line);
    }
  }
  @media (max-width: 900px) {
    & .comparison-label > p {
      font-size: 20px;
      margin: 0;
    }
  }
  @media (max-width: 900px) {
    & .comparison-label > small {
      font-size: 8px;
    }
  }
  @media (max-width: 900px) {
    & .comparison-label > svg {
      display: none;
    }
  }
  @media (max-width: 900px) {
    & .comparison-table {
      padding-left: 0;
    }
  }
  @media (max-width: 600px) {
    &.evidence-section {
      padding-block: 33px 50px;
    }
  }
  @media (max-width: 600px) {
    & .evidence-intro {
      flex-direction: column;
      align-items: start;
      gap: 20px;
      margin-block: 38px 32px;
    }
  }
  @media (max-width: 600px) {
    & .evidence-intro h2 {
      font-size: 36px;
    }
  }
  @media (max-width: 600px) {
    & .evidence-intro > p {
      font-size: 12px;
      max-width: 280px;
    }
  }
  @media (max-width: 600px) {
    & .comparison-label {
      gap: 15px;
      padding-block: 18px;
    }
  }
  @media (max-width: 600px) {
    & .comparison-label > p {
      font-size: 16px;
    }
  }
  @media (max-width: 600px) {
    & .comparison-label > small {
      display: none;
    }
  }
  @media (max-width: 600px) {
    & .comparison-label > span {
      font-size: 8px;
    }
  }
  @media (max-width: 600px) {
    & .comparison-head {
      font-size: 7px;
      gap: 17px;
      padding-block: 19px;
    }
  }
  @media (max-width: 600px) {
    & .comparison-row {
      gap: 17px;
      padding-block: 22px;
    }
  }
  @media (max-width: 600px) {
    & .comparison-row > div:first-child {
      gap: 10px;
    }
  }
  @media (max-width: 600px) {
    & .comparison-row p {
      font-size: 13px;
    }
  }
  @media (max-width: 600px) {
    & .criterion-number {
      font-size: 7px;
    }
  }
  @media (max-width: 600px) {
    & .evidence-source {
      font-size: 6px;
      line-height: 1.7;
    }
  }
  @media (max-width: 600px) {
    & .supported-label,
    & .missing-label {
      font-size: 6px;
      line-height: 1.8;
    }
  }
  @media (max-width: 600px) {
    & .supported-label > svg {
      width: 11px;
    }
  }
  @media (max-width: 600px) {
    & .evidence-footnote {
      font-size: 9px;
      line-height: 1.8;
      text-align: left;
    }
  }
  &.evidence-section.container {
    padding-block: 3.5rem 4rem;
  }
  &.evidence-section .section-index {
    color: #727980;
  }
  &.evidence-section .evidence-intro {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 3rem;
    margin: 1.75rem 0 2rem;
  }
  &.evidence-section .evidence-intro h2 {
    font-size: clamp(2.25rem, 3.6vw, 3.25rem);
    line-height: 1.12;
    font-weight: 500;
    letter-spacing: -0.045em;
  }
  &.evidence-section .evidence-intro h2 > span {
    color: #747b82;
  }
  &.evidence-section .evidence-intro > p {
    max-width: 360px;
    font-size: 1rem;
    line-height: 1.7;
    color: #636c74;
    padding: 0;
  }
  & .evidence-review {
    border: 0;
  }
  & .evidence-review-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
    padding: 0 0 1.25rem;
  }
  & .evidence-review-toolbar > div:first-child {
    display: flex;
    align-items: center;
    gap: 0.875rem;
  }
  & .evidence-review-toolbar strong {
    font-weight: 500;
    font-size: 1rem;
  }
  & .evidence-review-toolbar > div:first-child > span {
    font-size: 0.875rem;
    color: #737b83;
  }
  & .evidence-lab-control {
    display: flex;
    align-items: center;
    gap: 0.875rem;
  }
  & .evidence-lab-control > span {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.8125rem;
    color: #68717a;
  }
  & .evidence-lab-control > div {
    display: flex;
    gap: 2px;
    padding: 4px;
    border-radius: 8px;
    background: #e0e3e5;
  }
  & .evidence-lab-control button {
    padding: 0.5rem 0.75rem;
    border: 0;
    border-radius: 5px;
    background: transparent;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: #626b74;
    transition:
      background 0.2s,
      color 0.2s,
      box-shadow 0.2s;
  }
  & .evidence-lab-control button[aria-pressed='true'] {
    background: #fbfbfa;
    color: #232a31;
    box-shadow: 0 2px 6px #20262c10;
  }
  & .evidence-lab-control button:hover {
    color: #20262c;
  }
  & .criteria-evidence-table {
    border-collapse: separate;
    border-spacing: 0 10px;
    table-layout: fixed;
    width: 100%;
    text-align: left;
    margin-top: 1rem;
  }
  & .criteria-evidence-table th {
    padding: 0.75rem 1.5rem 0.25rem;
    color: #727b84;
    font-size: 0.8125rem;
    font-weight: 400;
  }
  & .criteria-evidence-table th:nth-child(1) {
    width: 32%;
  }
  & .criteria-evidence-table th:nth-child(2) {
    width: 38%;
  }
  & .criteria-evidence-table th:nth-child(3) {
    width: 30%;
  }
  & .criteria-evidence-table td {
    vertical-align: top;
    padding: 1.25rem 1.5rem;
    border: 0;
    background: #f9f9f8;
    transition: background 0.25s;
  }
  & .criteria-evidence-table td:first-child {
    border-radius: 8px 0 0 8px;
  }
  & .criteria-evidence-table td:last-child {
    border-radius: 0 8px 8px 0;
  }
  & .criteria-evidence-table tr:hover td {
    background: #ffffff;
  }
  & .criteria-evidence-table tr.needs-evidence td {
    background: #f5f5f3;
  }
  & .criteria-evidence-table tr.needs-evidence:hover td {
    background: #fafaf9;
  }
  & .criterion-name {
    display: block;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: #707b84;
    margin-bottom: 0.5rem;
  }
  & .criteria-evidence-table strong {
    font-weight: 500;
    font-size: 1.125rem;
    line-height: 1.5;
    letter-spacing: -0.02em;
  }
  & .criterion-description {
    font-size: 0.875rem;
    line-height: 1.6;
    color: #75808a;
    margin-top: 0.25rem;
  }
  & .record-value {
    font-size: 1rem;
    line-height: 1.6;
    color: #2c343c;
    margin-top: 1.625rem;
  }
  & .record-source {
    margin-top: 0.75rem;
    font-size: 0.8125rem;
    color: #66747f;
  }
  & .record-source summary {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    list-style: none;
    width: fit-content;
    line-height: 1.6;
  }
  & .record-source summary::-webkit-details-marker {
    display: none;
  }
  & .record-source summary::after {
    content: '+';
    color: #83909a;
  }
  & .record-source[open] summary::after {
    content: '−';
  }
  & .record-source summary:hover {
    color: #26323b;
  }
  & .record-source blockquote {
    margin: 0.75rem 0 0;
    padding: 0.625rem 0.875rem;
    border: 0;
    border-radius: 5px;
    background: #e9edef;
    color: #46535e;
    font-size: 0.875rem;
    line-height: 1.7;
  }
  & .record-source[open] blockquote {
    animation: evidence-source-in 0.25s ease-out;
  }
  @keyframes evidence-source-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  & .criterion-verdict {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    font-weight: 500;
    margin-top: 1.5rem;
    padding: 0.25rem 0.625rem;
    border-radius: 5px;
  }
  & .criterion-verdict.is-supported {
    color: #4b6b5a;
    background: #e8ede9;
  }
  & .criterion-verdict.needs-evidence {
    color: #786b5c;
    background: #eceae5;
  }
  & .criterion-reason {
    font-size: 0.875rem;
    line-height: 1.7;
    color: #6c7781;
    margin-top: 0.625rem;
    max-width: 290px;
  }
  & .supply-evidence {
    padding: 0;
    margin-top: 0.75rem;
    border: 0;
    background: transparent;
    color: #465e6d;
    font-size: 0.8125rem;
    line-height: 1.6;
    text-align: left;
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-color: #a1acb4;
  }
  & .supply-evidence:hover {
    color: #263a48;
  }
  & .evidence-next-step {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2rem;
    padding: 1.25rem 1.5rem;
    margin-top: 0.5rem;
    border-radius: 8px;
    background: #e0e4e6;
  }
  & .evidence-next-step > div > span {
    font-size: 0.75rem;
    color: #6e7b85;
  }
  & .evidence-next-step p {
    font-size: 0.9375rem;
    line-height: 1.7;
    margin-top: 0.25rem;
    color: #3d4a55;
  }
  & .evidence-next-step a {
    font-size: 0.875rem;
    line-height: 1.6;
    flex-shrink: 0;
    border: 0;
    padding: 0.625rem 0.875rem;
    border-radius: 5px;
    background: #d2d8dc;
    color: #2b3a45;
    transition:
      background 0.2s,
      transform 0.2s;
  }
  & .evidence-next-step a:hover {
    background: #c7d0d6;
    transform: translateY(-1px);
  }
  & .evidence-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  @media (max-width: 900px) {
    &.evidence-section .evidence-intro {
      align-items: start;
      flex-direction: column;
      gap: 1.25rem;
    }
  }
  @media (max-width: 900px) {
    &.evidence-section .evidence-intro > p {
      max-width: 560px;
    }
  }
  @media (max-width: 900px) {
    & .evidence-review-toolbar {
      align-items: start;
      flex-direction: column;
      gap: 1rem;
    }
  }
  @media (max-width: 900px) {
    & .criteria-evidence-table th:nth-child(1) {
      width: 29%;
    }
  }
  @media (max-width: 900px) {
    & .criteria-evidence-table th:nth-child(2) {
      width: 39%;
    }
  }
  @media (max-width: 900px) {
    & .criteria-evidence-table th:nth-child(3) {
      width: 32%;
    }
  }
  @media (max-width: 900px) {
    & .criteria-evidence-table td,
    & .criteria-evidence-table th {
      padding-inline: 1rem;
    }
  }
  @media (max-width: 900px) {
    & .record-source {
      font-size: 0.75rem;
    }
  }
  @media (max-width: 600px) {
    &.evidence-section.container {
      padding-block: 2.5rem 3rem;
    }
  }
  @media (max-width: 600px) {
    &.evidence-section .evidence-intro {
      margin: 1.5rem 0 1.75rem;
    }
  }
  @media (max-width: 600px) {
    &.evidence-section .evidence-intro h2 {
      font-size: 2.25rem;
    }
  }
  @media (max-width: 600px) {
    &.evidence-section .evidence-intro > p {
      font-size: 0.9375rem;
    }
  }
  @media (max-width: 600px) {
    & .evidence-review-toolbar > div:first-child {
      flex-wrap: wrap;
      gap: 0.5rem;
    }
  }
  @media (max-width: 600px) {
    & .evidence-lab-control {
      width: 100%;
      flex-wrap: wrap;
      gap: 0.625rem;
    }
  }
  @media (max-width: 600px) {
    & .evidence-lab-control > div {
      flex: 1;
    }
  }
  @media (max-width: 600px) {
    & .evidence-lab-control button {
      flex: 1;
      font-size: 0.75rem;
      padding: 0.5rem;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table,
    & .criteria-evidence-table tbody,
    & .criteria-evidence-table tr,
    & .criteria-evidence-table td {
      display: block;
      width: 100%;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table thead {
      display: none;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table tr {
      padding: 1.25rem;
      border: 0;
      border-radius: 8px;
      background: #f9f9f8;
      margin-bottom: 10px;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table tr.needs-evidence {
      background: #f5f5f3;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table td {
      padding: 0;
      background: transparent !important;
      border: 0;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table td + td {
      margin-top: 1.25rem;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table td::before {
      content: attr(data-label);
      display: block;
      font-size: 0.75rem;
      color: #7b8791;
      line-height: 1.5;
      margin-bottom: 0.5rem;
    }
  }
  @media (max-width: 600px) {
    & .criterion-name {
      font-size: 0.8125rem;
      margin-bottom: 0.25rem;
    }
  }
  @media (max-width: 600px) {
    & .criteria-evidence-table strong {
      font-size: 1rem;
    }
  }
  @media (max-width: 600px) {
    & .record-value,
    & .criterion-verdict {
      margin-top: 0;
    }
  }
  @media (max-width: 600px) {
    & .criterion-reason {
      max-width: none;
    }
  }
  @media (max-width: 600px) {
    & .record-source {
      font-size: 0.8125rem;
    }
  }
  @media (max-width: 600px) {
    & .evidence-next-step {
      align-items: start;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
    }
  }
  @media (max-width: 600px) {
    & .evidence-next-step p {
      font-size: 0.875rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .record-source[open] blockquote {
      animation: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .evidence-next-step a {
      transition: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    & .evidence-next-step a:hover {
      transform: none;
    }
  }
`;

export const EvidenceBand = styled.div`
  background: #eeefef;
`;
