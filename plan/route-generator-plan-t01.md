# Project foundation: TypeScript package, Vitest, lint, repo hygiene, docs skeleton and CI

Issue: `issues/route-generator-plan-t01.md` (epic `route-generator-plan`, task T1).
Scope: `plan/epics/route-generator-plan/scope.md` §2.1, §2.7, §3.1, §3.7, §3.9, §4, §6.
Branch: `feat/route-generator-plan-t01` (worktree `../route-gen-route-generator-plan-t01`), base `main`.

## Problem statement

The repo is greenfield (scope §2.1). It has no package manifest, test runner, linter,
`.gitignore`, `docs/` or CI. Every later task in the epic (T2 to T24) inherits whatever
conventions this task sets. Without a gated CI, the pipeline's "CI green" criterion can't
be met (scope §6 "Repo and tooling"). This task lays the foundation: one TypeScript npm
package with `npm test` and `npm run lint`, a test setup that makes real network access
impossible, an enforced purity boundary for `src/core/`, repo hygiene files, the docs the
pipeline expects, and a GitHub Actions workflow that runs lint and tests on every push and PR.

## Requirements

### Functional

1. `package.json` defines one private ES-module package (`"type": "module"`) with
   `engines.node` set to `>=24`, and these scripts:
   - `test`: `vitest run`
   - `test:watch`: `vitest`
   - `lint`: runs `lint:eslint`, `lint:types` and `lint:format` in order and fails if any fails
   - `lint:eslint`: `eslint .`
   - `lint:types`: `tsc --noEmit`
   - `lint:format`: `prettier --check .`
   - `format`: `prettier --write .`

   Scripts use no POSIX-only shell syntax and work in PowerShell, Git Bash and Linux.
   `&&` works in npm scripts on all three because npm runs them through `cmd.exe` or `sh`.
2. devDependencies are limited to tooling: `typescript`, `vitest`, `eslint`, `@eslint/js`,
   `typescript-eslint`, `prettier`, `@types/node`. There are no runtime dependencies.
   `package-lock.json` is committed so `npm ci` works.
3. `tsconfig.json` uses strict TypeScript and covers `src/`, `scripts/`, `test/` and the
   config files. See Design notes for the compiler options.
4. `vitest.config.ts`:
   - `test.include`: `test/**/*.test.ts` and `src/**/*.test.ts`
   - `test.environment`: `node` (jsdom comes in T15)
   - `test.setupFiles`: `test/setup/no-network.ts`
   - `unstubGlobals: true` and `restoreMocks: true`, so a test's own `vi.stubGlobal('fetch', ...)`
     is undone after the test and the guard comes back.
5. The network guard (`test/setup/no-network.ts`) runs before every test file. It replaces
   these with functions that throw
   `Error("Real network access is blocked in tests: <api> <target>")`:
   `globalThis.fetch`, `globalThis.WebSocket` (if present), `globalThis.EventSource` (if present),
   `http.request`, `http.get`, `https.request`, `https.get`, `net.connect`, `net.createConnection`,
   `tls.connect`. The guard is installed as plain assignment, not through `vi.stubGlobal`.
   Tests that need `fetch` stub it themselves with `vi.stubGlobal`.
6. `test/setup/no-network.test.ts` proves the guard works. Calling `fetch('https://example.com')`
   rejects or throws with the guard message. So do `http.get` and `net.connect`. After a test
   stubs `fetch` with `vi.stubGlobal`, the next test sees the guard again.
7. `eslint.config.js` (flat config) applies `@eslint/js` recommended and
   `typescript-eslint` recommended to `**/*.ts` and `**/*.js`. It ignores `node_modules/`,
   `data/`, `dist/`, `coverage/`, `.claude/` and `test/fixtures/lint/**`.
