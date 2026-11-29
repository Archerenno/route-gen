---
id: route-generator-plan-t07
title: "Coverage analysis script: walkable length by class and distance band, sidewalk tag shares, connectivity per profile, feasibility probe"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T7
depends_on: [route-generator-plan-t03, route-generator-plan-t04, route-generator-plan-t05]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
The reproducible research tool from scope §3.2: `npm run research:coverage -- <region>` computes, from the region's OPL, walkable length per class (footway split sidewalk/crossing/other, path, track, pedestrian, steps, foot cycleway, living_street) in bands 0-5, 5-15, 15-30, 30-50 km; road sidewalk tag shares (yes/no/separate/untagged); per profile the largest component's length share, component count and share of grid sample starts snapping into it within 300 m; and a feasibility probe from ~30 sample starts (bounded Dijkstra reach and cycle availability for 2, 5, 10, 21, 42, 100 km). Writes stats JSON under `docs/research/` (small, committed) or `data/build/`.

Acceptance: tests on fixture OPL check band assignment, length sums, sidewalk shares, component metrics and probe output; no network.

## Start prompt
Goal: coverage analysis tooling only. Read scope §3.2 (bullets before "Output"), §2.2 coverage notes. Reuse T3/T4 code; a simple local Dijkstra is fine here (the routing core's version is T11).
Not in this task: running it on real data and writing `docs/research/coverage.md` with decisions (T8).

