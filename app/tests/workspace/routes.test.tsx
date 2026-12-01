import { render, screen, waitFor } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import { useEffect } from 'react';
import App from '../../src/App/App';
vi.mock('../../src/Website/Website', () => ({ default: () => <p>Website route</p> }));
vi.mock('../../src/features/workspace/WorkspaceApp/WorkspaceApp', () => ({
  WorkspaceEntry: ({ onReady }: { onReady: () => void }) => {
    useEffect(onReady, [onReady]);
    return <p>Workspace route</p>;
  },
}));
it('loads the separate workspace route, including a trailing slash', async () => {
  window.history.replaceState(null, '', '/workspace/');
  render(<App />);
  expect(await screen.findByText('Workspace route')).toBeTruthy();
  expect(screen.queryByText('Website route')).toBeNull();
  await waitFor(() => expect(screen.queryByLabelText('Opening TrialTrust')).toBeNull());
});
it('keeps the landing page at the root route', async () => {
  window.history.replaceState(null, '', '/');
  render(<App />);
  expect(await screen.findByText('Website route')).toBeTruthy();
  expect(screen.queryByText('Workspace route')).toBeNull();
});
