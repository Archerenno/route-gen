# PR #3: T1 project foundation and CI (route-generator-plan-t01)

Plan: `plan/route-generator-plan-t01.md`. Epic `route-generator-plan`, task T1. Scope:
`plan/epics/route-generator-plan/scope.md`. Branch `feat/route-generator-plan-t01`.
Review: 1 round, APPROVED in round 1. CI: 6/6 checks green (3 matrix jobs, each on the `push`
and `pull_request` events). Local: 26/26 tests pass on Windows 11, Node 26.

## 1. Criticality

Criticality: high

Reasons:

- **CI and environment configuration.** This PR adds the repo's first GitHub Actions workflow
  (`.github/workflows/ci.yml`) and the `.env.example` template that every later task uses. The
  rubric rates infrastructure, CI and environment configuration as high whatever the diff size.
- **An acceptance criterion was verified only by hand.** "`npm run lint` fails when any of
  ESLint, `tsc --noEmit` or `prettier --check` fails" has no automated test. The executor reports
  checking it once by injecting each kind of failure and reverting.
- **One part of the setup depends on a manual step.** The CI check doesn't gate merges until a
  human turns on branch protection on `main`. That is logged in `docs/TODO.md` and isn't repo
  content.
- Mitigating: the implementation matches the plan closely, there's no application or user-facing
  behaviour yet, the review approved in one round, and all automated checks pass on Linux and
  Windows.

## 2. What was built vs. what was planned

The repo was empty apart from the pipeline files. Every later task (T2 to T24) inherits the
conventions set here, so this PR sets the ground rules rather than building any feature. All 17
functional requirements in the plan are implemented as specified. The only divergences are small
implementation choices recorded as execute assumptions (section 3.2).

### 2.1 One TypeScript package with a single lint gate

Contributors need one command to run tests and one to check everything else, and both have to
behave the same in PowerShell, Git Bash and Linux. `package.json` defines a private ES-module
package for Node 24 or later with no runtime dependencies. Its devDependencies are only the seven
tooling packages the plan names (TypeScript 6, Vitest 5, ESLint 10, `@eslint/js`,
typescript-eslint 8, Prettier 3, `@types/node`). `npm run lint` chains ESLint, then
`tsc --noEmit`, then `prettier --check`, and stops at the first failure. The scripts use only
`&&`, which works under both `cmd.exe` and `sh`.

`tsconfig.json` is strict, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
It never emits files. It uses `erasableSyntaxOnly` with `.ts` import extensions so later Node
scripts can run TypeScript directly through Node's built-in type stripping (`node scripts/x.ts`),
with no `tsx` or `ts-node`. The `lib` setting has no `DOM`, which keeps browser types out of the
core. T15 has to add DOM types for the app without letting them leak into `src/core`.

### 2.2 Tests can't reach the network

The scope requires tests that need no external services. A setup file that Vitest loads before
every test file (`test/setup/no-network.ts`) replaces each network entry point with a function
that throws `Real network access is blocked in tests: <api> <target>`. It covers `fetch`,
`WebSocket` and `EventSource` (when the runtime defines them), `http`/`https` `request` and `get`,
`net.connect`/`createConnection` and `tls.connect`. It also reinstalls itself before each test,
so a test that overwrites `globalThis.fetch` directly can't leak into the next one. A test that
needs a fake `fetch` uses `vi.stubGlobal`, and `unstubGlobals: true` in `vitest.config.ts` removes
that stub afterwards. `test/setup/no-network.test.ts` covers each of these cases, including the
leak-then-restore sequence.

### 2.3 The purity boundary for `src/core` is enforced by lint

