# TrialTrust

A clinical trial prescreening workspace with accountable agents.

## Structure

- `app/` contains the React, TypeScript, Vite, and styled-components website.
- `agents/` contains the NestJS coordinator and screening backend, real trial retrieval, patient imports, signed reports, and tests. See [backend setup and API](agents/README.md).
- `ml-service/` is reserved for the screening service.
- `smart-contracts/` is reserved for the Rust receipt contract.

The interface uses self-hosted Geist and Inter Tight fonts, direction-aware page transitions and section entrances, and a pointer-responsive wire sculpture drawn in TypeScript. Text stays visible throughout navigation. Reduced-motion preferences disable section movement.

The landing page includes an interactive, browser-only example of an agent run. Case data, provider checks, payment, and receipt events are illustrative. The application at `/workspace` connects to the live agent backend; the website retains its illustrative preview.

## Docker

Run the production landing page at http://localhost:4180.

```sh
docker compose up --build -d
```

Set `APP_PORT` to use another production port.

Run Vite with live source updates at http://localhost:5173. Switch between development and production by stopping the previous stack first.

```sh
docker compose down
docker compose -f compose.yaml -f compose.dev.yaml up --build
```

Stop the containers with `docker compose down`.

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
- `app/src/features/workflow/` contains the screening workspace, its hook, and example data. Each visual component owns its styles.
- `app/src/types/` contains shared domain types in purpose-named files, including workflow, agent activity, evidence, geometry, and screening reports. Component-only types stay local.
- `app/src/helpers/` contains the workflow clock, activity log generation, report download, and sculpture geometry helpers.

Keep source comments lowercase. Import shared types with `import type` from their named module.

## Backend development

```sh
cd agents
npm ci
npm run dev
```

For a persistent local preview, run `npm run local:start --prefix agents` from the repository root and `docker compose up -d app`. The local command builds the backend, starts it independently of the terminal or chat session, and waits for its health endpoint before reporting success. Running it again reuses an already healthy backend. Logs are stored in the ignored `agents/data/backend.log`; use `npm run dev` instead while actively editing backend code. Background startup is local-only and does not install a login service, so rerun it after restarting your computer.

The backend listens on loopback port 3100. Configure the server-only `.env` using `agents/.env.example`. `npm test` runs the isolated backend suite with coverage gates. Backend feature modules, shared types, and helpers sit directly in `agents/`, without a `src` directory. See [agents/README.md](agents/README.md) for endpoints, configuration, and implementation boundaries.

## Screening application

Open [the workspace](http://localhost:4180/workspace) alongside the website. Start the agent backend on port 3100, then run the frontend with `cd app` and `npm run dev` for a local Vite preview at `http://127.0.0.1:5173/workspace`, or rebuild the existing Docker app for port 4180. Vite proxies `/api` to `http://127.0.0.1:3100`; Docker proxies it through `host.docker.internal`. `AGENT_API_TARGET` overrides the development proxy target. The Docker host target assumes the local backend is reachable from Docker Desktop.

The workspace accepts summaries, text PDFs, and JSON, searches real trial records, screens selected studies or provided protocols, displays resumable agent progress, and opens source citations in reports with local integrity verification. Evidence uses stable numbered references, verbatim quotations, and a source drawer that highlights the cited passage. A source-to-report flow diagram connects patient passages, trial criteria, and unique cited sources to the actual finding count. Connector entrances respect reduced motion, and original sources that are not loaded are marked explicitly. A compact evidence summary uses restrained status controls and count-up totals. Hover or keyboard focus opens an anchored tooltip with exact counts and percentages; selecting a segment filters the report. A stacked trial graph uses a shared count axis and registry identifiers to compare study evidence. All graphs use actual findings, rather than an eligibility score. A connected workflow graph follows real agent stages, with active-stage motion that stops when a run ends. React Select provides the keyboard-accessible trial limit. Section entrances and page transitions respect reduced-motion preferences. A run link restores its saved report and patient sources. Patient drafts remain in memory; only the run ID is put in the URL. Credentials and service configuration stay outside the patient workflow. Protected deployments need server-managed authentication; the client has no token-entry screen.

Workspace components and their styled-components modules are colocated in `app/src/features/workspace`. Shared API contracts live in purpose-named files in `app/src/types`, with API, stream, input-validation, and report helpers in `app/src/helpers`. `npm test` in `app` runs the existing timeline tests and the workspace suite with coverage gates; `npm run typecheck` also checks the new tests. On-chain receipts, payments, OCR, and EHR connectors remain separate integrations.

Report downloads are branded, paginated PDF documents generated locally in the browser. They include the patient overview, all findings and evidence quotes, outstanding information, study links, source labels, and a document reference. Self-hosted Geist fonts and the TrialTrust mark are embedded. The source report’s signature is checked before export; the PDF is a readable export, not a digitally signed PDF. No model names, usage counts, or connection settings appear in the main workspace.
