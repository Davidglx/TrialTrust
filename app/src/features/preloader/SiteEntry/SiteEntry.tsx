import { Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import type { EntryContentProps, SiteEntryProps } from '../../../types/preloader';
import { PagePreloader } from '../PagePreloader/PagePreloader';
function EntryContent({ children, onReady }: EntryContentProps) {
  useEffect(onReady, [onReady]);
  return children;
}
export function SiteEntry({ children }: SiteEntryProps) {
  const reduced = Boolean(useReducedMotion());
  const [deepLink] = useState(() =>
    Boolean(window.location.hash && window.location.hash !== '#top'),
  );
  const [ready, setReady] = useState(false);
  const [introDone, setIntroDone] = useState(reduced || deepLink);
  const markReady = useCallback(() => setReady(true), []);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const loading = !ready || !introDone;
  useEffect(() => {
    if (reduced || deepLink) {
      setIntroDone(true);
      return;
    }
    // a slow graphics module must never keep the page blocked.
    const timer = setTimeout(finishIntro, 3200);
    return () => clearTimeout(timer);
  }, [reduced, deepLink, finishIntro]);
  useEffect(() => {
    if (!loading) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = previous;
    };
  }, [loading]);
  return (
    <>
      <div inert={loading} aria-hidden={loading ? true : undefined}>
        <Suspense fallback={null}>
          <EntryContent onReady={markReady}>{children}</EntryContent>
        </Suspense>
      </div>
      <AnimatePresence>
        {loading && (
          <PagePreloader
            key="site-preloader"
            reduced={reduced || deepLink}
            onComplete={finishIntro}
          />
        )}
      </AnimatePresence>
    </>
  );
}
