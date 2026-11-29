---
id: route-generator-plan-t04
title: "Graph builder: topology from shared nodes, degree-2 contraction, edge attributes, dead-end spur lengths, component pruning, and committed fixture graphs"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T4
depends_on: [route-generator-plan-t02, route-generator-plan-t03]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
`buildGraph(oplText, { profile, urbanBoundary, region, minComponentM }) -> { graph: WalkGraph, stats }` per scope §3.3 step 3: keep admitted ways, build topology from shared node IDs, contract degree-2 chains into edges with polyline geometry, compute length, class, busy, start/end bearings, `edgeSpur` via 2-core leaf pruning, drop components below the threshold (keep the largest and any above a minimum length), and emit basic stats (node/edge counts, length by class, component sizes). Adds the handwritten OPL fixtures under `test/fixtures/` (grid, ring, tree with spurs, lollipop with start on a cul-de-sac, disconnected islands, ladder for variety) and a test helper `loadFixtureGraph(name)` that later core tasks reuse.

Acceptance: tests show contraction preserves total length, CSR has each undirected edge twice, spur values are correct on the tree and lollipop fixtures and 0 on 2-core edges, small islands are pruned, profile changes alter admitted edges as expected.

## Start prompt
Goal: build WalkGraph from OPL. Read scope §3.3 fully, §3.2 D1 (profiles), §4 route-correctness. Use T2's types/codec and T3's parser/classifier.
Not in this task: file I/O CLI and npm `data:build` script (T6), osmium download/extract (T5), routing (T9+).