Scope §3.1 says the routing core must be pure: no DOM, no network, no React, Leaflet or Supabase,
and no global randomness, so that it stays deterministic and testable. Without enforcement this
rule wears away one import at a time. `eslint.config.js` adds a block that applies only to
`src/core/**`. It forbids those imports, plus Node's network modules, `undici`, `axios`, `ws` and
relative imports into `src/app`. It also forbids browser and network globals and bans
`Math.random`, with a message telling the author to use the injected RNG.
`test/lint/core-boundary.test.ts` runs the real config through ESLint's `lintText` API on
in-memory snippets at made-up core and app paths. The test checks that each forbidden pattern
fails in core and that the same `leaflet` import passes in `src/app`. Nothing is written to disk.

### 2.4 Repo hygiene

- `.gitignore` covers `node_modules`, `.env` and `.env.*` (but not `.env.example`), the data
  pipeline output folders, build and coverage output, logs and `.claude/state/`.
- `.gitattributes` forces LF line endings and marks binary types such as `.pbf`, `.bin` and
  images, so Windows checkouts don't create CRLF diffs.
- Prettier is configured with explicit options. `.prettierignore` skips the pipeline-owned
  `.claude/`, `issues/` and `plan/` folders so the format check doesn't churn them.
- `.env.example` lists all 11 scope §3.7 variables with empty or public default values. It warns
  never to put the Supabase service-role key in the repo.

### 2.5 CI workflow

`.github/workflows/ci.yml` (named `CI`) runs on every push and pull request with read-only
permissions and no secrets. A new push cancels the run already going for the same ref. The
matrix is Ubuntu on Node 24 and 26 plus Windows on Node 26. Windows is included because the dev
machine is Windows and the acceptance criteria require it to pass. Each job runs `npm ci`,
`npm run lint` and `npm test`. `test/ci-workflow.test.ts` reads the file as text as a cheap
regression guard. GitHub's own run is what proves the YAML is valid.

### 2.6 Placeholder tree and docs

`src/core/index.ts` exports a single constant with a header comment stating the purity rule.
`src/app/` and `scripts/` are held open by `.gitkeep` files. `test/smoke.test.ts` checks the
constant. The plan also asked this task to write `README.md` (a description, Setup, project
layout and CI sections), `docs/TESTING_AND_EVALUATION.md` (with its first manual-testing table)
and `docs/TODO.md` (seeded with the branch-protection item). The pipeline normally leaves
permanent docs to the Finish stage, so this is a deliberate exception that the plan asked for.

## 3. Key decisions, conventions and gotchas

### 3.1 Planner decisions (from the plan's assumptions)

- **Node `>=24`**, with a CI matrix of Ubuntu on Node 24 and 26 plus Windows on Node 26. The scope
  says "Node LTS", and Windows has to pass.
- **Bundler module resolution with `.ts` import extensions and `erasableSyntaxOnly`.** This suits
  Vite in T15 and lets Node run the TS scripts directly. _Convention for every later task:_
  relative imports name the `.ts` extension explicitly, and syntax that can't simply be erased
  (`enum`, `namespace`, parameter properties) fails `tsc`.
- **`Math.random` is banned in `src/core`.** All randomness in core has to come through an
  injected RNG. Later routing tasks depend on this.
- **Only built-in ESLint rules for the boundary** (no `eslint-plugin-boundaries`). This keeps
  dependencies to tooling only.
- **The boundary is tested through `lintText`** rather than a committed failing fixture file,
  which would need an ignore entry and could go stale without anyone noticing.
- **Non-type-aware typescript-eslint `recommended`.** `tsc --noEmit` already type-checks, and
  type-aware rules would require every probe path to belong to a tsconfig project. Later tasks
  can switch to `recommendedTypeChecked`.
- **`.prettierignore` skips `.claude/`, `issues/` and `plan/`**, and **`.claude/state/` is
  gitignored.**
- **The workflow is checked by text assertions**, with no YAML parser dependency.
- **No `docs/WORK_BLOCKS.md` or `docs/summaries/` was created** by this task. This summary
  creates `docs/summaries/` on the branch.
- **Branch protection is left to a human** and logged in `docs/TODO.md`.

