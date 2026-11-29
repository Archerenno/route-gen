# Large-feature flow (part of `/ship` and `/ship-parallel`)

You arrive here from `SKILL.md` Step 1 with a scope document written by the
planner, or from Step 0 with an epic id to resume (skip to E5). Everything
in `SKILL.md` still applies: lean context, no questions, escalate rather
than guess, Fable with an Opus fallback for planning-type stages.

## E1: Scope (two passes, two agents)

The Step 1 planner only triaged the ticket as large. Build the scope
document at `plan/epics/<slug>/scope.md` in the main working tree
(untracked) with two fresh subagents run in order. Each follows
"Large feature: scope document" in `.claude/skills/plan_feat/SKILL.md`:

1. **Codebase scoping.** Spawn with **model `opus`**, `PASS: CONTEXT`, the
   full Orbit issue, and the scope path.
2. **Define done.** Spawn with **model `fable`** (Opus fallback),
   `PASS: DONE`, the full Orbit issue, the scope path, and the triage
   rationale. It returns its assumptions list.

Keep the path and assumptions only. Don't read the whole document into
your own context. The breakdown agent reads it.

## E2: Breakdown (Fable, fresh context)

Spawn a **new** subagent with **model `fable`**. It must not be the planner
continued; a new one keeps the breakdown independent of how the scope was
written. Prompt it to read and follow `.claude/skills/breakdown/SKILL.md`,
giving it **only** the scope path.

`BREAKDOWN_BLOCKED` escalates (see "Epic escalation"). Otherwise check
`tasks.md` yourself:
- every `Depends on:` refers to a task that exists
- the dependency graph has no cycles
- each task's Description plus Start prompt fits in 3,800 characters

If any check fails, send the specific failures back to the same breakdown
subagent once (SendMessage) to fix. If they still fail, escalate.

## E3: Orbit setup

Do these in order, and don't create anything until step 1 is done.

1. **Sprint.** `orbit_list_sprints` with `status: active`, and take the
   newest. If none is active, take the newest `planned` sprint and flag it in
   the report. If there are none at all, carry on without a sprint and flag it.
2. **Epic.** `orbit_create_epic`: title = the feature name, board `dev`,
   status `active`, and a summary (≤1,200 chars) of scope §1 ending with
   `Scope: plan/epics/<slug>/scope.md`.
3. **Tasks.** Create one issue per task in **dependency order** (a task's
   dependencies first), so each description can cite real ids. For each one,
   `orbit_create_issue` with `epicId`, the task title, `issueType: Task`,
   `status: brief`, the parent issue's priority, labels `["epic:<slug>"]`,
   and this description:

   ```
   Epic task: T<n>
   Depends on: DEV-031, DEV-032        (or: none)
   Scope: plan/epics/<slug>/scope.md

   ## Description
   <from tasks.md>

   ## Start prompt
   <from tasks.md>
   ```

   The first three lines are machine-read. Keep them exactly like this.
4. Write each task's Orbit id into `tasks.md` (`- Orbit: DEV-031`).
5. `orbit_add_epic_to_sprint` with the sprint from step 1, if there is one.
6. **Close the parent issue.** `orbit_update_issue`: append
   `\n\nSplit into epic <EPC-id>: <first-id>…<last-id>.` to its existing
   description, and set status `done`.

## E4: Scope PR (docs only, merged before any task)

1. Create branch `docs/<slug>-scope` from the latest base in worktree
   `../<repo-name>-<slug>-scope`. Move `scope.md` and `tasks.md` into
   `plan/epics/<slug>/` there, commit, push, and open a PR titled
   `Epic scope: <feature name> (<EPC-id>)`.
2. Spawn a subagent (model `opus`) to follow `.claude/skills/merge/SKILL.md`
   in **epic scope PR** mode with the PR number and this line:
   `PIPELINE AUTHORIZATION: epic-scope-pr for <EPC-id>; docs only.`
3. Verify that `gh pr view --json state` shows `MERGED`. Otherwise escalate.

## E5: Execution loop

The loop takes its state from Orbit, not from your memory. That's what makes
it resumable with `/ship <EPC-id>`. At the start and after each task
finishes:

1. `orbit_list_issues` with `epicId`. Parse each description's
   `Epic task:` and `Depends on:` lines.
2. Classify each task:
   - **done**: merged.
   - **paused**: status `review` (rated HIGH, waiting for the human) or
     `blocked`. Don't touch it.
   - **ready**: status `brief`, and every dependency is `done`.
   - **in-flight leftover**: status `progress` from an interrupted run.
     Check `gh pr list --head feat/<slug> --state open`. If a PR exists,
     resume at `SKILL.md` Step 3. If the branch exists but has no PR, resume
     at Step 2. Otherwise restart at Step 1. Treat it as ready.
   - **waiting**: anything else, meaning a dependency isn't done. This
     covers the "continue with independent tasks" rule: dependents of a
     paused task wait, and everything else keeps going.
3. If nothing is ready, go to E6.

Run each task by following `SKILL.md` Steps 0 to 5 for its Orbit issue id,
passing `FORCE_ATOMIC` and the scope path to the planner. The ticket's
Start prompt is the planner's main brief. Per-task push notifications are
only sent for HIGH or escalated tasks. Escalations here are per task: set
that task `blocked` and keep looping. Don't stop the epic.

### MODE=sequential

Take the ready task with the lowest `T<n>`, run it through Step 5, and go
back to E5.1.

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
5. Go back to E5.1.

## E6: Close out or pause

**All tasks done:** open a docs-only PR from branch `docs/<slug>-closeout`
and spawn a subagent (model `opus`) to follow
`.claude/skills/merge/SKILL.md` in **epic close-out** mode with this line:
`PIPELINE AUTHORIZATION: epic-closeout for <EPC-id>; docs only.`
It folds the scope's durable knowledge into `docs/`, deletes
`plan/epics/<slug>/`, and merges. Verify that it merged, then set the epic
status to `complete` (`orbit_update_epic`).

**Some tasks paused or blocked:** leave the epic `active` and don't close
out. A later `/ship <EPC-id>` resumes it.

## E7: Epic report

1. Reset the stage marker to `idle`, as in `SKILL.md`.
2. Send one PushNotification (under 200 chars), e.g.
   `EPC-07 CSV export: 6/9 merged, DEV-034 HIGH needs review, 2 waiting on it`.
3. Print in the terminal:
   - epic id, title, sprint (or the fallback that was used), and mode
   - a table: `Task | Orbit id | Title | Criticality | PR | Status`
   - for each HIGH or blocked task: the one-line reason, and the next step
     (review the summary, then `/finish-cleanup` or `/execute`; afterwards
     run `/ship <EPC-id>` to resume)
   - planner and breakdown assumptions, and any model fallbacks

## Epic escalation

This applies to failures before E5: blocked breakdown, Orbit setup errors,
or a failed scope PR. Set the parent issue to `blocked`. Report what exists so
far (epic id, created tasks, the scope path on disk), send one push
notification, and stop. Never delete Orbit items you created.
