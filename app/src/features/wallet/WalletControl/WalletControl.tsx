import { LogOut, Wallet } from 'lucide-react';
import type { WalletSession } from '../../../types/wallet';
import { WalletHelpers } from '../../../helpers/wallet-helpers';
import { ControlRoot } from './WalletControl.styles';
export function WalletControl({
  session,
  onDisconnect,
}: {
  session: WalletSession;
  onDisconnect: () => void;
}) {
  return (
    <ControlRoot>
      <Wallet size={14} />
      <span title={session.account}>{WalletHelpers.walletAccountLabel(session.account)}</span>
      <button aria-label="Disconnect wallet" onClick={onDisconnect} title="Disconnect wallet">
        <LogOut size={14} />
      </button>
    </ControlRoot>
  );
}
