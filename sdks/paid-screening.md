# Start a paid screening from an SDK

All three SDKs use the same Concordium Testnet checkout API as the TrialTrust workspace. A caller supplies the wallet integration and explicitly approves each payment. The Testnet backend accepts synthetic patient records for paid screening.

[TrialTrust overview](../README.md) · [SDK guides](README.md)

![Checkout sketch. A saved quote branches into an approved wallet transfer or x402 proof. Both require payment confirmation before a screening run.](../docs/assets/checkout-sketch.svg)

For the hosted workspace, use `https://www.trialtrust.org/api` as the SDK base URL and `https://www.trialtrust.org` as the wallet sign-in origin.

## Sign in and get a quote

Use one SDK client per wallet session, configured without an administrative token so subsequent run and report reads stay scoped to that wallet. Start a browser client on the TrialTrust origin or configure an allowed origin and credentials. Node.js, Go, and Rust clients keep the session cookie in memory. Use a customer wallet separate from the Testnet sponsor and recipient. An administrative API token does not authorize payment.

1. Request a challenge for the wallet's Testnet account. Confirm the message is a TrialTrust sign-in for the intended origin and account, then have the wallet sign the exact message. Pass its Concordium account signature, keyed by credential and key index, to the SDK to establish the session.
2. Use an existing synthetic patient record owned by that wallet or create one with the SDK. Supply one to five registry trial IDs or a single provided protocol.
3. Generate and persist a payment job UUID before requesting the quote. Reuse the UUID and the same input on retries. Check the returned job status before showing a payment prompt. A job in the quoted state shows the amount in microCCD, the recipient, the fee sponsor, the memo, and the expiry. Display these terms for the user to approve.

## Choose how to pay

**Sponsored wallet transfer.** Prepare the quote to obtain the serialized sponsored transaction. Decode it with the wallet integration and check the network, sender, recipient, amount, sponsor, memo, and expiry against the reviewed quote before approval. After the wallet submits it, persist the transaction hash and call the confirmation method. While confirmation is pending, retry it with the same UUID and hash.

**x402 proof.** Use the quote's resource and accepted offer to build the payment proof with a Concordium x402 signer. The signer must bind the Testnet transaction to the reviewed sender, recipient, amount, sponsor, memo, and expiry. After the caller approves and signs, send the encoded `Payment-Signature` value through the settlement method. Resume accepted payments without a proof. If the first request times out and status still reads `quoted`, retry the same signed proof with the same job UUID.

When a job returns a run ID, read that run until it completes, then fetch and verify its signed report. A refreshed quote returns a new job UUID and is available only for an expired quote that has yet to reach the wallet. If you are unsure whether the wallet already submitted a transfer, check its history before creating or approving another payment.

## Method names

| Step | TypeScript | Go | Rust |
| --- | --- | --- | --- |
| Request sign-in challenge | `createWalletChallenge` | `CreateWalletChallenge` | `create_wallet_challenge` |
| Verify wallet signature | `verifyWalletChallenge` | `VerifyWalletChallenge` | `verify_wallet_challenge` |
| Check wallet availability | `getPaidScreeningAvailability` | `GetPaidScreeningAvailability` | `get_paid_screening_availability` |
| Create a synthetic patient | `createSyntheticPatient` | `CreateSyntheticPatient` | `create_synthetic_patient` |
| Request a quote | `quotePaidScreening` | `QuotePaidScreening` | `quote_paid_screening` |
| Read job status | `getPaidScreening` | `GetPaidScreening` | `get_paid_screening` |
| Refresh an expired quote | `refreshPaidScreening` | `RefreshPaidScreening` | `refresh_paid_screening` |
| Prepare a sponsored transfer | `preparePaidScreening` | `PreparePaidScreening` | `prepare_paid_screening` |
| Confirm a wallet transfer | `confirmPaidScreening` | `ConfirmPaidScreening` | `confirm_paid_screening` |
| Submit or resume x402 settlement | `settlePaidScreening` | `SettlePaidScreening` | `settle_paid_screening` |

For example, with a signed-in TypeScript client:

```ts
const id = crypto.randomUUID();
const quote = await client.quotePaidScreening(id, {
  patientId,
  trialIds: ["NCT12345678", "ISRCTN12345678"],
});
```

In Go, use `PaidScreeningInput{PatientID: patientID, TrialIDs: ids}` for registry studies. In Rust, use `PaidScreeningInput::Registry { patient_id, trial_ids: &ids }`. To quote a provided protocol, use the `trial` field in TypeScript, `Trial` in Go, or `PaidScreeningInput::Provided` in Rust.
