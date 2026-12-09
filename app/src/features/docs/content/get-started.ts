import type { DocsPage } from '../../../types/docs';

export const getStartedPages: DocsPage[] = [
  {
    slug: 'introduction',
    group: 'Get started',
    title: 'Introduction',
    lead: 'Find clinical trials, compare their criteria with a case record, and get a signed report that links every finding to the evidence behind it.',
    blocks: [
      {
        type: 'note',
        title: 'Testnet demo',
        text: 'The hosted service runs on Concordium Testnet. Paid screening accepts synthetic patient records only, and the study team owns the final eligibility decision.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Quickstart',
            text: 'Install an SDK, search a registry and verify a signed report.',
            href: '/docs/quickstart',
          },
          {
            title: 'API reference',
            text: 'Every HTTP endpoint for sign-in, trials, patients, runs and payments.',
            href: '/docs/api-reference',
          },
          {
            title: 'Paid screening',
            text: 'Quote a screening, pay in test CCD and follow the run.',
            href: '/docs/paid-screening',
          },
          {
            title: 'Run locally',
            text: 'Start the web app, backend and ranking service with Docker Compose.',
            href: '/docs/run-locally',
          },
        ],
      },
      { type: 'heading', text: 'How it works' },
      {
        type: 'figure',
        image: 'prescreening',
        alt: 'Sketch of the screening workflow. Trial records are found in public registries, compared with case evidence, then presented in a signed report.',
      },
      {
        type: 'steps',
        items: [
          '**Find a trial.** Search ClinicalTrials.gov or ISRCTN, or bring your own protocol.',
          '**Check the evidence.** A screening run compares a case record with the trial criteria, flags missing information and links each finding to its source passage.',
          '**Review the report.** The report is signed with Ed25519. Verify the signature, and optionally its on-chain anchor, before relying on it.',
        ],
      },
      { type: 'heading', text: 'What you can build' },
      {
        type: 'list',
        items: [
          'Search two public trial registries through one API.',
          'Start screening runs and follow their progress as a live event stream.',
          'Verify signed reports in your own backend, in TypeScript, Go or Rust.',
          'Let a user or an agent pay for a screening in test CCD with x402.',
        ],
      },
      { type: 'heading', text: 'Base URLs' },
      {
        type: 'table',
        head: ['Environment', 'Base URL', 'Sign-in'],
        rows: [
          ['Hosted Testnet demo', '`https://www.trialtrust.org/api`', 'Concordium Testnet wallet'],
          [
            'Local Docker Compose',
            '`http://localhost:4180/api`',
            'Wallet, or your own administrative token',
          ],
        ],
      },
      { type: 'heading', text: 'Source and license' },
      {
        type: 'text',
        text: 'TrialTrust is developed in the open on [GitHub](https://github.com/Davidglx/TrialTrust). The SDK packages use the MIT License.',
      },
    ],
  },
  {
    slug: 'quickstart',
    group: 'Get started',
    title: 'Quickstart',
    lead: 'Search a trial registry and verify a signed report from your own code.',
    blocks: [
      { type: 'heading', text: 'Install the SDK' },
      {
        type: 'tabs',
        samples: {
          TypeScript: 'npm install @samuellyworld/trialtrust-sdk@0.1.0',
          Go: 'go get github.com/Davidglx/TrialTrust/sdks/go@v0.1.0',
          Rust: 'cargo add trialtrust-sdk@0.1.0',
        },
      },
      {
        type: 'text',
        text: 'The TypeScript client runs on Node.js 22+ and browsers with Web Crypto Ed25519. The Go client needs Go 1.23 or later and uses only the standard library. The Rust client is blocking.',
      },
      { type: 'heading', text: 'Create a client' },
      {
        type: 'text',
        text: 'Point the client at your API, including the `/api` prefix. Use an administrative token only in trusted server-side code.',
      },
      {
        type: 'tabs',
        samples: {
          TypeScript: `import { TrialTrustClient } from '@samuellyworld/trialtrust-sdk';

const trialtrust = new TrialTrustClient({
  baseUrl: 'http://localhost:4180/api',
  token: process.env.TRIALTRUST_API_TOKEN,
});`,
          Go: `import trialtrust "github.com/Davidglx/TrialTrust/sdks/go"

client, err := trialtrust.NewClient(trialtrust.Options{
	BaseURL: "http://localhost:4180/api",
	Token:   os.Getenv("TRIALTRUST_API_TOKEN"),
})
if err != nil {
	log.Fatal(err)
}`,
          Rust: `use trialtrust_sdk::Client;

let token = std::env::var("TRIALTRUST_API_TOKEN").ok();
let client = Client::new("http://localhost:4180/api", token.as_deref())?;`,
        },
      },
      { type: 'heading', text: 'Search for trials' },
      {
        type: 'tabs',
        samples: {
          TypeScript: `const page = await trialtrust.searchTrials({
  registry: 'isrctn',
  condition: 'type 2 diabetes',
});
console.log(page.trials.map(({ id, title }) => ({ id, title })));`,
          Go: `page, err := client.SearchTrials(ctx, trialtrust.TrialSearch{
	Registry:  trialtrust.ISRCTN,
	Condition: "type 2 diabetes",
})
if err != nil {
	log.Fatal(err)
}
for _, study := range page.Trials {
	fmt.Println(study.ID, study.Title)
}`,
          Rust: `use trialtrust_sdk::{TrialRegistry, TrialSearch};

let page = client.search_trials(&TrialSearch {
    registry: Some(TrialRegistry::Isrctn),
    condition: "type 2 diabetes",
    ..Default::default()
})?;
for trial in page.trials {
    println!("{} {}", trial.id, trial.title);
}`,
        },
      },
      { type: 'heading', text: 'Verify a signed report' },
      {
        type: 'text',
        text: 'Pin the signing key ID you trust. Without it, a passing check only proves the report matches the key inside its own receipt.',
      },
      {
        type: 'tabs',
        samples: {
          TypeScript: `import { verifyReportSignature } from '@samuellyworld/trialtrust-sdk';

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
}`,
          Go: `envelope, err := client.GetReport(ctx, run.ID)
if err != nil {
	log.Fatal(err)
}
keyID := os.Getenv("TRIALTRUST_SIGNING_KEY_ID")
if keyID == "" || !trialtrust.VerifyReportSignature(envelope, trialtrust.VerifyReportOptions{
	ExpectedKeyID: keyID,
}) {
	log.Fatal("TrialTrust report verification failed")
}
report, err := envelope.DecodeReport()
if err != nil {
	log.Fatal(err)
}
fmt.Printf("%d studies in the signed report\\n", len(report.Results))`,
          Rust: `use trialtrust_sdk::verify_report_signature;

let envelope = client.get_report(&run.id)?;
let key_id = std::env::var("TRIALTRUST_SIGNING_KEY_ID")?;
if !verify_report_signature(&envelope, Some(&key_id)) {
    return Err("TrialTrust report verification failed".into());
}
let report = envelope.decode_report()?;
println!("{} studies in the signed report", report.results.len());`,
        },
      },
      { type: 'heading', text: 'Next steps' },
      {
        type: 'cards',
        items: [
          {
            title: 'Run a screening',
            text: 'Start a run, stream its progress and add explicit rules.',
            href: '/docs/run-a-screening',
          },
          {
            title: 'Authentication',
            text: 'Wallet sessions for users, tokens for trusted servers.',
            href: '/docs/authentication',
          },
        ],
      },
    ],
  },
  {
    slug: 'run-locally',
    group: 'Get started',
    title: 'Run locally',
    lead: 'Docker Compose starts the web app, the NestJS backend and the ML ranking service together.',
    blocks: [
      { type: 'heading', text: 'Start the stack' },
      {
        type: 'figure',
        image: 'local-stack',
        alt: 'Local stack sketch. The browser reaches the web app on port 4180 and calls the backend through it. The backend uses the ML service to rank trial candidates.',
      },
      {
        type: 'steps',
        items: [
          'Copy `agents/.env.example` to `agents/.env` and set `ANTHROPIC_API_KEY` so screenings can run.',
          'From the repository root, build and start the containers with the command below.',
          'Open the workspace at `http://localhost:4180/workspace`. The API is at `http://localhost:4180/api`.',
        ],
      },
      { type: 'code', code: 'docker compose up --build -d' },
      {
        type: 'text',
        text: 'Cases and reports are stored in the `agents-data` volume, which survives `docker compose down`. Set `APP_PORT` to change the port.',
      },
      { type: 'heading', text: 'Live frontend reloads' },
      {
        type: 'code',
        code: `docker compose down
docker compose -f docker-compose.yaml -f docker-compose.dev.yaml up --build`,
      },
      {
        type: 'text',
        text: 'Vite then serves the app at `http://localhost:5173` against the same backend and data volume.',
      },
      { type: 'heading', text: 'Without Docker' },
      {
        type: 'code',
        code: `# backend, listens on 127.0.0.1:3100
cd agents && npm ci && npm run dev

# frontend, proxies /api to the backend
cd app && npm ci && npm run dev`,
      },
      {
        type: 'text',
        text: 'Set `AGENT_API_TARGET` if the backend is not at `http://127.0.0.1:3100`.',
      },
      { type: 'heading', text: 'Wallet for sign-in' },
      {
        type: 'text',
        text: 'Install [Concordium Wallet for Chrome](https://www.concordium.com/wallet), create a **Testnet** account, open `/workspace` and choose **Connect wallet**. Signing in submits no transaction and costs nothing. TrialTrust never asks for a seed phrase or private key.',
      },
      {
        type: 'note',
        title: 'Scripts and CI',
        text: 'Set `API_ACCESS_TOKEN` in `agents/.env` for persistent administrative access. If it is blank, the container generates a private token at startup and browser users still sign in with their wallets.',
      },
    ],
  },
];
