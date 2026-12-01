import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import App from '../../src/App/App';
import { NavigationHelpers } from '../../src/helpers/navigation-helpers';
const state = vi.hoisted(() => ({ ready: null as null | (() => void) }));
vi.mock('../../src/Website/Website', () => ({
  default: () => (
    <>
      <h1>Public website</h1>
      <a href="/workspace">Open workspace</a>
    </>
  ),
}));
vi.mock('../../src/features/preloader/SiteEntry/SiteEntry', () => ({
  SiteEntry: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('../../src/features/workspace/WorkspaceApp/WorkspaceApp', () => ({
  WorkspaceEntry: ({ onReady }: { onReady: () => void }) => {
    state.ready = onReady;
    return <h1>Private workspace</h1>;
  },
}));
beforeEach(() => {
  state.ready = null;
  window.history.replaceState(null, '', '/');
});
it('keeps one visible loader until the workspace signals readiness, without a document reload', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole('heading', { name: 'Public website' });
  const push = vi.spyOn(window.history, 'pushState');
  await user.click(screen.getByRole('link', { name: 'Open workspace' }));
  expect(window.location.pathname).toBe('/workspace');
  expect(push).toHaveBeenCalledOnce();
  expect(screen.getAllByRole('status', { name: 'Opening TrialTrust' })).toHaveLength(1);
  expect(screen.queryByRole('heading', { name: 'Private workspace' })).toBeNull();
  await screen.findByRole('heading', { name: 'Private workspace', hidden: true });
  await act(async () => state.ready!());
  expect(screen.queryByRole('status', { name: 'Opening TrialTrust' })).toBeNull();
  expect(screen.getByRole('heading', { name: 'Private workspace' })).toBeTruthy();
  window.history.replaceState(null, '', '/');
  fireEvent.popState(window);
  await screen.findByRole('heading', { name: 'Public website' });
  await user.click(screen.getByRole('link', { name: 'Open workspace' }));
  expect(screen.getAllByRole('status', { name: 'Opening TrialTrust' })).toHaveLength(1);
  await act(async () => state.ready!());
  expect(screen.getByRole('heading', { name: 'Private workspace' })).toBeTruthy();
});
it('handles direct workspace entry while readiness is still pending', async () => {
  window.history.replaceState(null, '', '/workspace?run=saved');
  render(<App />);
  expect(screen.getByRole('status', { name: 'Opening TrialTrust' })).toBeTruthy();
  await screen.findByRole('heading', { name: 'Private workspace', hidden: true });
  await act(async () => state.ready!());
  expect(window.location.search).toBe('?run=saved');
  expect(screen.getByRole('heading', { name: 'Private workspace' })).toBeTruthy();
});
it('leaves external, download, modified and new-tab links to normal browser behavior', () => {
  const link = document.createElement('a');
  link.href = '/workspace';
  document.body.append(link);
  const event = (options: MouseEventInit = {}) => {
    const e = new MouseEvent('click', { bubbles: true, cancelable: true, ...options });
    Object.defineProperty(e, 'target', { value: link });
    return e;
  };
  expect(NavigationHelpers.workspaceDestination(event())?.pathname).toBe('/workspace');
  for (const option of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
  ])
    expect(NavigationHelpers.workspaceDestination(event(option))).toBeNull();
  const prevented = event();
  prevented.preventDefault();
  expect(NavigationHelpers.workspaceDestination(prevented)).toBeNull();
  const none = new MouseEvent('click');
  expect(NavigationHelpers.workspaceDestination(none)).toBeNull();
  link.target = '_blank';
  expect(NavigationHelpers.workspaceDestination(event())).toBeNull();
  link.target = '';
  link.download = 'file';
  expect(NavigationHelpers.workspaceDestination(event())).toBeNull();
  link.removeAttribute('download');
  link.href = 'https://example.com/workspace';
  expect(NavigationHelpers.workspaceDestination(event())).toBeNull();
  link.href = '/#faq';
  expect(NavigationHelpers.workspaceDestination(event())).toBeNull();
  link.href = '/';
  expect(NavigationHelpers.workspaceDestination(event())).toBeNull();
  const div = document.createElement('div');
  document.body.append(div);
  const unlinked = new MouseEvent('click', { bubbles: true });
  div.dispatchEvent(unlinked);
  expect(NavigationHelpers.workspaceDestination(unlinked)).toBeNull();
  div.remove();
  link.remove();
});
