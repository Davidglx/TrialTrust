export type TrialRegistry = 'clinicaltrials.gov' | 'isrctn';
export interface TrialCriterion {
  id: string;
  kind: 'inclusion' | 'exclusion' | 'unspecified';
  text: string;
}
export type ScreeningRule = {
  criterionId: string;
  criterionText: string;
  factId: string;
  operator: 'lt' | 'lte' | 'eq' | 'gte' | 'gt';
} & (
  | { kind: 'age_years'; threshold: number }
  | { kind: 'calendar_date'; threshold: string }
  | { kind: 'lab_quantity'; threshold: number; unit: string }
);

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
export interface TrialSearch {
  registry?: TrialRegistry;
  condition: string;
  location?: string;
  pageSize?: number;
  pageToken?: string;
}
export interface TrialRetrieval {
  mode: 'bm25' | 'semantic' | 'hybrid' | 'learned';
  corpusDigest: string;
  modelRevisions: Record<string, string>;
  scope: 'supplied_candidates';
}
export interface TrialSearchResult {
  trials: TrialSnapshot[];
  nextPageToken: string | null;
  retrieval?: TrialRetrieval;
}
export interface ProvidedTrial {
  id: string;
  title: string;
  conditions: string[];
  eligibilityText: string;
  rules?: ScreeningRule[];
}
