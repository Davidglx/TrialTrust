export type TrialRegistry = 'clinicaltrials.gov' | 'isrctn';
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
export interface TrialSearchResult {
  trials: TrialSnapshot[];
  nextPageToken: string | null;
}
export interface ProvidedTrial {
  id: string;
  title: string;
  conditions: string[];
  eligibilityText: string;
}
