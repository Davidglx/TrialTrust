import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { NavigationHelpers } from '../../src/helpers/navigation-helpers';
import { PatientIntake } from '../../src/features/workspace/PatientIntake/PatientIntake';
import { WorkspaceSidebar } from '../../src/features/workspace/WorkspaceSidebar/WorkspaceSidebar';
import { Header } from '../../src/components/Header/Header';
describe('workspace keyboard navigation', () => {
  it('moves and wraps among tabs with arrow, home and end keys', async () => {
    const user = userEvent.setup();
    render(
      <PatientIntake
        patient={null}
        busy={false}
        error=""
        onSave={async () => {}}
        onContinue={() => {}}
        onReplace={() => {}}
        onSample={() => {}}
        locked={false}
      />,
    );
    const summary = screen.getByRole('tab', { name: 'Write summary' });
    summary.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Upload file' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Structured data' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    await user.keyboard('{ArrowRight}');
    expect(summary.getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Structured data' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    await user.keyboard('{Home}');
    expect(summary.getAttribute('aria-selected')).toBe('true');
  });
  it('ignores unrelated keys and non-tab targets', () => {
    const preventDefault = vi.fn();
    const element = document.createElement('div');
    NavigationHelpers.handleTabNavigation({
      key: 'Enter',
      preventDefault,
      currentTarget: element,
      target: element,
    } as unknown as Parameters<typeof NavigationHelpers.handleTabNavigation>[0]);
    NavigationHelpers.handleTabNavigation({
      key: 'ArrowRight',
      preventDefault,
      currentTarget: element,
      target: element,
    } as unknown as Parameters<typeof NavigationHelpers.handleTabNavigation>[0]);
    expect(preventDefault).not.toHaveBeenCalled();
  });
  it('opens the compact run-history control', () => {
    render(
      <WorkspaceSidebar
        step="patient"
        onStep={() => {}}
        hasPatient={false}
        hasRun={false}
        hasReport={false}
        locked={false}
        status="online"
        recentRuns={[]}
        onResume={() => {}}
        onNew={() => {}}
        onRetry={() => {}}
      />,
    );
    const button = screen.getByText('Runs').closest('button')!;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
  it('links the website navigation to the real workspace', () => {
    render(<Header />);
    expect(screen.getByRole('link', { name: 'Open workspace' }).getAttribute('href')).toBe(
      '/workspace',
    );
  });
});
