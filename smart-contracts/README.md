# TrialTrust specialist registry

The V1 contract `trialtrust_registry` binds a Concordium account to a specialist's Ed25519 signing key and SHA-256 Agent Card hash. An account registers and manages its own binding. Aliases share the same binding. TrialTrust pins the expected owner and contract address in its backend configuration.

[TrialTrust overview](../README.md) · [Official registry integration](../agents/README.md#official-concordium-agent-registry)

![Specialist registry sketch. An owner registers a key and Agent Card hash. Verification checks those values against the active binding.](../docs/assets/registry-sketch.svg)

| Entrypoint | Parameter | Behavior |
| --- | --- | --- |
| `register` | 32-byte signing key followed by 32-byte card hash | Creates the caller's binding |
| `rotate` | Same as `register` | Replaces the caller's active binding |
| `revoke` | Empty | Permanently disables the caller's binding |
| `verify` | 32-byte owner account followed by the key and hash | Returns one byte, `01` for an active exact match or `00` otherwise |

## Build and test

From this directory, with Rust, `cargo-concordium` 5 and the `wasm32v1-none` target installed:

```sh
mkdir -p concordium-out
cargo concordium test --skip-wasm-opt --out concordium-out/module.wasm.v1
```

The test deploys the compiled Wasm in Concordium's local simulator and exercises registration, rotation, revocation, aliases, and a second account. The resulting V1 module is `concordium-out/module.wasm.v1`. [Concordium development tools](https://docs.concordium.com/en/mainnet/how-to/smart-contracts/build-contract.html)

## Register a specialist on Testnet

1. Deploy the module and initialize `trialtrust_registry` with an empty parameter. Record the resulting contract index and subindex. [Concordium contract quick start](https://docs.concordium.com/en/mainnet/tutorials/quick-start.html)
2. Read `GET /api/agents/specialist-registration` from the backend that will serve screening requests. Decode its public hex `parameter` to a binary file for the contract update. For example, `printf '%s' "$registration_hex" | xxd -r -p > registration.bin`.
3. Call `register` with that binary parameter from the specialist owner account. Wait for finalization before setting `SPECIALIST_REGISTRY_CONTRACT` and `SPECIALIST_REGISTRY_OWNER` in the backend.
4. Use `rotate` with the new backend's registration parameter when the signing key or card changes. Use `revoke` with an empty parameter to retire the account's binding.
