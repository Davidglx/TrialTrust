import { motion, useReducedMotion } from 'motion/react';
import { Wallet, LoaderCircle, ExternalLink, ArrowRight, ShieldCheck } from 'lucide-react';
import { useEffect } from 'react';
import { QuickPreloader } from '../../preloader/PagePreloader/PagePreloader';
import type { WalletAccessProps } from '../../../types/wallet';
import { Brand } from '../../../components/Brand/Brand';
import { useWalletSession } from '../../../hooks/wallet-hooks';
import { WalletWalkthrough } from '../WalletWalkthrough/WalletWalkthrough';
import { WalletHelpers } from '../../../helpers/wallet-helpers';
import { AccessRoot } from './WalletAccess.styles';
export function WalletAccess({ children, onReady }: WalletAccessProps) {
  const wallet = useWalletSession();
  const reduced = useReducedMotion();
  useEffect(() => {
    if (wallet.stage !== 'checking') onReady?.();
  }, [wallet.stage, onReady]);
  if (wallet.stage === 'checking') return <QuickPreloader />;
  if (wallet.session || !wallet.enabled)
    return children(wallet.session, () => {
      void wallet.disconnect();
    });
  const busy = !['idle', 'connected'].includes(wallet.stage);
  const label =
    wallet.stage === 'connecting'
      ? 'Open your wallet…'
      : wallet.stage === 'signing'
        ? 'Confirm the sign-in message…'
        : wallet.stage === 'verifying'
          ? 'Verifying your wallet…'
          : wallet.stage === 'disconnecting'
            ? 'Signing out…'
            : 'Connect wallet';
  return (
    <AccessRoot>
      <header className="access-header">
        <Brand href="/" />
      </header>
      <main>
        <div className="access-panel">
          <motion.section
            className="access-entry"
            aria-labelledby="access-title"
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <h1 id="access-title">Sign in to TrialTrust</h1>
            <p className="intro">
              Your wallet identifies your account so you can save and return to your screening
              cases.
            </p>
            <div className="connect-panel">
              <div className="wallet-provider">
                <Wallet size={23} strokeWidth={1.5} />
                <div>
                  <h2>Concordium Wallet</h2>
                  <p>Browser extension</p>
                </div>
              </div>
              <p className="action-guidance" role="status">
                {WalletHelpers.walletStageInstructions[wallet.stage]}
              </p>
              <button
                className="connect-wallet"
                disabled={busy}
                onClick={() => {
                  void wallet.connect();
                }}
              >
                {busy && <LoaderCircle size={17} className="spin" />}
                <span>{label}</span>
                {!busy && <ArrowRight size={17} aria-hidden="true" />}
              </button>
              {wallet.error && (
                <div className="wallet-error" role="alert">
                  <p>{wallet.error}</p>
                  <button
                    onClick={() => {
                      void wallet.retry();
                    }}
                  >
                    Check connection
                  </button>
                </div>
              )}
              {wallet.missingWallet && (
                <a
                  className="install-wallet"
                  href="https://www.concordium.com/wallet"
                  target="_blank"
                  rel="noreferrer"
                >
                  Get Concordium Wallet
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          </motion.section>
          <WalletWalkthrough suspended={busy} />
        </div>
      </main>
      <footer>
        <span>Evidence-led trial screening</span>
        <span>
          <ShieldCheck size={14} aria-hidden="true" />
          Patient records stay off chain.
        </span>
      </footer>
    </AccessRoot>
  );
}
