import { lazy, Suspense } from 'react';
import { GlobalStyles, AppLoading } from './App.styles';
const Website = lazy(() => import('../Website/Website'));
const WorkspaceApp = lazy(() => import('../features/workspace/WorkspaceApp/WorkspaceApp'));
export default function App() {
  const workspace = window.location.pathname.replace(/\/$/, '') === '/workspace';
  return (
    <>
      <GlobalStyles />
      <Suspense fallback={<AppLoading role="status">Opening TrialTrust…</AppLoading>}>
        {workspace ? <WorkspaceApp /> : <Website />}
      </Suspense>
    </>
  );
}
