import type { WorkflowTimeline } from '../types/workflow';

export const ACTION_MS = 1500;
export const ACTIONS_PER_STAGE = 3;
export const STAGE_COUNT = 4;
export const STAGE_MS = ACTION_MS * ACTIONS_PER_STAGE;
export const TOTAL_MS = STAGE_MS * STAGE_COUNT;

export function readTimeline(milliseconds: number): WorkflowTimeline {
  const elapsed = Math.min(TOTAL_MS, Math.max(0, milliseconds));
  const completedActions = Math.floor(elapsed / ACTION_MS);
  const activeIndex = Math.min(STAGE_COUNT - 1, Math.floor(elapsed / STAGE_MS));
  const eventIndex = Math.min(
    ACTIONS_PER_STAGE - 1,
    Math.floor((elapsed - activeIndex * STAGE_MS) / ACTION_MS),
  );
  const eventProgress = elapsed === TOTAL_MS ? 1 : (elapsed % ACTION_MS) / ACTION_MS;
  return {
    elapsed,
    completedActions,
    activeIndex,
    eventIndex,
    eventProgress,
    progress: elapsed / TOTAL_MS,
  };
}
