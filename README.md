# route-gen

route-gen generates random walking routes, loops or point to point, of a chosen length from a
start point in supported New Zealand regions. It is a TypeScript project: a pure routing core
that runs over a prebuilt walk graph cut from OpenStreetMap data, a phone-first web app on top
of it, and Node scripts that build the graphs.

## Setup

Prerequisites:

- Node.js 24 or later, with npm.
- Docker, only for the later data build (osmium-tool). It isn't needed to run tests or lint.

Install and configure:

```sh
npm ci
cp .env.example .env
```

In PowerShell, copy the env file with `Copy-Item .env.example .env`. The defaults work without
Supabase. Never put real keys in `.env.example`.

Commands:

- `npm test`: run the Vitest suite once (`npm run test:watch` for watch mode).
- `npm run lint`: ESLint, then `tsc --noEmit`, then `prettier --check`. Fails if any fails.
- `npm run format`: format the repo with Prettier.

Project layout:

- `src/core`: the routing core. It is pure: no DOM, network, React, Leaflet, Supabase or global
  randomness. ESLint enforces this.
- `src/app`: the web app.
- `scripts`: Node build scripts (data pipeline).
- `test`: tests and test setup.
- `docs`: testing notes and the TODO list.

Tests never touch the network. A global setup file (`test/setup/no-network.ts`) makes every real
network call throw, and tests that need `fetch` stub it with `vi.stubGlobal`.

Data build and app run instructions come with the data pipeline and web app tasks.

## CI

The `CI` GitHub Actions workflow (`.github/workflows/ci.yml`) runs `npm ci`, `npm run lint` and
`npm test` on every push and pull request, on Ubuntu with Node 24 and 26 and on Windows with
Node 26. It uses no secrets and downloads no data.
