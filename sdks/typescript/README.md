# TrialTrust TypeScript SDK

Use `@samuellyworld/trialtrust-sdk` to search ClinicalTrials.gov and ISRCTN, look up trials, read screening run status, and verify signed reports. The client uses the existing TrialTrust HTTP API and runs on Node.js 22+ and browsers with Web Crypto Ed25519 support.

[TrialTrust overview](../../README.md) · [All SDKs](../README.md)

![SDK sketch. The client calls the shared TrialTrust HTTP API for studies, runs, and signed reports.](../../docs/assets/sdk-sketch.svg)

## Install from the repository

From this directory, build and pack the SDK. Then install the tarball in your application.

```sh
npm ci
npm test
npm pack
```

```sh
npm install /path/to/samuellyworld-trialtrust-sdk-0.1.0.tgz
```

## Search and verify a report

In Node.js, point `baseUrl` at your server's API, including the `/api` prefix. If your local Compose instance is on port 4180, use the example URL below. Use your own instance's administrative API token in trusted server-side code.

```ts
import { TrialTrustClient, verifyReportSignature } from '@samuellyworld/trialtrust-sdk';

const trialtrust = new TrialTrustClient({
  baseUrl: 'http://localhost:4180/api',
  token: process.env.TRIALTRUST_API_TOKEN,
});

const page = await trialtrust.searchTrials({
  registry: 'isrctn',
  condition: 'type 2 diabetes',
});
console.log(page.trials.map(({ id, title }) => ({ id, title })));

const runs = await trialtrust.listRuns();
const completed = runs.find(({ stage }) => stage === 'completed');
if (completed) {
  const envelope = await trialtrust.getReport(completed.id);
  const expectedKeyId = process.env.TRIALTRUST_SIGNING_KEY_ID;
  if (!expectedKeyId) throw new Error('Configure a trusted TrialTrust signing key ID.');
  if (!(await verifyReportSignature(envelope, { expectedKeyId }))) {
    throw new Error('TrialTrust report verification failed.');
  }
  console.log(envelope.report.results.length, 'studies in the signed report');
}
```

A browser application served from the TrialTrust origin can use `new TrialTrustClient({ baseUrl: '/api' })` with an existing wallet session. Keep administrative tokens on the server. Requests take an optional `AbortSignal`, use a 30-second timeout, and throw `TrialTrustApiError` for HTTP errors.

Use `getTrial(id)` for an individual registry record and `getRun(id)` to poll an existing run. For search pagination, pass the returned `nextPageToken` as `pageToken` with the original search parameters. ISRCTN search returns a single page.

`verifyReportSignature` checks the report digest, Ed25519 signature, key ID, and the receipt's payment fields against the report. Supply a trusted `expectedKeyId` to verify who signed it. Without a pinned key, a successful check only confirms integrity against the key in the receipt. Read the returned receipt for its recorded anchor status and transaction.

## Paid screening

See the [paid screening guide](https://github.com/Davidglx/TrialTrust/blob/main/sdks/paid-screening.md) to sign in with a Testnet wallet, quote and pay for selected studies, and get the run ID.

## License

[MIT License](LICENSE).
