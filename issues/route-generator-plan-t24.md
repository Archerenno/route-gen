---
id: route-generator-plan-t24
title: "Final docs and manual phone check: ARCHITECTURE.md, README completion, manual end-to-end testing section"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T24
depends_on: [route-generator-plan-t21, route-generator-plan-t22, route-generator-plan-t23]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.9 Docs and §1.3: `docs/ARCHITECTURE.md` (condensed §3), README covering setup, env, data build, eval and licence notices, and a `## N. Manual Route Generator Testing (dev/test-only)` section in `docs/TESTING_AND_EVALUATION.md` describing the phone check over HTTPS (geolocation, generate, re-roll, surprise me, sign in, save, open on a second device), plus the human-setup checklist from §6 in `docs/TODO.md`.

Acceptance: docs match the shipped code and the §2.7 shapes; lint and tests pass.

## Start prompt
Goal: close the product docs. Read scope §1.3, §2.7, §3.9 docs, §6 human setup. Docs only; no new features.
Not in this task: folding the scope into docs and deleting `plan/epics/` (the epic close-out PR does that).
