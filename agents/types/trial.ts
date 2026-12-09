import type { ScreeningRule } from './screening-rule.js';

export interface TrialCriterion {
  id: string;
  kind: 'inclusion' | 'exclusion' | 'unspecified';
  text: string;
}
export interface TrialSnapshot {
  id: string;
  title: string;
  conditions: string[];
  status: string;
  eligibilityText: string;
  criteria: TrialCriterion[];
  rules?: ScreeningRule[];
  source: 'clinicaltrials.gov' | 'isrctn' | 'provided';
  sourceUrl: string | null;
  retrievedAt: string;
  lastUpdated: string | null;
  digest: string;
}
export interface TrialSearchResult {
  trials: TrialSnapshot[];
  nextPageToken: string | null;
  retrieval?: {
    mode: 'bm25' | 'semantic' | 'hybrid' | 'learned';
    corpusDigest: string;
    modelRevisions: Record<string, string>;
    scope: 'supplied_candidates';
  };
}
