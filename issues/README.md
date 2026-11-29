# Issues

This folder is the project's issue tracker. Each issue is one markdown file,
`issues/<ID>.md`. `/ship` and `/ship-parallel` read and update these files.

## Creating an issue

1. Pick the next id: the prefix `RG`, then one more than the highest number
   already in this folder, e.g. `RG-001`, `RG-002`.
2. Copy the template below into `issues/<ID>.md` and fill in the title and
   description.
3. Commit and push it to the base branch (`dev` if it exists, otherwise
   `main`). `/ship` only reads issues from `origin/<base>`.
4. Run `/ship <ID>`.

```markdown
---
id: RG-001
title: Short imperative title
type: issue
status: open
priority: med
labels: []
---

## Description
What you want, why, and how you would check that it works. The more
concrete this is, the fewer assumptions the planner has to make.
```

## Front-matter

| Key | Values | Notes |
|---|---|---|
| `id` | `RG-001` | Must match the file name. |
| `title` | text | |
| `type` | `issue`, `epic`, `task` | `/ship` turns a large `issue` into an `epic` and creates `task` files for it. |
| `status` | `open`, `progress`, `review`, `blocked`, `done` (epics: `active`, `complete`) | Set by the pipeline. See below. |
| `priority` | `low`, `med`, `high` | Copied onto an epic's tasks. |
| `labels` | list | Free-form. Epic tasks get `epic:<slug>`. |
| `blocked_reason` | text | Only present while `status: blocked`. |
| `epic`, `task`, `depends_on`, `scope` | | Task files only. Written by `/ship`. |
| `tasks`, `scope` | | Epic files only. Written by `/ship`. |

## Where status lives

`/ship` never pushes to the base branch. So:

- On the **base branch**, an issue is `open` until its PR merges.
  finish-cleanup sets `done` inside that PR.
- While work is **in flight**, the status (`progress`, `review` when rated
  HIGH, `blocked`) is in the copy of the file on the issue's
  `feat/<id>-…` branch.
- If something fails before a branch exists, `/ship` writes `blocked` to the
  file in your main working tree and leaves it uncommitted.

Epics resume from this state: `/ship <epic-id>` checks each task's file on
the base branch and on its feature branch, plus its PR on GitHub.
