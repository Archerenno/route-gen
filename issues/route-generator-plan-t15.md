---
id: route-generator-plan-t15
title: "Web app shell: Vite + React + Leaflet map, env config module, OSM attribution, phone-first layout, start pin by tap/drag and geolocation"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T15
depends_on: [route-generator-plan-t01]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.7: Vite + React + TS app in `src/app/`, react-leaflet map with tiles from `VITE_TILE_URL_TEMPLATE` and attribution from `VITE_TILE_ATTRIBUTION` (always showing "© OpenStreetMap contributors"), a typed config module reading all `VITE_` vars with defaults, full-screen map with bottom sheet (side panel on wide screens), start point via Locate me (`navigator.geolocation`, error states) or tapping/dragging a pin, optional faint region outlines from `regions.json`. Adds jsdom + Testing Library to Vitest, a Leaflet stub, `npm run dev`/`build`.

Acceptance: UI tests (jsdom, no network) for config defaults, geolocation success/denied, pin placement; attribution always rendered; layout usable at 360x640 with 44px targets; lint (react-hooks) passes.

## Start prompt
Goal: the app shell. Read scope §3.7 stack, layout, start input (not search), config; §4 phone usability and accessibility; §2.5.
Not in this task: route controls/generation (T16), geocoder search (T17), auth (T20), saved routes (T21), worker (T22).

