---
id: route-generator-plan-t08
title: "Research milestone: run coverage on Wellington and Christchurch and publish docs/research/coverage.md with decisions D1-D5"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T8
depends_on: [route-generator-plan-t06, route-generator-plan-t07]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
The idea doc's First milestone. Run download, extract, coverage and build for both regions, then write `docs/research/coverage.md`: numbers per region and band, the visual spot-check list (town belt, Hutt river trail, Port Hills, Ōtākaro paths, one rural ring sample per city), measured graph sizes, and an explicit decision at D1 (profile, by the ~90% inner/suburb rule), D2 (final bboxes; long routes stay in range and may fail honestly), D3 (OSM only unless gaps justify more, with licence note), D4 (browser worker vs Node fallback by size thresholds; speed confirmed later in T23), D5 (stop or continue). Update `regions.json` bboxes and the default profile constant if the decisions change them. Commit the stats JSON, not raw data.

Acceptance: report exists with all five decisions and reproduction commands. If D5 triggers stop, the PR says so plainly so research-dependent tasks (T22, T23) are halted for the human.

## Start prompt
Goal: answer the First milestone and record D1-D5. Read scope §1.2 research outcome, §3.2 fully, §6 data and licensing, §7 open questions. Only public OSM downloads; light throttled Overpass at most; no accounts or keys.
Not in this task: tuning routing weights (T23), runtime adapter (T22).

