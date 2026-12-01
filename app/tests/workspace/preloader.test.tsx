import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { lazy, StrictMode, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { PreloadHelpers } from '../../src/helpers/preload-helpers';
import { SiteEntry } from '../../src/features/preloader/SiteEntry/SiteEntry';
import { PagePreloader } from '../../src/features/preloader/PagePreloader/PagePreloader';
vi.mock('../../src/helpers/preload-helpers', () => ({
  PreloadHelpers: {
    createFlaskScene: vi.fn(() => ({ dispose: vi.fn() })),
  },
}));
vi.mock('motion/react', async (original) => ({
  ...(await original<typeof import('motion/react')>()),
  useReducedMotion: vi.fn(() => false),
  AnimatePresence: ({ children }: { children: ReactNode }) => children,
}));
afterEach(() => {
  vi.useRealTimers();
  vi.mocked(useReducedMotion).mockReturnValue(false);
  document.documentElement.style.overflow = '';
});
it('keeps the page protected until the visible pour has completed, then reveals it', async () => {
  vi.useFakeTimers();
  render(
    <StrictMode>
      <SiteEntry>
        <button>Homepage action</button>
      </SiteEntry>
    </StrictMode>,
  );
  await act(async () => {});
  expect(screen.getByRole('status', { name: 'Opening TrialTrust' })).toBeTruthy();
  const action = screen.getByText('Homepage action');
  expect(action.closest('[inert]')).not.toBeNull();
  expect(document.documentElement.style.overflow).toBe('hidden');
  act(() => vi.advanceTimersByTime(1800));
  expect(screen.getByRole('status', { name: 'Opening TrialTrust' })).toBeTruthy();
  const finish = vi.mocked(PreloadHelpers.createFlaskScene).mock.calls.at(-1)![2]!;
  act(finish);
  expect(screen.queryByRole('status')).toBeNull();
  expect(action.closest('[inert]')).toBeNull();
  expect(screen.getByRole('button', { name: 'Homepage action' })).toBeTruthy();
  expect(document.documentElement.style.overflow).toBe('');
});
it('opens the page within a bounded time even when graphics never finish', () => {
  vi.useFakeTimers();
  render(
    <SiteEntry>
      <h1>Ready homepage</h1>
    </SiteEntry>,
  );
  act(() => vi.advanceTimersByTime(3199));
  expect(screen.getByRole('status')).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Ready homepage' })).toBeTruthy();
});
it('keeps the loader up until the actual lazy page is ready, even after the intro ends', async () => {
  vi.useFakeTimers();
  let finish!: (value: { default: () => ReactNode }) => void;
  const LazyPage = lazy(
    () =>
      new Promise<{
        default: () => ReactNode;
      }>((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <SiteEntry>
      <LazyPage />
    </SiteEntry>,
  );
  act(() => vi.advanceTimersByTime(5000));
  expect(screen.getByRole('status', { name: 'Opening TrialTrust' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Ready homepage' })).toBeNull();
  await act(async () => {
    finish({ default: () => <h1>Ready homepage</h1> });
  });
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Ready homepage' })).toBeTruthy();
});
it('skips the timed intro for reduced motion and direct section links', () => {
  vi.useFakeTimers();
  vi.mocked(useReducedMotion).mockReturnValue(true);
  const first = render(
    <SiteEntry>
      <h1>Ready homepage</h1>
    </SiteEntry>,
  );
  expect(screen.queryByRole('status')).toBeNull();
  first.unmount();
  vi.mocked(useReducedMotion).mockReturnValue(false);
  window.history.replaceState(null, '', '/#evidence');
  render(
    <SiteEntry>
      <h1>Evidence destination</h1>
    </SiteEntry>,
  );
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByRole('heading', { name: 'Evidence destination' })).toBeTruthy();
});
it('restores the existing scroll setting when the loader unmounts early', () => {
  vi.useFakeTimers();
  document.documentElement.style.overflow = 'scroll';
  const view = render(
    <SiteEntry>
      <h1>Homepage</h1>
    </SiteEntry>,
  );
  expect(document.documentElement.style.overflow).toBe('hidden');
  view.unmount();
  expect(document.documentElement.style.overflow).toBe('scroll');
});
it('renders a static accessible loader without playback controls when motion is reduced', () => {
  const view = render(<PagePreloader reduced />);
  expect(screen.getByRole('status', { name: 'Opening TrialTrust' })).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
  expect(view.container.textContent).toContain('Opening TrialTrust');
});
