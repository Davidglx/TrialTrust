import { motion, useReducedMotion } from 'motion/react';
import { Wallet, LoaderCircle, ExternalLink, ArrowRight, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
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
  const [selected, setSelected] = useState('');
  useEffect(() => {
    if (wallet.stage !== 'checking') onReady?.();
  }, [wallet.stage, onReady]);
  if (wallet.stage === 'checking') return <QuickPreloader />;
  if (wallet.session || !wallet.enabled)
    return children(wallet.session, () => {
      void wallet.disconnect();
    });
  const choosing = wallet.stage === 'choosing';
  const busy = !['idle', 'choosing', 'connected'].includes(wallet.stage);
  const account = wallet.accounts.includes(selected) ? selected : wallet.accounts[0];
  const label =
    wallet.stage === 'connecting'
      ? 'Open your wallet…'
      : wallet.stage === 'signing'
        ? 'Confirm the sign-in message…'
        : wallet.stage === 'verifying'
          ? 'Verifying your wallet…'
          : wallet.stage === 'disconnecting'
            ? 'Signing out…'
            : choosing
              ? 'Sign in with this account'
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
              {choosing && (
                <label className="wallet-account">
                  Concordium account
                  <select value={account} onChange={(event) => setSelected(event.target.value)}>
                    {wallet.accounts.map((address) => (
                      <option key={address} value={address} title={address}>
                        {WalletHelpers.walletAccountLabel(address)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                className="connect-wallet"
                disabled={busy}
                onClick={() => {
                  if (choosing && account) void wallet.signIn(account);
                  else void wallet.connect();
                }}
              >
                {busy && <LoaderCircle size={17} className="spin" />}
                <span>{label}</span>
                {!busy && <ArrowRight size={17} aria-hidden="true" />}
              </button>
              {choosing && (
                <div className="wallet-account-help">
                  <p>
                    Missing an account? Connect it to this site in the Concordium Wallet extension.
                  </p>
                  <button type="button" onClick={() => void wallet.connect()}>
                    Refresh accounts
                  </button>
                </div>
              )}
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
