---
id: route-generator-plan-t12
title: "Biased walk engine, point-to-point generation, generateRoute with retries, failure reasons, time limit, cancellation and route metrics"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T12
depends_on: [route-generator-plan-t10]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.4: the shared biased walk (softmax sampling over heading, reuse, spur, busy costs with temperature from directness; no mid-route U-turns except forced dead ends; spur avoidance always on), point-to-point mode (random bearing with drift, stop rule at 95% and ±10% band, best-node fallback), and `generateRoute(graph, request, options)` with retry loop (fresh randomness, soft relaxation only), `maxAttempts`, injected-clock `timeLimitMs`, `AbortSignal`, `onProgress`, most-specific failure reason, simplified GeoJSON geometry, and `RouteMetrics` plus an edge-set Jaccard helper. Loops return a clear not-implemented failure until T13.

Acceptance: property tests over many seeds and fixtures: contiguous walkable chain, length within tolerance, no U-turns, no spur entry except from the start, deterministic per seed, retry cap and timeout via injected clock, cancellation; variety test on the ladder fixture shows low overlap across seeds.

## Start prompt
Goal: walk engine and point-to-point. Read scope §3.4 (all but loop-specific steps), §4 route correctness and variety, §6 tuning risk (tests assert invariants, not tuned qualities).
Not in this task: loop technique (T13), worker (T22), real-data tuning (T23).

