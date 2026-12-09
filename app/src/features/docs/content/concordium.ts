import type { DocsPage } from '../../../types/docs';

export const concordiumPages: DocsPage[] = [
  {
    slug: 'concordium',
    group: 'Concordium',
    title: 'Overview',
    lead: 'Concordium lets a study team check which specialist handled a screening and whether a shared report matches the one that was issued.',
    blocks: [
      {
        type: 'table',
        head: ['Feature', 'What it gives you'],
        rows: [
          ['Wallet sign-in', 'Proves control of a Testnet account. No transaction and no fee.'],
          [
            'x402 payments',
            'A user or agent pays the quoted amount in test CCD. The sponsor covers the network fee.',
          ],
          [
            'Agent Registry',
            'The specialist publishes an ERC-8004-format Agent Card and is registered as agent `1644` in the CIS-8004 Testnet registry.',
          ],
          [
            'Verified badge',
            'Badge, owner, active status and Agent Card hash are checked before payment or handoff.',
          ],
          [
            'Report anchoring',
            'A Register Data transaction records the SHA-256 hash of the signed report.',
          ],
        ],
      },
      {
        type: 'note',
        title: 'Nothing clinical goes on-chain',
        text: 'Patient records and reports stay off-chain. Only hashes and a job UUID memo are written.',
      },
      {
        type: 'figure',
        image: 'concordium',
        alt: 'Two illustrated verification paths. The Agent Registry records a hash of the public Agent Card. A separate Register Data transaction records a hash of the signed report.',
      },
      { type: 'heading', text: 'Live references' },
      {
        type: 'list',
        items: [
          '[TrialTrust Agent Card](https://www.trialtrust.org/agent-cards/screening-specialist-v2.json)',
          '[Testnet agent on CCDExplorer](https://ccdexplorer.io/testnet/token/12802/0/6c06000000000000)',
          '[Live badge check](https://agent-registry-mcp.concordium.com/v1/check-badge/JyP9VvdgwCM9dfy6jNrE3?network=testnet)',
          '[Concordium x402 integration](https://docs.concordium.com/en/mainnet/how-to/integrations/x402-integration.html)',
        ],
      },
      { type: 'heading', text: 'Go deeper' },
      {
        type: 'cards',
        items: [
          {
            title: 'Agent Registry',
            text: 'Register the specialist and keep its badge valid.',
            href: '/docs/agent-registry',
          },
          {
            title: 'Report anchoring',
            text: 'Record report hashes on Testnet and check them later.',
            href: '/docs/report-anchoring',
          },
        ],
      },
    ],
  },
  {
    slug: 'agent-registry',
    group: 'Concordium',
    title: 'Agent Registry',
    lead: 'Register the screening specialist in Concordium’s CIS-8004 registry so callers can verify it before paying.',
    blocks: [
      {
        type: 'note',
        title: 'Fail closed',
        text: 'A failed or unavailable badge check stops payment preparation and the screening handoff.',
      },
      { type: 'heading', text: 'Register on Testnet' },
      {
        type: 'steps',
        items: [
          'Read the backend’s public `signingKey` from `GET /api/agents/specialist-registration`, build the backend and generate the initial card.',
          'Register with the specialist owner’s wallet on CIS-8004 contract `<12802,0>`, using the official [Agent Registry](https://agent-registry.concordium.com/) with `network: testnet`.',
          'After the mint finalizes, regenerate the card with the short badge, publish the exact bytes at a stable HTTPS URL, and commit the URL and SHA-256 hash together.',
          'Set `SPECIALIST_CIS8004_BADGE`, `SPECIALIST_CIS8004_OWNER` and `SPECIALIST_CIS8004_CARD`, then restart the backend.',
        ],
      },
      {
        type: 'code',
        label: 'Initial card',
        code: `node dist/scripts/specialist-agent-card.js "<testnet-owner>" "<public-signing-key-hex>" > agent-card.initial.json`,
      },
      {
        type: 'code',
        label: 'Card with badge, hash and badge check',
        code: `node dist/scripts/specialist-agent-card.js "<testnet-owner>" "<public-signing-key-hex>" "<short-badge>" > agent-card.json
shasum -a 256 agent-card.json
curl -fsS "https://agent-registry-mcp.concordium.com/v1/check-badge/<short-badge>?network=testnet"`,
      },
      {
        type: 'text',
        text: '`SPECIALIST_CIS8004_CARD` is the local path to the exact published card bytes. When all three settings are present, the official resolver takes precedence over the TrialTrust registry contract.',
      },
      { type: 'heading', text: 'Updating the card' },
      {
        type: 'text',
        text: 'Publish each change as a new versioned file so earlier registrations keep verifying. Keep `agent_uri` pointing at the card JSON, then commit the new URL and the SHA-256 of the exact served bytes with `setAgentURI`.',
      },
      { type: 'heading', text: 'TrialTrust registry contract' },
      {
        type: 'figure',
        image: 'registry',
        alt: 'Specialist registry sketch. An owner registers a key and Agent Card hash. Verification checks those values against the active binding.',
      },
      {
        type: 'text',
        text: 'The `trialtrust_registry` contract binds a Concordium account to the specialist’s Ed25519 signing key and Agent Card hash. An account manages its own binding.',
      },
      {
        type: 'table',
        head: ['Entrypoint', 'Parameter', 'Behavior'],
        rows: [
          [
            '`register`',
            '32-byte signing key, then 32-byte card hash',
            'Creates the caller’s binding',
          ],
          ['`rotate`', 'Same as `register`', 'Replaces the caller’s active binding'],
          ['`revoke`', 'Empty', 'Permanently disables the caller’s binding'],
          [
            '`verify`',
            '32-byte owner account, then the key and hash',
            'Returns `01` for an active exact match, `00` otherwise',
          ],
        ],
      },
      {
        type: 'code',
        label: 'Build and test the contract',
        code: `mkdir -p concordium-out
cargo concordium test --skip-wasm-opt --out concordium-out/module.wasm.v1`,
      },
      {
        type: 'text',
        text: 'After registering, set `SPECIALIST_REGISTRY_CONTRACT` as `index,subindex` and `SPECIALIST_REGISTRY_OWNER`. The coordinator then checks the key and card hash in the latest finalized block before each specialist request.',
      },
    ],
  },
  {
    slug: 'report-anchoring',
    group: 'Concordium',
    title: 'Report anchoring',
    lead: 'Record a report’s hash on Concordium Testnet so anyone holding the report can check it has not changed.',
    blocks: [
      { type: 'heading', text: 'Enable it' },
      {
        type: 'text',
        text: 'Set `REPORT_ANCHOR_ACCOUNT` and `REPORT_ANCHOR_KEY` to a funded Testnet publisher account and its single signing key. Keep the key in the backend environment. The publisher pays the fee.',
      },
      { type: 'heading', text: 'What happens' },
      {
        type: 'steps',
        items: [
          'TrialTrust queues anchoring as soon as a completed, signed report is saved.',
          'A background worker submits the digest and waits for finality. The report stays readable meanwhile.',
          'Once the node confirms the finalized transaction contains the digest, the receipt links to it on CCDExplorer.',
        ],
      },
      {
        type: 'text',
        text: 'The Register Data payload is only the 32 bytes of the report’s SHA-256 digest.',
      },
      { type: 'heading', text: 'Anchor states' },
      {
        type: 'table',
        head: ['State', 'Meaning'],
        rows: [
          ['`not_anchored`', 'Anchoring is not enabled or was never queued for this report.'],
          ['`queued`', 'Waiting for the background worker.'],
          ['`pending`', 'Submitted and awaiting finality.'],
          ['`anchored`', 'Finalized. The receipt carries the transaction.'],
          ['`failed`', 'The anchor can be retried.'],
        ],
      },
      { type: 'heading', text: 'Queue or retry' },
      {
        type: 'text',
        text: 'Reports saved before anchoring was enabled can be queued, and a failed anchor retried, with `POST /api/runs/:id/report/anchor`. A retry reuses the same signed transaction.',
      },
      { type: 'heading', text: 'Verify an anchor' },
      {
        type: 'text',
        text: 'Verify the report signature, then compare its `reportDigest` with the bytes in the linked transaction. See [verify a report](/docs/verify-a-report).',
      },
    ],
  },
];
