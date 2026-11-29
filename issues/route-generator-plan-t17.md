---
id: route-generator-plan-t17
title: "Typed start-point search via configurable geocoder (submit only, NZ only, max 1 request per second)"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T17
depends_on: [route-generator-plan-t15]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.7 start input and §2.5: search box that queries `VITE_GEOCODER_URL` (default public Nominatim) only on submit with `countrycodes=nz`, throttled to at most 1 request/s, showing a result list; choosing one sets the start pin. Errors and empty results handled.

Acceptance: tests with stubbed fetch for query building, throttling (injected clock), result selection and errors; no autocomplete.

## Start prompt
Goal: geocoder search. Read scope §2.5 geolocation/Nominatim bullet, §3.7 start input, §4 licensing/policies.
Not in this task: other start methods (T15), route generation (T16).

