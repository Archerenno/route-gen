The files above contain the prompts (under skills and agents) and the hook is just for blocking merges until the workflow is at the correct point in the workflow which means it can be easily removed if needed. The settings.json are just declaring it as an available tool. Also for a conceptual overview, its a bit messy but the drawing below is how I planned the interaction between the diff agents:
<img width="1150" height="1530" alt="image" src="https://github.com/user-attachments/assets/6180cbe8-5565-4c4c-82c7-9016937b5c6a" />


## One-command pipeline: `/ship <issue-id>`

There is no external tracker. Issues are markdown files in `issues/` (format and template in `issues/README.md`). Write one, commit and push it, then run `/ship route-generator-plan`.

`/ship route-generator-plan` runs the whole flow with nobody watching: it reads `issues/route-generator-plan.md`, plans it (on Fable, falling back to Opus), executes, loops review→revise up to 3 times, writes the summary with a **low / med / high** criticality rating, and then:
- **low / med**: runs finish-cleanup, which marks the issue `done` inside the PR and merges.
- **high**, or any stage that blocks: stops before merging and marks the issue `review` or `blocked` on its feature branch so you can look at it.

Either way it sends a push notification and prints `CRITICALITY: ...` at the end. The rating rubric is in `skills/summarize/SKILL.md`.

Run it from:
- **Laptop:** `claude "/ship route-generator-plan"` in the project repo.
- **Phone:** start a Claude Code session on the project repo in the Claude app (cloud), or connect via Remote Control to a session on your laptop, and send `/ship route-generator-plan`. The issue file must already be pushed.

### Large features → epics

The planner first sorts each issue by size. A **large** feature isn't planned as one PR:
1. An Opus agent maps the codebase integration points, then a Fable agent defines the finished feature at both outcome and technical level, together producing `plan/epics/<slug>/scope.md`.
2. A fresh Fable agent that sees only that document splits it into atomic tasks, each with an id, title, description, dependencies and start prompt (`tasks.md`, see `skills/breakdown/SKILL.md`).
3. `/ship` turns the original issue into the epic (`type: epic`) and creates one `issues/<ID>.md` per task, with its dependencies in the front-matter.
4. The scope, tasks and new issue files merge to the base branch in a docs-only PR. Each task then runs through the normal single-issue pipeline, and a task only starts once all its dependencies have merged. A HIGH task pauses only the tasks that depend on it.
5. When every task has merged, a close-out PR marks the epic `complete`, folds the scope into `docs/` and deletes `plan/epics/<slug>/`.

- `/ship <id>`: epic tasks run **one at a time**.
- `/ship-parallel <id>`: independent tasks run **concurrently** (waves of up to 3, merged one by one).
- `/ship <epic-id>` (or `/ship-parallel <epic-id>`) **resumes** an epic, e.g. after you've reviewed and merged a HIGH task with `/finish-cleanup`. Progress is read from the issue files and PR state, so nothing has to stay in memory between runs.
