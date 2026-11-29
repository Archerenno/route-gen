---
id: route-generator-plan-t11
title: "Bounded Dijkstra with binary heap: home(v) distances and shortest path home, with optional banned edges"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T11
depends_on: [route-generator-plan-t04]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.4 loop step 1 and §6 "Dijkstra cost per attempt": a binary-heap Dijkstra over WalkGraph bounded by radius, returning `home(v)` and predecessor tree, plus a variant with a banned-edge set for out-and-back-off homing, and path reconstruction for the closing leg. Designed to be computed once per request and reused across attempts.

Acceptance: tests vs brute-force on fixtures, radius bound respected, banned edges respected, path reconstruction yields a contiguous edge chain.

## Start prompt
Goal: the shortest-path utilities used by loops. Read scope §3.4 loop steps 1 and 4, §6 Dijkstra risk. Pure `src/core/` code. Virtual start node integration can take a source node plus offset; T13 wires it to T10's snapping.
Not in this task: loop walk (T13), coverage probe (T7 has its own).

