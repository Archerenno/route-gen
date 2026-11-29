---
id: route-generator-plan-t16
title: "Route controls and generation UX: RouteGenerator interface with mock, distance/type/directness/out-and-back, Generate, Re-roll, Surprise me, progress, cancel, failures"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T16
depends_on: [route-generator-plan-t09, route-generator-plan-t15]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.5, §3.6 (interface), §3.7: `RouteGenerator { generate(request, signal, onProgress) }` interface plus a mock implementation used by default until T22; controls sheet (distance 2-100 km input+stepper, loop/point-to-point segmented control, directness slider, out-and-back toggle for loops only); Generate, Re-roll (repeats last action, fresh seed each time) and Surprise me (via `resolveSurprise`, chosen settings shown as chips); generating state with attempt count and Cancel; route polyline with start/end markers and direction cue, dashed connector; length shown; failure messages per reason; live-region announcements; collapsed sheet after a route.

Acceptance: UI tests with the mock cover each control, validation, re-roll semantics, surprise-then-edit behaviour, cancel, every failure message, and that two Generate calls use different seeds.

## Start prompt
Goal: generation UX against a mock generator. Read scope §3.4 failure reasons, §3.5, §3.6 last bullet, §3.7 layout/generating state, §4 accessibility. No seeds displayed or accepted.
Not in this task: real worker adapter (T22), save button behaviour (T21), search (T17).

