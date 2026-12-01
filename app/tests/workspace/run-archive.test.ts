// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import { ReportHelpers } from '../../src/helpers/report-helpers';
import { completedRun, fakeClient, patient, runId } from './fixtures';
describe('bulk report archives', () => {
  it('packages deduplicated authorized runs with source records, activity and a readable summary CSV', async () => {
    const client = fakeClient();
    const progress = vi.fn();
    const blob = await ReportHelpers.createRunArchive(
      client,
      [runId, runId],
      'json',
      new AbortController().signal,
      progress,
    );
    expect(client.runs.get).toHaveBeenCalledTimes(1);
    expect(client.patients.get).toHaveBeenCalledWith(patient.id, expect.any(AbortSignal));
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    const prefix = `run-1-${runId}`;
    expect(JSON.parse(strFromU8(files[`${prefix}/report.json`]))).toEqual({
      report: completedRun().report,
      receipt: completedRun().receipt,
    });
    expect(JSON.parse(strFromU8(files[`${prefix}/patient-sources.json`]))).toEqual(patient);
    expect(JSON.parse(strFromU8(files[`${prefix}/activity.json`]))).toEqual(completedRun().events);
    expect(strFromU8(files['summary.csv'])).toContain(
      'Studies,Supported,Needs information,Potential conflicts',
    );
    expect(files[`${prefix}/report.pdf`]).toBeUndefined();
    expect(progress).toHaveBeenLastCalledWith({ completed: 1, total: 1 });
    expect(blob.type).toBe('application/zip');
  });
  it('includes PDFs only when requested and preserves the signed source alongside them in combined exports', async () => {
    const render = vi
      .spyOn(ReportHelpers, 'renderAgentReport')
      .mockResolvedValue(new Blob(['%PDF-fixture']));
    for (const format of ['pdf', 'both'] as const) {
      const blob = await ReportHelpers.createRunArchive(
        fakeClient(),
        [runId],
        format,
        new AbortController().signal,
        () => {},
      );
      const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
      expect(strFromU8(files[`run-1-${runId}/report.pdf`])).toBe('%PDF-fixture');
      expect(Boolean(files[`run-1-${runId}/report.json`])).toBe(format === 'both');
    }
    expect(render).toHaveBeenCalledWith(
      { report: completedRun().report, receipt: completedRun().receipt },
      patient,
    );
  });
  it('fails atomically for inaccessible, mismatched, incomplete or cancelled exports', async () => {
    const client = fakeClient();
    const signal = new AbortController().signal;
    for (const ids of [[], Array.from({ length: 21 }, (_, index) => String(index))])
      await expect(
        ReportHelpers.createRunArchive(client, ids, 'json', signal, () => {}),
      ).rejects.toThrow('between 1 and 20');
    vi.mocked(client.runs.get).mockRejectedValueOnce(new Error('Access denied'));
    await expect(
      ReportHelpers.createRunArchive(client, [runId], 'json', signal, () => {}),
    ).rejects.toThrow('Access denied');
    for (const invalid of [
      { ...completedRun(), id: 'other' },
      { ...completedRun(), stage: 'failed' as const },
      { ...completedRun(), report: null },
      { ...completedRun(), receipt: null },
    ]) {
      vi.mocked(client.runs.get).mockResolvedValueOnce(invalid);
      await expect(
        ReportHelpers.createRunArchive(client, [runId], 'json', signal, () => {}),
      ).rejects.toThrow('no completed report');
    }
    vi.mocked(client.patients.get).mockResolvedValueOnce({ ...patient, id: 'wrong' });
    await expect(
      ReportHelpers.createRunArchive(client, [runId], 'json', signal, () => {}),
    ).rejects.toThrow('do not match');
    const controller = new AbortController();
    controller.abort();
    await expect(
      ReportHelpers.createRunArchive(client, [runId], 'json', controller.signal, () => {}),
    ).rejects.toThrow();
    await expect(
      ReportHelpers.createRunArchive(client, [runId], 'json', signal, () => {
        throw new Error('progress interrupted');
      }),
    ).rejects.toThrow('progress interrupted');
  });
});
