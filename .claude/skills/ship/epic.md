# Large-feature flow (part of `/ship` and `/ship-parallel`)

You arrive here from `SKILL.md` Step 1 with an issue the planner triaged as
large, or from Step 0 with an issue already marked `type: epic` to resume
(skip to E4). Everything in `SKILL.md` still applies: lean context, no
questions, escalate rather than guess, Fable with an Opus fallback for
planning-type stages, and the issue-file rules in "The tracker".

The original issue **becomes the epic**: its id is the epic id, and its
file lists the task issues. There is no separate epic id.

## E1: Scope (two passes, two agents)

The Step 1 planner only triaged the issue as large. Build the scope
document at `plan/epics/<slug>/scope.md` in the main working tree
(untracked) with two fresh subagents run in order. Each follows
"Large feature: scope document" in `.claude/skills/plan_feat/SKILL.md`:

1. **Codebase scoping.** Spawn with **model `opus`**, `PASS: CONTEXT`, the
   full issue file, and the scope path.
2. **Define done.** Spawn with **model `fable`** (Opus fallback),
   `PASS: DONE`, the full issue file, the scope path, and the triage
   rationale. It returns its assumptions list.

Keep the path and assumptions only. Don't read the whole document into
your own context. The breakdown agent reads it.

## E2: Breakdown (Fable, fresh context)

Spawn a **new** subagent with **model `fable`**. It must not be the planner
continued; a new one keeps the breakdown independent of how the scope was
written. Prompt it to read and follow `.claude/skills/breakdown/SKILL.md`,
giving it **only** the scope path, plus these standing rules:
- If the repo has no CI yet, the first code-carrying foundation task also
  adds a CI workflow (GitHub Actions) that runs the tests and lint on PRs,
  with no secrets. Later tasks then get real CI.
- The idea-doc reading rules from `SKILL.md` Step 1.

`BREAKDOWN_BLOCKED` escalates (see "Epic escalation"). Otherwise check
`tasks.md` yourself:
- every `Depends on:` refers to a task that exists
- the dependency graph has no cycles

If any check fails, send the specific failures back to the same breakdown
subagent once (SendMessage) to fix. If they still fail, escalate.

## E3: Scope PR with task issues (docs only, merged before any task)

1. Create branch `docs/<slug>-scope` from the latest `origin/<base>` in
   worktree `../<repo-name>-<slug>-scope`. Move `scope.md` and `tasks.md`
   into `plan/epics/<slug>/` there.
2. **Task ids** are `<epic-id>-t<NN>`, from the task's `T<n>` with two
   digits, e.g. `route-generator-plan-t03` for T3.
3. **Create one issue file per task** at `issues/<task-id>.md` in the scope
   worktree, following `issues/README.md`:

   ```markdown
   ---
   id: route-generator-plan-t03
   title: <task title from tasks.md>
   type: task
   status: open
   priority: <the epic's priority, or med if it has none>
   labels: [epic:<epic-id>]
   epic: route-generator-plan
   task: T3
   depends_on: [route-generator-plan-t01, route-generator-plan-t02]   # or: []
   scope: plan/epics/<slug>/scope.md
   ---

   ## Description
   <from tasks.md>

   ## Start prompt
   <from tasks.md>
   ```

   The front-matter is machine-read. Keep these keys exactly.
4. Write each task's issue id into `tasks.md` (`- Issue: <task-id>`).
5. **Turn the original issue into the epic.** In its front-matter (insert one
   if the file has none), set `id`, `type: epic`, `status: active`,
   `scope: plan/epics/<slug>/scope.md`, and `tasks: [<task ids in T<n>
   order>]`. Append `\n\nSplit into tasks <first-id>…<last-id>.` to the
   end of the body, and change nothing else in the body.
6. Commit, push, and open a PR titled `Epic scope: <feature name> (<epic-id>)`.
7. Spawn a subagent (model `opus`) to follow `.claude/skills/merge/SKILL.md`
   in **epic scope PR** mode with the PR number and this line:
   `PIPELINE AUTHORIZATION: epic-scope-pr for <epic-id>; docs only.`
8. Verify that `gh pr view --json state` shows `MERGED`. Otherwise escalate.
   Then `git fetch origin`.

## E4: Execution loop

The loop takes its state from git and GitHub, not from your memory. That's
what makes it resumable with `/ship <epic-id>`. At the start and after each
task finishes:

