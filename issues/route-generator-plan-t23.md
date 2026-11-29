---
id: route-generator-plan-t23
title: "Tune routing defaults on real graphs and record evaluation results; confirm D4 speed threshold"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T23
depends_on: [route-generator-plan-t08, route-generator-plan-t14]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Using T14 on the Wellington and Christchurch graphs built with the D1/D2 choices, tune the defaults module (weights, temperature mapping, homing slack, retry cap, time limit) toward the §4 targets (Jaccard <=0.3, <1% identical pairs, >=95% success 2-21 km inner/suburb starts, generation times), and record per-band results, Surprise-me failure rate and the decision on D4 speed in `docs/TESTING_AND_EVALUATION.md`. Tests keep asserting invariants only.

Acceptance: committed defaults changes with before/after tables; all tests still pass; any unmet target logged in `docs/TODO.md`.

## Start prompt
Goal: tuning plus recorded evaluation. Read `docs/research/coverage.md`, scope §3.4 retries/metrics, §4, §6 tuning risks. Do not build the reserve alternatives (waypoint polygon etc.) without human agreement.
Not in this task: runtime adapter (T22).

