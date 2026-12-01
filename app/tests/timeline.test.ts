import test from 'node:test';
import assert from 'node:assert/strict';
import { WorkflowHelpers } from '../src/helpers/workflow-helpers.ts';
test('a new run has no completed actions', () => {
  assert.deepEqual(WorkflowHelpers.readTimeline(0), {
    elapsed: 0,
    completedActions: 0,
    activeIndex: 0,
    eventIndex: 0,
    eventProgress: 0,
    progress: 0,
  });
});
test('action and stage boundaries advance together', () => {
  const before = WorkflowHelpers.readTimeline(WorkflowHelpers.STAGE_MS - 1);
  assert.equal(before.activeIndex, 0);
  assert.equal(before.eventIndex, 2);
  assert.equal(before.completedActions, 2);
  const next = WorkflowHelpers.readTimeline(WorkflowHelpers.STAGE_MS);
  assert.equal(next.activeIndex, 1);
  assert.equal(next.eventIndex, 0);
  assert.equal(next.eventProgress, 0);
  assert.equal(next.completedActions, 3);
});
test('evidence is resolved only after its action completes', () => {
  assert.equal(WorkflowHelpers.readTimeline(WorkflowHelpers.ACTION_MS * 7 - 1).completedActions, 6);
  assert.equal(WorkflowHelpers.readTimeline(WorkflowHelpers.ACTION_MS * 7).completedActions, 7);
  assert.equal(WorkflowHelpers.readTimeline(WorkflowHelpers.ACTION_MS * 9).completedActions, 9);
});
test('end and reset values stay within the timeline', () => {
  const done = WorkflowHelpers.readTimeline(WorkflowHelpers.TOTAL_MS + 100);
  assert.equal(done.elapsed, WorkflowHelpers.TOTAL_MS);
  assert.equal(done.completedActions, 12);
  assert.equal(done.activeIndex, 3);
  assert.equal(done.eventIndex, 2);
  assert.equal(done.eventProgress, 1);
  assert.equal(done.progress, 1);
  assert.equal(WorkflowHelpers.readTimeline(-100).elapsed, 0);
});
test('activity data fits the shared timeline', () => {
  assert.equal(WorkflowHelpers.activityStages.length, 4);
  assert.ok(WorkflowHelpers.activityStages.every((stage) => stage.events.length === 3));
});
