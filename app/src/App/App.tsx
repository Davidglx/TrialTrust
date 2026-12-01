import { lazy, Suspense } from 'react';
import { SiteEntry } from '../features/preloader/SiteEntry/SiteEntry';
const WalletAccess = lazy(() =>
  import('../features/wallet/WalletAccess/WalletAccess').then((module) => ({
    default: module.WalletAccess,
  })),
);
import { GlobalStyles, AppLoading } from './App.styles';
const Website = lazy(() => import('../Website/Website'));
const WorkspaceApp = lazy(() => import('../features/workspace/WorkspaceApp/WorkspaceApp'));
export default function App() {
  const workspace = window.location.pathname.replace(/\/$/, '') === '/workspace';
  return (
    <>
      <GlobalStyles />
      <Suspense fallback={<AppLoading role="status">Opening TrialTrust…</AppLoading>}>
        {workspace ? (
          <WalletAccess>
            {(session, onDisconnect) => (
              <WorkspaceApp
                key={session?.account ?? 'local'}
                walletSession={session}
                onDisconnectWallet={onDisconnect}
              />
            )}
          </WalletAccess>
        ) : (
          <SiteEntry>
            <Website />
          </SiteEntry>
        )}
      </Suspense>
    </>
  );
}
