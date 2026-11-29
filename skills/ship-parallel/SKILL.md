---
name: ship-parallel
description: Same as /ship, but tasks inside a large-feature epic that don't depend on each other run concurrently, in waves of up to 3. Atomic issues behave exactly like /ship. Usage: /ship-parallel DEV-012 | /ship-parallel EPC-07
argument-hint: <orbit-issue-id | orbit-epic-id>
disable-model-invocation: true
model: opus
---

Read `.claude/skills/ship/SKILL.md` and follow it exactly with
`MODE=parallel`. Wherever it or `.claude/skills/ship/epic.md` branches on
mode, take the parallel path. `$ARGUMENTS` is the Orbit id to pass through.
