# TrialTrust Rust SDK

Use `trialtrust-sdk` to search ClinicalTrials.gov and ISRCTN, look up studies, read existing screening runs, and verify signed reports through the TrialTrust HTTP API.

[TrialTrust overview](../../README.md) · [All SDKs](../README.md)

![SDK sketch. The client calls the shared TrialTrust HTTP API for studies, runs, and signed reports.](../../docs/assets/sdk-sketch.svg)

## Install from the repository

Add the Git dependency to your application's `Cargo.toml`.

```toml
[dependencies]
trialtrust-sdk = { git = "https://github.com/Davidglx/TrialTrust.git", branch = "main" }
```

For a local checkout, set `trialtrust-sdk = { path = "/path/to/TrialTrust/sdks/rust" }`. Pin a tested Git revision for repeatable builds.

## Search and verify a report

Use your instance's API URL, including `/api`, and keep the API token in trusted server-side code. The client is blocking. In an async application, construct and use it on a blocking worker.

```rust
use std::error::Error;
use trialtrust_sdk::{verify_report_signature, Client, RunStage, TrialRegistry, TrialSearch};

fn main() -> Result<(), Box<dyn Error>> {
    let token = std::env::var("TRIALTRUST_API_TOKEN").ok();
    let client = Client::new("http://localhost:4180/api", token.as_deref())?;
    let page = client.search_trials(&TrialSearch {
        registry: Some(TrialRegistry::Isrctn),
        condition: "type 2 diabetes",
        ..Default::default()
    })?;
    for trial in page.trials {
        println!("{} {}", trial.id, trial.title);
    }

    if let Some(run) = client.list_runs()?.iter().find(|run| run.stage == RunStage::Completed) {
        let envelope = client.get_report(&run.id)?;
        let key_id = std::env::var("TRIALTRUST_SIGNING_KEY_ID")?;
        if !verify_report_signature(&envelope, Some(&key_id)) {
            return Err("TrialTrust report verification failed".into());
        }
        let report = envelope.decode_report()?;
        println!("{} studies in the signed report", report.results.len());
    }
    Ok(())
}
```

Use `get_trial` for an individual study and `get_run` to poll run status. For pagination, pass the returned `next_page_token` as `page_token` with the original search parameters. ISRCTN returns one page. Requests have a 30-second timeout and expose HTTP status codes and messages through `Error::Api`.

The envelope preserves the signed JSON, including fields added by the server. Verification checks the report digest, Ed25519 signature, key ID, and receipt payment fields. Obtain `TRIALTRUST_SIGNING_KEY_ID` from a trusted source to authenticate the signer. The receipt also exposes the recorded anchor status and transaction. Use `decode_report` to read the typed report after verification.

## Paid screening

See the [paid screening guide](https://github.com/Davidglx/TrialTrust/blob/main/sdks/paid-screening.md) to sign in with a Testnet wallet, quote and pay for selected studies, and get the run ID.

## Tests

Run from the repository root.

```sh
cargo test --locked --manifest-path sdks/rust/Cargo.toml
```

## License

[MIT License](LICENSE).
