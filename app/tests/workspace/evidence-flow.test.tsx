import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EvidenceFlowGraph } from '../../src/features/workspace/EvidenceFlowGraph/EvidenceFlowGraph';
import { EvidenceHelpers } from '../../src/helpers/evidence-helpers';
import { completedRun, patient } from './fixtures';
const preferences = vi.hoisted(() => ({ reduced: true, visible: true }));
vi.mock('motion/react', async (original) => ({
  ...(await original<typeof import('motion/react')>()),
  useReducedMotion: () => preferences.reduced,
  useInView: () => preferences.visible,
}));
afterEach(() => {
  preferences.reduced = true;
  preferences.visible = true;
});
describe('report evidence connections', () => {
  it('counts source passages and criteria separately, deduplicates cited sources, and preserves the report', () => {
    const report = completedRun().report!;
    const first = report.results[0].findings[0].evidence[0];
    report.results[0].findings[0].evidence.push({ ...first });
    const original = JSON.stringify(report);
    const flow = EvidenceHelpers.evidenceFlowSummary(report, patient);
    expect(flow.findings).toBe(3);
    expect(flow.inputs[0].detail).toBe(`${patient.sources.length} source passages`);
    expect(flow.inputs[1].detail).toBe(`${report.trials[0].criteria.length} criteria · 1 trial`);
    expect(flow.inputs[2].detail).toBe('2 cited sources');
    expect(flow.inputs.every((input) => input.available)).toBe(true);
    expect(JSON.stringify(report)).toBe(original);
  });
  it('does not attach sources from another patient and handles empty and singular inputs', () => {
    const report = completedRun().report!;
    expect(EvidenceHelpers.evidenceFlowSummary(report, null).inputs[0]).toMatchObject({
      detail: 'Original not loaded',
      available: false,
    });
    expect(
      EvidenceHelpers.evidenceFlowSummary(report, { ...patient, id: 'other-patient' }).inputs[0]
        .available,
    ).toBe(false);
    report.trials[0].criteria = report.trials[0].criteria.slice(0, 1);
    report.results[0].findings = report.results[0].findings.slice(0, 1);
    const one = EvidenceHelpers.evidenceFlowSummary(report, {
      ...patient,
      sources: patient.sources.slice(0, 1),
    });
    expect(one.inputs.map((input) => input.detail)).toEqual([
      '1 source passage',
      '1 criterion · 1 trial',
      '1 cited source',
    ]);
    expect(one.findings).toBe(1);
    const empty = EvidenceHelpers.evidenceFlowSummary(
      { ...report, trials: [], results: [] },
      { ...patient, sources: [] },
    );
    expect(empty.inputs.every((input) => !input.available)).toBe(true);
    expect(empty.inputs.map((input) => input.detail)).toEqual([
      '0 source passages',
      '0 criteria · 0 trials',
      '0 cited sources',
    ]);
    expect(empty.findings).toBe(0);
  });
  it('exposes the real connections accessibly without replay controls or motion when reduced motion is enabled', () => {
    const { container } = render(
      <EvidenceFlowGraph report={completedRun().report!} patient={patient} />,
    );
    expect(screen.getByRole('heading', { name: 'From record to report' })).toBeTruthy();
    expect(
      screen.getByRole('img', {
        name: /Evidence flow:.*Screening report, 3 findings for study-team review/,
      }),
    ).toBeTruthy();
    expect(screen.getByText('Patient record')).toBeTruthy();
    expect(screen.getByText('Trial criteria')).toBeTruthy();
    expect(screen.getByText('Source citations')).toBeTruthy();
    expect(container.querySelectorAll('animateMotion')).toHaveLength(0);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('starts connector motion on entry and skips the unavailable original-source connection', () => {
    preferences.reduced = false;
    preferences.visible = false;
    const report = completedRun().report!;
    const { container, rerender } = render(<EvidenceFlowGraph report={report} patient={null} />);
    expect(container.querySelectorAll('animateMotion')).toHaveLength(0);
    preferences.visible = true;
    rerender(<EvidenceFlowGraph report={report} patient={null} />);
    expect(container.querySelectorAll('animateMotion')).toHaveLength(2);
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Original not loaded');
    rerender(<EvidenceFlowGraph report={report} patient={patient} />);
    expect(container.querySelectorAll('animateMotion')).toHaveLength(3);
  });
});
