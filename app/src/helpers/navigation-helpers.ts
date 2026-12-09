import type { KeyboardEvent } from 'react';
import { DocsHelpers } from './docs-helpers';
export abstract class NavigationHelpers {
  public static workspaceDestination(event: MouseEvent): URL | null {
    const destination = NavigationHelpers.internalDestination(event);
    if (!destination || destination.pathname.replace(/\/$/, '') !== '/workspace') return null;
    return destination;
  }
  // docs pages change without a document reload; same-page anchors stay with the browser.
  public static docsDestination(event: MouseEvent): URL | null {
    const destination = NavigationHelpers.internalDestination(event);
    if (!destination || DocsHelpers.slugFromPath(destination.pathname) === null) return null;
    if (destination.hash && destination.pathname === window.location.pathname) return null;
    return destination;
  }
  private static internalDestination(event: MouseEvent): URL | null {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !(event.target instanceof Element)
    )
      return null;
    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self'))
      return null;
    const destination = new URL(link.href, window.location.href);
    if (destination.origin !== window.location.origin || destination.href === window.location.href)
      return null;
    return destination;
  }
  public static handleTabNavigation(event: KeyboardEvent<HTMLDivElement>): void {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'),
    ];
    const current = tabs.indexOf(event.target as HTMLButtonElement);
    if (current < 0 || !tabs.length) return;
    event.preventDefault();
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    tabs[next].click();
  }
}