8. A core boundary rule block for `src/core/**` sets:
   - `no-restricted-imports` with patterns forbidding `react`, `react-dom`, `react-dom/*`,
     `react-leaflet`, `leaflet`, `leaflet/*`, `@supabase/*`, `node:http`, `http`, `node:https`,
     `https`, `node:net`, `net`, `node:tls`, `tls`, `node:dgram`, `dgram`, `node:dns`, `dns`,
     `undici`, `axios`, `ws`, and any relative import that reaches `src/app/**`
     (`**/app/**`, `../app/*`). Each pattern has a message:
     "src/core must stay pure: no DOM, network, React, Leaflet or Supabase (scope §3.1)".
   - `no-restricted-globals` for `window`, `document`, `navigator`, `localStorage`,
     `sessionStorage`, `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, with the same message.
   - `no-restricted-properties` for `Math.random`, with the message "use the injected RNG"
     (scope §3.1 "no global randomness"). The message says to use an injected RNG.
9. `test/lint/core-boundary.test.ts` proves the rule fires. It uses the ESLint Node API
   (`new ESLint({ cwd: repoRoot })`, `lintText(code, { filePath: 'src/core/__boundary_probe__.ts' })`)
   on in-memory snippets. Then it asserts:
   - `import L from 'leaflet'`, `import { createClient } from '@supabase/supabase-js'`,
     `import http from 'node:http'`, `import React from 'react'`, a `fetch(...)` call,
     `document.body`, and `Math.random()` each produce an error from the expected rule;
   - the same `leaflet` import with `filePath: 'src/app/__probe__.ts'` produces no
     boundary error, so the rule is scoped to core.

   Nothing is written to disk, and the probe files don't exist. ESLint's type-aware rules aren't
   used (see Design notes), so `lintText` doesn't need the file to be in a tsconfig project.
10. `.prettierrc.json` holds explicit options (see Design notes). `.prettierignore` excludes
    `node_modules/`, `package-lock.json`, `data/`, `dist/`, `coverage/`, `.claude/`, `issues/`
    and `plan/`. Those paths are pipeline-owned or generated, and reformatting them would
    churn unrelated files.
11. `.gitignore` covers `node_modules/`, `.env`, `.env.*` except `!.env.example`, `data/raw/`,
    `data/build/`, `dist/`, `coverage/`, `*.log`, `.DS_Store`, `.vite/` and `.claude/state/`.
12. `.gitattributes` sets `* text=auto eol=lf` and marks binaries as `binary`: `*.bin`, `*.pbf`,
    `*.gz`, `*.png`, `*.jpg`, `*.ico`, `*.woff2`. It also sets `test/fixtures/** text eol=lf`
    for text fixtures.
13. `.env.example` lists every variable in scope §3.7 with placeholder or default values and a
    comment for each. Real keys are never filled in. It includes this comment: "Never put the
    Supabase service-role key here or anywhere in this repo." The variables are:
    `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TILE_URL_TEMPLATE`,
    `VITE_TILE_ATTRIBUTION`, `VITE_GEOCODER_URL`, `VITE_GRAPH_BASE_URL`,
    `VITE_ROUTE_MAX_ATTEMPTS`, `VITE_ROUTE_TIME_LIMIT_MS`, `VITE_ROUTE_API_URL` (D4 fallback only),
    `OSM_EXTRACT_URL` and `OSMIUM_DOCKER_IMAGE`. Supabase values are left empty, and the app
    hides save and sign-in when they're empty (§3.7). Tile and geocoder values default to
    public OSM tiles and public Nominatim. `VITE_ROUTE_TIME_LIMIT_MS=120000`.
14. `.github/workflows/ci.yml` (name `CI`):
    - Triggers: `push` (all branches) and `pull_request`.
    - Top-level `permissions: contents: read`, and
      `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }`.
    - One job `check` with the matrix
      `{ os: ubuntu-latest, node: 24 }`, `{ os: ubuntu-latest, node: 26 }` and
      `{ os: windows-latest, node: 26 }`. `fail-fast: false`.
    - Steps: `actions/checkout@v4`, then `actions/setup-node@v4` (`node-version: ${{ matrix.node }}`,
      `cache: npm`), then `npm ci`, `npm run lint` and `npm test`.
    - The workflow uses no `secrets.*` and no `env:` with credentials, and it downloads no data.
15. `test/ci-workflow.test.ts` reads `.github/workflows/ci.yml` as text, without a YAML library.
    It asserts that the file contains `npm ci`, `npm run lint` and `npm test`, that it contains
    no `secrets.`, and that it declares both `push` and `pull_request`. This is a cheap
    regression guard. The workflow's own run on the PR proves that the file is valid.
16. Placeholder source tree:
    - `src/core/index.ts` exports `export const CORE_PACKAGE = 'route-gen-core' as const;`
      and a header comment that states the purity rule.
    - `src/app/.gitkeep` and `scripts/.gitkeep`
    - `test/smoke.test.ts` imports `src/core/index.ts` and asserts the constant.
17. Docs:
    - `docs/TESTING_AND_EVALUATION.md`: a title, a short intro on automated checks
      (`npm test`, `npm run lint`, CI), a `## Contents` list, and
      `## 1. Manual Project Foundation Testing (dev/test-only)` with a
      `Functionality | How to simulate/test | Expected output` table. The table rows cover:
      a fresh clone running `npm ci`; `npm run lint`; `npm test` with the network unplugged;
      the network guard (stubbing fetch in a scratch test); the core boundary (adding a `leaflet`
      import to `src/core/index.ts` makes lint fail); CRLF (a checked-out file has LF); and CI
      (the PR shows the `CI` checks).
    - `docs/TODO.md`: a title, a short note on how entries are added (format: `- [ ] <item>
      (source: <PR/issue>)`), and an `## Open` section with one seeded item. The item is
      "Branch protection on `main` requiring the `CI` check (manual GitHub setting; human)".
    - `README.md`: replace the bare heading with a one-paragraph description and a
      **Setup** section covering prerequisites (Node 24+, npm; Docker only for the later data
      build), `npm ci`, `cp .env.example .env` (with the PowerShell form
      `Copy-Item .env.example .env`), the `npm test`, `npm run lint` and `npm run format`
      commands, a project layout list (`src/core`, `src/app`, `scripts`, `test`, `docs`),
      a note that tests never touch the network and that `src/core` is lint-enforced pure,
      and a CI section. Data build and app run instructions are left for T5/T6/T15 with a
      one-line placeholder.

### Non-functional

- `npm ci && npm run lint && npm test` pass offline (after install) on Windows 11 with Node 26,
  and in CI on Linux and Windows (scope §4 "Testability and maintainability").
- No secrets, no external services and no data downloads in tests or CI.
- Every file is LF. Scripts are Node, not shell.
- The test suite finishes in seconds. The boundary test creates an ESLint instance once
  per file (`beforeAll`).

## Proposed implementation

Files to create (all new, nothing existing is modified except `README.md`):

| Path | Purpose |
|---|---|
| `package.json`, `package-lock.json` | package, scripts, devDependencies |
| `tsconfig.json` | strict TS, noEmit, erasable syntax only |
| `vitest.config.ts` | test config, setup file, globals unstub/restore |
| `eslint.config.js` | flat config, core boundary block |
| `.prettierrc.json`, `.prettierignore` | formatting |
| `.gitignore`, `.gitattributes` | hygiene, LF |
| `.env.example` | placeholders for §3.7 vars |
| `.github/workflows/ci.yml` | CI |
| `src/core/index.ts`, `src/app/.gitkeep`, `scripts/.gitkeep` | placeholder tree |
| `test/setup/no-network.ts` | network guard |
| `test/setup/no-network.test.ts` | guard proof |
| `test/lint/core-boundary.test.ts` | boundary rule proof |
| `test/ci-workflow.test.ts` | workflow regression guard |
| `test/smoke.test.ts` | trivial smoke |
| `docs/TESTING_AND_EVALUATION.md`, `docs/TODO.md` | pipeline docs |
| `README.md` | setup section |

Approach, in order:
1. Write `package.json` and run `npm install -D typescript vitest eslint @eslint/js typescript-eslint prettier @types/node`
   to resolve current versions and produce the lockfile. Use caret ranges.
2. Add the configs, the guard and the tests, then run `npm run format` once so every file
   passes `prettier --check`.
3. Run `npm ci`, `npm run lint` and `npm test` locally (PowerShell) and record the output in the
   PR's **Local checks** section.
4. Push. The `CI` workflow runs on the PR, and its result is the first real CI check.

Key decisions and rejected alternatives:
- **Non-type-aware typescript-eslint (`recommended`) rather than `recommendedTypeChecked`.**
  `tsc --noEmit` already does type checking. Type-aware lint is slower and makes
  `lintText` on probe paths awkward, because the file must be in a project. Later tasks
  can turn it on.
- **Boundary rule through built-in `no-restricted-imports` and `no-restricted-globals`**
  rather than `eslint-plugin-import` or `eslint-plugin-boundaries`. This needs no extra
  dependency and is enough for one directory rule. We considered a separate
  `tsconfig.core.json` without the DOM lib. It's unneeded now because the root tsconfig has
  no DOM lib, and T15 can add it if the root gains `DOM`.
- **Network guard by patching Node built-ins and globals in a setup file** rather than a
  library such as `nock` or `msw`. It needs no dependency and fails loudly. MSW can come
  later if UI tests need request mocking.
- **ESLint Node API test** rather than a committed lint fixture file. A committed failing
  file would need an ignore entry and would rot quietly. The API test exercises the real
  config.
- **No YAML parser dependency** for the workflow test. A text assertion plus the real CI
  run is enough, and it keeps dependencies to tooling only.
- **CI matrix with Windows** rather than Linux only. The acceptance requires Windows to pass,
  and the dev machine is Windows, so CI catches CRLF and path regressions.

## Acceptance criteria

- [ ] `npm ci && npm run lint && npm test` pass locally on Windows (PowerShell, Node 26)
      with no network access needed by tests, recorded in the PR's **Local checks** section.
- [ ] CI green: the `CI` workflow runs on the PR and every matrix job passes. If CI can't
      run, the local checks above are the gate.
- [ ] `npm run lint` fails when any of ESLint, `tsc --noEmit` or `prettier --check` fails
      (verified manually once by introducing a type error, then reverted).
- [ ] `test/setup/no-network.test.ts` passes: `fetch`, `http.get` and `net.connect` throw the
      guard error, and a per-test `vi.stubGlobal('fetch')` is restored afterwards.
- [ ] `test/lint/core-boundary.test.ts` passes: forbidden imports and globals in `src/core/**`
      and `Math.random()` there are errors, and the same import in `src/app/**` is not.
- [ ] `test/ci-workflow.test.ts` and `test/smoke.test.ts` pass.
- [ ] The workflow triggers on push and pull_request, runs `npm ci`, `npm run lint` and
      `npm test`, has `permissions: contents: read`, and uses no secrets.
- [ ] `.env.example` lists all 11 §3.7 variables with placeholder or default values only, and
      has no service-role key. `.env` is git-ignored (`git check-ignore .env` succeeds).
- [ ] `.gitignore` covers `node_modules`, `.env`, `data/raw/` and `data/build/`, and
      `.gitattributes` enforces LF (`git ls-files --eol` shows `i/lf` for text files).
- [ ] devDependencies are only the seven tooling packages, and there are no runtime dependencies.
- [ ] Permanent docs are updated: `README.md` has a Setup section,
      `docs/TESTING_AND_EVALUATION.md` has a Contents list and section 1 table, and
      `docs/TODO.md` exists in the expected shape.
- [ ] No app, graph, routing, Vite, React or Supabase code is added.

## Design notes

**tsconfig.json compilerOptions**

```json
{
  "target": "ES2023",
  "lib": ["ES2023"],
  "module": "ESNext",
  "moduleResolution": "Bundler",
  "allowImportingTsExtensions": true,
  "noEmit": true,
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "exactOptionalPropertyTypes": true,
  "noImplicitOverride": true,
  "verbatimModuleSyntax": true,
  "erasableSyntaxOnly": true,
  "isolatedModules": true,
  "resolveJsonModule": true,
  "skipLibCheck": true,
  "types": ["node"]
}
```

`include`: `["src", "scripts", "test", "*.ts", "eslint.config.js"]` with `allowJs`/`checkJs` off
(ESLint config stays JS so ESLint loads it without a loader). With `erasableSyntaxOnly` and
`.ts` import extensions, Node 24+ can run TS scripts directly through built-in type stripping
(`node scripts/x.ts`), so later data scripts need no `tsx` or `ts-node`. Relative imports use
explicit `.ts` extensions. `lib` has no `DOM`, which keeps DOM types out of core, and T15 adds
DOM for the app (for example, through a separate app tsconfig or a project reference).

**.prettierrc.json**: `{ "singleQuote": true, "semi": true, "trailingComma": "all", "printWidth": 100, "endOfLine": "lf" }`.

**Network guard shape**

```ts
// test/setup/no-network.ts
import http from 'node:http'; import https from 'node:https';
import net from 'node:net'; import tls from 'node:tls';
const block = (api: string) => (...args: unknown[]): never => {
  throw new Error(`Real network access is blocked in tests: ${api} ${describe(args[0])}`);
};
globalThis.fetch = block('fetch') as typeof fetch;
// same for http.request/get, https.request/get, net.connect/createConnection, tls.connect,
// and WebSocket/EventSource when defined
```

`fetch` throwing synchronously rather than returning a rejected promise is fine: either way
the test fails loudly. The guard test accepts both forms (`expect(() => fetch(x)).toThrow` or
`rejects`, whichever matches the implementation). The guard is set again in a `beforeEach` in
the setup file, so a test that reassigns `globalThis.fetch` directly (not through `vi.stubGlobal`)
can't leak into the next test.

Edge cases:
- Vitest's own worker communication uses IPC/MessagePort, not `net.connect`. If patching `net`
  breaks the runner on some platform, the executor narrows the guard to `fetch`, `http`, `https`
  and `tls` and records an `ASSUMED`. `fetch` is the minimum the issue requires.
- `prettier --check .` must not trip on `.claude/`, `issues/` or `plan/`, which are pipeline-owned.
  `.prettierignore` handles this.
- The `.gitattributes` change normalises line endings. Existing tracked files are already
  LF, so no renormalisation churn is expected. The executor checks this with `git add --renormalize .`
  and `git status`.

## Open Questions

None blocking. Assumptions made:

- ASSUMED: Node engines `>=24` and a CI matrix of Ubuntu on Node 24 and 26 plus Windows on Node 26 (because the scope says "Node LTS", the dev machine runs Node 26, which is LTS as of late 2026, and Windows must pass).
- ASSUMED: tsconfig uses `moduleResolution: Bundler` with `.ts` import extensions and `erasableSyntaxOnly` (because T15 adds Vite, which suits Bundler resolution, and Node scripts can then run TS through built-in type stripping with no extra dependency).
- ASSUMED: The boundary rule also bans `Math.random` in `src/core/**` (because scope §3.1 says core has "no global randomness", and enforcing that now is cheap).
- ASSUMED: The boundary rule uses built-in ESLint rules, with no plugin (because the issue limits dependencies to the tooling it lists).
- ASSUMED: The boundary test uses the ESLint Node API with `lintText` rather than a committed fixture file (because the issue allows "a test (or lint fixture)", and the API test exercises the real config without a failing file in the tree).
- ASSUMED: typescript-eslint uses the non-type-aware `recommended` preset (because `tsc --noEmit` already typechecks, and type-aware lint complicates `lintText` probes).
- ASSUMED: `.prettierignore` excludes `.claude/`, `issues/` and `plan/` (because they're pipeline-owned and reformatting them is out of scope).
- ASSUMED: `.claude/state/` is git-ignored (because the pipeline writes runtime state there and it's untracked today).
- ASSUMED: The workflow is checked by a text-assertion test plus its real run on the PR, with no YAML parser dependency (because dependencies are limited to tooling, and GitHub's run is the authoritative validator).
- ASSUMED: `docs/WORK_BLOCKS.md` and `docs/summaries/` aren't created here (because the issue names only `TESTING_AND_EVALUATION.md` and `TODO.md`, and later stages create the others on demand).
- ASSUMED: Branch protection requiring the `CI` check is a manual human step and is logged in `docs/TODO.md` (because it's a GitHub setting, not repo content, and the pipeline must not change repo settings).
