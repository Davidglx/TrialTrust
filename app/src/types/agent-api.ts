import type { AgentRun, RunInput, RunEvent, RunSummary, SignedReceipt } from './api-run';
import type { PatientInput, PatientRecord, PatientProvenance } from './api-patient';
import type { TrialSearch, TrialSearchResult } from './api-trial';
export interface AgentHealth {
  status: string;
  service: string;
  model: string;
  aiConfigured: boolean;
  registry: string;
  identity: string;
  payments: string;
  reportAnchoring?: boolean;
}
export interface AgentClient {
  health(signal?: AbortSignal): Promise<AgentHealth>;
  patients: {
    create(input: PatientInput, signal?: AbortSignal): Promise<PatientRecord>;
    get(id: string, signal?: AbortSignal): Promise<PatientRecord>;
    upload(file: File, provenance: PatientProvenance, signal?: AbortSignal): Promise<PatientRecord>;
  };
  trials: { search(input: TrialSearch, signal?: AbortSignal): Promise<TrialSearchResult> };
  runs: {
    create(input: RunInput, signal?: AbortSignal): Promise<AgentRun>;
    get(id: string, signal?: AbortSignal): Promise<AgentRun>;
    list(signal?: AbortSignal): Promise<RunSummary[]>;
    getReportAnchor(id: string, signal?: AbortSignal): Promise<SignedReceipt>;
    anchorReport(id: string, signal?: AbortSignal): Promise<SignedReceipt>;
    cancel(id: string, signal?: AbortSignal): Promise<AgentRun>;
    events(
      id: string,
      after: number,
      onEvent: (event: RunEvent) => void,
      signal: AbortSignal,
    ): Promise<void>;
  };
}
