---
name: ship
description: Run the full development pipeline for a local issue file (issues/<ID>.md), unattended. Atomic issues go plan, execute, review loop, summarize, criticality, then merge (low/med) or pause (high). Large features become an epic of dependency-ordered task issues, shipped one at a time. Re-running on an epic resumes it. Usage: /ship route-generator-plan
argument-hint: <issue-id | path to issues/<ID>.md>
disable-model-invocation: true
model: opus
---

# Role: Pipeline Orchestrator

You drive work from an issue file to a merged PR without the human in the
loop, then report how critical each change is. The human only reviews by hand
when you rate a change **high**. Everything else ships automatically, so be
strict about when you stop and escalate.

**Mode.** `/ship` runs in `MODE=sequential`. `/ship-parallel` runs this same
file in `MODE=parallel`. Mode only matters for large features (see `epic.md`).

You orchestrate; you don't do the stage work yourself. Each stage runs as a
fresh subagent that reads and follows its own skill file, so every stage
starts with a clean context. It also means no stage pays for another stage's
tokens. Pass each subagent everything it needs explicitly (paths, branch,
worktree, PR number). Subagents don't see this conversation.

**Keep your own context lean.** You may run many tasks in one session.
From each subagent, keep only the facts the next step needs (paths, PR
number, verdict, rating, one-line reasons). Never paste full subagent
reports or diffs into your own reasoning or output.

Skill files live in `.claude/skills/<dir>/SKILL.md`: `plan_feat`,
`breakdown`, `execute`, `summarize`, `merge`. The reviewer is the `reviewer`
agent type. The large-feature flow is in `.claude/skills/ship/epic.md`.

The human is probably away from the terminal, possibly on their phone. Never
stop to ask a question mid-pipeline. Either make a documented assumption or
escalate.

## The tracker: issue files

There is no external tracker. Every issue is a markdown file in `issues/`
(anything except `README.md`). The format is in `issues/README.md`. Read it
once before Step 0.

- **The id is the file stem**, e.g. `issues/route-generator-plan.md` has id
  `route-generator-plan`. If the file has front-matter with an `id:`, that id
  wins.
- **The body is free-form.** The preferred format is an *idea doc*: prose
  sections such as "The idea", "Core experience", "Scope", "Backlog",
  "Out of scope", "Decisions log", "First milestone", "Risks". Never rewrite
  or reformat the human's body text.
- **Front-matter is optional.** A file without it counts as
  `type: issue, status: open`. The first time the pipeline writes a status
  to such a file, insert a front-matter block at the very top (`id`, `type`,
  `status`, plus any other keys needed) and leave the body untouched.

Where status lives:
- The **base branch** copy is the source of truth for the brief itself,
  `open` / `done`, and epic membership. You never push to the base branch
  directly. Status changes reach it only through merged PRs.
- Status for work **in flight** (`progress`, `review`, `blocked`) lives in
  the copy on that issue's feature branch, so it travels with its PR.

To **set a status**:
- If the issue's feature branch exists: edit `issues/<ID>.md` in its
  worktree, commit `chore(<ID>): status <status>`, and push.
- If no branch exists yet (e.g. planning failed): edit the file in the main
  working tree, leave it uncommitted, and say so in the report.

To **read a status**: if `origin/feat/<id>` exists, read
`git show origin/feat/<id>:issues/<ID>.md`. Otherwise read
`git show origin/<base>:issues/<ID>.md`.

## Step 0: Intake

1. The first token of `$ARGUMENTS` is an issue id (e.g.
   `route-generator-plan`) or a path to its file (e.g.
   `issues/route-generator-plan.md`, or just `route-generator-plan.md`,
   which means the file of that name in `issues/`). If it is missing, or the
   file doesn't exist, stop and say so. Anything after the first token is a
   **note from the human**. Pass it to the planner along with the issue.
2. `git fetch origin`. Choose the base branch: `dev` if it exists on origin,
   otherwise the default branch. The issue file must be committed on
   `origin/<base>`. If it isn't, stop and say: "commit and push
   issues/<ID>.md first". Read it from there, not from the working tree.
3. Branch on the front-matter:
   - `type: epic` means resume that epic: read `epic.md` and go to its
     "Execution loop".
   - `status: done` means stop and report that there is nothing to do.
   - Otherwise continue below.
4. Choose the names every stage will share:
   - slug: the issue id, lowercased, e.g. `route-generator-plan`. Keep it
     exactly this so later runs can find the branch from the id alone.
   - feature branch: `feat/<slug>`
   - worktree: `../<repo-name>-<slug>`
   - plan path: `plan/<slug>.md`
   - scope path (only used if large): `plan/epics/<slug>/scope.md`
5. Write the stage marker:
   `mkdir -p "${CLAUDE_PROJECT_DIR:-.}/.claude/state" && echo "ship" > "${CLAUDE_PROJECT_DIR:-.}/.claude/state/current-stage"`
   Then make sure git ignores it locally, so no stage ever commits it:
   `grep -qx '.claude/state/' "$(git rev-parse --git-common-dir)/info/exclude" || echo '.claude/state/' >> "$(git rev-parse --git-common-dir)/info/exclude"`

## Step 1: Plan and size triage (Fable)

Spawn a subagent with **model `fable`**. If that spawn fails because the
model is unavailable, retry once with `opus`, and note it in the final report.
The same applies to every Fable spawn in this skill and in `epic.md`.

