---
id: route-generator-plan-t21
title: "Save and saved-routes UI: save with editable name, list, open, rename, delete with confirmation, signed-out save via sign-in"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T21
depends_on: [route-generator-plan-t16, route-generator-plan-t18, route-generator-plan-t20]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.7 Saved routes and Auth, decision 19: Save on a generated route (default name editable), saved list (name, date, length, type), open draws the stored geometry, rename, delete with confirm. Pressing Save while signed out opens sign-in and keeps the unsaved route in memory until it completes.

Acceptance: UI tests with `InMemorySavedRoutesRepo` and fake auth cover every operation and the signed-out flow; hidden when Supabase unconfigured.

## Start prompt
Goal: saved-routes UX. Read scope §3.7, §3.8, §1.2 outcome 9. Use T18 repo, T20 auth, T16 route state.
Not in this task: migration (T19), real generator (T22).

