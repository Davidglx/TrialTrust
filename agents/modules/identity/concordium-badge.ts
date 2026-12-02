import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import {
  AGENT_REGISTRY_ORIGIN,
  CIS8004_TESTNET_CONTRACT,
  CIS8004_TESTNET_ID,
  CONCORDIUM_BADGE_EXTENSION,
  SCREENING_KEY_EXTENSION,
  type readSpecialistBadge,
} from '../../config/specialist-badge.js';
import { TESTNET_PAYMENT_NETWORK } from '../../config/wallet-network.js';
import { AgentError } from '../../helpers/run-errors.js';

type SpecialistBadge = NonNullable<ReturnType<typeof readSpecialistBadge>>;

const cardSchema = z.object({
  active: z.literal(true),
  type: z.literal('https://eips.ethereum.org/EIPS/eip-8004#registration-v1'),
  capabilities: z.object({
    extensions: z.array(z.object({ uri: z.string(), params: z.unknown() })),
  }),
  registrations: z.array(
    z.object({
      agentId: z.number().int().nonnegative(),
      agentRegistry: z.string(),
    }),
  ),
});
const badgeExtension = z.object({
  tokenAddress: z.string(),
  owner: z.object({ account: z.string() }),
  contracts: z.object({ cis8004: z.literal(CIS8004_TESTNET_ID) }),
});
const signingExtension = z.object({ ed25519: z.string() });
const verdictSchema = z.object({
  network: z.string(),
  token_address: z.string(),
  badge_valid: z.boolean(),
  card_sha256: z.string().nullable(),
  expected: z.object({
    chain: z.string(),
    contracts: z.object({ cis8004: z.string() }),
  }),
  on_chain: z
    .object({
      owner_account: z.string(),
      status: z.string(),
      metadata_hash_hex: z.string().nullable(),
    })
    .nullable(),
});

export class ConcordiumBadgeVerifier {
  private readonly cardHash: string;

  constructor(
    private readonly registration: SpecialistBadge,
    signingKey: string,
  ) {
    const cardBytes = readFileSync(registration.cardFile);
    const card = cardSchema.parse(JSON.parse(cardBytes.toString('utf8')));
    const extensions = card.capabilities.extensions;
    const badges = extensions.filter(
      ({ uri }) => uri === CONCORDIUM_BADGE_EXTENSION,
    );
    const keys = extensions.filter(
      ({ uri }) => uri === SCREENING_KEY_EXTENSION,
    );
    const badge = badgeExtension.safeParse(badges[0]?.params);
    const key = signingExtension.safeParse(keys[0]?.params);
    if (
      badges.length !== 1 ||
      keys.length !== 1 ||
      !badge.success ||
      !key.success ||
      badge.data.tokenAddress !==
        `${TESTNET_PAYMENT_NETWORK}/cis-2:${registration.badge}` ||
      badge.data.owner.account !==
        `${TESTNET_PAYMENT_NETWORK}:${registration.owner}` ||
      key.data.ed25519 !== signingKey ||
      !card.registrations.some(
        ({ agentId, agentRegistry }) =>
          agentRegistry === CIS8004_TESTNET_ID &&
          Number.isSafeInteger(agentId) &&
          BigInt(agentId) === registration.tokenId,
      )
    )
      throw new Error(
        'The specialist Agent Card must bind the configured badge, owner and TrialTrust signing key',
      );
    this.cardHash = createHash('sha256').update(cardBytes).digest('hex');
  }

  async requireActive() {
    const url = new URL(
      `/v1/check-badge/${this.registration.badge}`,
      AGENT_REGISTRY_ORIGIN,
    );
    url.searchParams.set('network', 'testnet');
    const unverified = new AgentError(
      'SPECIALIST_UNVERIFIED',
      'The specialist’s Concordium badge or registered Agent Card could not be verified',
    );
    let verdict: z.infer<typeof verdictSchema>;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10_000),
        redirect: 'error',
        headers: { Accept: 'application/json' },
      });
      if ([400, 404, 409].includes(response.status)) throw unverified;
      if (!response.ok) throw new Error();
      verdict = verdictSchema.parse(await response.json());
    } catch (error) {
      if (error === unverified) throw error;
      throw new AgentError(
        'SPECIALIST_REGISTRY_UNAVAILABLE',
        'Could not check the specialist badge with the Concordium Testnet Agent Registry',
      );
    }
    if (
      verdict.network !== 'testnet' ||
      verdict.expected.chain !== TESTNET_PAYMENT_NETWORK ||
      verdict.expected.contracts.cis8004 !== CIS8004_TESTNET_CONTRACT ||
      verdict.token_address !== this.registration.badge ||
      !verdict.badge_valid ||
      verdict.on_chain?.status !== 'Active' ||
      verdict.on_chain.owner_account !== this.registration.owner ||
      verdict.on_chain.metadata_hash_hex !== this.cardHash ||
      verdict.card_sha256 !== this.cardHash
    )
      throw unverified;
  }
}
