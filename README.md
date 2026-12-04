# TrialTrust

A clinical trial prescreening workspace with accountable agents.

[Open the live Testnet workspace](https://www.trialtrust.org/workspace) · [TrialTrust SDKs](sdks/README.md)

## Structure

- `app/` contains the React, TypeScript, Vite, and styled-components website.
- `agents/` contains the NestJS coordinator and screening backend, real trial retrieval, patient imports, signed reports, and tests. See [backend setup and API](agents/README.md).
- `ml-service/` contains local BM25 and MedCPT retrieval, a trained relevance reranker, a FastAPI service, and a reproducible public-data benchmark. See [ML setup and evaluation](ml-service/README.md).
- `smart-contracts/` is reserved for the Rust receipt contract.
- `sdks/` contains the [TypeScript, Go, and Rust SDKs](sdks/README.md) for registry search, runs, and signed reports.

The interface uses self-hosted Geist and Inter Tight fonts, direction-aware page transitions and section entrances, and a pointer-responsive wire sculpture drawn in TypeScript. Text stays visible throughout navigation. Reduced-motion preferences disable section movement.

The landing page includes an interactive, browser-only example of an agent run. Case data, provider checks, payment, and receipt events are illustrative. The application at `/workspace` connects to the live agent backend; the website retains its illustrative preview.

## Docker

Run the frontend, NestJS backend, and ML ranking service together, then open [the workspace](http://localhost:4180/workspace).

```sh
docker compose up --build -d
```

Set `APP_PORT` to change the app port. Trial search uses the learned ranker when the local MedCPT models are installed and keyword ranking (BM25) on a fresh checkout. See [ML setup](ml-service/README.md) for the model download and configuration. Compose starts the backend on the private Docker network and routes `/api` through the app. It stores cases and reports in the `agents-data` volume, which survives `docker compose down`. Cases created with a host-run backend stay in its local `agents/data` directory.

Compose optionally loads `agents/.env` for backend settings. Copy `agents/.env.example` to get started and set `ANTHROPIC_API_KEY` to run screenings. Set `API_ACCESS_TOKEN` there if a script needs persistent administrative access. When it is blank, the container generates a private token at startup and browser users still sign in with their wallets. To override the browser origins in Compose, set `CORS_ORIGIN` and `WALLET_ALLOWED_ORIGINS` in the project-root `.env` or the shell. The default origins follow the app port.

To enable Testnet payments and specialist verification, configure the corresponding settings in `agents/.env`. If the checked-in Agent Card matches the published bytes, set `SPECIALIST_CIS8004_CARD=/app/agent-card.json` to use the read-only copy mounted by Compose.

Run Vite with live frontend updates at http://localhost:5173. The override uses the same backend and data volume. Stop the current stack before switching.

```sh
docker compose down
docker compose -f docker-compose.yaml -f docker-compose.dev.yaml up --build
```

Stop the containers with `docker compose down`.

## Heroku Testnet demo

Use a Cedar app with the container stack and one web dyno. The Heroku image serves the frontend and API on the same origin and runs the BM25 ranker on loopback. Attach Heroku Postgres Essential-0 to persist screening records, payment jobs, and report anchors. Local development still uses SQLite when `DATABASE_URL` is absent.

In the Heroku app's Config Vars, set the following.

| Config var | Value |
| --- | --- |
| `CORS_ORIGIN` | `https://www.trialtrust.org`. Wallet sign-in and new checkout URLs use this public origin. |
| `WALLET_ALLOWED_ORIGINS` | Comma-separated additional exact HTTPS origins that may sign in, if any |
| `API_ACCESS_TOKEN` | A random administrative token of at least 32 characters |
| `REPORT_SIGNING_KEY_BASE64` | Base64 of an Ed25519 private key in PEM format. Keep the same key across releases |
| `ANTHROPIC_API_KEY` | The screening model API key |
| `PAID_SCREENING_RECIPIENT`, `PAID_SCREENING_SPONSOR`, `PAID_SCREENING_SPONSOR_KEY` | Separate Concordium Testnet recipient and funded sponsor, as described in the backend setup |
| `REPORT_ANCHOR_ACCOUNT`, `REPORT_ANCHOR_KEY` | A funded Testnet report anchor publisher and its signing key |

The Postgres add-on supplies `DATABASE_URL`. The container verifies the database certificate against the AWS RDS CA bundle. The Heroku filesystem is temporary, so keep the report-signing key in Config Vars and run a single web dyno for the screening queue.

For deployments from Git, set the Heroku stack to `container` and push the deployment commit to `main` on the Heroku Git remote. Heroku builds the root `Dockerfile` through `heroku.yml`. For registry deployments, build a `linux/amd64` image and release it as `web`.

### Automatic deployments

The [Heroku Testnet workflow](.github/workflows/heroku-testnet.yml) runs the frontend, backend and ML checks when deployment files change on `main`. If the checks pass, GitHub Actions pushes the tested source tree to the Heroku Git deployment branch. Heroku builds `Dockerfile` for `trialtrust-testnet`, and the workflow checks that the release is running and the hosted API is healthy. You can also dispatch the workflow from `main` to redeploy it.

Set the repository Actions secret `HEROKU_DEPLOY_TOKEN` to a dedicated Heroku credential authorized to build and release that app. Keep runtime settings in Heroku Config Vars.

The live frontend and API share `https://www.trialtrust.org`. WhoGoHost forwards `trialtrust.org` to `www.trialtrust.org` and points the `www` CNAME at Heroku's assigned DNS target. Heroku manages the `www` certificate. Use the [public health endpoint](https://www.trialtrust.org/api/health) to verify the deployment before testing wallet sign-in and a paid screening with a synthetic record.

## Local development

```sh
cd app
npm ci
npm run dev
```

Use `npm run build` for TypeScript validation and the production build.

## Source conventions

Application source and tooling use TypeScript and TSX. Styling uses styled-components in colocated `Component/Component.styles.ts` modules. There are no standalone stylesheets or font stylesheet imports. HTML, JSON, YAML, and container configuration supply the remaining infrastructure. The browser build compiles TypeScript into JavaScript. Dependencies and generated build output are ignored by Git.

Keep comments lowercase and use branch names such as `feat/landing-page`.


## Frontend organization

- `app/src/App/` contains the app shell, shared document styles, and font declarations.
- `app/src/components/` contains component folders with their TSX and styled-components modules together.
- `app/src/features/workflow/` contains the illustrative screening components. Workflow steps, activity stages, and sample cases live in `WorkflowHelpers`; synthetic patient cases live in `PatientHelpers`.
- `app/src/hooks/` contains shared hooks grouped into `workspace-hooks`, `wallet-hooks`, `workflow-hooks`, and `dialog-hooks`. Components import the named hooks directly from these domain modules.
- `app/src/types/` contains shared domain types in purpose-named files, including workflow, agent activity, evidence, geometry, and screening reports. Component-only types stay local.
- `app/src/helpers/` groups reusable code into eight domain files: `agent-helpers`, `report-helpers`, `evidence-helpers`, `wallet-helpers`, `workflow-helpers`, `patient-helpers`, `navigation-helpers`, and `preload-helpers`. Each file exposes an abstract helper class with public static APIs and private static internals. Callers reuse these classes directly; factories keep per-client state in their own closures. Backend helpers follow the same convention in `agents/helpers/`.
- `app/src/features/preloader/PagePreloader/` contains the preloader and its internal flask components in one TSX file with colocated styles. All liquid calculations and Three.js setup live in `app/src/helpers/preload-helpers.ts`; all preloader interfaces live in `app/src/types/preloader.ts`. The scene helper loads dynamically when the preloader mounts. Report PDF rendering and the wallet provider are also dynamically imported from their domain helpers.

Keep source comments lowercase. Import shared types with `import type` from their named module.

## Backend development

```sh
cd agents
npm ci
npm run dev
```

For a persistent local preview, run `npm run local:start --prefix agents` from the repository root alongside `npm run dev --prefix app`. The local command builds the backend, starts it independently of the terminal or chat session, and waits for its health endpoint before reporting success. Running it again reuses an already healthy backend. Logs are stored in the ignored `agents/data/backend.log`; use `npm run dev` instead while actively editing backend code. Background startup is local-only and does not install a login service, so rerun it after restarting your computer.

The backend listens on loopback port 3100. Configure the server-only `.env` using `agents/.env.example`. `npm test` runs the isolated backend suite with coverage gates. `agents/main.ts` is the backend entry point. Shared Nest setup lives in `agents/config/application.ts`, and standalone commands live in `agents/scripts`. See [agents/README.md](agents/README.md) for endpoints, configuration, and implementation boundaries.

## Screening application

Open [the Docker workspace](http://localhost:4180/workspace) after starting Compose. For the host-based development commands, open [the Vite workspace](http://127.0.0.1:5173/workspace). Host-based Vite proxies `/api` to `http://127.0.0.1:3100` by default. Set `AGENT_API_TARGET` to override that proxy target.

The workspace accepts summaries, text PDFs, and JSON, searches real trial records, screens selected studies or provided protocols, displays resumable agent progress, and opens source citations in reports with local integrity verification. Evidence uses stable numbered references, verbatim quotations, and a source drawer that highlights the cited passage. A source-to-report flow diagram connects patient passages, trial criteria, and unique cited sources to the actual finding count. Connector entrances respect reduced motion, and original sources that are not loaded are marked explicitly. A compact evidence summary uses restrained status controls and count-up totals. Hover or keyboard focus opens an anchored tooltip with exact counts and percentages; selecting a segment filters the report. A stacked trial graph uses a shared count axis and registry identifiers to compare study evidence. All graphs use actual findings, rather than an eligibility score. A connected workflow graph follows real agent stages, with active-stage motion that stops when a run ends. React Select provides the keyboard-accessible trial limit. Section entrances and page transitions respect reduced-motion preferences. A run link restores its saved report and patient sources. Patient drafts remain in memory; only the run ID is put in the URL. Credentials and service configuration stay outside the patient workflow. The workspace requires Concordium Testnet wallet sign-in by default. The browser signs a single-use, origin-bound message; the backend verifies it against finalized on-chain account keys and issues an eight-hour, HttpOnly session cookie. Signing in submits no transaction and incurs no network fee. Each wallet can access only its own new patients, uploads, runs, reports, and event streams. Account or network changes close the workspace; reconnecting to the same account restores access to saved cases. The client has no token-entry screen.

Workspace components and their styled-components modules are colocated in `app/src/features/workspace`. Shared API contracts live in purpose-named files in `app/src/types`, with API, stream, input-validation, and report helpers in `app/src/helpers`. `npm test` in `app` runs the existing timeline tests and the workspace suite with coverage gates; `npm run typecheck` also checks the new tests. For the opt-in sponsored payment demo, see [paid screening on Concordium Testnet](agents/README.md#paid-screening-on-concordium-testnet).

Report downloads are branded, paginated PDF documents generated locally in the browser. They include the patient overview, all findings and evidence quotes, outstanding information, study links, source labels, and a document reference. Self-hosted Geist fonts and the TrialTrust mark are embedded. The source report’s signature is checked before export; the PDF is a readable export, not a digitally signed PDF. No model names, usage counts, or connection settings appear in the main workspace.

## Wallet access

Install [Concordium Wallet for Chrome](https://www.concordium.com/wallet), set up an account on **Testnet**, and open `/workspace`. Select **Connect wallet**, approve the connection, then sign the TrialTrust sign-in message. TrialTrust never asks for a seed phrase or private key. The public website remains accessible without a wallet. Browser-wallet sign-in currently supports the Concordium browser extension; mobile wallet connections are not included.

The backend uses TLS to read public account keys from `grpc.testnet.concordium.com:20000`. It verifies the node's Testnet genesis hash and fetches keys at the last finalized block. No patient information is sent to the node or written to a blockchain. `CORS_ORIGIN` and `WALLET_ALLOWED_ORIGINS` specify allowed browser origins; set the latter to an empty string to restrict sign-in to `CORS_ORIGIN`. Use HTTPS outside local development so session cookies are secure. Sessions and challenges are held in memory, so restarting the backend signs everyone out; the current session store is intended for a single backend process. `WALLET_AUTH_ENABLED=false` explicitly restores the previous local development authentication behavior. A configured `API_ACCESS_TOKEN` remains administrative access and bypasses wallet scoping; keep it server-side.

Existing patient records and runs remain stored but are not assigned automatically to a wallet. They remain accessible through existing administrative access. Migrating those records to wallet ownership requires a separate, explicit decision. New ownership records are stored alongside case data in SQLite and do not alter signed report payloads. Wallet identity proves account control; it does not establish a clinician's professional role.

Verify with `npm test --prefix agents`, `npm test --prefix app`, and `npm run typecheck --prefix app`. Tests use synthetic keys and patient records, including two-wallet isolation, signature rejection, replay, expiry, browser cancellation, network/account changes, and sign-out during streaming. Real extension approval must be checked manually in Chrome.

### Study registries and report history

In **Find trials**, choose **ClinicalTrials.gov** or **ISRCTN**. ISRCTN uses its [public XML API](https://www.isrctn.com/page/help) for recruiting and not-yet-recruiting studies; its location filter accepts recruitment country names. Each selected registry is carried through coordinator discovery, identifier lookup, signed snapshots, and exported source links. Search cards highlight exact matches from the study title, condition, or eligibility text, with inclusion and exclusion criteria labeled separately. ISRCTN search examines up to 20 recent matching records, filters their returned recruitment status, and does not provide pagination; refine the condition or country for a narrower search. Provided protocols remain available separately.

**Run history** searches the 100 most recent runs by identifier, status, or date and filters completed, active, failed, and cancelled runs. Select up to 20 completed reports for one ZIP download: PDF reports, source JSON with activity, or both. Every archive includes a summary CSV. Source exports also include the saved patient sources. Export requests use the existing wallet-scoped APIs, run sequentially, and can be cancelled without creating a partial download. No screening calls or transactions are started by an export.

PDF reports include a compact summary, linked study index, patient context, criterion findings, source quotes, and the review record. The source inspector highlights cited lines within the surrounding saved record instead of repeating an identical quote. Local PDF signature verification still applies to the signed source report, not to the PDF itself.

## ML retrieval

The Python service provides local keyword and biomedical semantic ranking and a small trained relevance reranker. The NestJS adapter can reorder ClinicalTrials.gov and ISRCTN candidate batches while retaining source snapshots. A fixed public-data benchmark compares the methods on held-out cases, with recorded limitations and confidence intervals. This ranking does not determine criterion satisfaction or final eligibility. See [ML setup, benchmark results and verification](ml-service/README.md).
