# Pipeline handoff: where to pick up

Last updated: 2026-11-30, after the first `/ship-parallel route-generator-plan` run.

This is the note for the next agent session. The durable state lives in git and
GitHub (issue files, branches, PRs). This file explains it and lists the things
that aren't obvious from the repo. Update it at the end of each run, and delete
it once the epic is complete.

## TL;DR

The epic `route-generator-plan` is **paused at task T1**, waiting for a human
review. **Nothing resumes until two PRs are dealt with**, in this order:

1. **PR #1** (`chore/ship-idea-docs`): pipeline skill changes. Merge it first.
2. **PR #3** (`feat/route-generator-plan-t01`): T1, rated HIGH. The human
   reviews it, then merges it with `/finish-cleanup` or sends it back with
   `/execute`.

Then run `/ship-parallel route-generator-plan` to resume the epic.

## Current state

| Item | State |
|---|---|
| Idea doc | `issues/route-generator-plan.md` (now `type: epic`, `status: active`) |
| Scope | `plan/epics/route-generator-plan/scope.md` on `main` (merged in PR #2). §7 holds 33 `ASSUMED:` decisions, including the stack. |
| Tasks | `plan/epics/route-generator-plan/tasks.md`, plus `issues/route-generator-plan-t01.md` … `-t24.md` on `main` |
| T1 | PR #3 open, reviewer APPROVED in round 1, CI 6/6 green, **criticality HIGH**, issue status `review` on its branch |
| T2–T24 | `open`. They all depend on T1 directly or indirectly. |
| Merged | 0 / 24 |

T1 is HIGH because it adds CI and env config (`.github/workflows/ci.yml`,
`.env.example`), and because one acceptance criterion was only checked by
hand. The summary is at `docs/summaries/PR3_route-generator-plan-t01.md` on
the PR branch. Its "Anything the human should check" items are:
- turn on branch protection on `main` requiring the `CI` check (also in `docs/TODO.md`)
- `npm run lint` failing on each sub-check was verified by hand only
- "tests pass offline" relies on the network guard, never run with the network off
- the actions are pinned to `@v4` tags rather than commit SHAs (a policy choice)

## What PR #1 changes (and why it must merge first)

- `/ship` takes free-form **idea docs** as issues. The id is the file stem,
  front-matter is optional and inserted by the pipeline, branches are
  `feat/<id>`, and epic tasks are `issues/<epic-id>-tNN.md`. See
  `issues/README.md`.
- **The merge-guard hook was broken.** `.claude/hooks/guard-merge.sh` needed
  `jq`, which isn't installed on this machine, so it allowed every merge. It
  now falls back to matching the raw payload and blocks when in doubt.
- **"CI green" substitute.** While a repo has no CI, the executor posts a
  **Local checks** section in the PR (head SHA, commands, results), and the
  reviewer checks that instead. This matters less now, because T1 adds real CI.
- The breakdown's standing rule: the first foundation task adds CI.
- Guardrail: no stage creates external or paid resources or writes secrets.

Feature worktrees branch from `origin/main`. Until PR #1 merges, their copies of
`.claude/` are the old versions. During the first run the main checkout stayed
on `chore/ship-idea-docs`, so the stage agents read the new skills from there,
and the reviewer was given the Local-checks rule in its prompt.

## Resuming: what the epic loop will do

`/ship-parallel route-generator-plan` reads the epic file from `origin/main`
and classifies each task (see `.claude/skills/ship/epic.md`, E4).

Once T1 has merged, the ready tasks are T2, T3, T5, T9, T15 and T20. They run
in waves of 3, lowest `T<n>` first: wave 1 is T2, T3 and T5. Dependency lines
are in `tasks.md`.

Tasks to expect pauses on:
- **T19** (Supabase migration and RLS) and **T20** (magic-link sign-in) were
  pre-flagged high risk.
- **T8** (research milestone) can stop the epic. Its decision **D5** says to
  halt if OSM footpath coverage is unusable. If the T8 PR says D5 = stop, the
  research-dependent tasks T22 and T23 must not proceed. Escalate to the human.

## Local machine notes

- The main checkout is on `chore/ship-idea-docs` and has an **untracked copy
  of `plan/epics/route-generator-plan/`**. It is identical to what is on
  `main`. Delete it before checking out `main`, or git refuses to overwrite it.
  The guard hook blocks `rm … plan/` outside the finish-cleanup stage, so the
  human may have to delete it by hand.
- The worktree `../route-gen-route-generator-plan-t01` exists for T1.
  finish-cleanup removes it after the merge.
- `.claude/state/` is excluded locally through `.git/info/exclude`, and T1's
  `.gitignore` also covers it. The stage marker is currently `idle`.
- SSH to github.com timed out once during the run, so `git fetch` failed. A
  retry worked. `gh` (HTTPS) kept working throughout.
- The machine has Docker 29.9, Node 26.12 and npm 11.20, but no `jq` and no
  Python.

## Human-only setup (the pipeline will not do these)

- Create a Supabase project and put its URL and anon key in `.env`. This is
  needed to use T18–T21 for real. Tests don't need it.
- Turn on branch protection on `main` requiring the `CI` check.
- Choose hosting (HTTPS) for the web app eventually. This is not part of any
  task yet.
