import type { DocsIllustration } from '../../../types/docs';
import backend from '../illustrations/backend-sketch.svg';
import checkout from '../illustrations/checkout-sketch.svg';
import concordium from '../illustrations/concordium-sketch.svg';
import localStack from '../illustrations/local-stack-sketch.svg';
import prescreening from '../illustrations/prescreening-sketch.svg';
import ranking from '../illustrations/ranking-sketch.svg';
import recordToReport from '../illustrations/record-to-report.svg';
import registry from '../illustrations/registry-sketch.svg';
import sdk from '../illustrations/sdk-sketch.svg';

// the same sketches the repository readmes use, with their intrinsic sizes to reserve space.
export const docsIllustrations: Record<DocsIllustration, { src: string; height: number }> = {
  backend: { src: backend, height: 210 },
  checkout: { src: checkout, height: 246 },
  concordium: { src: concordium, height: 272 },
  'local-stack': { src: localStack, height: 210 },
  prescreening: { src: prescreening, height: 292 },
  ranking: { src: ranking, height: 210 },
  'record-to-report': { src: recordToReport, height: 318 },
  registry: { src: registry, height: 210 },
  sdk: { src: sdk, height: 224 },
};
