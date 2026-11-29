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
  source: 'clinicaltrials.gov' | 'provided';
  sourceUrl: string | null;
  retrievedAt: string;
  lastUpdated: string | null;
  digest: string;
}
export interface TrialSearchResult {
  trials: TrialSnapshot[];
  nextPageToken: string | null;
}
