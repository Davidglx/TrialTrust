import { afterEach, expect, it, vi } from 'vitest';
import { WorkflowHelpers } from '../../src/helpers/workflow-helpers';
import { EvidenceHelpers } from '../../src/helpers/evidence-helpers';
import { ReportHelpers } from '../../src/helpers/report-helpers';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it('keeps sample workflow actions, logs and outcomes consistent with the selected lab evidence', () => {
  for (const caseId of ['missing', 'complete'] as const) {
    for (let stage = 0; stage < 4; stage++)
      for (let event = 0; event < 3; event++) {
        const elapsed = stage * WorkflowHelpers.STAGE_MS + event * WorkflowHelpers.ACTION_MS;
        const timeline = WorkflowHelpers.readTimeline(elapsed);
        expect(timeline.activeIndex).toBe(stage);
        expect(timeline.eventIndex).toBe(event);
        expect(
          WorkflowHelpers.jobLogs(timeline.activeIndex, timeline.eventIndex, caseId).join(' '),
        ).not.toBe('');
      }
  }
  expect(WorkflowHelpers.jobLogs(2, 2, 'missing').join(' ')).toContain('needs evidence');
  expect(WorkflowHelpers.jobLogs(2, 2, 'complete').join(' ')).toContain('criterion supported');
  expect(WorkflowHelpers.readTimeline(-100).progress).toBe(0);
  expect(WorkflowHelpers.readTimeline(WorkflowHelpers.TOTAL_MS + 500).progress).toBe(1);
  expect(WorkflowHelpers.readTimeline(WorkflowHelpers.TOTAL_MS).completedActions).toBe(12);
});
it('maintains a closed sculpture and a finite centered projection across rotations', () => {
  for (const angle of [0, Math.PI / 2, Math.PI]) {
    const start = EvidenceHelpers.getKnotPoint(0, angle);
    const end = EvidenceHelpers.getKnotPoint(Math.PI * 2, angle);
    expect(end.x).toBeCloseTo(start.x, 8);
    expect(end.y).toBeCloseTo(start.y, 8);
    expect(end.z).toBeCloseTo(start.z, 8);
    const projection = { width: 400, height: 300, rotation: angle, angleX: 0.2, angleY: 0.3 };
    const center = EvidenceHelpers.projectSculpturePoint({ x: 0, y: 0, z: 0 }, projection);
    expect(center).toEqual({ x: 200, y: 150, z: 0 });
    const point = EvidenceHelpers.projectSculpturePoint(start, projection);
    expect(Object.values(point).every(Number.isFinite)).toBe(true);
  }
});
it('exports the selected illustrative report and releases its download URL', async () => {
  vi.useFakeTimers();
  const create = vi.fn(() => 'blob:sample-report'),
    revoke = vi.fn();
  vi.stubGlobal(
    'URL',
    class extends URL {
      public static createObjectURL = create;
      public static revokeObjectURL = revoke;
    },
  );
  let filename = '';
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    filename = this.download;
  });
  ReportHelpers.downloadScreeningReport('missing', WorkflowHelpers.sampleCases.missing);
  expect(filename).toBe('trialtrust-example-missing.json');
  const report = JSON.parse(await (create.mock.calls[0] as unknown as [Blob])[0].text());
  expect(report.outcome).toBe(WorkflowHelpers.sampleCases.missing.outcome);
  expect(report.synthetic).toBe(true);
  expect(report.cryptographicSignature).toBeNull();
  expect(report.payment.transaction).toBeNull();
  vi.advanceTimersByTime(1000);
  expect(revoke).toHaveBeenCalledWith('blob:sample-report');
});
