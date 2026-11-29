# TrialTrust

A clinical trial prescreening workspace with accountable agents.

## Structure

- `app/` contains the React, TypeScript, Vite, and styled-components website.
- `agents/` contains the NestJS coordinator and screening backend, real trial retrieval, patient imports, signed reports, and tests. See [backend setup and API](agents/README.md).
- `ml-service/` is reserved for the screening service.
- `smart-contracts/` is reserved for the Rust receipt contract.

The interface uses self-hosted Geist and Inter Tight fonts, direction-aware page transitions and section entrances, and a pointer-responsive wire sculpture drawn in TypeScript. Text stays visible throughout navigation. Reduced-motion preferences disable section movement.

The landing page includes an interactive, browser-only example of an agent run. Case data, provider checks, payment, and receipt events are illustrative. The live backend is implemented separately in `agents/`; the website preview has not yet been connected to it.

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

The backend listens on loopback port 3100. Configure the server-only `.env` using `agents/.env.example`. `npm test` runs the isolated backend suite with coverage gates. Backend feature modules, shared types, and helpers sit directly in `agents/`, without a `src` directory. See [agents/README.md](agents/README.md) for endpoints, configuration, and implementation boundaries.
