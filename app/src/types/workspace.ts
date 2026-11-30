import type { RunStage } from './api-run';
export type WorkspaceStep = 'patient' | 'trials' | 'run' | 'report';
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
