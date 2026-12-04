import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { toast } from 'react-toastify';
import { PatientIntake } from '../../src/features/workspace/PatientIntake/PatientIntake';
import { AgentRunPanel } from '../../src/features/workspace/AgentRunPanel/AgentRunPanel';
import { EvidenceReport } from '../../src/features/workspace/EvidenceReport/EvidenceReport';
import { SourceDialog } from '../../src/features/workspace/SourceDialog/SourceDialog';
import { WorkspaceSidebar } from '../../src/features/workspace/WorkspaceSidebar/WorkspaceSidebar';
import { Disclosure } from '../../src/features/workspace/Disclosure/Disclosure';
import { ReportHelpers } from '../../src/helpers/report-helpers';
import { AppNotifications } from '../../src/components/AppNotifications/AppNotifications';
import { completedRun, event, patient, queuedRun, runId } from './fixtures';
vi.mock('../../src/helpers/report-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/report-helpers')>();
  return {
    ...actual,
    ReportHelpers: Object.assign(actual.ReportHelpers, {
      verifyReportSignature: vi.fn(async () => true),
      renderAgentReport: vi.fn(async () => new Blob(['%PDF-1.7'], { type: 'application/pdf' })),
    }),
  };
});
beforeEach(() => toast.dismiss());
const intakeProps = () => ({
  patient: null,
  busy: false,
  error: '',
  onSave: vi.fn(async () => {}),
  onContinue: vi.fn(),
  onReplace: vi.fn(),
  onSample: vi.fn(),
  locked: false,
});
describe('patient intake controls', () => {
  it('validates summary input and loads synthetic cases without running agents', async () => {
    const user = userEvent.setup();
    const props = intakeProps();
    render(
      <>
        <AppNotifications />
        <PatientIntake {...props} />
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Add a patient summary/);
    expect(
      await within(screen.getByLabelText('Notifications')).findByText('Add a patient summary.'),
    ).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Respiratory care/ }));
    expect((screen.getByLabelText('Patient summary') as HTMLTextAreaElement).value).toMatch(
      /Asthma/,
    );
    expect(props.onSample).toHaveBeenCalledTimes(1);
    await user.click(screen.getByLabelText('Real patient record'));
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    expect(props.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ provenance: 'real', text: expect.stringContaining('Asthma') }),
    );
  });
  it('validates and submits JSON and file input with explicit provenance', async () => {
    const user = userEvent.setup();
    const props = intakeProps();
    render(<PatientIntake {...props} />);
    await user.click(screen.getByRole('tab', { name: 'Structured data' }));
    fireEvent.change(screen.getByLabelText('JSON patient record'), { target: { value: '{bad' } });
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    expect(screen.getByRole('alert').textContent).toMatch(/JSON/);
    fireEvent.change(screen.getByLabelText('JSON patient record'), {
      target: { value: '{"resourceType":"Bundle"}' },
    });
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    expect(props.onSave).toHaveBeenLastCalledWith({
      provenance: 'synthetic',
      structured: { resourceType: 'Bundle' },
    });
    await user.click(screen.getByRole('tab', { name: 'Upload file' }));
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Choose a patient file/);
    const file = new File(['record'], 'case.txt', { type: 'text/plain' });
    await user.upload(screen.getByLabelText('Patient file'), file);
    expect(screen.getByText('case.txt')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Save patient record' }));
    expect(props.onSave).toHaveBeenLastCalledWith({ file, provenance: 'synthetic' });
    await user.click(screen.getByRole('button', { name: 'Remove selected file' }));
    expect(screen.queryByText('case.txt')).toBeNull();
  });
  it('accepts drag and drop and exposes file validation errors', async () => {
    const user = userEvent.setup();
    render(<PatientIntake {...intakeProps()} />);
    await user.click(screen.getByRole('tab', { name: 'Upload file' }));
    const target = screen.getByText('Drop a patient record here').parentElement!;
    fireEvent.dragOver(target);
    fireEvent.dragLeave(target);
    fireEvent.drop(target, { dataTransfer: { files: [new File(['not supported'], 'bad.exe')] } });
    expect(screen.getByRole('alert').textContent).toMatch(/PDF/);
    fireEvent.drop(target, { dataTransfer: { files: [new File(['record'], 'good.txt')] } });
    expect(screen.getByText('good.txt')).toBeTruthy();
  });
  it('shows saved patient sources and routes continuation/replacement actions', async () => {
    const user = userEvent.setup();
    const props = intakeProps();
    render(<PatientIntake {...props} patient={patient} />);
    expect(screen.getByText('55 years old')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Continue to trials' }));
    await user.click(screen.getByRole('button', { name: 'Replace record' }));
    expect(props.onContinue).toHaveBeenCalledTimes(1);
    expect(props.onReplace).toHaveBeenCalledTimes(1);
  });
});
describe('live run and workspace navigation', () => {
  it('renders actual stages and events and allows cancellation', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <AgentRunPanel
        run={{ ...queuedRun(), stage: 'screening' }}
        events={[event(1, 'intake'), event(2)]}
        transport="polling"
        busy={false}
        onCancel={onCancel}
        onReport={() => {}}
        onTrials={() => {}}
      />,
    );
    expect(screen.getByText('Checking for updates')).toBeTruthy();
    expect(screen.getByText('In progress')).toBeTruthy();
    expect(screen.getAllByText('Comparing patient sources with criteria')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Cancel run' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
  it('handles failed/cancelled runs and completed-report navigation', async () => {
    const user = userEvent.setup();
    const onReport = vi.fn();
    const onTrials = vi.fn();
    const props = {
      events: [event(1, 'screening')],
      transport: 'streaming' as const,
      busy: false,
      onCancel: () => {},
      onReport,
      onTrials,
    };
    const { rerender } = render(
      <AgentRunPanel
        {...props}
        run={{
          ...queuedRun(),
          stage: 'failed',
          error: { code: 'PROVIDER_FAILURE', message: 'Provider unavailable' },
        }}
      />,
    );
    expect(screen.getByRole('alert').textContent).toMatch(/Provider unavailable/);
    await user.click(screen.getByRole('button', { name: 'Back to trials' }));
    expect(onTrials).toHaveBeenCalledTimes(1);
    rerender(<AgentRunPanel {...props} run={{ ...queuedRun(), stage: 'cancelled' }} />);
    expect(screen.getByText('Run cancelled.')).toBeTruthy();
    rerender(<AgentRunPanel {...props} run={completedRun()} />);
    await user.click(screen.getByRole('button', { name: 'Review evidence report' }));
    expect(onReport).toHaveBeenCalledTimes(1);
  });
  it('disables unavailable steps and wires new cases, recents and wallet disconnect', async () => {
    const user = userEvent.setup();
    const onStep = vi.fn();
    const onResume = vi.fn();
    const onNew = vi.fn();
    const onDisconnect = vi.fn();
    render(
      <WorkspaceSidebar
        step="patient"
        onStep={onStep}
        hasPatient={false}
        hasRun={false}
        hasReport={false}
        locked={false}
        recentRuns={[queuedRun()]}
        onResume={onResume}
        onNew={onNew}
        onDisconnect={onDisconnect}
      />,
    );
    expect(
      (screen.getByRole('button', { name: 'Find trials' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Patient record' }));
    expect(onStep).toHaveBeenCalledWith('patient');
    await user.click(screen.getByRole('button', { name: 'New case' }));
    await user.click(screen.getByRole('button', { name: `Open run ${runId.slice(0, 8)}` }));
    await user.click(screen.getByRole('button', { name: 'Disconnect' }));
    expect(onNew).toHaveBeenCalledTimes(1);
    expect(onResume).toHaveBeenCalledWith(runId);
    expect(onDisconnect).toHaveBeenCalledTimes(1);
  });
});
describe('report evidence and dialogs', () => {
  it('shows an empty state before a completed report exists', () => {
    render(<EvidenceReport run={queuedRun()} patient={patient} onNewCase={() => {}} />);
    expect(screen.getByText('No completed report yet')).toBeTruthy();
  });
  it('filters findings, opens exact patient citations, verifies and downloads a signed report', async () => {
    const user = userEvent.setup();
    const onNew = vi.fn();
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = vi.fn(() => 'blob:report');
        static revokeObjectURL = vi.fn();
      },
    );
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<EvidenceReport run={completedRun()} patient={patient} onNewCase={onNew} />);
    await waitFor(() => expect(screen.getByText('Verified')).toBeTruthy());
    await user.click(screen.getByRole('button', { name: 'Needs information' }));
    expect(screen.getByText('eGFR at least 60')).toBeTruthy();
    expect(screen.queryByText('Age 40 to 75')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Conflicts' }));
    expect(screen.getByText('Documented type 2 diabetes')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'All' }));
    await user.click(screen.getByRole('button', { name: /Patient summary, line 1/ }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Full source')).toBeTruthy();
    expect(dialog.querySelector('mark')?.textContent).toBe('55 years old');
    await user.click(screen.getByRole('button', { name: 'Close source' }));
    await user.click(screen.getByRole('button', { name: 'Download PDF' }));
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole('button', { name: 'New case' }));
    expect(onNew).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('report-digest')).toBeNull();
    expect(screen.queryByText(/input tokens/)).toBeNull();
  }, 15000);
  it('shows PDF preparation and handles export failures without downloading raw data', async () => {
    const user = userEvent.setup();
    let reject!: (reason: Error) => void;
    vi.mocked(ReportHelpers.renderAgentReport).mockImplementationOnce(
      () =>
        new Promise((_resolve, fail) => {
          reject = fail;
        }),
    );
    render(
      <>
        <AppNotifications />
        <EvidenceReport run={completedRun()} patient={patient} onNewCase={() => {}} />
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Download PDF' }));
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: 'Preparing PDF…' }) as HTMLButtonElement).disabled,
      ).toBe(true),
    );
    reject(new Error('render failed'));
    await screen.findByRole('alert');
    expect(screen.getByRole('alert').textContent).toContain('PDF could not be prepared');
    const notifications = screen.getByLabelText('Notifications');
    const notice = await within(notifications).findByText('Report download failed.');
    expect(notice.closest('[role="status"]')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Download PDF' }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });
  it('does not claim unverifiable signatures or show sources from another patient', async () => {
    vi.mocked(ReportHelpers.verifyReportSignature).mockResolvedValueOnce(false);
    render(
      <EvidenceReport
        run={completedRun()}
        patient={{ ...patient, id: 'different' }}
        onNewCase={() => {}}
      />,
    );
    await waitFor(() => expect(screen.getByText('Not verified')).toBeTruthy());
    expect(
      (
        screen.getByRole('button', {
          name: /Open reference 1: Original source unavailable/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });
  it('shows surrounding saved source lines once and keeps the cited line highlighted', () => {
    render(
      <SourceDialog
        source={patient.sources[0]}
        patient={patient}
        reference={{ sourceId: 'text:1', quote: '55 years old' }}
        onClose={() => {}}
        citationNumber={1}
      />,
    );
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Type 2 diabetes diagnosed in 2018')).toBeTruthy();
    expect(within(dialog).getAllByText('55 years old')).toHaveLength(1);
    expect(within(dialog).queryByText('VERBATIM EXTRACT')).toBeNull();
    expect(dialog.querySelector('.cited mark')?.textContent).toBe('55 years old');
    expect(within(dialog).getByText('Synthetic record')).toBeTruthy();
  });
  it('replaces empty study cards with one clear filtered-report state', async () => {
    const user = userEvent.setup();
    const run = completedRun();
    run.report!.results[0].findings = run.report!.results[0].findings.filter(
      (finding) => finding.status !== 'not_met',
    );
    render(<EvidenceReport run={run} patient={patient} onNewCase={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Conflicts' }));
    expect(screen.getByText('No findings match this filter')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'A study of metabolic health' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Show all findings' }));
    expect(screen.getByRole('heading', { name: 'A study of metabolic health' })).toBeTruthy();
  });
  it('exposes additional registry searches at the top and bottom without changing the saved report', async () => {
    const user = userEvent.setup();
    const find = vi.fn();
    const run = completedRun();
    render(<EvidenceReport run={run} patient={patient} onNewCase={() => {}} onFindTrials={find} />);
    expect(screen.getByText('Registries in this report')).toBeTruthy();
    expect(screen.getByText('Explore more studies')).toBeTruthy();
    const actions = screen.getAllByRole('button', { name: 'Search ISRCTN studies' });
    expect(actions).toHaveLength(2);
    await user.click(actions[0]);
    await user.click(actions[1]);
    await user.click(screen.getByRole('button', { name: 'Search ClinicalTrials.gov' }));
    expect(find.mock.calls).toEqual([['isrctn'], ['isrctn'], ['clinicaltrials.gov']]);
    expect(run.report!.trials).toHaveLength(1);
  });
  it('source dialog handles missing quote and native escape/backdrop cancellation', () => {
    const onClose = vi.fn();
    render(
      <SourceDialog
        source={patient.sources[0]}
        reference={{ sourceId: 'text:1', quote: 'absent quote' }}
        onClose={onClose}
      />,
    );
    const dialog = screen.getByRole('dialog');
    fireEvent(dialog, new Event('cancel', { bubbles: true, cancelable: true }));
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(dialog.querySelector('mark')).toBeNull();
  });
  it('disclosure toggles accessibly', async () => {
    const user = userEvent.setup();
    render(<Disclosure label="Inspect criteria">Full criteria text</Disclosure>);
    const button = screen.getByRole('button', { name: 'Inspect criteria' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await user.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Full criteria text')).toBeTruthy();
    await user.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
  it('downloads a branded PDF with a readable filename and cleans up its URL', async () => {
    vi.useFakeTimers();
    const create = vi.fn(() => 'blob:download');
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = create;
        static revokeObjectURL = revoke;
      },
    );
    let filename = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      filename = this.download;
    });
    const run = completedRun();
    await ReportHelpers.downloadAgentReport(
      { report: run.report!, receipt: run.receipt! },
      patient,
    );
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/pdf' }));
    expect(filename).toBe('TrialTrust-Screening-Report-22222222.pdf');
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith('blob:download');
    vi.useRealTimers();
  });
});
