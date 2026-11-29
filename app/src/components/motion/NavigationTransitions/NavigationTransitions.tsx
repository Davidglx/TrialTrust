import { NavigationStyles } from './NavigationTransitions.styles';
import { useEffect } from 'react';

export function NavigationTransitions() {
  useEffect(() => {
    let frame = 0;
    let disposed = false;
    let active: ViewTransition | null = null;

    function stop() {
      window.cancelAnimationFrame(frame);
      active?.skipTransition();
      active = null;
    }

    function navigate(hash: string, push: boolean, animate = true) {
      let id: string;
      try {
        id = decodeURIComponent(hash.slice(1)) || 'top';
      } catch {
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;
      stop();
      const offset =
        Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const start = window.scrollY;
      const end = Math.min(
        document.documentElement.scrollHeight - window.innerHeight,
        Math.max(0, target.getBoundingClientRect().top + start - offset),
      );
      const finish = () => {
        if (push && window.location.hash !== hash) window.history.pushState(null, '', hash);
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      };
      if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollTo({ top: end, behavior: 'instant' });
        finish();
        return;
      }
      const distance = end - start;
      if (Math.abs(distance) < 2) {
        finish();
        return;
      }
      if (document.startViewTransition) {
        document.documentElement.dataset.pageDirection = distance > 0 ? 'forward' : 'back';
        active = document.startViewTransition(() => {
          if (disposed) return;
          window.scrollTo({ top: end, behavior: 'instant' });
          finish();
        });
        void active.finished.catch(() => undefined);
        return;
      }
      const duration = Math.min(850, 420 + Math.abs(distance) * 0.1);
      const started = performance.now();
      function tick(now: number) {
        if (disposed) return;
        const progress = Math.min(1, (now - started) / duration);
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
        if (progress < 1) frame = window.requestAnimationFrame(tick);
        else finish();
      }
      frame = window.requestAnimationFrame(tick);
    }

    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      const hash = link?.getAttribute('href');
      if (!hash || hash === '#' || hash === '#main' || link?.target === '_blank') return;
      if (!document.getElementById(hash.slice(1))) return;
      event.preventDefault();
      navigate(hash, true);
    }

    function onBack() {
      navigate(window.location.hash || '#top', false);
    }
    function onKey(event: KeyboardEvent) {
      if (
        [
          'Escape',
          'Tab',
          'PageDown',
          'PageUp',
          'Home',
          'End',
          'ArrowDown',
          'ArrowUp',
          ' ',
        ].includes(event.key)
      )
        stop();
    }
    const initialFrame = window.requestAnimationFrame(() => {
      if (window.location.hash && window.location.hash !== '#top')
        navigate(window.location.hash, false, false);
    });
    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onBack);
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      disposed = true;
      stop();
      window.cancelAnimationFrame(initialFrame);
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onBack);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', onKey);
    };
  }, []);
  return <NavigationStyles />;
}
