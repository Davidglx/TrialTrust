import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { EvidenceChart } from '../../src/features/workspace/EvidenceChart/EvidenceChart';
import { AgentFlowGraph } from '../../src/features/workspace/AgentFlowGraph/AgentFlowGraph';
import { TrialCountSelect } from '../../src/features/workspace/TrialCountSelect/TrialCountSelect';
import { EvidenceReport } from '../../src/features/workspace/EvidenceReport/EvidenceReport';
import { AgentRunPanel } from '../../src/features/workspace/AgentRunPanel/AgentRunPanel';
import { ReportHelpers } from '../../src/helpers/report-helpers';
import { AgentHelpers } from '../../src/helpers/agent-helpers';
import { completedRun, queuedRun, event, patient } from './fixtures';
vi.mock('../../src/helpers/report-helpers', async (original) => {
  const actual = await original<typeof import('../../src/helpers/report-helpers')>();
  return {
    ...actual,
    ReportHelpers: Object.assign(actual.ReportHelpers, {
      verifyReportSignature: vi.fn(async () => true),
    }),
  };
});
describe('evidence references and presentation', () => {
  it('numbers unique sources consistently across findings and never mixes patient records', () => {
    const report = completedRun().report!;
    report.results[0].findings[2].evidence = [
      ...report.results[0].findings[0].evidence,
      { sourceId: 'missing', quote: 'Unavailable' },
    ];
    const citations = ReportHelpers.reportCitations(report, patient);
    expect(citations.map((c) => [c.number, c.sourceId])).toEqual([
      [1, 'text:1'],
      [2, 'text:2'],
      [3, 'missing'],
    ]);
    expect(citations[2].source).toBeNull();
    expect(
      ReportHelpers.reportCitations(report, { ...patient, id: 'other' }).every(
        (c) => c.source === null,
      ),
    ).toBe(true);
    expect(ReportHelpers.reportCitations(report).every((c) => c.source === null)).toBe(true);
    expect(ReportHelpers.countFindings(report.results[0].findings)).toEqual({
      met: 1,
      unknown: 1,
      not_met: 1,
      total: 3,
    });
    expect(ReportHelpers.countFindings([]).total).toBe(0);
  });
  it('formats escaped protocol text and source IDs without mutating signed data or longer identifiers', () => {
    const citations = ReportHelpers.reportCitations(completedRun().report!, patient);
    const input = String.raw`* **Adults** (\>=18 years) \[record\]: text:1. text:10 and text:2.`;
    expect(ReportHelpers.formatEvidenceText(input, citations)).toBe(
      'Adults (>=18 years) [record]: [1]. text:10 and [2].',
    );
    expect(ReportHelpers.formatEvidenceText('line 1\n* second item')).toBe('line 1\nsecond item');
    expect(input).toContain('text:1');
    expect(ReportHelpers.formatEvidenceText('BMI >25')).toBe('BMI >25');
  });
  it('keeps provider-specific errors out of current and historical screens', () => {
    expect(AgentHelpers.agentMessage('Claude incomplete', 'AI_INCOMPLETE')).toContain('No report');
    for (const code of [
      'AI_INVALID_OUTPUT',
      'AI_NOT_CONFIGURED',
      'AI_AUTHENTICATION_FAILED',
      'AI_RATE_LIMITED',
      'AI_REQUEST_FAILED',
    ])
      expect(AgentHelpers.agentMessage('Claude', code)).not.toMatch(/Claude|Anthropic/i);
    expect(AgentHelpers.agentMessage('Claude failed')).toBe('the screening service failed');
    expect(AgentHelpers.agentMessage('Cancelled')).toBe('Cancelled');
  });
});
describe('interactive workspace graphs', () => {
  it('renders counts and per-study comparisons and filters findings through graph segments', async () => {
    const user = userEvent.setup();
    const report = completedRun().report!;
    report.results.push({ ...report.results[0], trialId: 'other' });
    const change = vi.fn();
    const { rerender } = render(<EvidenceChart report={report} filter="all" onFilter={change} />);
    expect(screen.getByText('6')).toBeTruthy();
    expect(
      screen.getAllByRole('group', { name: '1 supported, 1 need information, 1 conflicts' }),
    ).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Filter supported findings' }));
    expect(change).toHaveBeenLastCalledWith('met');
    rerender(<EvidenceChart report={report} filter="met" onFilter={change} />);
    await user.click(screen.getByRole('button', { name: 'Filter supported findings' }));
    expect(change).toHaveBeenLastCalledWith('all');
    await user.click(screen.getByRole('button', { name: 'Filter needs information findings' }));
    expect(change).toHaveBeenLastCalledWith('unknown');
    rerender(
      <EvidenceChart report={{ ...report, results: [] }} filter="unknown" onFilter={change} />,
    );
    expect(screen.getByText('No criteria returned')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Filter needs information findings' }));
    expect(change).toHaveBeenLastCalledWith('all');
  });
  it('graph filtering preserves reference numbers and the visible quotation opens its original source', async () => {
    const user = userEvent.setup();
    render(<EvidenceReport run={completedRun()} patient={patient} onNewCase={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Filter potential conflicts findings' }));
    expect(screen.getByText('[2]')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Age 40 to 75' })).toBeNull();
    await user.click(
      screen.getByRole('button', { name: 'Open reference 2: Patient summary, line 2' }),
    );
    expect(screen.getByRole('dialog').querySelector('mark')?.textContent).toBe('Type 2 diabetes');
    expect(screen.getByText('Reference [2]')).toBeTruthy();
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { bubbles: true, cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
  }, 15000);
  it('renders actual active, completed and stopped stages without claiming later work completed', () => {
    const { rerender } = render(
      <AgentFlowGraph
        run={{ ...queuedRun(), stage: 'screening' }}
        events={[event(1, 'intake'), event(2, 'screening')]}
      />,
    );
    expect(screen.getByText('In progress')).toBeTruthy();
    expect(screen.getAllByText('Complete')).toHaveLength(2);
    rerender(
      <AgentFlowGraph
        run={{ ...queuedRun(), stage: 'failed' }}
        events={[event(1, 'screening'), event(2, 'failed')]}
      />,
    );
    expect(screen.getByText('Stopped')).toBeTruthy();
    expect(screen.getByText('Waiting')).toBeTruthy();
    expect(screen.queryByText('In progress')).toBeNull();
    rerender(<AgentFlowGraph run={completedRun()} events={[]} />);
    expect(screen.getAllByText('Complete')).toHaveLength(4);
    rerender(<AgentFlowGraph run={queuedRun()} events={[]} />);
    expect(screen.getAllByText('Waiting')).toHaveLength(3);
    rerender(<AgentFlowGraph run={{ ...queuedRun(), stage: 'cancelled' }} events={[]} />);
    expect(screen.getByText('Workflow stopped')).toBeTruthy();
  });
  it('redacts a historical provider failure in both the alert and activity trail', () => {
    render(
      <AgentRunPanel
        run={{
          ...queuedRun(),
          stage: 'failed',
          error: { code: 'AI_INCOMPLETE', message: 'Claude did not return a complete result' },
        }}
        events={[{ ...event(1, 'failed'), message: 'Claude did not return a complete result' }]}
        transport="streaming"
        busy={false}
        onCancel={() => {}}
        onReport={() => {}}
        onTrials={() => {}}
      />,
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Claude');
    expect(screen.queryByText(/Claude/)).toBeNull();
  });
});
describe('React Select trial limit', () => {
  it('supports the keyboard and exposes the selected count accessibly', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = render(<TrialCountSelect value={3} onChange={change} />);
    const control = screen.getByRole('combobox', { name: 'Maximum trials' });
    control.focus();
    await user.keyboard('{ArrowDown}{Home}{Enter}');
    expect(change).toHaveBeenLastCalledWith(1);
    rerender(<TrialCountSelect value={1} onChange={change} />);
    expect(screen.getByText('1 trial')).toBeTruthy();
    rerender(<TrialCountSelect value={1} disabled onChange={change} />);
    expect((screen.getByLabelText('Maximum trials') as HTMLInputElement).disabled).toBe(true);
  });
});
