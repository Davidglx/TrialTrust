import 'reflect-metadata';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  AccountAddress,
  ContractAddress,
  tokenAddressToBase58,
} from '@concordium/web-sdk';
import { readEnvironment } from '../config/environment.js';
import { TESTNET_PAYMENT_NETWORK } from '../config/wallet-network.js';
import { buildSpecialistAgentCard } from '../helpers/specialist-agent-card.js';
import { AgentRegistryService } from '../modules/identity/agent-registry.service.js';
import { IdentityService } from '../modules/identity/identity.service.js';
import { environment } from './fixtures.js';

const account = (byte: number) =>
  AccountAddress.fromBuffer(new Uint8Array(32).fill(byte).buffer).address;
const owner = account(1);
const tokenAddress = (index: number, id = '0700000000000000') =>
  tokenAddressToBase58({ contract: ContractAddress.create(index, 0), id });
const badge = tokenAddress(12802);

test('official badge configuration requires the Testnet registry and a complete trust binding', () => {
  assert.throws(
    () => readEnvironment({ SPECIALIST_CIS8004_BADGE: badge }),
    /Testnet badge/,
  );
  assert.throws(
    () =>
      readEnvironment({
        SPECIALIST_CIS8004_BADGE: tokenAddress(10082),
        SPECIALIST_CIS8004_OWNER: owner,
        SPECIALIST_CIS8004_CARD: './card.json',
      }),
    /Testnet badge/,
  );
  assert.throws(
    () =>
      readEnvironment({
        SPECIALIST_CIS8004_BADGE: tokenAddress(12802, '07'),
        SPECIALIST_CIS8004_OWNER: owner,
        SPECIALIST_CIS8004_CARD: './card.json',
      }),
    /Testnet badge/,
  );
  assert.throws(
    () => buildSpecialistAgentCard('not-a-key', owner),
    /public Ed25519/,
  );
  assert.throws(
    () =>
      buildSpecialistAgentCard(
        'ab'.repeat(32),
        owner,
        tokenAddress(12802, 'ff'.repeat(8)),
      ),
    /too large/,
  );
});

test('the official badge gate pins the owner, active registration, exact card bytes and specialist handoff key', async (t) => {
  const env = environment();
  const identity = new IdentityService(env.value);
  const signingKey = identity.specialistRegistration().signingKey;
  const cardPath = join(env.value.DATA_DIRECTORY, 'agent-card.json');
  const initialCard = buildSpecialistAgentCard(signingKey, owner);
  assert.deepEqual(initialCard.registrations, []);
  const card = buildSpecialistAgentCard(signingKey, owner, badge);
  assert.equal(card.registrations[0].agentId, 7);
  const body = JSON.stringify(card, null, 2) + '\n';
  writeFileSync(cardPath, body);
  Object.assign(env.value, {
    SPECIALIST_REGISTRY_CONTRACT: '13199,0',
    SPECIALIST_REGISTRY_OWNER: owner,
    SPECIALIST_CIS8004_BADGE: badge,
    SPECIALIST_CIS8004_OWNER: owner,
    SPECIALIST_CIS8004_CARD: cardPath,
  });
  const registry = new AgentRegistryService(env.value, identity);
  t.after(() => {
    registry.onModuleDestroy();
    env.cleanup();
  });
  assert.equal(registry.configured, true);
  assert.equal(identity.cards()[1].registryVerification, 'configured');

  const sha = createHash('sha256').update(body).digest('hex');
  const valid = {
    network: 'testnet',
    token_address: badge,
    badge_valid: true,
    card_sha256: sha,
    expected: {
      chain: TESTNET_PAYMENT_NETWORK,
      contracts: { cis8004: '12802,0' },
    },
    on_chain: {
      owner_account: owner,
      status: 'Active',
      metadata_hash_hex: sha,
    },
  };
  const resolver = t.mock.method(
    globalThis,
    'fetch',
    async (input: string | URL, init?: RequestInit) => {
      assert.equal(
        String(input),
        `https://agent-registry-mcp.concordium.com/v1/check-badge/${badge}?network=testnet`,
      );
      assert.equal(init?.redirect, 'error');
      return Response.json(valid);
    },
  );
  await registry.requireVerifiedSpecialist();
  assert.equal(resolver.mock.callCount(), 1);

  for (const verdict of [
    { ...valid, badge_valid: false },
    { ...valid, network: 'mainnet' },
    { ...valid, expected: { ...valid.expected, chain: 'ccd:other' } },
    {
      ...valid,
      expected: { ...valid.expected, contracts: { cis8004: '13199,0' } },
    },
    { ...valid, token_address: tokenAddress(12802, '0800000000000000') },
    { ...valid, on_chain: null },
    { ...valid, on_chain: { ...valid.on_chain, status: 'Revoked' } },
    { ...valid, on_chain: { ...valid.on_chain, owner_account: account(2) } },
    {
      ...valid,
      on_chain: { ...valid.on_chain, metadata_hash_hex: 'ff'.repeat(32) },
    },
    { ...valid, card_sha256: 'ff'.repeat(32) },
  ]) {
    resolver.mock.mockImplementationOnce(async () => Response.json(verdict));
    await assert.rejects(() => registry.requireVerifiedSpecialist(), {
      code: 'SPECIALIST_UNVERIFIED',
    });
  }
  for (const status of [404, 429]) {
    resolver.mock.mockImplementationOnce(
      async () => new Response(null, { status }),
    );
    await assert.rejects(() => registry.requireVerifiedSpecialist(), {
      code:
        status === 404
          ? 'SPECIALIST_UNVERIFIED'
          : 'SPECIALIST_REGISTRY_UNAVAILABLE',
    });
  }
  resolver.mock.mockImplementationOnce(async () =>
    Response.json({ badge_valid: true }),
  );
  await assert.rejects(() => registry.requireVerifiedSpecialist(), {
    code: 'SPECIALIST_REGISTRY_UNAVAILABLE',
  });

  writeFileSync(
    cardPath,
    JSON.stringify(buildSpecialistAgentCard('cd'.repeat(32), owner, badge)),
  );
  assert.throws(
    () => new AgentRegistryService(env.value, identity),
    /must bind/,
  );
});
