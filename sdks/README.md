# TrialTrust SDKs

Search trial registries, follow screening runs, and verify signed reports through the TrialTrust HTTP API.

[TrialTrust overview](../README.md) · [Paid screening example](paid-screening.md)

![SDK sketch. TypeScript, Go, and Rust share one TrialTrust API for studies, runs, and signed reports.](../docs/assets/sdk-sketch.svg)

- [TypeScript](typescript/README.md) for Node.js and browsers.
- [Go](go/README.md) for Go applications.
- [Rust](rust/README.md) for blocking Rust applications.

For the hosted demo, use `https://www.trialtrust.org/api` as the base URL and sign in with a Concordium Testnet wallet. For local development with Docker Compose, use `http://localhost:4180/api`.

The SDKs are available under the MIT License. Each SDK ships with its own copy of the license.
