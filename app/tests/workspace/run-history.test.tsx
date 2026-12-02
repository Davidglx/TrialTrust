import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RunHistory } from '../../src/features/workspace/RunHistory/RunHistory';
import { useRunHistory, useTrialDiscovery } from '../../src/hooks/workspace-hooks';
import { ReportHelpers } from '../../src/helpers/report-helpers';
import { completedRun, queuedRun, fakeClient, runId, trial } from './fixtures';
const runs = [
  completedRun(),
  { ...queuedRun(), id: 'active' },
  { ...queuedRun(), id: 'failed', stage: 'failed' as const },
  { ...queuedRun(), id: 'cancelled', stage: 'cancelled' as const },
];
describe('run history', () => {
  it('searches, filters and opens runs; selects completed reports and exports with useful feedback', async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    const refresh = vi.fn();
    const save = vi.spyOn(ReportHelpers, 'saveDownload').mockImplementation(() => {});
    const archive = vi
      .spyOn(ReportHelpers, 'createRunArchive')
      .mockImplementation(async (_client, _ids, _format, _signal, progress) => {
        progress({ completed: 1, total: 1 });
        return new Blob(['zip']);
      });
    render(
      <RunHistory
        client={fakeClient()}
        runs={runs}
        onOpen={open}
        onRefresh={refresh}
        locked={false}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Refresh runs' }));
    expect(refresh).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: `Open run ${runId.slice(0, 8)}` }));
    expect(open).toHaveBeenCalledWith(runId);
    await user.type(screen.getByRole('textbox', { name: /Search runs/ }), 'nothing');
    expect(screen.getByText('No matching runs')).toBeTruthy();
    await user.clear(screen.getByRole('textbox', { name: /Search runs/ }));
    for (const label of ['In progress', 'Failed', 'Cancelled', 'Ready for review', 'All runs']) {
      await user.click(screen.getByRole('combobox', { name: 'Status' }));
      await user.click(screen.getByRole('option', { name: label }));
    }
    await user.click(screen.getByRole('checkbox', { name: `Select run ${runId.slice(0, 8)}` }));
    await user.click(screen.getByRole('combobox', { name: 'Export format' }));
    await user.click(screen.getByRole('option', { name: 'PDF + source JSON + activity' }));
    expect(screen.getByText(/Source exports include/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Download ZIP' }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(archive).toHaveBeenCalledWith(
      expect.anything(),
      [runId],
      'both',
      expect.any(AbortSignal),
      expect.any(Function),
    );
    expect(screen.getByRole('status').textContent).toContain('1 run downloaded');
    await user.click(screen.getByRole('button', { name: 'Clear selection' }));
    await user.click(screen.getByRole('button', { name: 'Select visible reports' }));
    await user.click(screen.getByRole('button', { name: 'Deselect visible' }));
    expect(
      (screen.getByRole('button', { name: 'Download ZIP' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
  it('handles empty history, locked opening, export failure and cancellation without late downloads', async () => {
    const user = userEvent.setup();
    const client = fakeClient();
    const view = render(
      <RunHistory client={client} runs={[]} onOpen={() => {}} onRefresh={() => {}} locked />,
    );
    expect(screen.getByText('Your history starts here')).toBeTruthy();
    view.rerender(
      <RunHistory client={client} runs={runs} onOpen={() => {}} onRefresh={() => {}} locked />,
    );
    expect(
      (screen.getByRole('button', { name: `Open run ${runId.slice(0, 8)}` }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Select visible reports' }));
    const archive = vi
      .spyOn(ReportHelpers, 'createRunArchive')
      .mockRejectedValueOnce(new Error('Temporary export failure'));
    await user.click(screen.getByRole('button', { name: 'Download ZIP' }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Temporary export failure',
    );
    let resolve!: (blob: Blob) => void;
    let signal!: AbortSignal;
    archive.mockImplementationOnce((_client, _ids, _format, abort) => {
      signal = abort;
      return new Promise((done) => {
        resolve = done;
      });
    });
    const save = vi.spyOn(ReportHelpers, 'saveDownload').mockImplementation(() => {});
    await user.click(screen.getByRole('button', { name: 'Download ZIP' }));
    expect(screen.getByRole('progressbar', { name: 'Export progress' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cancel export' }));
    expect(signal.aborted).toBe(true);
    await act(async () => resolve(new Blob(['zip'])));
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('Export cancelled');
  });
  it('limits selection, ignores invalid selections and aborts work on unmount', async () => {
    const client = fakeClient();
    const many = Array.from({ length: 22 }, (_, index) => ({
      ...completedRun(),
      id: `id-${index}`,
    }));
    const { result, unmount } = renderHook(() => useRunHistory(client, many));
    act(() => result.current.toggle('invalid'));
    expect(result.current.selected).toHaveLength(0);
    act(() => result.current.selectVisible());
    expect(result.current.selected).toHaveLength(20);
    act(() => result.current.toggle('id-21'));
    expect(result.current.selected).toHaveLength(20);
    act(() => result.current.toggle('id-0'));
    expect(result.current.selected).toHaveLength(19);
    let signal!: AbortSignal;
    let resolve!: (blob: Blob) => void;
    vi.spyOn(ReportHelpers, 'createRunArchive').mockImplementation((_c, _i, _f, abort) => {
      signal = abort;
      return new Promise((done) => {
        resolve = done;
      });
    });
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.download();
    });
    act(() => {
      void result.current.download();
      result.current.toggle('id-20');
      result.current.selectVisible();
    });
    unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => {
      resolve(new Blob());
      await pending;
    });
  });
  it('keeps selections when switching registries and running another search', async () => {
    const client = fakeClient();
    const { result } = renderHook(() => useTrialDiscovery(client));
    act(() => result.current.setCondition('Asthma'));
    await act(async () => result.current.search());
    act(() => result.current.toggle(trial));
    act(() => result.current.setRegistry('isrctn'));
    expect(result.current.trials).toHaveLength(0);
    const isrctnTrial = { ...trial, id: 'ISRCTN12345678', source: 'isrctn' as const };
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [isrctnTrial],
      nextPageToken: null,
    });
    await act(async () => result.current.search());
    expect(client.trials.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ registry: 'isrctn', condition: 'Asthma' }),
      expect.any(AbortSignal),
    );
    act(() => result.current.toggle(isrctnTrial));
    expect(result.current.selected.map(({ id }) => id)).toEqual([trial.id, isrctnTrial.id]);
    await act(async () => result.current.search());
    expect(result.current.selected.map(({ id }) => id)).toEqual([trial.id, isrctnTrial.id]);
    act(() => result.current.reset());
    expect(result.current.selected).toHaveLength(0);
  });
});
