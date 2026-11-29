---
id: route-generator-plan-t05
title: "Data pipeline download and extract: regions.json, data:download and data:extract via pinned osmium-tool Docker image"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T5
depends_on: [route-generator-plan-t01]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.3 steps 1-2. Committed `regions.json` with Wellington and Christchurch (id, name, centre, provisional ~50 km bbox; final bboxes come from research D2). `npm run data:download` fetches the Geofabrik NZ `.osm.pbf` from `OSM_EXTRACT_URL` into `data/raw/` and records the extract timestamp; `npm run data:extract -- <region>` runs `osmium extract -b`, `osmium tags-filter` (walkable classes, roads, landuse polygons) and `osmium cat -f opl` through `OSMIUM_DOCKER_IMAGE` (pinned digest/tag), wrapped in Node so it works from PowerShell, Git Bash and Linux. Both steps are idempotent (skip when output is newer than input) and give clear errors when Docker is not running.

Acceptance: unit tests (no network, no Docker) cover argument building, Windows path translation for volume mounts, idempotency checks and regions.json validation, with child_process and fetch stubbed. Manual run documented in README and `docs/TESTING_AND_EVALUATION.md`. Outputs git-ignored.

## Start prompt
Goal: region config plus download/extract scripts. Read scope §2.2 "Access and volume", §3.3 steps 1-2, §6 "Data volume", "osmium Docker image on Windows". Only public OSM extracts may be downloaded; no accounts, keys or paid resources.
Not in this task: OPL parsing or graph building (T3/T4), the `data:build` CLI (T6), coverage stats (T7).

