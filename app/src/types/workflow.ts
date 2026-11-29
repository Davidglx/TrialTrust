export type CaseId = 'missing' | 'complete';
export type StepId = 'discover' | 'verify' | 'screen' | 'receipt';
export type RunStatus = 'ready' | 'running' | 'paused' | 'complete';

export interface WorkflowStep {
  id: StepId;
  title: string;
  actor: string;
  duration: string;
  description: string;
  logs: string[];
}

export interface SampleCase {
  label: string;
  summary: string;
  outcome: string;
  detail: string;
  observation: string;
}

export interface WorkflowTimeline {
  elapsed: number;
  completedActions: number;
  activeIndex: number;
  eventIndex: number;
  eventProgress: number;
  progress: number;
}
