import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import App from '../../src/App/App';
import { DocsPage } from '../../src/features/docs/DocsPage/DocsPage';
import { docsPages } from '../../src/features/docs/content';
import { DocsHelpers } from '../../src/helpers/docs-helpers';
import { NavigationHelpers } from '../../src/helpers/navigation-helpers';
vi.mock('../../src/Website/Website', () => ({
  default: () => (
    <>
      <h1>Public website</h1>
      <a href="/docs">Docs</a>
    </>
  ),
}));
vi.mock('../../src/features/preloader/SiteEntry/SiteEntry', () => ({
  SiteEntry: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('../../src/features/workspace/WorkspaceApp/WorkspaceApp', () => ({
  WorkspaceEntry: () => <h1>Private workspace</h1>,
}));
const scrollIntoView = vi.fn();
beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
  window.history.replaceState(null, '', '/docs');
});
function clickEvent(link: HTMLAnchorElement) {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'target', { value: link });
  return event;
}
it('maps docs paths to page slugs and leaves other paths alone', () => {
  expect(DocsHelpers.slugFromPath('/docs')).toBe('');
  expect(DocsHelpers.slugFromPath('/docs/')).toBe('');
  expect(DocsHelpers.slugFromPath('/docs/api-reference')).toBe('api-reference');
  expect(DocsHelpers.slugFromPath('/docs/api-reference/')).toBe('api-reference');
  for (const path of ['/', '/workspace', '/docsx', '/docs/a/b', '/docs/Upper'])
    expect(DocsHelpers.slugFromPath(path)).toBeNull();
  expect(DocsHelpers.pagePath(docsPages, 'introduction')).toBe('/docs');
  expect(DocsHelpers.pagePath(docsPages, 'quickstart')).toBe('/docs/quickstart');
  expect(DocsHelpers.headingId(' Recall@20, grade 2! ')).toBe('recall-20-grade-2');
});
it('parses inline code, emphasis and links and keeps unmatched markers as text', () => {
  expect(DocsHelpers.inline('Use `/api` with **care**. See [auth](/docs/authentication).')).toEqual(
    [
      { kind: 'text', text: 'Use ' },
      { kind: 'code', text: '/api' },
      { kind: 'text', text: ' with ' },
      { kind: 'strong', text: 'care' },
      { kind: 'text', text: '. See ' },
      { kind: 'link', text: 'auth', href: '/docs/authentication' },
      { kind: 'text', text: '.' },
    ],
  );
  expect(DocsHelpers.inline('a ` b ** c [d] (e)')).toEqual([
    { kind: 'text', text: 'a ` b ** c [d] (e)' },
  ]);
  expect(DocsHelpers.plain('Run `npm ci` and read [the guide](/docs).')).toBe(
    'Run npm ci and read the guide.',
  );
});
it('has unique slugs and working internal links, and searches every block type', () => {
  const slugs = docsPages.map(({ slug }) => slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  const internal = docsPages.flatMap((page) =>
    [...JSON.stringify(page).matchAll(/\]\((\/docs[^)\s]*)\)/g)].map(([, href]) => href),
  );
  for (const page of docsPages)
    for (const block of page.blocks)
      if (block.type === 'cards') internal.push(...block.items.map(({ href }) => href));
  expect(internal.length).toBeGreaterThan(10);
  for (const href of internal) {
    const [path, anchor] = href.split('#');
    const slug = DocsHelpers.slugFromPath(path) || 'introduction';
    const target = docsPages.find((page) => page.slug === slug);
    expect(target, href).toBeTruthy();
    if (anchor)
      expect(
        target!.blocks.some(
          (block) => block.type === 'heading' && DocsHelpers.headingId(block.text) === anchor,
        ),
        href,
      ).toBe(true);
  }
  const titles = (query: string) =>
    docsPages.filter((page) => DocsHelpers.matches(page, query)).map(({ title }) => title);
  expect(titles('  ')).toHaveLength(docsPages.length);
  expect(titles('x402 settlement')).toContain('Paid screening');
  expect(titles('cargo add trialtrust-sdk')).toEqual(['Quickstart', 'SDKs']);
  expect(titles('/runs/:id/cancel')).toContain('API reference');
  expect(titles('fail closed')).toEqual(['Agent Registry']);
  expect(titles('nDCG@10')).toEqual(['ML ranking']);
  expect(titles('not-a-real-term')).toEqual([]);
});
it('routes docs links in the document and leaves same-page anchors to the browser', () => {
  const link = document.createElement('a');
  document.body.append(link);
  link.href = '/docs/quickstart';
  expect(NavigationHelpers.docsDestination(clickEvent(link))?.pathname).toBe('/docs/quickstart');
  expect(NavigationHelpers.workspaceDestination(clickEvent(link))).toBeNull();
  link.href = '/docs/quickstart#install-the-sdk';
  expect(NavigationHelpers.docsDestination(clickEvent(link))?.hash).toBe('#install-the-sdk');
  link.href = '/docs#base-urls';
  expect(NavigationHelpers.docsDestination(clickEvent(link))).toBeNull();
  link.href = '/docs';
  expect(NavigationHelpers.docsDestination(clickEvent(link))).toBeNull();
  link.href = '/';
  expect(NavigationHelpers.docsDestination(clickEvent(link))).toBeNull();
  link.href = 'https://example.com/docs';
  expect(NavigationHelpers.docsDestination(clickEvent(link))).toBeNull();
  link.remove();
});
it('opens docs from the website and moves between pages without a document reload', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/');
  render(<App />);
  await screen.findByRole('heading', { name: 'Public website' });
  const push = vi.spyOn(window.history, 'pushState');
  await user.click(screen.getByRole('link', { name: 'Docs' }));
  expect(await screen.findByRole('heading', { name: 'TrialTrust documentation' })).toBeTruthy();
  expect(window.location.pathname).toBe('/docs');
  expect(document.title).toBe('Introduction · TrialTrust Docs');
  const sidebar = screen.getByRole('navigation', { name: 'Documentation' });
  expect(
    within(sidebar).getByRole('link', { name: 'Introduction' }).getAttribute('aria-current'),
  ).toBe('page');
  await user.click(within(sidebar).getByRole('link', { name: 'Quickstart' }));
  expect(window.location.pathname).toBe('/docs/quickstart');
  expect(screen.getByRole('heading', { level: 1, name: 'Quickstart' })).toBeTruthy();
  expect(window.scrollTo).toHaveBeenCalled();
  await user.click(screen.getByRole('link', { name: /Next\s+Run locally/ }));
  expect(screen.getByRole('heading', { level: 1, name: 'Run locally' })).toBeTruthy();
  expect(push).toHaveBeenCalledTimes(3);
  window.history.replaceState(null, '', '/docs/quickstart');
  fireEvent.popState(window);
  expect(await screen.findByRole('heading', { level: 1, name: 'Quickstart' })).toBeTruthy();
  window.history.replaceState(null, '', '/');
  fireEvent.popState(window);
  await screen.findByRole('heading', { name: 'Public website' });
  expect(document.title).not.toContain('TrialTrust Docs');
});
it('keeps the scroll position for cross-page anchors and scrolls to the heading', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/docs/sdks');
  render(<App />);
  await screen.findByRole('heading', { level: 1, name: 'SDKs' });
  vi.mocked(window.scrollTo).mockClear();
  await user.click(screen.getByRole('link', { name: 'paid screening' }));
  expect(window.location.pathname + window.location.hash).toBe('/docs/paid-screening#method-names');
  expect(window.scrollTo).not.toHaveBeenCalled();
  expect(scrollIntoView).toHaveBeenCalledOnce();
  expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('method-names'));
});
it('switches every code sample to the chosen SDK language and copies it', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<DocsPage slug="quickstart" />);
  const lists = screen.getAllByRole('tablist', { name: 'SDK language' });
  expect(lists.length).toBeGreaterThan(2);
  expect(screen.getAllByRole('tabpanel', { name: 'TypeScript example' })).toHaveLength(
    lists.length,
  );
  await user.click(within(lists[0]).getByRole('tab', { name: 'Go' }));
  expect(screen.getAllByRole('tabpanel', { name: 'Go example' })).toHaveLength(lists.length);
  expect(screen.getByText('go get github.com/Davidglx/TrialTrust/sdks/go@v0.1.0')).toBeTruthy();
  fireEvent.keyDown(within(lists[1]).getByRole('tab', { name: 'Go' }), { key: 'ArrowRight' });
  expect(screen.getAllByRole('tabpanel', { name: 'Rust example' })).toHaveLength(lists.length);
  await user.click(screen.getAllByRole('button', { name: 'Copy code' })[0]);
  expect(writeText).toHaveBeenCalledWith('cargo add trialtrust-sdk@0.1.0');
  expect(await screen.findByText('Code copied')).toBeTruthy();
  writeText.mockRejectedValueOnce(new Error('denied'));
  await user.click(screen.getAllByRole('button', { name: 'Copy code' })[1]);
  expect(await screen.findByText('Clipboard unavailable.')).toBeTruthy();
});
// media queries hide the menu toggle and page outline at the test viewport width, so they have no accessible name.
it('filters the sidebar, toggles the mobile menu and renders reference tables', async () => {
  const user = userEvent.setup();
  const { unmount } = render(<DocsPage slug="api-reference" />);
  expect(screen.getByRole('cell', { name: /SSE\s*\/runs\/:id\/events/ })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'authentication' }).getAttribute('href')).toBe(
    '/docs/authentication',
  );
  const sidebar = screen.getByRole('navigation', { name: 'Documentation' });
  expect(within(sidebar).getAllByRole('link')).toHaveLength(docsPages.length);
  await user.type(screen.getByRole('searchbox', { name: 'Search docs' }), 'anchor retry');
  expect(
    within(sidebar)
      .getAllByRole('link')
      .map((link) => link.textContent),
  ).toEqual(['API reference', 'Report anchoring']);
  await user.type(screen.getByRole('searchbox', { name: 'Search docs' }), ' zzz');
  expect(within(sidebar).queryAllByRole('link')).toHaveLength(0);
  expect(screen.getByText('No pages match “anchor retry zzz”.')).toBeTruthy();
  const toggle = document.querySelector<HTMLButtonElement>('.docs-menu-toggle')!;
  expect(toggle.textContent).toBe('Menu');
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(toggle.textContent).toBe('Close');
  expect(document.getElementById('docs-sidebar')?.dataset.open).toBe('true');
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  unmount();
  render(<DocsPage slug="introduction" />);
  expect(screen.getAllByRole('link', { name: 'GitHub' })[0].getAttribute('target')).toBe('_blank');
  expect(screen.queryByText('Previous')).toBeNull();
  expect(screen.getByRole('link', { name: /Next\s+Quickstart/ })).toBeTruthy();
  expect(document.querySelector('[aria-label="On this page"]')!.querySelectorAll('a')).toHaveLength(
    4,
  );
});
it('shows a not-found page for an unknown slug and omits the pager on the last page', () => {
  const { unmount } = render(<DocsPage slug="missing" />);
  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeTruthy();
  expect(document.title).toBe('Page not found · TrialTrust Docs');
  expect(document.querySelector('[aria-label="On this page"]')!.children).toHaveLength(0);
  unmount();
  render(<DocsPage slug={docsPages.at(-1)!.slug} />);
  expect(screen.queryByText('Next')).toBeNull();
  expect(screen.getByText('Previous')).toBeTruthy();
});
