import { AccountAddress } from '@concordium/web-sdk';
import {
  AGENT_REGISTRY_ORIGIN,
  CIS8004_TESTNET_ID,
  CONCORDIUM_BADGE_EXTENSION,
  readTestnetBadge,
  SCREENING_KEY_EXTENSION,
} from '../config/specialist-badge.js';
import { TESTNET_PAYMENT_NETWORK } from '../config/wallet-network.js';

export function buildSpecialistAgentCard(
  signingKey: string,
  owner: string,
  badge?: string,
) {
  if (!/^[0-9a-f]{64}$/.test(signingKey))
    throw new Error(
      'Expected the public Ed25519 signing key as 64 lowercase hex digits',
    );
  const account = AccountAddress.toBase58(AccountAddress.fromBase58(owner));
  const tokenId = badge ? readTestnetBadge(badge) : undefined;
  if (tokenId !== undefined && tokenId > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error(
      'The agent ID is too large for the ERC-8004 registration document',
    );
  return {
    type: 'https://eips.ethereum.org/EIPS/eip-8004#registration-v1',
    name: 'TrialTrust screening specialist',
    description:
      'Screens synthetic patient records against clinical trial criteria and returns cited findings for study-team review.',
    version: '1.0.0',
    capabilities: {
      streaming: false,
      pushNotifications: false,
      extensions: [
        {
          uri: CONCORDIUM_BADGE_EXTENSION,
          description: 'On-chain agent identity in a CIS-8004 registry',
          required: false,
          params: {
            tokenAddress: badge
              ? `${TESTNET_PAYMENT_NETWORK}/cis-2:${badge}`
              : null,
            owner: { account: `${TESTNET_PAYMENT_NETWORK}:${account}` },
            contracts: {
              cis8004: CIS8004_TESTNET_ID,
              cis8: `${TESTNET_PAYMENT_NETWORK}:12801.0`,
            },
            verify:
              'Resolve the badge on Concordium Testnet and verify its owner, active status and Agent Card hash.',
            verification: {
              service: 'Concordium Agent Registry',
              verifyUrl: `${AGENT_REGISTRY_ORIGIN}/v1/badge-check/${badge ?? account}?network=testnet`,
              mcp: `${AGENT_REGISTRY_ORIGIN}/mcp`,
              docs: 'https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/concordium-badge.html',
            },
          },
        },
        {
          uri: SCREENING_KEY_EXTENSION,
          description:
            'Ed25519 public key used to sign TrialTrust screening handoffs and receipts',
          required: false,
          params: { ed25519: signingKey },
        },
      ],
    },
    defaultInputModes: ['application/json'],
    defaultOutputModes: ['application/json'],
    skills: [
      {
        id: 'criterion-screening',
        name: 'Evidence-linked clinical trial prescreening',
        description:
          'Compares a synthetic record to trial eligibility criteria and cites the supporting passages.',
        tags: ['clinical-trial-screening', 'evidence-citations'],
      },
    ],
    services: [],
    supportedInterfaces: [],
    x402Support: true,
    active: true,
    registrations:
      tokenId === undefined
        ? []
        : [
            {
              agentId: Number(tokenId),
              agentRegistry: CIS8004_TESTNET_ID,
            },
          ],
  };
}