### 3.2 Execute decisions (small divergences from the plan's letter)

- The permanent docs (README and both `docs/` files) were written in this PR because the plan
  required it (see 2.6).
- `OSMIUM_DOCKER_IMAGE` is left empty in `.env.example`. T5 pins the image.
- The network guard also calls `syncBuiltinESMExports()`, so named imports such as
  `import { get } from 'node:http'` see the patched function too. Without this call, a named
  import would get the real function. `WebSocket` and `EventSource` are replaced by classes whose
  constructor throws. Patching `net` didn't break Vitest's runner, so the guard was not narrowed.
- `defineConfig` comes from `eslint/config` instead of the deprecated `tseslint.config` helper.
  The resulting rules are the same.
- The fake `fetch` throws synchronously instead of returning a rejected promise. The plan allows
  this. _Gotcha:_ code under test that does `fetch(x).catch(...)` gets an uncaught throw rather
  than a rejection. Either way the test fails loudly, which is the intent.

### 3.3 Reviewer's non-blocking notes

- **Actions are pinned to `@v4` tags, not commit SHAs.** That's normal practice, but a moved tag
  could change CI behaviour. With `contents: read` and no secrets, the risk is low.
- **The `../app/*` pattern matches only one level deep.** Deeper relative paths into `src/app`
  are still caught by `**/app/**`, so no path is uncovered. The test covers `../app/thing.ts`.
- **`eslint.config.js` isn't type-checked**, even though it's in tsconfig's `include`, because
  `allowJs` is off. ESLint still lints it.

### 3.4 Other gotchas

- `EventSource` is replaced only when the runtime defines it, and no test exercises that path.
  The `WebSocket` test returns early, without failing, if the runtime has no `WebSocket`.
- Prettier formats `docs/` and `README.md`. Doc edits in later stages must pass
  `prettier --check` or `npm run lint` fails. The Finish stage needs to run `npm run format`
  after merging doc changes.
- Prettier also formats `docs/summaries/`. If this file trips `lint:format`, run
  `npm run format`.

## 4. Anything the human should check before merging

1. **Turn on branch protection on `main`** to require the `CI` check. Until then a red CI run
   doesn't block a merge. This is the open item in `docs/TODO.md`, and I can't verify or set it
   from here.
2. **Lint fail-through was verified only by hand.** The executor reports that a type error, a
   core `leaflet` import and a badly formatted file each made `npm run lint` exit non-zero. No
   test locks this in. The `&&` chain in `package.json` is simple enough that this is low risk.
3. **"Tests pass offline" was not tested with the network actually disconnected.** It relies on
   the guard. Running the TESTING doc's "Tests offline" row once is enough.
4. **Accept or reject pinning actions to `@v4` tags rather than SHAs** (reviewer note 3.3). It's
   a policy choice and doesn't block the merge.

## 5. Proposed doc changes (drafted, not applied)

The plan asked this PR to write its permanent docs, so `README.md`,
`docs/TESTING_AND_EVALUATION.md` and `docs/TODO.md` already describe what shipped. The Finish
stage should not add a duplicate section 1 to the testing doc. Suggested small additions:

### 5.1 `docs/TESTING_AND_EVALUATION.md`

Keep the existing section 1 table and **add** these rows to it. Don't replace any rows.

| Functionality       | How to simulate/test                                                                                                         | Expected output                                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Core randomness ban | Add `export const r = Math.random();` to `src/core/index.ts`, run `npm run lint`, then revert.                               | `lint:eslint` fails with `no-restricted-properties` and the message "use the injected RNG: src/core has no global randomness". |
| Format gate         | Add extra spaces inside an object literal in `src/core/index.ts`, run `npm run lint`, then revert (or run `npm run format`). | `lint:format` fails and names `src/core/index.ts`. `npm run lint` exits non-zero.                                              |
| Env file ignored    | Run `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`), then `git status` and `git check-ignore .env`.       | `.env` doesn't appear in `git status`. `git check-ignore .env` prints `.env`.                                                  |

