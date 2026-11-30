import type { RunEvent, RunStage } from '../types/api-run';
import type { AgentStage } from '../types/workspace';
export const terminalRunStages: RunStage[] = ['completed', 'failed', 'cancelled'];
export const runStageLabels: Record<RunStage, string> = {
  queued: 'Queued',
  intake: 'Reading patient record',
  discovery: 'Finding trials',
  verification: 'Verifying handoff',
  screening: 'Screening criteria',
  report: 'Preparing report',
  completed: 'Ready for review',
  failed: 'Run failed',
  cancelled: 'Cancelled',
};
export const agentStages: AgentStage[] = [
  {
    id: 'intake',
    label: 'Read the record',
    description: 'Extract documented facts with source references.',
    stages: ['queued', 'intake'],
  },
  {
    id: 'discovery',
    label: 'Collect the criteria',
    description: 'Attach trial protocols and verify the local handoff.',
    stages: ['discovery', 'verification'],
  },
  {
    id: 'screening',
    label: 'Check the evidence',
    description: 'Compare every criterion with the patient sources.',
    stages: ['screening'],
  },
  {
    id: 'report',
    label: 'Sign the report',
    description: 'Return cited findings for study-team review.',
    stages: ['report', 'completed'],
  },
];
export function isTerminalRun(stage: RunStage): boolean {
  return terminalRunStages.includes(stage);
}
export function stageIndex(stage: RunStage): number {
  return agentStages.findIndex((group) => group.stages.includes(stage));
}
export function mergeRunEvents(...collections: RunEvent[][]): RunEvent[] {
  return [...new Map(collections.flat().map((event) => [event.sequence, event])).values()].sort(
    (a, b) => a.sequence - b.sequence,
  );
}
export function readRunId(search: string): string | null {
  const id = new URLSearchParams(search).get('run');
  return id && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
    ? id
    : null;
}
export function formatRunTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}
