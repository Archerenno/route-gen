---
id: route-generator-plan-t02
title: "Walk graph data model and versioned binary codec (encode/decode, gzip)"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T2
depends_on: [route-generator-plan-t01]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Defines the shared `WalkGraph` interface and edge-class / busy enums exactly as scope §3.3 "Graph data shape" (CSR adjacency of half-edges, typed arrays, delta-encoded geometry), plus `encodeGraph(graph) -> Uint8Array` and `decodeGraph(bytes) -> WalkGraph` with a versioned header and gzip. Decoding rejects unknown `formatVersion`. Lives in `src/core/graph/` (pure, runs in browser and Node; decompression via an injected or platform-neutral API). Small helpers: neighbours of a node, edge geometry as lon/lat array.

Acceptance: round-trip tests on handmade graphs preserve every array bit-for-bit; geometry delta encoding round-trips at 1e-6 degrees; version mismatch throws a typed error; core boundary lint passes.

## Start prompt
Goal: implement the WalkGraph types and binary codec. Read scope §3.3 (graph data shape and the paragraph after it), §3.6 (version check on cached graphs), §4 Performance (size targets).
Key files: `src/core/graph/types.ts`, `src/core/graph/codec.ts`, tests under `test/`.
Not in this task: OPL parsing (T3), building graphs from OSM (T4), CLI writing files (T6), loading in a worker (T22).

