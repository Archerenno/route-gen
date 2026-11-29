---
id: route-generator-plan-t06
title: "data:build CLI writing <region>.graph.bin and <region>.stats.json"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T6
depends_on: [route-generator-plan-t02, route-generator-plan-t04, route-generator-plan-t05]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
`npm run data:build -- <region> [--profile <name>]` reads the region's OPL from T5's output, derives the urban boundary from landuse polygons (or a fixed radius option), calls T4's builder, and writes `data/build/<region>.graph.bin` (T2 codec) and `<region>.stats.json` (including compressed and in-memory size, needed for D4). Idempotent. Includes an ODbL attribution/licence notice in stats and README for derived graphs (§6).

Acceptance: test runs the CLI end-to-end on a fixture OPL in a temp dir and decodes the output; idempotency test; README documents the command.

## Start prompt
Goal: the build CLI. Read scope §3.3 step 3, §3.2 D4 thresholds, §6 ODbL items. Default profile stays the provisional Urban-inferred; research (T8) and tuning (T23) change defaults.
Not in this task: copying graphs into the web app build (T22), coverage report (T7/T8).

