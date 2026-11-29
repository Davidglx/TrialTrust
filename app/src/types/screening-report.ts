export interface ScreeningReport {
  kind: 'illustrative-screening-example';
  synthetic: true;
  case: '014';
  trial: string;
  outcome: string;
  evidence: string;
  payment: { mode: 'illustrative'; amount: string; transaction: null };
  cryptographicSignature: null;
  note: string;
}
