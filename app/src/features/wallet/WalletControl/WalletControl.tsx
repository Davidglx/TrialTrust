import { Check, Copy, LogOut, Wallet } from 'lucide-react';
import type { WalletControlProps } from '../../../types/wallet';
import { WalletHelpers } from '../../../helpers/wallet-helpers';
import { useWalletAddressCopy } from '../../../hooks/wallet-hooks';
import { ControlRoot } from './WalletControl.styles';
export function WalletControl({ session, onDisconnect }: WalletControlProps) {
  const { status, copy } = useWalletAddressCopy(session.account);
  return (
    <ControlRoot>
      <Wallet size={14} aria-hidden="true" />
      <button
        type="button"
        className="wallet-copy"
        aria-label="Copy wallet address"
        title={session.account}
        disabled={status === 'copying'}
        data-copied={status === 'copied'}
        onClick={() => {
          void copy();
        }}
      >
        <span>
          {status === 'copied' ? 'Copied' : WalletHelpers.walletAccountLabel(session.account)}
        </span>
        {status === 'copied' ? (
          <Check size={13} aria-hidden="true" />
        ) : (
          <Copy size={13} aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        aria-label="Disconnect wallet"
        onClick={onDisconnect}
        title="Disconnect wallet"
      >
        <LogOut size={14} aria-hidden="true" />
      </button>
      <span className="copy-feedback" role="status" data-error={status === 'error'}>
        {status === 'copied'
          ? 'Wallet address copied.'
          : status === 'error'
            ? 'Couldn’t copy the address. Try again.'
            : ''}
      </span>
    </ControlRoot>
  );
}