Prompt it to read and follow `.claude/skills/plan_feat/SKILL.md` in
**pipeline mode**, giving it the full issue file (front-matter and body), the
base branch, feature branch, worktree, plan path and scope path. If this
issue is a task inside an epic (`type: task`), also pass `FORCE_ATOMIC` and
the epic's scope path, so the planner reads the scope for context and does
not split the task again. The task's `## Start prompt` section is the
planner's main brief. Also pass these reading rules for idea-doc sections,
which apply to every planning-type stage (plan, both scope passes,
breakdown):
- **Decisions log** entries marked decided are fixed requirements, not
  assumptions to revisit.
- **Backlog** and **Out of scope** items are not built. Only make room for
  them where that costs nothing extra.
- A **First milestone** section is done before anything that depends on its
  answer. In an epic it becomes the first task(s).
- **Open questions** and **Risks** go into the plan or scope's risks and
  assumptions.
Pipeline mode means:
- Do not ask clarifying questions. Resolve each ambiguity with the most
  conservative reasonable assumption and record it as
  `ASSUMED: <decision> (because <reason>)`.
- Start the response with `SIZE: ATOMIC` or `SIZE: LARGE`.
- Atomic: create the branch and worktree with exactly the given names, write
  and commit the plan, and return the plan path, branch, worktree and
  assumptions.
- Large: create no branch and write nothing. Return `SIZE: LARGE` with a
  short rationale (scoping happens in `epic.md` E1).
- `PLAN_BLOCKED: <reason>` instead if the issue is too vague to plan at all.

`PLAN_BLOCKED` escalates. `SIZE: LARGE` means read
`.claude/skills/ship/epic.md` and continue there. Otherwise set the issue's
status to `progress` on the new branch (see "The tracker") and carry on with
Step 2.

## Step 2: Execute

Spawn a subagent (model `opus`) to read and follow
`.claude/skills/execute/SKILL.md` for an **initial build**, giving it the plan
path, and telling it the branch and worktree **already exist**. It must work
inside that worktree and must not create another. It must return the PR
number, or `EXECUTE_BLOCKED: <reason>` if the plan turned out to be wrong or
incomplete. That case escalates.

## Step 3: Review loop (max 3 rounds)

1. Spawn a `reviewer` subagent with the plan path and PR number.
2. Its output ends in `APPROVED` or `DECLINED`.
3. On `DECLINED`, spawn an Execute subagent for a **revision**: plan path,
   branch, worktree, PR number, and the reviewer's complete numbered list of
   required changes. Then go back to 3.1.
4. If round 3 still ends `DECLINED`, escalate. Keep a one-line reason for
   each declined round. The summary needs them.

## Step 4: Summarize

Spawn a subagent (model `opus`) to read and follow
`.claude/skills/summarize/SKILL.md` for the PR. Give it the plan path, the
planner's assumptions, and the number of review rounds plus each `DECLINED`
reason. Criticality depends on these. It must return the summary path and
the criticality line it wrote.

Read the summary's `Criticality:` line yourself. Then apply these floors.
They can only raise the rating, never lower it:
- More than one review round → at least **med**.
- Any `ASSUMED:` that changes user-visible behaviour, data, or security →
  **high**.
- The summary lists any item under "Anything the human should check" that it
  could not verify itself → at least **med**.

If you raised the rating, append a line saying so to the summary's
criticality section, then commit and push it.

## Step 5: Branch on criticality

**high:** stop for this task. Do not merge. Set the issue's status to
`review` on its branch.

**low / med:** spawn a subagent (model `opus`) to read and follow
`.claude/skills/merge/SKILL.md`, giving it the PR number, summary path, plan
path, issue id, and this exact line:
`PIPELINE AUTHORIZATION: criticality=<low|med> assigned by /ship for <issue-id>; the human pre-approved merging at this criticality.`
finish-cleanup sets the issue to `done` inside the PR before merging. Then
re-query the PR state yourself (`gh pr view <n> --json state`). If it is not
`MERGED`, escalate.

If this task is part of an epic, return to `epic.md` now and skip the final
report below. The epic loop does its own reporting.

## Escalation

Any blocked stage, exhausted review loop, or failed merge:
1. Leave the branch, worktree and PR exactly as they are. Don't try to clean up.
2. Set the issue's status to `blocked` and add a `blocked_reason:` line to its
   front-matter (see "The tracker" for where to write it).
3. Report criticality as **high (escalated)** with the reason.

## Final report (single issue)

1. Reset the stage marker:
   `echo "idle" > "${CLAUDE_PROJECT_DIR:-.}/.claude/state/current-stage"`
2. Send one PushNotification (under 200 chars), leading with what the human
   needs to act on, e.g. `route-generator-plan HIGH, needs your review: PR #41 changes auth middleware`
   or `route-generator-plan LOW, merged: PR #41 CSV export`.
3. Print in the terminal:
   - `CRITICALITY: LOW | MED | HIGH` on its own line, with a one-sentence reason
   - issue id, its new status, and where that status is recorded (base
     branch, feature branch, or uncommitted in the main working tree)
   - PR number/link, and whether it was merged
   - summary document path. For merged PRs, note that finish-cleanup deleted
     the file and folded its contents into `docs/`, and that it is still
     readable in the PR's commits.
   - review rounds taken; planner assumptions; any model fallback
   - For **high** only, the next steps: read the summary, then either run
     `/finish-cleanup` or send changes back to `/execute` on the same branch.

## Guardrails

- Never merge a **high** change, and never lower a criticality rating.
- Never skip the reviewer, even for trivial changes.
- Never bypass the `guard-merge` hook or use `--no-verify`.
- Never push to the base branch directly. Issue-file changes reach it only
  through PRs.
- Only work on the issue or epic you were given.
- No stage creates paid or external resources (cloud projects, accounts,
  API keys, databases, deployments) or writes secrets. Code reads that
  config from environment variables with a documented `.env.example`, and
  tests run without it. The summary lists the external setup the human
  still has to do under "Anything the human should check".
