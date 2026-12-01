import userEvent from '@testing-library/user-event';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EvidenceChart } from '../../src/features/workspace/EvidenceChart/EvidenceChart';
import { AnimatedCount } from '../../src/features/workspace/AnimatedCount/AnimatedCount';
import { EvidenceHelpers } from '../../src/helpers/evidence-helpers';
import { completedRun } from './fixtures';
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
describe('evidence chart data and interaction', () => {
  it('uses one count scale across studies and safely handles missing studies and empty results', () => {
    const report = completedRun().report!;
    report.results.push({
      ...report.results[0],
      trialId: 'missing-study',
      findings: Array.from({ length: 13 }, () => report.results[0].findings[0]),
    });
    const original = JSON.stringify(report);
    const rows = EvidenceHelpers.trialEvidenceRows(report);
    expect(rows[1].title).toBe('missing-study');
    expect(rows.map((row) => row.counts.total)).toEqual([3, 13]);
    expect(EvidenceHelpers.evidenceAxisMaximum(rows)).toBe(15);
    expect(EvidenceHelpers.evidenceAxisMaximum([])).toBe(5);
    expect(EvidenceHelpers.evidencePercentage(1, 3)).toBe(33);
    expect(EvidenceHelpers.evidencePercentage(0, 0)).toBe(0);
    expect(JSON.stringify(report)).toBe(original);
  });
  it('exposes hover details and supports Enter and Space on a status control', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender, container } = render(
      <EvidenceChart report={completedRun().report!} filter="all" onFilter={change} />,
    );
    const ring = screen.getByRole('button', { name: 'Filter supported findings' });
    fireEvent.mouseEnter(ring);
    await waitFor(() => expect(screen.getByRole('tooltip').textContent).toContain('1 of 3'));
    expect(container.querySelectorAll('[data-muted="true"]')).toHaveLength(0);
    expect(container.querySelector('.overview-total strong')?.textContent).toBe('3');
    fireEvent.keyDown(ring, { key: 'ArrowRight' });
    expect(change).not.toHaveBeenCalled();
    ring.focus();
    await user.keyboard('{Enter}');
    expect(change).toHaveBeenLastCalledWith('met');
    rerender(<EvidenceChart report={completedRun().report!} filter="met" onFilter={change} />);
    await user.keyboard(' ');
    expect(change).toHaveBeenLastCalledWith('all');
    fireEvent.mouseLeave(ring);
    fireEvent.focus(ring);
    await waitFor(() => expect(screen.getByRole('tooltip').textContent).toContain('Supported'));
    fireEvent.blur(ring);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });
  it('shows per-trial counts on a shared axis and makes each segment keyboard selectable', async () => {
    const report = completedRun().report!;
    report.results.push({
      ...report.results[0],
      trialId: 'larger-study',
      findings: Array.from({ length: 9 }, () => report.results[0].findings[0]),
    });
    const change = vi.fn();
    const { container } = render(<EvidenceChart report={report} filter="all" onFilter={change} />);
    const bar = screen.getByRole('button', { name: 'larger-study: 9 supported findings' });
    expect(bar.getAttribute('width')).toBe('450');
    const first = container.querySelector('.comparison-row rect');
    expect(first?.getAttribute('width')).toBe('50');
    fireEvent.mouseEnter(bar);
    await waitFor(() => expect(screen.getByRole('tooltip').textContent).toContain('9 of 9'));
    expect(screen.getByRole('tooltip').textContent).toContain('larger-study');
    fireEvent.click(bar);
    expect(change).toHaveBeenLastCalledWith('met');
    fireEvent.keyDown(bar, { key: 'Enter' });
    fireEvent.keyDown(bar, { key: ' ' });
    expect(change).toHaveBeenCalledTimes(3);
    fireEvent.keyDown(bar, { key: 'Escape' });
    expect(change).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.mouseLeave(bar);
    fireEvent.focus(bar);
    await waitFor(() => expect(screen.getByRole('tooltip').textContent).toContain('larger-study'));
    fireEvent.blur(bar);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });
  it('previews legend totals on hover and focus, including zero-count statuses', async () => {
    const report = completedRun().report!;
    report.results[0].findings = [report.results[0].findings[0]];
    render(<EvidenceChart report={report} filter="all" onFilter={() => {}} />);
    const legend = screen.getByRole('button', { name: 'Filter potential conflicts findings' });
    fireEvent.mouseEnter(legend);
    await waitFor(() => expect(screen.getByRole('tooltip').textContent).toContain('0 of 1'));
    fireEvent.mouseLeave(legend);
    fireEvent.focus(legend);
    await waitFor(() =>
      expect(screen.getByRole('tooltip').textContent).toContain('Potential conflicts'),
    );
    fireEvent.blur(legend);
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });
  it('replaces tooltip contents immediately and dismisses stale details on scroll, resize and Escape', () => {
    const { container } = render(
      <EvidenceChart report={completedRun().report!} filter="all" onFilter={() => {}} />,
    );
    const first = screen.getByRole('button', { name: 'Filter supported findings' });
    const next = screen.getByRole('button', { name: 'Filter needs information findings' });
    fireEvent.mouseEnter(first);
    const tooltip = screen.getByRole('tooltip');
    expect(first.getAttribute('aria-describedby')).toBe(tooltip.id);
    fireEvent.mouseEnter(next);
    expect(screen.getByRole('tooltip')).toBe(tooltip);
    expect(tooltip.textContent).toContain('Needs information');
    expect(tooltip.textContent).not.toContain('Supported');
    expect(first.hasAttribute('aria-describedby')).toBe(false);
    expect(next.getAttribute('aria-describedby')).toBe(tooltip.id);
    expect(container.querySelector('.overview-total strong')?.textContent).toBe('3');
    fireEvent.keyDown(next, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.focus(first);
    fireEvent.scroll(window);
    expect(screen.queryByRole('tooltip')).toBeNull();
    const legend = screen.getByRole('button', { name: 'Filter supported findings' });
    fireEvent.focus(legend);
    fireEvent.keyDown(legend, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.mouseEnter(legend);
    fireEvent.resize(window);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
  it('keeps tooltip placement inside the viewport and flips below a segment near the top', () => {
    expect(
      EvidenceHelpers.evidenceTooltipPosition(
        { left: 500, right: 600, top: 300, bottom: 330 },
        280,
        150,
        1000,
        800,
      ),
    ).toEqual({ left: 410, top: 140 });
    expect(
      EvidenceHelpers.evidenceTooltipPosition(
        { left: 0, right: 20, top: 20, bottom: 50 },
        280,
        150,
        400,
        800,
      ),
    ).toEqual({ left: 12, top: 60 });
    expect(
      EvidenceHelpers.evidenceTooltipPosition(
        { left: 390, right: 400, top: 20, bottom: 50 },
        280,
        150,
        400,
        180,
      ),
    ).toEqual({ left: 108, top: 18 });
    expect(
      EvidenceHelpers.evidenceTooltipPosition(
        { left: 0, right: 0, top: 0, bottom: 0 },
        280,
        150,
        280,
        150,
      ),
    ).toEqual({ left: 12, top: 12 });
  });
  it('renders zero-length data without invalid geometry or invented findings', () => {
    const report = completedRun().report!;
    report.results[0].findings = [];
    const { container } = render(
      <EvidenceChart report={report} filter="all" onFilter={() => {}} />,
    );
    expect(screen.getByText('No criteria returned')).toBeTruthy();
    expect(container.querySelectorAll('.ring-segment, .comparison-row rect')).toHaveLength(0);
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});
describe('animated report totals', () => {
  it('shows exact totals immediately when reduced motion is enabled and updates the value', () => {
    const { rerender } = render(<AnimatedCount value={48} />);
    expect(screen.getByText('48')).toBeTruthy();
    rerender(<AnimatedCount value={3} />);
    expect(screen.getByText('3')).toBeTruthy();
  });
  it('waits until visible, animates to the real total and cancels cleanly', async () => {
    preferences.reduced = false;
    preferences.visible = false;
    const { rerender, unmount } = render(<AnimatedCount value={48} />);
    expect(screen.getByText('0')).toBeTruthy();
    preferences.visible = true;
    rerender(<AnimatedCount value={48} />);
    await waitFor(() => expect(screen.getByText('48')).toBeTruthy(), { timeout: 2500 });
    rerender(<AnimatedCount value={99} />);
    unmount();
  });
});
