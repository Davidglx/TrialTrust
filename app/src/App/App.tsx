import { lazy, Suspense, useCallback, useState } from 'react';
import { AppNotifications } from '../components/AppNotifications/AppNotifications';
import { QuickPreloader } from '../features/preloader/PagePreloader/PagePreloader';
import { SiteEntry } from '../features/preloader/SiteEntry/SiteEntry';
import { useAppNavigation } from '../hooks/navigation-hooks';
import { GlobalStyles } from './App.styles';
const Website = lazy(() => import('../Website/Website'));
const DocsPage = lazy(() =>
  import('../features/docs/DocsPage/DocsPage').then((module) => ({ default: module.DocsPage })),
);
const WorkspaceEntry = lazy(() =>
  import('../features/workspace/WorkspaceApp/WorkspaceApp').then((module) => ({
    default: module.WorkspaceEntry,
  })),
);
export default function App() {
  const route = useAppNavigation();
  const [readyKey, setReadyKey] = useState<number | null>(null);
  const markReady = useCallback(() => setReadyKey(route.key), [route.key]);
  const pending = route.workspace && readyKey !== route.key;
  return (
    <>
      <GlobalStyles />
      <AppNotifications />
      {route.workspace ? (
        <>
          <div hidden={pending}>
            <Suspense fallback={null}>
              <WorkspaceEntry key={route.key} onReady={markReady} />
            </Suspense>
          </div>
          {pending && <QuickPreloader />}
        </>
      ) : route.docs !== null ? (
        <Suspense fallback={<QuickPreloader />}>
          <DocsPage slug={route.docs} />
        </Suspense>
      ) : (
        <Suspense fallback={<QuickPreloader />}>
          <SiteEntry>
            <Website />
          </SiteEntry>
        </Suspense>
      )}
    </>
  );
}
