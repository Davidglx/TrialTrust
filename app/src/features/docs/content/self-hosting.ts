import type { DocsPage } from '../../../types/docs';

export const selfHostingPages: DocsPage[] = [
  {
    slug: 'configuration',
    group: 'Self-hosting',
    title: 'Configuration',
    lead: 'Backend settings live in agents/.env. Start from agents/.env.example.',
    blocks: [
      { type: 'heading', text: 'Core' },
      {
        type: 'table',
        head: ['Variable', 'Purpose'],
        rows: [
          ['`ANTHROPIC_API_KEY`', 'Screening model key. Server-side only.'],
          ['`CORS_ORIGIN`', 'The browser origin, for example `http://localhost:4180`.'],
          [
            '`WALLET_ALLOWED_ORIGINS`',
            'Extra comma-separated origins allowed to sign in. Empty for none.',
          ],
          ['`WALLET_AUTH_ENABLED`', 'Require wallet sign-in for browser access. Default `true`.'],
          [
            '`API_ACCESS_TOKEN`',
            'Optional administrative bearer token. At least 32 characters outside localhost.',
          ],
          ['`DATA_DIRECTORY`', 'Where local data is stored. Default `./data`.'],
          [
            '`MAX_CONCURRENT_RUNS`, `MAX_QUEUED_RUNS`',
            'Screening queue limits. Defaults 1 and 10.',
          ],
        ],
      },
      { type: 'heading', text: 'Paid screening' },
      {
        type: 'table',
        head: ['Variable', 'Purpose'],
        rows: [
          ['`PAID_SCREENING_RECIPIENT`', 'Testnet account that receives payment.'],
          [
            '`PAID_SCREENING_SPONSOR`, `PAID_SCREENING_SPONSOR_KEY`',
            'Funded single-key account that pays network fees. Keep it separate from the recipient.',
          ],
          [
            '`PAID_SCREENING_MICRO_CCD`',
            'Price in microCCD. Default 10,000 (0.01 CCD), maximum 1,000,000.',
          ],
        ],
      },
      { type: 'heading', text: 'Verification and anchoring' },
      {
        type: 'table',
        head: ['Variable', 'Purpose'],
        rows: [
          [
            '`SPECIALIST_CIS8004_BADGE`, `SPECIALIST_CIS8004_OWNER`, `SPECIALIST_CIS8004_CARD`',
            'Official Agent Registry badge check. Set all three.',
          ],
          [
            '`SPECIALIST_REGISTRY_CONTRACT`, `SPECIALIST_REGISTRY_OWNER`',
            'TrialTrust registry contract check. Set both.',
          ],
          ['`REPORT_ANCHOR_ACCOUNT`, `REPORT_ANCHOR_KEY`', 'Publisher for report hashes.'],
        ],
      },
      { type: 'heading', text: 'Ranking' },
      {
        type: 'table',
        head: ['Variable', 'Purpose'],
        rows: [
          ['`ML_SERVICE_URL`', 'Ranking service URL. Blank keeps registry order.'],
          ['`ML_RETRIEVAL_MODE`', '`auto`, `bm25`, `semantic`, `hybrid` or `learned`.'],
          ['`ML_SERVICE_TOKEN`', 'Optional shared token. It must match the ML service.'],
        ],
      },
      {
        type: 'note',
        title: 'Single process',
        text: 'Sessions and challenges are held in memory. Run one backend process, or add a shared session store before scaling out.',
      },
    ],
  },
  {
    slug: 'deployment',
    group: 'Self-hosting',
    title: 'Deployment',
    lead: 'The hosted demo runs as one container on Heroku, serving the frontend and API from the same origin.',
    blocks: [
      { type: 'heading', text: 'Heroku' },
      {
        type: 'steps',
        items: [
          'Create a Cedar app on the `container` stack with one web dyno.',
          'Attach Heroku Postgres to persist records, payment jobs and report anchors. It supplies `DATABASE_URL`.',
          'Set the Config Vars below.',
          'Push the deployment commit to `main` on the Heroku Git remote. Heroku builds the root `Dockerfile` through `heroku.yml`.',
        ],
      },
      {
        type: 'table',
        head: ['Config var', 'Value'],
        rows: [
          ['`CORS_ORIGIN`', 'Your public origin, for example `https://www.trialtrust.org`.'],
          ['`WALLET_ALLOWED_ORIGINS`', 'Additional exact HTTPS origins that may sign in, if any.'],
          ['`API_ACCESS_TOKEN`', 'A random administrative token of at least 32 characters.'],
          [
            '`REPORT_SIGNING_KEY_BASE64`',
            'Base64 of an Ed25519 private key in PEM format. Keep the same key across releases.',
          ],
          ['`ANTHROPIC_API_KEY`', 'The screening model key.'],
        ],
      },
      {
        type: 'text',
        text: 'Add the paid screening and anchoring variables from [configuration](/docs/configuration) to enable those features. Local development uses SQLite when `DATABASE_URL` is absent.',
      },
      {
        type: 'note',
        title: 'One web dyno',
        text: 'The Heroku filesystem is temporary and the screening queue is in process. Keep the signing key in Config Vars and run a single web dyno.',
      },
      { type: 'heading', text: 'Automatic deployments' },
      {
        type: 'text',
        text: 'A GitHub Actions workflow runs the frontend, backend and ML checks when deployment files change on `main`. If they pass, it pushes the tested tree to Heroku and checks that the hosted API is healthy. Set the `HEROKU_DEPLOY_TOKEN` Actions secret to a dedicated Heroku credential.',
      },
      { type: 'heading', text: 'Verify a deployment' },
      { type: 'code', code: 'curl https://www.trialtrust.org/api/health' },
      {
        type: 'text',
        text: 'Then test wallet sign-in and a paid screening with a synthetic record.',
      },
    ],
  },
  {
    slug: 'ml-ranking',
    group: 'Self-hosting',
    title: 'ML ranking',
    lead: 'An optional Python service reorders registry results by relevance. It never decides eligibility.',
    blocks: [
      {
        type: 'figure',
        image: 'ranking',
        alt: 'Ranking sketch. Public registry candidates are reordered by keyword or learned ranking and returned as ordered studies.',
      },
      { type: 'heading', text: 'Modes' },
      {
        type: 'table',
        head: ['Mode', 'What runs'],
        rows: [
          ['`bm25`', 'Keyword baseline. Works on a fresh checkout.'],
          ['`semantic`', 'MedCPT biomedical encoders.'],
          ['`hybrid`', 'Reciprocal-rank fusion of the two.'],
          ['`learned`', 'A small trained linear reranker.'],
          ['`auto`', 'Learned when it is ready, BM25 otherwise.'],
        ],
      },
      {
        type: 'text',
        text: 'A request for a mode that is not loaded returns `503`. There is no silent fallback. The response reports the mode that ran.',
      },
      { type: 'heading', text: 'Enable learned ranking' },
      {
        type: 'code',
        code: `cd ml-service
uv sync --locked --extra dense
uv run --locked --extra dense python -m trialtrust_ml.download_models
docker compose restart ml`,
      },
      { type: 'heading', text: 'Rank candidates' },
      {
        type: 'code',
        code: `curl http://127.0.0.1:3200/v1/rank \\
  -H 'content-type: application/json' \\
  --data '{"query":"asthma","mode":"auto","top_k":2,"documents":[{"id":"demo-asthma","title":"Asthma treatment study","text":"Adults receiving inhaled corticosteroids"},{"id":"demo-diabetes","title":"Diabetes treatment study","text":"Adults with elevated HbA1c"}]}'`,
      },
      {
        type: 'text',
        text: 'The response includes `ranking`, `corpus_digest`, `model_revisions`, `scope: "supplied_candidates"` and `requires_human_review: true`. Scores are ordering values, not probabilities of eligibility.',
      },
      { type: 'heading', text: 'Limits' },
      {
        type: 'list',
        items: [
          '1 MB per request, 100 unique documents and 300,000 document characters in total.',
          'Queries of up to 2,000 characters.',
          'The backend sends at most 20 registry results per search. No patient source records are sent.',
        ],
      },
      { type: 'heading', text: 'Benchmark' },
      {
        type: 'text',
        text: 'Held-out results on the public SIGIR collection, 18 cases:',
      },
      {
        type: 'table',
        head: ['Method', 'nDCG@10', 'Recall@20, grade ≥1', 'Recall@20, grade 2'],
        rows: [
          ['BM25', '0.1684', '0.3520', '0.2576'],
          ['MedCPT', '0.1773', '0.4254', '0.2534'],
          ['Reciprocal-rank fusion', '0.1781', '0.3856', '0.1888'],
          ['Trained reranker', '0.2886', '0.4465', '0.3280'],
        ],
      },
      {
        type: 'text',
        text: 'The sample is small. These are prototype results for review ordering, not clinical performance. Method, limitations and reproduction steps are in the [ML service guide](https://github.com/Davidglx/TrialTrust/blob/main/ml-service/README.md).',
      },
    ],
  },
];
