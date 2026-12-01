import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { StrictMode } from 'react';
import { AgentHelpers, AgentApiError } from '../../src/helpers/agent-helpers';
import WorkspaceApp from '../../src/features/workspace/WorkspaceApp/WorkspaceApp';
import { fakeClient, patientId, queuedRun, runId, trial, completedRun } from './fixtures';
vi.mock('../../src/helpers/agent-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/agent-helpers')>();
  return {
    ...actual,
    AgentHelpers: Object.assign(actual.AgentHelpers, { createAgentClient: vi.fn() }),
  };
});
vi.mock('../../src/helpers/report-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/report-helpers')>();
  return {
    ...actual,
    ReportHelpers: Object.assign(actual.ReportHelpers, {
      verifyReportSignature: vi.fn(async () => true),
    }),
  };
});
let client: ReturnType<typeof fakeClient>;
beforeEach(() => {
  client = fakeClient();
  vi.mocked(AgentHelpers.createAgentClient).mockReturnValue(client);
});
async function saveSample(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Metabolic health/ }));
  await user.click(screen.getByRole('button', { name: 'Save patient record' }));
  await screen.findByRole('heading', { name: 'Find the right trials to review' });
}
describe('connected screening workspace', () => {
  it('completes patient intake, real-trial selection, live run and cited report review', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await waitFor(() => expect(client.runs.list).toHaveBeenCalled());
    expect(screen.queryByText('Workspace connected')).toBeNull();
    expect(client.runs.create).not.toHaveBeenCalled();
    await saveSample(user);
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await screen.findByText(trial.title);
    await user.click(screen.getByRole('checkbox', { name: `Select ${trial.id}` }));
    await user.click(screen.getByRole('button', { name: 'Screen selected trials' }));
    expect(client.runs.create).toHaveBeenCalledWith(
      { patientId, maxTrials: 1, trialIds: [trial.id] },
      expect.any(AbortSignal),
    );
    await user.click(await screen.findByRole('button', { name: 'Review evidence report' }));
    await screen.findByText('Current eGFR result with date and units');
    expect(window.location.search).toContain(runId);
    await user.click(screen.getByRole('button', { name: /Patient summary, line 1/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Close source' }));
    await user.click(screen.getAllByRole('button', { name: 'New case' })[0]);
    await screen.findByLabelText('Patient summary');
    expect(window.location.search).toBe('');
    expect((screen.getByLabelText('Patient summary') as HTMLTextAreaElement).value).toBe('');
  }, 10000);
  it('opens full run history from the sidebar and returns to a saved report', async () => {
    const user = userEvent.setup();
    vi.mocked(client.runs.list).mockResolvedValue([completedRun()]);
    render(<WorkspaceApp />);
    await waitFor(() => expect(client.runs.list).toHaveBeenCalled());
    expect(screen.queryByText('Workspace connected')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Run history' }));
    expect(await screen.findByRole('heading', { name: 'Your screening runs' })).toBeTruthy();
    const history = screen.getByRole('main');
    await user.click(
      within(history).getByRole('button', { name: `Open run ${runId.slice(0, 8)}` }),
    );
    expect(await screen.findByText('Screening summary')).toBeTruthy();
    await user.click(screen.getAllByRole('button', { name: 'Search ISRCTN studies' })[0]);
    expect(
      await screen.findByText(
        'Search ClinicalTrials.gov or ISRCTN, or bring a study protocol of your own.',
      ),
    ).toBeTruthy();
    expect(client.trials.search).not.toHaveBeenCalled();
    expect(client.runs.create).not.toHaveBeenCalled();
    expect(
      (screen.getByRole('textbox', { name: 'Trial condition' }) as HTMLInputElement).value,
    ).toBe('Type 2 diabetes');
    await user.click(screen.getByRole('combobox', { name: 'Study registry' }));
    expect(screen.getByRole('option', { name: 'ISRCTN' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });
  it('displays full oversized registry protocols while disabling only their automatic screening selection', async () => {
    const user = userEvent.setup();
    const text = Array.from({ length: 81 }, (_, index) => `Requirement ${index + 1}`).join('\n');
    const long = {
      ...trial,
      id: 'ISRCTN12345678',
      source: 'isrctn' as const,
      title: 'Long diabetes protocol',
      sourceUrl: 'https://www.isrctn.com/ISRCTN12345678',
      eligibilityText: text,
      criteria: Array.from({ length: 81 }, (_, index) => ({
        id: `long:${index}`,
        kind: 'inclusion' as const,
        text: `Requirement ${index + 1}`,
      })),
    };
    vi.mocked(client.trials.search).mockResolvedValue({
      trials: [long, trial],
      nextPageToken: null,
    });
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    expect(await screen.findByText(long.title)).toBeTruthy();
    expect(screen.getByText(/Long protocol: 81 criterion blocks/)).toBeTruthy();
    expect(
      (screen.getByRole('checkbox', { name: `Select ${long.id}` }) as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole('checkbox', { name: `Select ${trial.id}` }) as HTMLInputElement).disabled,
    ).toBe(false);
    const card = screen.getByText(long.title).closest('article')!;
    expect(
      within(card).getByRole('link', { name: 'View registry record' }).getAttribute('href'),
    ).toBe(long.sourceUrl);
    await user.click(within(card).getByRole('button', { name: 'Review eligibility criteria' }));
    expect(card.textContent).toContain('Requirement 81');
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('renders the backend relevance order and provenance in the main trial search', async () => {
    const user = userEvent.setup();
    const rankedFirst = { ...trial, id: 'NCT87654321', title: 'Relevance-ranked metabolic study' };
    vi.mocked(client.trials.search).mockResolvedValue({
      trials: [rankedFirst, trial],
      nextPageToken: null,
      retrieval: {
        mode: 'learned',
        corpusDigest: 'a'.repeat(64),
        modelRevisions: {},
        scope: 'supplied_candidates',
      },
    });
    render(<WorkspaceApp />);
    await saveSample(user);
    expect(screen.queryByText('Relevance-ranked')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    expect(await screen.findByText('Relevance-ranked')).toBeTruthy();
    expect(screen.getByText(/Each result page is ordered by relevance/)).toBeTruthy();
    expect(
      within(screen.getByRole('main'))
        .getAllByRole('heading', { level: 3 })
        .map((item) => item.textContent),
    ).toEqual([rankedFirst.title, trial.title]);
    await user.click(screen.getByRole('combobox', { name: 'Study registry' }));
    await user.click(screen.getByRole('option', { name: 'ISRCTN' }));
    expect(screen.queryByText('Relevance-ranked')).toBeNull();
  });
  it('searches ISRCTN and carries its registry into coordinator discovery', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('combobox', { name: 'Study registry' }));
    await user.click(screen.getByRole('option', { name: 'ISRCTN' }));
    const study = {
      ...trial,
      id: 'ISRCTN12345678',
      source: 'isrctn' as const,
      sourceUrl: 'https://www.isrctn.com/ISRCTN12345678',
    };
    vi.mocked(client.trials.search).mockResolvedValue({
      trials: [study],
      nextPageToken: null,
      retrieval: {
        mode: 'learned',
        corpusDigest: 'a'.repeat(64),
        modelRevisions: {},
        scope: 'supplied_candidates',
      },
    });
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    expect(await screen.findByText(study.id)).toBeTruthy();
    expect(screen.getByText('Relevance-ranked')).toBeTruthy();
    expect(client.trials.search).toHaveBeenCalledWith(
      expect.objectContaining({ registry: 'isrctn' }),
      expect.any(AbortSignal),
    );
    await user.click(screen.getByRole('button', { name: 'Find and screen' }));
    expect(client.runs.create).toHaveBeenCalledWith(
      expect.objectContaining({ search: expect.objectContaining({ registry: 'isrctn' }) }),
      expect.any(AbortSignal),
    );
  });
  it('screens a provided protocol and validates its required fields', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('tab', { name: 'Provided protocol' }));
    await user.click(screen.getByRole('button', { name: 'Screen this protocol' }));
    expect(screen.getByRole('alert').textContent).toMatch(/title and eligibility/);
    await user.type(screen.getByLabelText('Protocol title'), 'My protocol');
    await user.type(
      screen.getByLabelText('Eligibility criteria'),
      'Inclusion criteria:\nAge 40 to 75',
    );
    await user.click(screen.getByRole('button', { name: 'Screen this protocol' }));
    await waitFor(() =>
      expect(client.runs.create).toHaveBeenCalledWith(
        expect.objectContaining({
          maxTrials: 1,
          trials: [
            {
              id: 'provided-protocol',
              title: 'My protocol',
              conditions: ['Type 2 diabetes'],
              eligibilityText: 'Inclusion criteria:\nAge 40 to 75',
            },
          ],
        }),
        expect.any(AbortSignal),
      ),
    );
  });
  it('starts automatic discovery with an explicit trial cap', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByLabelText('Maximum trials'));
    await user.click(screen.getByRole('option', { name: '2 trials' }));
    await user.click(screen.getByRole('button', { name: 'Find and screen' }));
    await waitFor(() =>
      expect(client.runs.create).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId,
          maxTrials: 2,
          search: { conditions: ['Type 2 diabetes'] },
        }),
        expect.any(AbortSignal),
      ),
    );
  });
  it('restores a report from its URL under strict mode and loads its patient sources', async () => {
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    render(
      <StrictMode>
        <WorkspaceApp />
      </StrictMode>,
    );
    await screen.findByRole('heading', { name: 'Screening summary' });
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: /Patient summary, line 1/ }) as HTMLButtonElement)
          .disabled,
      ).toBe(false),
    );
    expect(client.patients.get).toHaveBeenCalledWith(patientId, expect.any(AbortSignal));
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('opens a saved run from recent history without starting another one', async () => {
    const user = userEvent.setup();
    vi.mocked(client.runs.list).mockResolvedValue([completedRun()]);
    render(<WorkspaceApp />);
    await user.click(await screen.findByRole('button', { name: `Open run ${runId.slice(0, 8)}` }));
    await screen.findByText('Current eGFR result with date and units');
    expect(client.runs.create).not.toHaveBeenCalled();
  });
  it('shows a user-facing access message without developer credentials or settings', async () => {
    vi.mocked(client.runs.list).mockRejectedValueOnce(new AgentApiError('auth', 401));
    render(<WorkspaceApp />);
    await screen.findByText('Workspace access is restricted. Contact your administrator.');
    expect(screen.queryByLabelText('Backend access token')).toBeNull();
    expect(screen.queryByRole('button', { name: /settings/i })).toBeNull();
    expect(screen.queryByText(/API key|same-origin|token counts/i)).toBeNull();
    expect(localStorage.length).toBe(0);
  });
  it('shows empty search results, pagination and registry errors', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    vi.mocked(client.trials.search).mockResolvedValueOnce({ trials: [], nextPageToken: null });
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await screen.findByText('No trials found for this search');
    vi.mocked(client.trials.search).mockRejectedValueOnce(new Error('Registry unavailable'));
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await screen.findByRole('alert');
    expect(screen.getByRole('alert').textContent).toBe('Registry unavailable');
    vi.mocked(client.trials.search).mockResolvedValueOnce({
      trials: [trial],
      nextPageToken: 'more',
    });
    await user.click(screen.getByRole('button', { name: 'Search trials' }));
    await user.click(await screen.findByRole('button', { name: 'Load more trials' }));
    expect(client.trials.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageToken: 'more' }),
      expect.any(AbortSignal),
    );
  });
  it('cancels an active run and lets the user return to trials', async () => {
    const user = userEvent.setup();
    vi.mocked(client.runs.get).mockResolvedValue({ ...queuedRun(), stage: 'screening' });
    vi.mocked(client.runs.events).mockImplementation(async (_id, _after, _callback, signal) => {
      await new Promise<void>((resolve) =>
        signal.addEventListener('abort', () => resolve(), { once: true }),
      );
    });
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('button', { name: 'Find and screen' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel run' }));
    await screen.findByText('Run cancelled.');
    await user.click(screen.getByRole('button', { name: 'Back to trials' }));
    await screen.findByRole('heading', { name: 'Find the right trials to review' });
  });
  it('preserves the saved record when navigating back and resets it explicitly', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await saveSample(user);
    await user.click(screen.getByRole('button', { name: 'Patient record' }));
    await screen.findByText('55 years old');
    await user.click(screen.getByRole('button', { name: 'Replace record' }));
    await screen.findByLabelText('Patient summary');
    expect(
      (screen.getByRole('button', { name: 'Evidence report' }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });
  it('uploads a structured patient file through the backend hook', async () => {
    const user = userEvent.setup();
    render(<WorkspaceApp />);
    await user.click(screen.getByRole('tab', { name: 'Upload file' }));
    const file = new File(['{"resourceType":"Bundle"}'], 'record.json', {
      type: 'application/json',
    });
    fireEvent.change(screen.getByLabelText('Patient file'), { target: { files: [file] } });
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    await screen.findByRole('heading', { name: 'Find the right trials to review' });
    expect(client.patients.upload).toHaveBeenCalledWith(file, 'synthetic', expect.any(AbortSignal));
  });
  it('shows patient-source restore failures without discarding the saved report', async () => {
    vi.mocked(client.patients.get).mockRejectedValueOnce(new Error('Sources unavailable'));
    window.history.replaceState(null, '', '/workspace?run=' + runId);
    render(<WorkspaceApp />);
    await screen.findByRole('heading', { name: 'Screening summary' });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Sources unavailable'));
  });
});
