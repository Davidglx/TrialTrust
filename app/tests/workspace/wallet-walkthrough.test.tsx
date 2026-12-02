import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useReducedMotion } from 'motion/react';
import { WalletWalkthrough } from '../../src/features/wallet/WalletWalkthrough/WalletWalkthrough';
import { Brand } from '../../src/components/Brand/Brand';
vi.mock('motion/react', async (original) => ({
  ...(await original<typeof import('motion/react')>()),
  useReducedMotion: vi.fn(() => false),
}));
afterEach(() => {
  vi.useRealTimers();
  vi.mocked(useReducedMotion).mockReturnValue(false);
});
function activeStep() {
  return screen.getByLabelText('Sign-in steps').querySelector('[aria-current="step"] h3')
    ?.textContent;
}
it('shows the whole flow, animates it once, and leaves the completed illustration without buttons', () => {
  vi.useFakeTimers();
  render(<WalletWalkthrough />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByRole('heading', { name: 'How sign-in works' })).toBeTruthy();
  expect(
    screen.getByText('Share your accounts from the extension, then choose one here.'),
  ).toBeTruthy();
  expect(screen.getByText('Approve the TrialTrust sign-in request in your wallet.')).toBeTruthy();
  expect(screen.getByText('Your saved cases are ready to review.')).toBeTruthy();
  expect(activeStep()).toBe('Connect wallet');
  act(() => vi.advanceTimersByTime(1500));
  expect(activeStep()).toBe('Sign message');
  act(() => vi.advanceTimersByTime(1500));
  expect(activeStep()).toBe('Open workspace');
  act(() => vi.advanceTimersByTime(1500));
  act(() => vi.advanceTimersByTime(30000));
  expect(activeStep()).toBe('Open workspace');
});
it('suspends the illustration while the actual wallet flow is open', () => {
  vi.useFakeTimers();
  const view = render(<WalletWalkthrough suspended />);
  act(() => vi.advanceTimersByTime(5000));
  expect(activeStep()).toBe('Connect wallet');
  view.rerender(<WalletWalkthrough />);
  act(() => vi.advanceTimersByTime(1500));
  expect(activeStep()).toBe('Sign message');
  view.rerender(<WalletWalkthrough suspended />);
  act(() => vi.advanceTimersByTime(5000));
  expect(activeStep()).toBe('Sign message');
});
it('stops advancing in a background tab and resumes when visible', () => {
  vi.useFakeTimers();
  render(<WalletWalkthrough />);
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  fireEvent(document, new Event('visibilitychange'));
  act(() => vi.advanceTimersByTime(5000));
  expect(activeStep()).toBe('Connect wallet');
  visibility.mockReturnValue('visible');
  fireEvent(document, new Event('visibilitychange'));
  act(() => vi.advanceTimersByTime(1500));
  expect(activeStep()).toBe('Sign message');
});
it('shows the completed static illustration for reduced motion', () => {
  vi.useFakeTimers();
  vi.mocked(useReducedMotion).mockReturnValue(true);
  render(<WalletWalkthrough />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(activeStep()).toBe('Open workspace');
  expect(vi.getTimerCount()).toBe(0);
});
it('uses one valid home link in the wallet header while preserving the website logo anchor', () => {
  const view = render(<Brand href="/" />);
  expect(screen.getByRole('link', { name: 'TrialTrust home' }).getAttribute('href')).toBe('/');
  expect(view.container.querySelector('a a')).toBeNull();
  view.rerender(<Brand />);
  expect(screen.getByRole('link', { name: 'TrialTrust home' }).getAttribute('href')).toBe('#top');
});
