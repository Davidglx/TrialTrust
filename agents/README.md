# TrialTrust agents

The NestJS backend authenticates wallet sessions, coordinates screening, and issues signed reports.

[TrialTrust overview](../README.md) · [Development and deployment](../docs/development.md) · [SDK guides](../sdks/README.md)

![Backend sketch. A wallet-scoped request enters a screening run, where the coordinator and specialist produce a report with findings and source links.](../docs/assets/backend-sketch.svg)

## Integration references

- [NestJS modules](https://docs.nestjs.com/modules)
- [ClinicalTrials.gov API](https://clinicaltrials.gov/data-api/api)

## Wallet authentication

Browser API requests require a signed Concordium Testnet session by default. `GET /api/auth/session` returns the current public account, network, expiry, and expected genesis hash. `POST /api/auth/challenge` accepts `{ account, genesisHash }` from an allowed Origin and sets an HttpOnly challenge cookie. `POST /api/auth/verify` accepts `{ id, signature }` with that cookie and returns a session after verification against finalized Testnet account keys. Challenges expire after 90 seconds and can be used once. `POST /api/auth/logout` revokes the session and any pending verification for that browser challenge. Session cookies expire after eight hours. These endpoints and `/api/health` are public; patient, trial, run, identity, and agent endpoints remain protected. Mutating session requests also require an allowed Origin.

Wallet sessions scope patient records and runs through the `record_owners` SQLite table. Unknown and foreign identifiers both return 404. Live event streams stop on expiry or logout. Existing unowned cases remain administrative records; signing in does not claim them. An optional configured bearer token retains administrative access. Set `WALLET_AUTH_ENABLED=false` only to explicitly use the previous development access mode.

Configure `CORS_ORIGIN` and any extra comma-separated `WALLET_ALLOWED_ORIGINS`; use an empty extra-origins value in a deployment with one browser origin. A TLS gRPC read from `grpc.testnet.concordium.com:20000` is required during verification. The genesis hash is checked before fetching account keys. Sessions are in memory and are invalidated by backend restarts. Multi-instance deployments need a shared session/challenge store. No signing keys, patient data, transactions, or fees are involved in the node lookup.

## Official Concordium Agent Registry

TrialTrust can verify its specialist through Concordium’s hosted badge resolver on Testnet. It checks the official CIS-8004 registry, the badge and owner, the active status, and the exact Agent Card hash. The registered card also binds the badge to the Ed25519 key used by this backend. A failed or unavailable check stops payment preparation and the screening handoff.

1. Get the backend’s public `signingKey` from the wallet-authenticated `GET /api/agents/specialist-registration`. Build the backend and generate the initial public card.

   ```bash
   node dist/scripts/specialist-agent-card.js "<testnet-owner>" "<public-signing-key-hex>" > agent-card.initial.json
   ```

2. Use the official [Agent Registry](https://agent-registry.concordium.com/) or the [MCP registration builder](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/mcp-service.html) with `network: testnet`. Register with the specialist owner’s wallet on CIS-8004 contract `<12802,0>`. If registering with an initial Agent Card URL, publish the exact initial JSON bytes over HTTPS first and use their SHA-256 hash.
3. After the mint finalizes, regenerate the card with the new short badge. Publish the resulting JSON bytes at a stable HTTPS URL. Use the official `build_set_agent_uri` tool and the same owner wallet to commit the URL and SHA-256 hash together.

   ```bash
   node dist/scripts/specialist-agent-card.js "<testnet-owner>" "<public-signing-key-hex>" "<short-badge>" > agent-card.json
   shasum -a 256 agent-card.json
   curl -fsS "https://agent-registry-mcp.concordium.com/v1/check-badge/<short-badge>?network=testnet"
   ```

4. After the resolver reports a valid badge, set `SPECIALIST_CIS8004_BADGE`, `SPECIALIST_CIS8004_OWNER` and `SPECIALIST_CIS8004_CARD` to the short badge, owner account and local path to the **exact published card bytes**. Restart the backend. The official resolver takes precedence over the custom registry when these settings are present.

### When the TrialTrust website goes live

The hosted Testnet deployment publishes its [versioned Agent Card](https://www.trialtrust.org/agent-cards/screening-specialist-v2.json) with the public homepage in `provider.url`. When updating the card, publish a new versioned file so the resolver can keep verifying any previously registered version. Keep `agent_uri` pointing to the card JSON. Use the specialist owner’s wallet to commit the new URL and the SHA-256 of the exact served bytes with `setAgentURI`. Verify that the badge resolver reports a valid badge and matching hash. After finalization, configure `SPECIALIST_CIS8004_BADGE`, `SPECIALIST_CIS8004_OWNER` and `SPECIALIST_CIS8004_CARD` on the hosted backend. For v2, the card path in the Heroku container is `/app/public/agent-cards/screening-specialist-v2.json`. Confirm checkout verifies the updated card before accepting payment.

## TrialTrust specialist signing key registry

Set `SPECIALIST_REGISTRY_CONTRACT` to the initialized TrialTrust registry address as `index,subindex` and `SPECIALIST_REGISTRY_OWNER` to the Testnet owner account. Set both after registration. The coordinator checks the specialist's Ed25519 signing key and Agent Card hash in the latest finalized Testnet block before sending each specialist request. An unavailable registry or failed verification stops the handoff and prevents submission of a new paid screening transfer. Empty settings retain local signature verification for standalone development.

`GET /api/agents/specialist-registration` returns the public signing key, card hash and hex transaction parameter for the active specialist identity. The hash covers canonical JSON for the specialist card with its runtime `registryVerification` field excluded. See [the registry build and registration instructions](../smart-contracts/README.md).

## Screening rules and prompt provenance

New signed reports include the configured model ID and `promptDigests.intake` and `promptDigests.screening`, the SHA-256 hashes of the exact UTF-8 system prompts in [screening-prompts.ts](modules/intelligence/screening-prompts.ts). Compare against the source revision used for the run. The digest commits to these fields along with the rest of the report. Reports issued before this change can be verified with their original contents.

Provided protocols can attach an optional `rules` array through the run or paid-screening API. For each rule, provide a criterion ID such as `criterion:1`, its exact parsed `criterionText`, a `factId`, a `kind`, an `operator` (`lt`, `lte`, `eq`, `gte`, or `gt`) and a `threshold`. Put the corresponding facts in a `trialTrustFacts` array in the patient input's `structured` object, with `id`, `kind`, and `value`.

- `age_years` compares supplied whole years. For example, a synthetic age of 55 meets a rule with `operator: "gte"` and `threshold: 55`.
- `calendar_date` compares ISO dates in `YYYY-MM-DD` form. Supply the relevant observation or cutoff date explicitly.
- `lab_quantity` compares numeric values with the same explicit `unit` on the rule and the fact. The checker leaves a mismatch unresolved.

A true comparison establishes the stated condition. For an exclusion criterion, that signals a potential conflict. Missing, duplicate, malformed, or incompatible facts yield `unknown` and the model does not substitute a value. The report labels explicit rule findings `deterministic_rule` and other findings `model_proposal`. Registry and free-text criteria use the existing model workflow unless a rule is explicitly supplied with a provided protocol. The study team owns the final eligibility decision.

## On-chain report anchoring

Set `REPORT_ANCHOR_ACCOUNT` and `REPORT_ANCHOR_KEY` to a funded Concordium Testnet publisher account and its single signing key. Keep the key in the backend environment. TrialTrust queues anchoring immediately after it saves a completed, signed report. The background worker submits the digest and checks finality while the report remains readable. The publisher covers the Testnet fee. The Evidence report updates automatically. Saved reports created before anchoring was enabled can be queued from the report, and a failed anchor can be retried.

The Concordium Register Data payload contains only the 32 bytes of the signed report’s SHA-256 digest. The backend saves the signed transaction before submission. Retrying an uncertain submission uses the same signed transaction, and the receipt links to CCDExplorer after the node confirms that the finalized transaction contains the expected digest. Patient records, report text and the report signature remain in the workspace. To verify an exported receipt, verify the report signature and compare its `reportDigest` to the bytes in the linked Register Data transaction.

## Additional registry searches

`GET /api/trials?registry=isrctn&condition=Asthma&location=United%20Kingdom&pageSize=5` searches the public ISRCTN WHO XML feed. `registry` defaults to ClinicalTrials.gov when omitted. ISRCTN searches inspect at most 20 matching records and retain recruiting or not-yet-recruiting records; there is no page token. Location is a recruitment country for ISRCTN. Records keep their registry ID, fixed source URL, retrieval time, eligibility text, inclusion/exclusion criteria, and digest. The WHO feed does not provide an update timestamp, so `lastUpdated` remains null.

`GET /api/trials/ISRCTN12345678` looks up an ISRCTN record. Screening accepts both `NCT` and `ISRCTN` IDs; automatic discovery accepts `search.registry`. The adapter uses fixed hosts and timeouts and rejects malformed XML and document-type/entity declarations. No patient text is sent to registry search: only the condition and optional location are used.

## Local ML candidate ranking

Docker Compose connects the backend to the Python ranking service automatically. For a host-run backend, set `ML_SERVICE_URL=http://127.0.0.1:3200` and `ML_RETRIEVAL_MODE=auto` to use the local service. A blank URL retains registry order. Optional `ML_SERVICE_TOKEN` must match the service. No patient source records enter this request: the adapter sends the search condition and public trial candidates. It validates candidate coverage, finite scores and the corpus digest, keeps the exact original snapshots and pagination token, and surfaces unavailable ranking explicitly. Modes `bm25`, `semantic` and `hybrid` are also supported when loaded. See [setup, evaluation and limitations](../ml-service/README.md).

Registry searches retain full protocols even when they exceed 80 criterion blocks. Such records remain available for source review, but cannot be selected for automatic screening. Coordinator discovery examines up to 20 returned records per condition and skips oversized protocols; explicit oversized selections fail before any specialist request. Provided protocols keep the existing 80-block screening limit. No criteria are truncated or silently merged.

## Paid screening on Concordium Testnet

Paid screening is opt-in. Configure `PAID_SCREENING_RECIPIENT`, `PAID_SCREENING_SPONSOR`, and `PAID_SCREENING_SPONSOR_KEY` in the server environment. Use separate Testnet recipient and sponsor accounts. The sponsor needs a funded single-key account. Any other authenticated Testnet customer wallet can pay. The buyer pays the quoted CCD amount and the sponsor pays network fees. `PAID_SCREENING_MICRO_CCD` defaults to 10,000 (0.01 CCD) and accepts up to 1,000,000 (1 CCD). Enable wallet authentication and configure the screening model as for ordinary workspace runs.

In the workspace, sign in with your funded Testnet wallet and save a synthetic record. Open **Find trials**, search ClinicalTrials.gov or ISRCTN, select up to five studies, and choose **Run screening** to open Checkout. Registry screening requires payment. To pay for your own protocol, choose **Provided protocol → Start paid screening**. Review the order in **Checkout**, then choose **Pay in wallet**. Saved evidence reports show only the payment for that run. An expired quote can be refreshed before the wallet receives a transfer. If the wallet already received it, use payment recovery first. Once the transfer finalizes, Checkout automatically opens the screening run or its completed report. If the run cannot load, choose **Open paid screening run** to retry without paying again. If you close the page during payment, return to the same browser and use **Check payment** with the transaction hash from the wallet activity. A failed or cancelled paid run offers **Retry paid screening** with the same payment. The **Concordium Testnet** card under **Screening summary** links to the payment transaction and the finalized report anchor.

### Command-line demo

Build with `npm run build --prefix agents`. For the local demo command, set `PAID_SCREENING_BUYER` and its single-key `PAID_SCREENING_BUYER_KEY` in the client environment only. Set `PAID_SCREENING_API_ORIGIN` to the loopback app origin if it differs from `http://localhost:4180`. Use that same origin for the server's `CORS_ORIGIN`.

1. Run `npm run paid-screening --prefix agents -- sample` to save a synthetic record under the buyer's wallet. Put the returned `patientId` and a `trial` object with `id`, `title`, `conditions`, and `eligibilityText` in a local request JSON file.
2. Choose a fresh UUID and run `npm run paid-screening --prefix agents -- quote <job-uuid> <request.json>`. The quote fixes the price, recipient, sponsor, and five-minute expiry for that job.
3. To send the quoted Testnet payment, run `npm run paid-screening --prefix agents -- pay <job-uuid> <microCCD> <recipient> <sponsor>`. The command checks these terms before signing. Run `npm run paid-screening --prefix agents -- resume <job-uuid>` to reconcile a submitted payment or retry screening after a failed run. Reusing the job UUID keeps the original transaction and run.
4. Sign in to the workspace with the buyer's wallet, open the run from **Run history**, and follow the Testnet transaction link under **Report verification**.

The wallet-authenticated API uses x402 v2 headers. `POST /api/screening-payments/:id` accepts the request JSON and returns HTTP 402 with `PAYMENT-REQUIRED`. `POST /api/screening-payments/:id/settle` accepts `PAYMENT-SIGNATURE`, persists the exact sponsored transaction in SQLite, and returns HTTP 202 while awaiting finality. Once settled, it queues the run and returns `PAYMENT-RESPONSE`. Omit the signature on resume. `GET /api/screening-payments/:id` reads job and run status. The on-chain memo contains only the job UUID. The completed report signs the payment metadata alongside the findings.

The demo uses the existing local specialist signing key for the handoff and report. Provider registration and report anchoring on chain are separate from this Testnet transfer. This flow uses the [Concordium x402 integration](https://docs.concordium.com/en/mainnet/how-to/integrations/x402-integration.html).
