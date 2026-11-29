---
id: route-generator-plan-t03
title: "OPL parser and walkability profile classifier (Strict / Urban-inferred / Permissive, edge class, busyness)"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T3
depends_on: [route-generator-plan-t01]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
A small streaming parser for osmium OPL text (nodes, ways with node refs and tags, and the landuse areas needed for the urban boundary), and pure tag-classification functions: for a way's tags and an "is urban" flag, under a given profile, return excluded or `{ edgeClass, busy }`. Implements the three profiles and the always-excluded rules of scope §3.2 D1 (motorway/trunk and links, `foot=no`, `access=no|private` without foot override, `sidewalk=no|none|separate`), sidewalk tags including `sidewalk:left/right`, and the busy proxy (highway class, `maxspeed`, `lanes`). Excludes driveways and parking aisles from `service`. Profile is a parameter; the provisional default is Urban-inferred.

Acceptance: table-driven tests cover every tag rule in §3.2 D1 and §2.2 for each profile; parser tests on handwritten OPL snippets, including CRLF input and malformed lines.

## Start prompt
Goal: OPL parsing plus walkability classification. Read scope §2.2 (tagging), §3.2 D1, §3.3 pipeline step 3, §7 assumptions on exclusions. Put code in `scripts/data/` or `src/build/` (Node-side, not `src/core`).
Not in this task: topology/contraction/spur computation (T4), osmium invocation (T5), coverage statistics (T7). Do not pick the final default profile; research (T8) does.

