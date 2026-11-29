---
id: route-generator-plan-t13
title: "Loop generation: distance budget, rotating target heading, homing pressure, closing leg, out-and-back rules and stem"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T13
depends_on: [route-generator-plan-t11, route-generator-plan-t12]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.4 loop steps 1-5 (decisions 4, 11, 21, 22): hard budget `used + len + home(v) <= distanceM*(1+tol)`, rotating heading with outbound hold-back and directness-scaled jitter, homing pressure from p>=0.5 or low slack, shortest-path closing leg in the last ~10%, out-and-back off = reuse ban except the stem (lazy recomputation of home with banned edges), out-and-back on = reuse penalty. Acceptance rules applied before returning.

Acceptance: property tests over seeds and fixtures: loops close at start, within ±10%, no reuse beyond stem when off, lollipop start works, impossible requests fail with `attempts_exhausted`, deterministic per seed; variety test on ladder/grid fixtures.

## Start prompt
Goal: loop mode in the core. Read scope §3.4 loop section and alternatives kept in reserve (do not build them), §4, §6 retry/tolerance risk. Use T11 Dijkstra and T12 walk engine.
Not in this task: harness (T14), tuning weights on real graphs (T23).

