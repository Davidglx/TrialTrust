import { AccountAddress, tokenAddressFromBase58 } from '@concordium/web-sdk';
import { TESTNET_PAYMENT_NETWORK } from './wallet-network.js';

export const CIS8004_TESTNET_CONTRACT = '12802,0';
export const CIS8004_TESTNET_ID = `${TESTNET_PAYMENT_NETWORK}:12802.0`;
export const CONCORDIUM_BADGE_EXTENSION =
  'https://docs.concordium.com/a2a-extensions/concordium-badge/v1';
export const SCREENING_KEY_EXTENSION =
  'urn:trialtrust:screening-signing-key:v1';
export const AGENT_REGISTRY_ORIGIN =
  'https://agent-registry-mcp.concordium.com';

export function readTestnetBadge(badge: string) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{10,50}$/.test(badge))
    throw new Error('Expected a short Concordium Testnet badge');
  const { contract, id } = tokenAddressFromBase58(badge);
  if (contract.index !== 12802n || contract.subindex !== 0n || id.length !== 16)
    throw new Error(
      'Expected a badge from the official Concordium Testnet Agent Registry',
    );
  return Buffer.from(id, 'hex').readBigUInt64LE();
}

export function readSpecialistBadge(
  badge: string,
  owner: string,
  cardFile: string,
) {
  if (!badge && !owner && !cardFile) return undefined;
  try {
    if (!cardFile) throw new Error();
    return {
      badge,
      tokenId: readTestnetBadge(badge),
      owner: AccountAddress.toBase58(AccountAddress.fromBase58(owner)),
      cardFile,
    };
  } catch {
    throw new Error(
      'Official specialist verification requires a Testnet badge, an owner account, and the registered Agent Card file',
    );
  }
}
