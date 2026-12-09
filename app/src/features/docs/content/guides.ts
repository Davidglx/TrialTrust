import type { DocsPage } from '../../../types/docs';

export const guidePages: DocsPage[] = [
  {
    slug: 'authentication',
    group: 'Guides',
    title: 'Authentication',
    lead: 'Users sign in with a Concordium Testnet wallet. Trusted servers can use an administrative bearer token.',
    blocks: [
      {
        type: 'table',
        head: ['Method', 'Use it for', 'Scope'],
        rows: [
          [
            'Wallet session',
            'Browser apps and per-user integrations',
            "Only that wallet's patients, runs and reports",
          ],
          [
            'Administrative token',
            'Server-side code on an instance you run',
            'All records. It cannot authorize a payment',
          ],
        ],
      },
      { type: 'heading', text: 'Wallet sign-in flow' },
      {
        type: 'steps',
        items: [
          '**Request a challenge.** `POST /api/auth/challenge` with `{ account, genesisHash }`. The server sets an HttpOnly challenge cookie. A challenge expires after 90 seconds and works once.',
          '**Sign the message.** Confirm it is a TrialTrust sign-in for the intended origin and account, then have the wallet sign the exact message.',
          '**Verify.** `POST /api/auth/verify` with `{ id, signature }`. The backend checks the signature against finalized Testnet account keys and issues a session cookie.',
        ],
      },
      {
        type: 'tabs',
        samples: {
          TypeScript: `const challenge = await client.createWalletChallenge(account);

// show challenge.message to the user, then sign it with their wallet.
// the signature is keyed by credential index, then key index.
const signature = await wallet.signMessage(account, challenge.message);

const session = await client.verifyWalletChallenge(challenge.id, signature);
console.log(session.account, session.network, session.expiresAt);`,
          Go: `challenge, err := client.CreateWalletChallenge(ctx, account)
if err != nil {
	log.Fatal(err)
}

// sign challenge.Message with the wallet, keyed by credential and key index.
signature := signWithWallet(account, challenge.Message)

session, err := client.VerifyWalletChallenge(ctx, challenge.ID, signature)`,
          Rust: `let challenge = client.create_wallet_challenge(account)?;

// sign challenge.message with the wallet, keyed by credential and key index.
let signature = sign_with_wallet(account, &challenge.message);

let session = client.verify_wallet_challenge(&challenge.id, &signature)?;`,
        },
      },
      {
        type: 'text',
        text: 'The wallet call (`wallet.signMessage`, `signWithWallet`, `sign_with_wallet`) is your own wallet integration. The SDKs do not hold keys.',
      },
      { type: 'heading', text: 'Sessions' },
      {
        type: 'list',
        items: [
          'A session lasts eight hours. `POST /api/auth/logout` revokes it.',
          '`GET /api/auth/session` returns the current account, network, expiry and expected genesis hash.',
          'Node.js, Go and Rust clients keep the session cookie in memory. Browsers attach it themselves.',
          'Sessions are held in memory on the backend, so a restart signs everyone out.',
          'Unknown record IDs and IDs owned by another wallet both return `404`.',
          'Requests that change data must come from an allowed `Origin`.',
        ],
      },
      { type: 'heading', text: 'Administrative token' },
      {
        type: 'text',
        text: 'On an instance you run, send the configured `API_ACCESS_TOKEN` as a bearer token. It bypasses wallet scoping, so keep it on the server.',
      },
      {
        type: 'code',
        code: `curl http://localhost:4180/api/runs \\
  -H "Authorization: Bearer $TRIALTRUST_API_TOKEN"`,
      },
      {
        type: 'note',
        title: 'Identity, not role',
        text: 'A wallet session proves control of an account. It does not establish a clinician’s professional role.',
      },
    ],
  },
  {
    slug: 'search-trials',
    group: 'Guides',
    title: 'Search trials',
    lead: 'One endpoint covers ClinicalTrials.gov and ISRCTN. No patient text is sent to a registry.',
    blocks: [
      { type: 'heading', text: 'Search by condition' },
      {
        type: 'code',
        code: `curl "https://www.trialtrust.org/api/trials?registry=isrctn&condition=Asthma&location=United%20Kingdom&pageSize=5"`,
      },
      {
        type: 'table',
        head: ['Parameter', 'Description'],
        rows: [
          ['`condition`', 'Required. The condition to search for.'],
          ['`registry`', '`clinicaltrials.gov` (default) or `isrctn`.'],
          ['`location`', 'Optional. For ISRCTN this is a recruitment country.'],
          ['`pageSize`', 'Number of records to return. The SDKs default to 5.'],
          [
            '`pageToken`',
            'The `nextPageToken` from the previous page, sent with the same search parameters.',
          ],
        ],
      },
      { type: 'heading', text: 'Look up one trial' },
      { type: 'code', code: 'curl "https://www.trialtrust.org/api/trials/ISRCTN12345678"' },
      { type: 'text', text: 'Both `NCT` and `ISRCTN` identifiers are accepted.' },
      { type: 'heading', text: 'The trial record' },
      {
        type: 'table',
        head: ['Field', 'Description'],
        rows: [
          ['`id`', 'Registry identifier.'],
          ['`title`, `conditions`, `status`', 'As published by the registry.'],
          ['`eligibilityText`', 'The full eligibility text.'],
          ['`criteria`', 'Parsed blocks, each `inclusion`, `exclusion` or `unspecified`.'],
          ['`source`, `sourceUrl`', 'The registry and a fixed link to the record.'],
          ['`retrievedAt`, `lastUpdated`', 'Retrieval time and the registry’s update time.'],
          ['`digest`', 'Hash of the snapshot, carried into the signed report.'],
        ],
      },
      { type: 'heading', text: 'Registry differences' },
      {
        type: 'table',
        head: ['', 'ClinicalTrials.gov', 'ISRCTN'],
        rows: [
          ['Pagination', 'Page tokens', 'One page, from at most 20 matching records'],
          ['Status', 'As returned', 'Recruiting or not yet recruiting only'],
          ['`lastUpdated`', 'Provided', 'Always `null`'],
        ],
      },
      { type: 'heading', text: 'Relevance ranking' },
      {
        type: 'text',
        text: 'When the ranking service is enabled, results are reordered by relevance and the response carries a `retrieval` object naming the mode that ran. Ranking only orders the candidates a registry returned. It does not decide eligibility. See [ML ranking](/docs/ml-ranking).',
      },
      {
        type: 'note',
        title: 'Large protocols',
        text: 'Records with more than 80 criterion blocks stay available for source review but cannot be selected for automatic screening. No criteria are truncated or merged.',
      },
    ],
  },
  {
    slug: 'run-a-screening',
    group: 'Guides',
    title: 'Run a screening',
    lead: 'A run compares one case record with selected trials and produces a signed report.',
    blocks: [
      { type: 'heading', text: 'Lifecycle' },
      {
        type: 'figure',
        image: 'backend',
        alt: 'Backend sketch. A wallet-scoped request enters a screening run, where the coordinator and specialist produce a report with findings and source links.',
      },
      {
        type: 'steps',
        items: [
          '**Save a patient record.** `POST /api/patients` with `text` or `structured` data, or `POST /api/patients/upload` with a file.',
          '**Start the run.** `POST /api/runs` with the patient ID and the trials to screen.',
          '**Follow progress.** Subscribe to `GET /api/runs/:id/events` or poll `GET /api/runs/:id`.',
          '**Fetch the report.** When the stage is `completed`, read `GET /api/runs/:id/report` and [verify it](/docs/verify-a-report).',
        ],
      },
      {
        type: 'note',
        title: 'Hosted demo',
        text: 'On the hosted workspace, registry screening requires payment. Start those runs through [paid screening](/docs/paid-screening).',
      },
      { type: 'heading', text: 'Save a patient record' },
      {
        type: 'code',
        code: `curl -X POST http://localhost:4180/api/patients \\
  -H "Authorization: Bearer $TRIALTRUST_API_TOKEN" \\
  -H "Content-Type: application/json" \\
  --data '{"provenance":"synthetic","text":"Synthetic case. 58-year-old with type 2 diabetes, HbA1c 8.1%."}'`,
      },
      {
        type: 'text',
        text: 'Send `text` (up to 60,000 characters), a `structured` object, or both. Uploads use a multipart `file` field of at most 5 MB.',
      },
      { type: 'heading', text: 'Start the run' },
      {
        type: 'code',
        label: 'POST /api/runs',
        code: `{
  "patientId": "<patient id>",
  "maxTrials": 3,
  "trialIds": ["NCT12345678", "ISRCTN12345678"]
}`,
      },
      {
        type: 'table',
        head: ['Field', 'Description'],
        rows: [
          ['`patientId`', 'The saved patient record.'],
          ['`maxTrials`', 'Upper limit on trials screened in this run.'],
          ['`trialIds`', 'Registry identifiers to screen.'],
          [
            '`search`',
            'Let the coordinator discover trials: `conditions`, `location` and `registry`.',
          ],
          [
            '`trials`',
            'Provided protocols, each with `id`, `title`, `conditions`, `eligibilityText` and optional `rules`.',
          ],
        ],
      },
      { type: 'heading', text: 'Run stages' },
      {
        type: 'text',
        text: 'A run moves through `queued`, `intake`, `discovery`, `verification`, `screening` and `report`, and ends as `completed`, `failed` or `cancelled`. Each event carries a `sequence`, `stage`, `message` and timestamp. `POST /api/runs/:id/cancel` stops an active run.',
      },
      { type: 'heading', text: 'Explicit rules' },
      {
        type: 'text',
        text: 'For a provided protocol you can attach `rules` so numeric and date criteria are checked deterministically instead of by the model.',
      },
      {
        type: 'code',
        label: 'A provided protocol with one rule',
        code: `{
  "id": "protocol-1",
  "title": "Example protocol",
  "conditions": ["Type 2 diabetes"],
  "eligibilityText": "Inclusion Criteria:\\n- Aged 55 years or older",
  "rules": [
    {
      "criterionId": "criterion:1",
      "criterionText": "Aged 55 years or older",
      "factId": "age",
      "kind": "age_years",
      "operator": "gte",
      "threshold": 55
    }
  ]
}`,
      },
      {
        type: 'text',
        text: 'Supply the matching facts in the patient input under `structured.trialTrustFacts`, each with `id`, `kind` and `value`. `criterionText` must be the exact parsed text of the criterion.',
      },
      {
        type: 'table',
        head: ['Kind', 'Compares'],
        rows: [
          ['`age_years`', 'Whole years.'],
          ['`calendar_date`', 'ISO dates in `YYYY-MM-DD` form.'],
          [
            '`lab_quantity`',
            'Numeric values with the same explicit `unit` on the rule and the fact.',
          ],
        ],
      },
      {
        type: 'text',
        text: 'Operators are `lt`, `lte`, `eq`, `gte` and `gt`. Missing, duplicate, malformed or incompatible facts yield `unknown`. The model never substitutes a value.',
      },
      { type: 'heading', text: 'Reading findings' },
      {
        type: 'table',
        head: ['Field', 'Values'],
        rows: [
          ['`status`', '`met`, `not_met` or `unknown`.'],
          ['`method`', '`deterministic_rule` for a rule you supplied, `model_proposal` otherwise.'],
          ['`evidence`', 'Source IDs with verbatim quotes.'],
          ['`missingInformation`', 'What the record would need to settle the criterion.'],
          [
            '`reviewStatus` (per trial)',
            '`criteria_supported`, `potential_conflict` or `more_information_needed`.',
          ],
        ],
      },
      {
        type: 'text',
        text: 'Every report sets `requiresHumanReview` to `true`. The study team owns the final eligibility decision.',
      },
    ],
  },
  {
    slug: 'verify-a-report',
    group: 'Guides',
    title: 'Verify a report',
    lead: 'Every completed report is signed. Verify it before you act on its findings.',
    blocks: [
      {
        type: 'figure',
        image: 'record-to-report',
        alt: 'Animated workflow. Patient record passages, trial criteria, and source citations feed the screening report for study-team review.',
      },
      { type: 'heading', text: 'What verification checks' },
      {
        type: 'list',
        items: [
          'The report digest (SHA-256) matches the report contents.',
          'The Ed25519 signature is valid for that digest.',
          'The signing key ID matches the one you trust.',
          'The receipt’s payment fields match the report.',
        ],
      },
      {
        type: 'note',
        title: 'Pin the key',
        text: 'Pass a trusted key ID. Without one, a successful check only confirms integrity against the key in the receipt, not who signed it.',
      },
      {
        type: 'tabs',
        samples: {
          TypeScript: `import { verifyReportSignature } from '@samuellyworld/trialtrust-sdk';

const envelope = await trialtrust.getReport(runId);
const verified = await verifyReportSignature(envelope, {
  expectedKeyId: process.env.TRIALTRUST_SIGNING_KEY_ID,
});
if (!verified) throw new Error('TrialTrust report verification failed.');`,
          Go: `envelope, err := client.GetReport(ctx, runID)
if err != nil {
	log.Fatal(err)
}
if !trialtrust.VerifyReportSignature(envelope, trialtrust.VerifyReportOptions{
	ExpectedKeyID: os.Getenv("TRIALTRUST_SIGNING_KEY_ID"),
}) {
	log.Fatal("TrialTrust report verification failed")
}
report, err := envelope.DecodeReport()`,
          Rust: `let envelope = client.get_report(&run_id)?;
if !verify_report_signature(&envelope, Some(&key_id)) {
    return Err("TrialTrust report verification failed".into());
}
let report = envelope.decode_report()?;`,
        },
      },
      { type: 'heading', text: 'The receipt' },
      {
        type: 'table',
        head: ['Field', 'Description'],
        rows: [
          ['`algorithm`', 'Always `Ed25519`.'],
          ['`reportDigest`', 'SHA-256 of the signed report.'],
          ['`signature`, `publicKey`, `keyId`', 'The signature and the key that produced it.'],
          ['`anchoring`', '`not_anchored`, `queued`, `pending`, `failed` or `anchored`.'],
          ['`anchor`', 'Network, publisher and transaction, once anchored.'],
          ['`payment`', 'The payment for this run, or `null`.'],
        ],
      },
      { type: 'heading', text: 'Prompt provenance' },
      {
        type: 'text',
        text: 'Signed reports include the model ID and `promptDigests.intake` and `promptDigests.screening`, the SHA-256 hashes of the exact system prompts used. Compare them with the source revision that ran the screening. Reports issued before this field existed still verify with their original contents.',
      },
      { type: 'heading', text: 'Check the on-chain anchor' },
      {
        type: 'steps',
        items: [
          'Verify the report signature as above.',
          'Read the anchor transaction from the receipt, or from `GET /api/runs/:id/report/anchor`.',
          'Compare `reportDigest` with the 32 bytes in the linked Register Data transaction.',
        ],
      },
      {
        type: 'text',
        text: 'Patient records, report text and the signature stay off-chain. See [report anchoring](/docs/report-anchoring).',
      },
      {
        type: 'note',
        title: 'PDF exports',
        text: 'The workspace PDF is a readable export generated in the browser. It is not a digitally signed PDF. Verify the source report.',
      },
    ],
  },
  {
    slug: 'paid-screening',
    group: 'Guides',
    title: 'Paid screening',
    lead: 'Quote a screening, pay in test CCD and get a run. The buyer pays the quoted amount and a sponsor covers the network fee.',
    blocks: [
      {
        type: 'note',
        title: 'One client per wallet',
        text: 'Use one SDK client per wallet session, configured without an administrative token. An administrative token does not authorize payment.',
      },
      {
        type: 'figure',
        image: 'checkout',
        alt: 'Checkout sketch. A saved quote branches into an approved wallet transfer or x402 proof. Both require payment confirmation before a screening run.',
      },
      { type: 'heading', text: 'Sign in and quote' },
      {
        type: 'steps',
        items: [
          'Sign in with the buyer’s Testnet wallet. See [authentication](/docs/authentication). Use a wallet separate from the sponsor and recipient.',
          'Use a synthetic patient owned by that wallet, plus one to five registry trial IDs or a single provided protocol.',
          'Generate and store a job UUID, then request the quote. Reuse the same UUID and input on retries.',
        ],
      },
      {
        type: 'tabs',
        samples: {
          TypeScript: `const id = crypto.randomUUID();
const job = await client.quotePaidScreening(id, {
  patientId,
  trialIds: ['NCT12345678', 'ISRCTN12345678'],
});
const offer = job.quote?.accepts[0];
console.log(job.status, offer?.amount, offer?.payTo, offer?.extra.feePayer);`,
          Go: `job, err := client.QuotePaidScreening(ctx, id, trialtrust.PaidScreeningInput{
	PatientID: patientID,
	TrialIDs:  ids,
})`,
          Rust: `let job = client.quote_paid_screening(&id, PaidScreeningInput::Registry {
    patient_id,
    trial_ids: &ids,
})?;`,
        },
      },
      {
        type: 'text',
        text: 'To quote a provided protocol, use the `trial` field in TypeScript, `Trial` in Go, or `PaidScreeningInput::Provided` in Rust.',
      },
      {
        type: 'text',
        text: 'A job in the `quoted` state fixes the amount in microCCD, the recipient, the fee sponsor, the memo and a five-minute expiry. Show these terms to the user before any payment prompt.',
      },
      { type: 'heading', text: 'Pay with a sponsored transfer' },
      {
        type: 'steps',
        items: [
          'Call the prepare method to get the serialized sponsored transaction.',
          'Decode it with your wallet integration and check network, sender, recipient, amount, sponsor, memo and expiry against the quote.',
          'After the wallet submits it, store the transaction hash and call the confirm method.',
          'While confirmation is pending, retry with the same UUID and hash.',
        ],
      },
      { type: 'heading', text: 'Pay with an x402 proof' },
      {
        type: 'text',
        text: 'Build a payment proof from the quote’s `resource` and accepted offer with a Concordium x402 signer, then send the encoded `Payment-Signature` through the settle method. Resume an accepted payment by calling settle without a proof.',
      },
      {
        type: 'code',
        label: 'x402 v2 over HTTP',
        code: `POST /api/screening-payments/:id          402 with PAYMENT-REQUIRED
POST /api/screening-payments/:id/settle   202 while awaiting finality, then PAYMENT-RESPONSE
GET  /api/screening-payments/:id          job and run status`,
      },
      { type: 'heading', text: 'Follow the run' },
      {
        type: 'text',
        text: 'When the job returns a `runId`, read that run until it completes, then fetch and verify its report. The signed report includes the payment metadata. The on-chain memo contains only the job UUID.',
      },
      { type: 'heading', text: 'Retries and recovery' },
      {
        type: 'list',
        items: [
          'If an x402 request times out and the status is still `quoted`, resend the same signed proof with the same UUID.',
          'Refresh only an expired quote that never reached the wallet. A refresh returns a new job UUID.',
          'If you are unsure whether the wallet submitted a transfer, check its history before creating another payment.',
          'A failed or cancelled paid run can be retried with the same payment.',
        ],
      },
      { type: 'heading', text: 'Method names' },
      {
        type: 'table',
        head: ['Step', 'TypeScript', 'Go', 'Rust'],
        rows: [
          [
            'Check availability',
            '`getPaidScreeningAvailability`',
            '`GetPaidScreeningAvailability`',
            '`get_paid_screening_availability`',
          ],
          [
            'Create a synthetic patient',
            '`createSyntheticPatient`',
            '`CreateSyntheticPatient`',
            '`create_synthetic_patient`',
          ],
          [
            'Request a quote',
            '`quotePaidScreening`',
            '`QuotePaidScreening`',
            '`quote_paid_screening`',
          ],
          ['Read job status', '`getPaidScreening`', '`GetPaidScreening`', '`get_paid_screening`'],
          [
            'Refresh an expired quote',
            '`refreshPaidScreening`',
            '`RefreshPaidScreening`',
            '`refresh_paid_screening`',
          ],
          [
            'Prepare a sponsored transfer',
            '`preparePaidScreening`',
            '`PreparePaidScreening`',
            '`prepare_paid_screening`',
          ],
          [
            'Confirm a wallet transfer',
            '`confirmPaidScreening`',
            '`ConfirmPaidScreening`',
            '`confirm_paid_screening`',
          ],
          [
            'Submit or resume x402 settlement',
            '`settlePaidScreening`',
            '`SettlePaidScreening`',
            '`settle_paid_screening`',
          ],
        ],
      },
    ],
  },
];