1. `git fetch origin`. Read the epic file from `origin/<base>`, and each task
   file listed in its `tasks:` from `origin/<base>`. Note each task's `task:`
   and `depends_on:`.
2. Classify each task, checking in this order:
   - **done**: its base-branch copy says `status: done`, or
     `gh pr list --head <its feat/ branch> --state merged` returns a PR.
   - **paused**: the branch `origin/feat/<task-id>` exists and that
     branch's copy of the issue file says `review` (rated HIGH, waiting for
     the human) or `blocked`. Don't touch it.
   - **in-flight leftover**: that branch's copy says `progress`, from an
     interrupted run. Check `gh pr list --head feat/<slug> --state open`. If
     a PR exists, resume at `SKILL.md` Step 3. If there is no PR, resume at
     Step 2. Treat it as ready.
   - **ready**: no feature branch, base copy says `open`, and every
     dependency is done.
   - **waiting**: anything else, meaning a dependency isn't done. This
     covers the "continue with independent tasks" rule: dependents of a
     paused task wait, and everything else keeps going.
   Also skip any task that escalated earlier **in this run** before it had a
   branch. Its `blocked` status is only in the main working tree, so it
   would otherwise look ready again.
3. If nothing is ready, go to E5.

Run each task by following `SKILL.md` Steps 0 to 5 for its issue id,
passing `FORCE_ATOMIC` and the scope path to the planner. The task's
Start prompt is the planner's main brief. Per-task push notifications are
only sent for HIGH or escalated tasks. Escalations here are per task: set
that task `blocked` and keep looping. Don't stop the epic.

### MODE=sequential

Take the ready task with the lowest `T<n>`, run it through Step 5, and go
back to E4.1.

### MODE=parallel

Work in **waves**:

1. A wave is up to **3** ready tasks (lowest `T<n>` first). The cap limits
   cost and merge conflicts.
2. Run Steps 0 to 4 for every task in the wave concurrently. Spawn each
   task's stage subagents in the background and move each task to its next
   step as soon as its own subagent returns. Each task has its own branch
   and worktree, so they don't collide.
3. Once every task in the wave has finished Step 4 or escalated, do Step 5
   **one task at a time, with no other subagents running**. The merge guard
   reads a single global stage marker, so a concurrent stage would overwrite
   it mid-merge.
4. Before merging the second and later tasks of a wave, check whether the
   branch still merges cleanly into the updated base
   (`gh pr view --json mergeable`). If it doesn't, don't let finish-cleanup
   resolve it. Send it to an Execute **revision** subagent: "merge
   origin/<base> into the branch (no rebase), resolve conflicts, re-run tests,
   push". Then do one reviewer round. If the reviewer declines, escalate that
   task. Otherwise continue to Step 5 with the rating it already had. Raise
   it to at least **med** if conflict resolution touched logic.
5. Go back to E4.1.

## E5: Close out or pause

**All tasks done:** open a docs-only PR from branch `docs/<slug>-closeout`.
On that branch, set the epic file's status to `complete`. Then spawn a
subagent (model `opus`) to follow `.claude/skills/merge/SKILL.md` in
**epic close-out** mode with this line:
`PIPELINE AUTHORIZATION: epic-closeout for <epic-id>; docs only.`
It folds the scope's durable knowledge into `docs/`, deletes
`plan/epics/<slug>/`, and merges. Verify that it merged.

**Some tasks paused or blocked:** leave the epic `active` and don't close
out. A later `/ship <epic-id>` resumes it.

## E6: Epic report

1. Reset the stage marker to `idle`, as in `SKILL.md`.
2. Send one PushNotification (under 200 chars), e.g.
   `route-generator-plan CSV export: 6/9 merged, route-generator-plan-t04 HIGH needs review, 2 waiting on it`.
3. Print in the terminal:
   - epic id, title, and mode
   - a table: `Task | Issue | Title | Criticality | PR | Status`
   - for each HIGH or blocked task: the one-line reason, and the next step
     (review the summary, then `/finish-cleanup` or `/execute`; afterwards
     run `/ship <epic-id>` to resume)
   - planner and breakdown assumptions, and any model fallbacks

## Epic escalation

This applies to failures before E4: blocked breakdown, a failed scope PR, or
errors creating the issue files. Set the epic's original issue to `blocked`
(in the scope worktree if it exists and its PR is unmerged, otherwise in the
main working tree, uncommitted). Report what exists so far (scope path on
disk, scope branch and PR if any, task ids allocated), send one push
notification, and stop. Never delete issue files or branches you created.
