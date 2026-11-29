---
id: route-generator-plan-t09
title: "Routing core contract: request/result types, validation, seedable PRNG, defaults module and resolveSurprise"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T9
depends_on: [route-generator-plan-t01]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
`src/core/` contract from scope §3.4: `RouteRequest`, `GenerateOptions`, `GenerateResult`, `Route`, `RouteMetrics`, `WalkWeights` types; `validateRequest` (2-100 km, directness 0-1, valid type); a seedable PRNG (mulberry32 or sfc32) with a `seedFromCrypto` helper for app use; one documented defaults module (weights, tolerance 0.10, maxAttempts 40, timeLimitMs 120000, snap radius 300 m); and `resolveSurprise(rng, { distanceM, start })` per §3.5. Never uses `Math.random` (lint rule or test).

Acceptance: PRNG determinism and distribution sanity tests; validation tests at boundaries; resolveSurprise keeps distance and start, covers both types and both out-and-back values over seeds.

## Start prompt
Goal: core types and small pure utilities. Read scope §3.4 contract and "Randomness", §3.5, §4 route correctness. Seeds are never shown, stored or accepted from users (Backlog).
Not in this task: snapping (T10), Dijkstra (T11), walking (T12/T13), UI (T16).

