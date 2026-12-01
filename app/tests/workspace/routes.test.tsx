import { render, screen } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
vi.mock('../../src/features/wallet/WalletAccess/WalletAccess', () => ({
  WalletAccess: ({
    children,
  }: {
    children: (session: null, disconnect: () => void) => React.ReactNode;
  }) => children(null, () => {}),
}));
import App from '../../src/App/App';
vi.mock('../../src/Website/Website', () => ({ default: () => <p>Website route</p> }));
vi.mock('../../src/features/workspace/WorkspaceApp/WorkspaceApp', () => ({
  default: () => <p>Workspace route</p>,
}));
it('loads the separate workspace route, including a trailing slash', async () => {
  window.history.replaceState(null, '', '/workspace/');
  render(<App />);
  expect(await screen.findByText('Workspace route')).toBeTruthy();
  expect(screen.queryByText('Website route')).toBeNull();
  expect(screen.queryByLabelText('Opening TrialTrust')).toBeNull();
});
it('keeps the landing page at the root route', async () => {
  window.history.replaceState(null, '', '/');
  render(<App />);
  expect(await screen.findByText('Website route')).toBeTruthy();
  expect(screen.queryByText('Workspace route')).toBeNull();
});
