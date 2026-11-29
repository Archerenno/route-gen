# Testing and Evaluation

Automated checks run with `npm test` (Vitest) and `npm run lint` (ESLint, `tsc --noEmit` and
`prettier --check`). The `CI` GitHub Actions workflow runs both on every push and pull request,
on Ubuntu (Node 24 and 26) and Windows (Node 26). Tests never touch the network: a global setup
file makes every real network call throw. This document covers the manual checks that sit
alongside the automated ones.

## Contents

1. [Manual Project Foundation Testing (dev/test-only)](#1-manual-project-foundation-testing-devtest-only)

## 1. Manual Project Foundation Testing (dev/test-only)

| Functionality       | How to simulate/test                                                                                                                                                      | Expected output                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Fresh install       | Clone the repo into a new folder and run `npm ci`.                                                                                                                        | Dependencies install from `package-lock.json` with no errors and no changes to the lockfile.           |
| Lint                | Run `npm run lint`. Then add a type error (for example `const n: number = 'x';`) to `src/core/index.ts`, rerun, and revert.                                               | Passes on a clean tree. With the type error, `lint:types` fails and `npm run lint` exits non-zero.     |
| Tests offline       | Disconnect from the network (disable Wi-Fi or unplug the cable) and run `npm test`.                                                                                       | All tests pass. No test needs the network.                                                             |
| Network guard       | In a scratch test under `test/`, call `fetch('https://example.com')`. Then in a second scratch test call `vi.stubGlobal('fetch', ...)` before `fetch`. Delete both after. | The first throws `Real network access is blocked in tests: fetch https://example.com`. The stub works. |
| Core boundary       | Add `import L from 'leaflet';` to `src/core/index.ts` and run `npm run lint`. Revert after.                                                                               | `lint:eslint` fails with "src/core must stay pure: no DOM, network, React, Leaflet or Supabase".       |
| Line endings (CRLF) | On Windows, check out the repo and run `git ls-files --eol`, or open a file in an editor that shows line endings.                                                         | Text files show `i/lf w/lf`. No file is checked out with CRLF.                                         |
| CI                  | Open a pull request against `main`.                                                                                                                                       | The PR shows the `CI` checks for all three matrix jobs, and they pass.                                 |
