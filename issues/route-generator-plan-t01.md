---
id: route-generator-plan-t01
title: "Project foundation: TypeScript npm package, Vitest, ESLint/Prettier/tsc lint, repo hygiene files, docs skeleton and GitHub Actions CI"
type: task
status: progress
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T1
depends_on: []
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Greenfield repo (scope §2.1). This task sets the conventions every later task inherits (§3.1 tooling, §3.9, §2.7, §6 "Repo and tooling") and adds real CI so later PRs are gated.

Delivers: single-package `package.json` (TypeScript, ES modules, Node LTS engines), `tsconfig.json`, Vitest config with a global test setup that stubs `fetch` and fails loudly on any real network request, ESLint (typescript-eslint) with an import-boundary rule forbidding `src/core/**` from importing DOM, network, React, Leaflet or Supabase modules, Prettier config, `npm test` and `npm run lint` (lint = eslint + `tsc --noEmit` + `prettier --check`), `.gitignore` (node_modules, `.env`, `data/raw/`, `data/build/`), `.gitattributes` (LF for text and fixtures), `.env.example` with placeholders for every var in §3.7 (no real values, never a service-role key), `.github/workflows/ci.yml` (push and pull_request, Node LTS, `npm ci`, `npm run lint`, `npm test`, no secrets, no data download), `docs/TESTING_AND_EVALUATION.md` and `docs/TODO.md` in the shape §2.7 describes, and a README setup section. Placeholder dirs `src/core/`, `src/app/`, `scripts/`, `test/` with one trivial smoke test.

Acceptance: `npm ci && npm run lint && npm test` pass offline on Windows and in CI; a test proves the network guard throws; a test (or lint fixture) proves the core boundary rule fires; workflow file is valid and uses no secrets.

## Start prompt
Goal: set up the repo foundation and CI for a TypeScript route generator. Read scope §2.1, §2.7, §3.1 (tooling line), §3.7 (config list), §3.9, §4 "Testability and maintainability", §6 "Repo and tooling" and "Windows development machine".
Constraints: scripts must be Node, not POSIX shell (Windows + Linux CI). No secrets, no external resources. Keep dependencies to what tooling needs (typescript, vitest, eslint + typescript-eslint, prettier); React/Vite/Leaflet come in T15, jsdom too.
Not in this task: any app, graph or routing code (T2+), Vite/React setup (T15), Supabase (T18-T20).

