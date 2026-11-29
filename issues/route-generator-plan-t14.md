---
id: route-generator-plan-t14
title: "Offline evaluation harness: npm run eval over built graphs with per-band quality metrics table"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T14
depends_on: [route-generator-plan-t06, route-generator-plan-t13]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.9 and §1.2: `npm run eval -- <region> [--n 200] [--seed]` loads `data/build/<region>.graph.bin`, samples starts by band, generates loops (both out-and-back values) and point-to-point across distance bands and directness values, plus Surprise-me draws, and prints distance error, closure, reuse, max radius ratio, spur m, busy fraction, consecutive re-roll Jaccard, identical-pair rate, failure rate by reason, and time. Optional JSON output. Not part of `npm test`.

Acceptance: a test runs the harness logic on a fixture graph with small n and checks the table/JSON shape; README documents usage.

## Start prompt
Goal: the evaluation harness. Read scope §3.9 evaluation, §4 variety/performance targets, §3.4 quality metrics.
Not in this task: running it on real data or tuning defaults (T23).

