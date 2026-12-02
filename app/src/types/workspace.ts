import type { AgentClient } from './agent-api';
import type { RunSummary } from './api-run';
import type { RunStage } from './api-run';
export type WorkspaceStep = 'patient' | 'trials' | 'checkout' | 'run' | 'report' | 'history';
export type IntakeMode = 'summary' | 'upload' | 'json';
export type ConnectionStatus = 'checking' | 'online' | 'offline' | 'unauthorized';
export interface SyntheticCase {
  id: string;
  label: string;
  condition: string;
  description: string;
  text: string;
}
export interface AgentStage {
  id: string;
  label: string;
  description: string;
  stages: RunStage[];
}

export type RunExportFormat = 'pdf' | 'json' | 'both';
export type RunHistoryFilter = 'all' | 'completed' | 'active' | 'failed' | 'cancelled';
export interface RunExportProgress {
  completed: number;
  total: number;
}

export interface RunHistoryProps {
  client: AgentClient;
  runs: RunSummary[];
  onOpen: (id: string) => void;
  onRefresh: () => void;
  locked: boolean;
}

export interface WorkspaceEntryProps {
  onReady: () => void;
}
