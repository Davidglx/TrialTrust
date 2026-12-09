import type { DocsPage } from '../../../types/docs';
import { concordiumPages } from './concordium';
import { getStartedPages } from './get-started';
import { guidePages } from './guides';
import { referencePages } from './reference';
import { selfHostingPages } from './self-hosting';

export const docsPages: readonly DocsPage[] = [
  ...getStartedPages,
  ...guidePages,
  ...referencePages,
  ...concordiumPages,
  ...selfHostingPages,
];
