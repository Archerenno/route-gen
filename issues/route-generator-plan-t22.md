---
id: route-generator-plan-t22
title: "Route runtime adapter per research D4: Web Worker (default) with lazy region graph loading, caching, version check and crypto seeding"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T22
depends_on: [route-generator-plan-t02, route-generator-plan-t08, route-generator-plan-t13, route-generator-plan-t16]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.6. If D4 (in `docs/research/coverage.md`) keeps the browser default: a dedicated Web Worker running `generateRoute`, messages `load/generate/progress/result/cancel`, yielding between attempts; lazy fetch of `<VITE_GRAPH_BASE_URL>/<region>.graph.bin` chosen by start bbox, `DecompressionStream`, Cache API, format version check; seeding from `crypto.getRandomValues`; a Vite build step copying `data/build/*.graph.bin` into `/graphs/` with ODbL attribution/licence notice; the app uses this adapter instead of the mock. If D4 chose the fallback, deliver instead the Node `POST /api/route` wrapper plus HTTP adapter (`VITE_ROUTE_API_URL`), local only. If D5 stopped the epic, do not proceed.

Acceptance: adapter tests with a fake worker/fetch and fixture graph bytes cover load, generate, progress, cancel, stale-version rejection, region selection and different seeds per call; main thread never runs the core.

## Start prompt
Goal: real generation in the app. Read `docs/research/coverage.md` D4/D5 first, then scope §3.2 D4, §3.6, §4 performance, §6 ODbL and phone-memory risks. No hosting or external resources.
Not in this task: tuning weights (T23), saved routes (T21).