### 5.2 `README.md`

Add one line under Setup: "Relative imports use explicit `.ts` extensions, and TypeScript is
limited to erasable syntax (no `enum` or `namespace`), so Node can run scripts directly." Later
contributors are most likely to trip over this convention.

### 5.3 `docs/TODO.md`

Add: `- [ ] Decide whether to pin GitHub Actions to commit SHAs instead of @v4 tags (source: PR #3 review)`.

## 6. Manual testing for this branch

The rows in `docs/TESTING_AND_EVALUATION.md` section 1 were written by this branch and are
current. The table below repeats them with the additions from 5.1, so it is the full manual
record for this PR. The Finish stage should add only the three new rows from 5.1.

| Functionality       | How to simulate/test                                                                                                                                         | Expected output                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Fresh install       | Clone the repo into a new folder and run `npm ci`.                                                                                                           | Dependencies install with no errors, and `git status` shows no lockfile change.                                             |
| Lint (type gate)    | Run `npm run lint`. Add `const n: number = 'x';` to `src/core/index.ts`, rerun, then revert.                                                                 | Clean tree: exit 0. With the error: `lint:types` reports TS2322 and `npm run lint` exits non-zero.                          |
| Format gate         | Add extra spaces inside an object literal in `src/core/index.ts`, run `npm run lint`, then revert.                                                           | `lint:format` fails and names the file. Exit is non-zero.                                                                   |
| Tests offline       | Disable Wi-Fi or unplug the cable, then run `npm test`.                                                                                                      | `4 passed` test files and `26 passed` tests.                                                                                |
| Network guard       | In a scratch `test/scratch.test.ts`, call `fetch('https://example.com')`. In a second test, call `vi.stubGlobal('fetch', ...)` first. Delete the file after. | The first throws `Real network access is blocked in tests: fetch https://example.com`. The second gets the stub's response. |
| Core boundary       | Add `import L from 'leaflet';` to `src/core/index.ts` and run `npm run lint`. Revert after.                                                                  | `lint:eslint` fails: "src/core must stay pure: no DOM, network, React, Leaflet or Supabase (scope §3.1)".                   |
| Core randomness ban | Add `export const r = Math.random();` to `src/core/index.ts` and run `npm run lint`. Revert after.                                                           | `lint:eslint` fails with `no-restricted-properties`: "use the injected RNG ...".                                            |
| Boundary is scoped  | Create `src/app/probe.ts` containing `export const x = document;`, run `npx eslint src/app/probe.ts`, then delete it.                                        | No `no-restricted-*` error. The core rules don't apply to `src/app`.                                                        |
| Env file ignored    | Run `Copy-Item .env.example .env`, then `git check-ignore .env`.                                                                                             | Prints `.env`, and `.env` doesn't appear in `git status`.                                                                   |
| Line endings        | On Windows, run `git ls-files --eol`.                                                                                                                        | Text files show `i/lf w/lf`. The empty `.gitkeep` files show `i/none`.                                                      |
| CI                  | Open or update a PR against `main`.                                                                                                                          | Checks `check (ubuntu-latest, node 24)`, `check (ubuntu-latest, node 26)` and `check (windows-latest, node 26)` all pass.   |

## 7. Ready to merge? / Suggested further changes?

**Ready to merge**, after the human has looked at item 4.1 (branch protection, which can also
come after the merge, since it's tracked in TODO) and accepted the manual-only verification in
4.2. Nothing has to change on the branch. Optional changes the Execution agent could make on
the same branch:

- Add a test that runs `npm run lint` against a deliberately broken temp file, so 4.2 is
  automated. This is probably not worth the subprocess cost now.
- Pin `actions/checkout` and `actions/setup-node` to commit SHAs (reviewer note 3.3).
- Add a test for the `EventSource` stub, or drop `EventSource` from the guard until a runtime
  needs it.
