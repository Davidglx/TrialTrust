# TrialTrust agents

## Integration references

- [NestJS modules](https://docs.nestjs.com/modules)
- [ClinicalTrials.gov API](https://clinicaltrials.gov/data-api/api)

## Wallet authentication

Browser API requests require a signed Concordium Testnet session by default. `GET /api/auth/session` returns the current public account, network, expiry, and expected genesis hash. `POST /api/auth/challenge` accepts `{ account, genesisHash }` from an allowed Origin and sets an HttpOnly challenge cookie. `POST /api/auth/verify` accepts `{ id, signature }` with that cookie and returns a session after verification against finalized Testnet account keys. Challenges expire after 90 seconds and can be used once. `POST /api/auth/logout` revokes the session and any pending verification for that browser challenge. Session cookies expire after eight hours. These endpoints and `/api/health` are public; patient, trial, run, identity, and agent endpoints remain protected. Mutating session requests also require an allowed Origin.

Wallet sessions scope patient records and runs through the `record_owners` SQLite table. Unknown and foreign identifiers both return 404. Live event streams stop on expiry or logout. Existing unowned cases remain administrative records; signing in does not claim them. An optional configured bearer token retains administrative access. Set `WALLET_AUTH_ENABLED=false` only to explicitly use the previous development access mode.

Configure `CORS_ORIGIN` and any extra comma-separated `WALLET_ALLOWED_ORIGINS`; use an empty extra-origins value in a deployment with one browser origin. A TLS gRPC read from `grpc.testnet.concordium.com:20000` is required during verification. The genesis hash is checked before fetching account keys. Sessions are in memory and are invalidated by backend restarts. Multi-instance deployments need a shared session/challenge store. No signing keys, patient data, transactions, or fees are involved in the node lookup.

## Additional registry searches

`GET /api/trials?registry=isrctn&condition=Asthma&location=United%20Kingdom&pageSize=5` searches the public ISRCTN WHO XML feed. `registry` defaults to ClinicalTrials.gov when omitted. ISRCTN searches inspect at most 20 matching records and retain recruiting or not-yet-recruiting records; there is no page token. Location is a recruitment country for ISRCTN. Records keep their registry ID, fixed source URL, retrieval time, eligibility text, inclusion/exclusion criteria, and digest. The WHO feed does not provide an update timestamp, so `lastUpdated` remains null.

`GET /api/trials/ISRCTN12345678` looks up an ISRCTN record. Screening accepts both `NCT` and `ISRCTN` IDs; automatic discovery accepts `search.registry`. The adapter uses fixed hosts and timeouts and rejects malformed XML and document-type/entity declarations. No patient text is sent to registry search: only the condition and optional location are used.

## Local ML candidate ranking

Set `ML_SERVICE_URL=http://127.0.0.1:3200` and `ML_RETRIEVAL_MODE=learned` to rank each returned registry batch using the local Python service. Leave the URL blank to retain registry order. Optional `ML_SERVICE_TOKEN` must match the service. No patient source records enter this request: the adapter sends the search condition and public trial candidates. It validates candidate coverage, finite scores and the corpus digest, keeps the exact original snapshots and pagination token, and surfaces unavailable ranking explicitly. Modes `bm25`, `semantic` and `hybrid` are also supported when loaded. See [setup, evaluation and limitations](../ml-service/README.md).

Registry searches retain full protocols even when they exceed 80 criterion blocks. Such records remain available for source review, but cannot be selected for automatic screening. Coordinator discovery examines up to 20 returned records per condition and skips oversized protocols; explicit oversized selections fail before any specialist request. Provided protocols keep the existing 80-block screening limit. No criteria are truncated or silently merged.
