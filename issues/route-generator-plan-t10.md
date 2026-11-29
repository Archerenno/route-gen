---
id: route-generator-plan-t10
title: "Start snapping: grid spatial index over edges, virtual start node, connector, outside_region / no_walkable_path_near_start failures"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T10
depends_on: [route-generator-plan-t04, route-generator-plan-t09]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.4 "Start snapping": a grid index over edge bounding boxes built on graph load; project the start to the nearest edge; fail `outside_region` outside bbox and `no_walkable_path_near_start` beyond 300 m; split the edge with a virtual node; produce the dashed uncounted connector when the offset exceeds a few metres; identify the stem (snapped start to first degree>=3 junction).

Acceptance: fixture tests for projection accuracy, both failures, connector threshold, virtual node splitting lengths correctly, stem detection on the lollipop fixture.

## Start prompt
Goal: snapping and spatial index in `src/core/`. Read scope §3.4 start snapping and acceptance (stem), §4. Use T4 fixtures/helper and T9 types.
Not in this task: walk logic (T12), Dijkstra (T11).

