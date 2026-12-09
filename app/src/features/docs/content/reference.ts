import type { DocsPage } from '../../../types/docs';

export const referencePages: DocsPage[] = [
  {
    slug: 'sdks',
    group: 'Reference',
    title: 'SDKs',
    lead: 'TypeScript, Go and Rust clients share one HTTP API. All three use the MIT License.',
    blocks: [
      {
        type: 'table',
        head: ['Language', 'Package', 'Runtime'],
        rows: [
          [
            '[TypeScript](https://www.npmjs.com/package/@samuellyworld/trialtrust-sdk/v/0.1.0)',
            '`@samuellyworld/trialtrust-sdk`',
            'Node.js 22+, browsers with Web Crypto Ed25519',
          ],
          [
            '[Go](https://pkg.go.dev/github.com/Davidglx/TrialTrust/sdks/go@v0.1.0)',
            '`github.com/Davidglx/TrialTrust/sdks/go`',
            'Go 1.23+, standard library only',
          ],
          [
            '[Rust](https://crates.io/crates/trialtrust-sdk/0.1.0)',
            '`trialtrust-sdk`',
            'Blocking client',
          ],
        ],
      },
      {
        type: 'figure',
        image: 'sdk',
        alt: 'SDK sketch. TypeScript, Go, and Rust share one TrialTrust API for studies, runs, and signed reports.',
      },
      { type: 'heading', text: 'Install' },
      {
        type: 'tabs',
        samples: {
          TypeScript: 'npm install @samuellyworld/trialtrust-sdk@0.1.0',
          Go: 'go get github.com/Davidglx/TrialTrust/sdks/go@v0.1.0',
          Rust: 'cargo add trialtrust-sdk@0.1.0',
        },
      },
      { type: 'heading', text: 'Core methods' },
      {
        type: 'table',
        head: ['Task', 'TypeScript', 'Go', 'Rust'],
        rows: [
          ['Search trials', '`searchTrials`', '`SearchTrials`', '`search_trials`'],
          ['Get one trial', '`getTrial`', '`GetTrial`', '`get_trial`'],
          ['List runs', '`listRuns`', '`ListRuns`', '`list_runs`'],
          ['Get a run', '`getRun`', '`GetRun`', '`get_run`'],
          ['Get a signed report', '`getReport`', '`GetReport`', '`get_report`'],
          [
            'Verify a report',
            '`verifyReportSignature`',
            '`VerifyReportSignature`',
            '`verify_report_signature`',
          ],
          [
            'Request a sign-in challenge',
            '`createWalletChallenge`',
            '`CreateWalletChallenge`',
            '`create_wallet_challenge`',
          ],
          [
            'Verify a wallet signature',
            '`verifyWalletChallenge`',
            '`VerifyWalletChallenge`',
            '`verify_wallet_challenge`',
          ],
        ],
      },
      {
        type: 'text',
        text: 'Payment methods are listed under [paid screening](/docs/paid-screening#method-names).',
      },
      { type: 'heading', text: 'Timeouts and errors' },
      {
        type: 'table',
        head: ['', 'Timeout', 'Cancellation', 'HTTP errors'],
        rows: [
          ['TypeScript', '30 seconds', 'Optional `AbortSignal`', '`TrialTrustApiError`'],
          ['Go', '30 seconds', '`context.Context`', '`*trialtrust.APIError` with `errors.As`'],
          ['Rust', '30 seconds', 'Run on a blocking worker', '`Error::Api`'],
        ],
      },
      { type: 'heading', text: 'Pagination' },
      {
        type: 'text',
        text: 'Pass the returned `nextPageToken` as `pageToken` with the original search parameters. ISRCTN search returns a single page.',
      },
      { type: 'heading', text: 'Browser use' },
      {
        type: 'text',
        text: 'An app served from the TrialTrust origin can use `new TrialTrustClient({ baseUrl: "/api" })` with an existing wallet session. Keep administrative tokens on the server.',
      },
      { type: 'heading', text: 'Report envelopes' },
      {
        type: 'text',
        text: 'In Go and Rust, the report call keeps the signed JSON intact, including fields the typed model does not know. Verify the envelope first, then decode it to read typed fields.',
      },
      { type: 'heading', text: 'Language guides' },
      {
        type: 'list',
        items: [
          '[TypeScript SDK guide](https://github.com/Davidglx/TrialTrust/blob/main/sdks/typescript/README.md)',
          '[Go SDK guide](https://github.com/Davidglx/TrialTrust/blob/main/sdks/go/README.md)',
          '[Rust SDK guide](https://github.com/Davidglx/TrialTrust/blob/main/sdks/rust/README.md)',
        ],
      },
    ],
  },
  {
    slug: 'api-reference',
    group: 'Reference',
    title: 'API reference',
    lead: 'All paths are relative to the base URL, for example https://www.trialtrust.org/api.',
    blocks: [
      {
        type: 'text',
        text: 'Endpoints marked **session** need a wallet session or, on your own instance, an administrative bearer token. See [authentication](/docs/authentication).',
      },
      { type: 'heading', text: 'Auth' },
      {
        type: 'endpoints',
        rows: [
          {
            method: 'GET',
            path: '/auth/session',
            text: 'Current account, network, expiry and expected genesis hash.',
            access: 'public',
          },
          {
            method: 'POST',
            path: '/auth/challenge',
            text: 'Create a single-use sign-in challenge from `{ account, genesisHash }`.',
            access: 'public',
          },
          {
            method: 'POST',
            path: '/auth/verify',
            text: 'Verify `{ id, signature }` and start a session.',
            access: 'public',
          },
          {
            method: 'POST',
            path: '/auth/logout',
            text: 'Revoke the session.',
            access: 'public',
          },
        ],
      },
      { type: 'heading', text: 'Trials' },
      {
        type: 'endpoints',
        rows: [
          {
            method: 'GET',
            path: '/trials',
            text: 'Search by `condition`, with optional `registry`, `location`, `pageSize` and `pageToken`.',
            access: 'session',
          },
          {
            method: 'GET',
            path: '/trials/:id',
            text: 'Look up one record by `NCT` or `ISRCTN` identifier.',
            access: 'session',
          },
        ],
      },
      { type: 'heading', text: 'Patients' },
      {
        type: 'endpoints',
        rows: [
          {
            method: 'POST',
            path: '/patients',
            text: 'Save a record from `text` or `structured` data. `provenance` defaults to `synthetic`.',
            access: 'session',
          },
          {
            method: 'GET',
            path: '/patients/:id',
            text: 'Read a patient record you own.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/patients/upload',
            text: 'Upload one multipart `file` of at most 5 MB.',
            access: 'session',
          },
        ],
      },
      { type: 'heading', text: 'Runs' },
      {
        type: 'endpoints',
        rows: [
          {
            method: 'POST',
            path: '/runs',
            text: 'Start a screening run from `patientId`, `maxTrials` and trials.',
            access: 'session',
          },
          { method: 'GET', path: '/runs', text: 'List your runs.', access: 'session' },
          {
            method: 'GET',
            path: '/runs/:id',
            text: 'Read a run with its stage, events and report.',
            access: 'session',
          },
          {
            method: 'SSE',
            path: '/runs/:id/events',
            text: 'Live progress stream. It stops on expiry or logout.',
            access: 'session',
          },
          {
            method: 'GET',
            path: '/runs/:id/report',
            text: 'The signed report envelope: `report` and `receipt`.',
            access: 'session',
          },
          {
            method: 'GET',
            path: '/runs/:id/report/anchor',
            text: 'On-chain anchor status and transaction.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/runs/:id/report/anchor',
            text: 'Queue or retry anchoring for a saved report.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/runs/:id/cancel',
            text: 'Cancel an active run.',
            access: 'session',
          },
        ],
      },
      { type: 'heading', text: 'Screening payments' },
      {
        type: 'endpoints',
        rows: [
          {
            method: 'GET',
            path: '/screening-payments/browser',
            text: 'Whether paid screening is available for this wallet.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/screening-payments/:id',
            text: 'Request a quote. Returns `402` with `PAYMENT-REQUIRED`.',
            access: 'session',
          },
          {
            method: 'GET',
            path: '/screening-payments/:id',
            text: 'Read job and run status.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/screening-payments/:id/refresh',
            text: 'Refresh an expired quote.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/screening-payments/:id/browser',
            text: 'Prepare a sponsored wallet transfer.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/screening-payments/:id/browser/confirm',
            text: 'Confirm a submitted transfer from `{ transaction }`.',
            access: 'session',
          },
          {
            method: 'POST',
            path: '/screening-payments/:id/settle',
            text: 'Submit `PAYMENT-SIGNATURE`, or resume settlement without one.',
            access: 'session',
          },
        ],
      },
      { type: 'heading', text: 'Agents and health' },
      {
        type: 'endpoints',
        rows: [
          {
            method: 'GET',
            path: '/agents',
            text: 'Agent identities and their cards.',
            access: 'session',
          },
          {
            method: 'GET',
            path: '/agents/specialist-registration',
            text: 'Public signing key, card hash and registry parameter for the specialist.',
            access: 'session',
          },
          { method: 'GET', path: '/health', text: 'Service health.', access: 'public' },
        ],
      },
      { type: 'heading', text: 'Status codes' },
      {
        type: 'table',
        head: ['Status', 'Meaning'],
        rows: [
          ['`202`', 'Payment accepted and awaiting finality.'],
          ['`402`', 'Payment required. Read the `PAYMENT-REQUIRED` header.'],
          ['`404`', 'Unknown record, or one owned by another wallet.'],
        ],
      },
      { type: 'heading', text: 'Example' },
      {
        type: 'code',
        code: `curl "https://www.trialtrust.org/api/health"

curl "http://localhost:4180/api/trials?condition=asthma&pageSize=5" \\
  -H "Authorization: Bearer $TRIALTRUST_API_TOKEN"`,
      },
    ],
  },
];
