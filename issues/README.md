# Issues

This folder is the project's issue tracker. Each issue is one markdown file
in `issues/`. `/ship` and `/ship-parallel` read and update these files.

## Creating an issue

1. Write an **idea doc** at `issues/<short-kebab-name>.md`. The file name
   (without `.md`) is the issue id, e.g. `issues/route-generator-plan.md` is
   `route-generator-plan`. `issues/route-generator-plan.md` is the reference
   example of the format.
2. Commit and push it to the base branch (`dev` if it exists, otherwise
   `main`). `/ship` only reads issues from `origin/<base>`.
3. Run `/ship <id>` (or `/ship-parallel <id>`). You can add a note after the
   id, and it is passed to the planner.

## Idea doc format

Free-form markdown, no front-matter needed. Use whichever of these sections
fit, in this order:

| Section | How the pipeline reads it |
|---|---|
| `# <Name>: Idea Doc`, plus a "Last updated" line | Title. |
| The idea / Core experience / Day 1 features | What to build. |
| How it works (e.g. "How routes are created") | Required approach. Where you leave a choice open on purpose, the planner makes it. |
| Requirements (e.g. "Running-specific requirements") | Hard requirements. |
| Scope | Platform, regions, limits. |
| Backlog | **Not built.** Only kept in mind where that costs nothing. |
| Out of scope | **Not built.** |
| Decisions log | Decided rows are fixed requirements, not reopened. |
| Open questions | Become recorded assumptions. |
| First milestone | Done first. In an epic it becomes the first task(s), and later tasks depend on it. |
| Risks | Carried into the plan or scope. |
| Rough size | A hint for size triage. |

## Front-matter (written by the pipeline)

You don't write front-matter. The first time `/ship` records a status, it
inserts a block at the very top of the file and leaves your text alone:

| Key | Values | Notes |
|---|---|---|
| `id` | file stem | |
| `type` | `issue`, `epic`, `task` | A large `issue` becomes an `epic`, and `/ship` creates `task` files for it named `<epic-id>-t01.md`, `-t02.md`, … |
| `status` | `open`, `progress`, `review`, `blocked`, `done` (epics: `active`, `complete`) | No front-matter means `open`. |
| `priority` | `low`, `med`, `high` | Optional. |
| `labels` | list | Epic tasks get `epic:<epic-id>`. |
| `blocked_reason` | text | Only present while `status: blocked`. |
| `epic`, `task`, `depends_on`, `scope` | | Task files only. |
| `tasks`, `scope` | | Epic files only. |

## Where status lives

`/ship` never pushes to the base branch. So:

- On the **base branch**, an issue is `open` until its PR merges.
  finish-cleanup sets `done` inside that PR.
- While work is **in flight**, the status (`progress`, `review` when rated
  HIGH, `blocked`) is in the copy of the file on the issue's `feat/<id>`
  branch.
- If something fails before a branch exists, `/ship` writes `blocked` to the
  file in your main working tree and leaves it uncommitted.

Epics resume from this state: `/ship <epic-id>` checks each task's file on
the base branch and on its feature branch, plus its PR on GitHub.
