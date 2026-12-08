# TrialTrust

Find clinical trials, compare their criteria with a case record, and review a signed report with links to the evidence behind each finding.

[Try TrialTrust](https://www.trialtrust.org/workspace) · [Use the SDKs](sdks/README.md) · [Read the research paper](research/TrialTrust_Clinical_Trial_Prescreening_with_Concordium.pdf)

## From trial search to report

![Sketch of the screening workflow. Trial records are found in public registries, compared with case evidence, then presented in a signed report.](docs/assets/prescreening-sketch.svg)

1. **Find a trial.** Search ClinicalTrials.gov or ISRCTN, or bring a protocol.
2. **Check the evidence.** Compare a synthetic case with the trial criteria. TrialTrust flags missing information and links findings to source passages.
3. **Review the report.** Inspect the findings and verify the signed report. The study team confirms eligibility.

### From record to report

![Animated workflow. Patient record passages, trial criteria, and source citations feed the screening report for study-team review.](docs/assets/record-to-report.svg)

## How TrialTrust uses Concordium Testnet

![Two illustrated verification paths. The Agent Registry records a hash of the public Agent Card. A separate Register Data transaction records a hash of the signed report.](docs/assets/concordium-sketch.svg)

TrialTrust uses Concordium so study teams can check which specialist handled a screening and whether a shared report matches the one it issued. Wallet sign-in proves control of the Testnet account.

- **x402 payments.** The screening API accepts x402 v2 payment proofs. An agent can pay the quoted amount in test CCD and the sponsor covers the network fee. The web workspace uses a sponsored wallet transfer. [Paid screening guide](sdks/paid-screening.md)
- **ERC-8004 and the Agent Registry.** The specialist publishes an ERC-8004-format Agent Card and registers as agent `1644` in Concordium’s CIS-8004 Testnet registry. TrialTrust uses a native Concordium account. CIS-8 supports linking external addresses. [Agent Card](app/public/agent-cards/screening-specialist-v2.json) · [CCDExplorer](https://ccdexplorer.io/testnet/token/12802/0/6c06000000000000)
- **Verified by Concordium badge.** With registry verification enabled, TrialTrust checks the badge, owner account, active status, and Agent Card hash before preparing payment or handing off screening. Concordium’s identity layer can link an agent to a verified human owner and uses zero-knowledge proofs to keep personal details private. [Live badge check](https://agent-registry-mcp.concordium.com/v1/check-badge/JyP9VvdgwCM9dfy6jNrE3?network=testnet) · [Concordium ID](https://docs.concordium.com/governance/identity/identity_processes.pdf)
- **Accountability.** A paid screening’s signed report includes its payment details. When anchoring is enabled, a Register Data transaction records the report’s SHA-256 hash. That receipt gives reviewers a way to check the report’s integrity and supports the hackathon’s EU AI Act record-keeping theme. Patient records and reports stay off-chain. [Report anchoring](agents/README.md#on-chain-report-anchoring)
- **Hosted MCP and A2A.** The Agent Card carries the badge as an Agent-to-Agent (A2A) extension. The existing backend uses the hosted MCP service’s HTTP badge resolver and keeps the signed screening handoff in its own workflow. [Hosted registry service](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/mcp-service.html)

[Concordium Trusted Agents Hackathon brief](https://www.concordium.com/article/concordium-trusted-agents-hackathon-encode-club)

## Docker

From the repository root, copy `agents/.env.example` to `agents/.env` and set `ANTHROPIC_API_KEY` to run screenings.

```sh
docker compose up --build -d
```

Open the [local workspace](http://localhost:4180/workspace). Hosted sign-in uses a Concordium Testnet wallet and the browser extension.

## Documentation

- [Local development and deployment](docs/development.md)
- [Backend API, Agent Cards, payments, and report anchoring](agents/README.md)
- [TypeScript, Go, and Rust SDKs](sdks/README.md)
- [Trial ranking and benchmark results](ml-service/README.md)
- [Concordium specialist registry contract](smart-contracts/README.md)

## Developer resources

- [Wallet authentication](agents/README.md#wallet-authentication) · [Paid screening example](sdks/paid-screening.md)
- [Concordium Agent Cards](https://docs.concordium.com/en/mainnet/technical-reference/agent-registry/agent-card.html) · [CIS-8004 specification](https://proposals.concordium.com/CIS/cis-8004.html)
- [ClinicalTrials.gov Data API](https://clinicaltrials.gov/data-api/api) · [ISRCTN resources](https://www.isrctn.com/page/help)

## Research team

- [David Eniola Johnson](https://github.com/Davidglx)
- [Samuel Tosin Ogedengbe](https://github.com/Samuellyworld)

## Project links

- [TrialTrust website](https://www.trialtrust.org/)
- [Live screening workspace](https://www.trialtrust.org/workspace)
- [Research paper (PDF)](research/TrialTrust_Clinical_Trial_Prescreening_with_Concordium.pdf)
- [Research paper on SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7789518)
- [TrialTrust Agent Card](app/public/agent-cards/screening-specialist-v2.json)
- [Testnet agent on CCDExplorer](https://ccdexplorer.io/testnet/token/12802/0/6c06000000000000)
- [Concordium Testnet registration (JSON)](https://agent-registry-mcp.concordium.com/v1/check-badge/JyP9VvdgwCM9dfy6jNrE3?network=testnet)
- [GitHub issues](https://github.com/Davidglx/TrialTrust/issues)

## License

The TrialTrust SDK packages use the MIT License. See the notices for [TypeScript](sdks/typescript/LICENSE), [Go](sdks/go/LICENSE), and [Rust](sdks/rust/LICENSE).
