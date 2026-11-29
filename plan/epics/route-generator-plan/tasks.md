# Random Running Route Generator: Tasks

Scope: plan/epics/route-generator-plan/scope.md

## T1: Project foundation: TypeScript npm package, Vitest, ESLint/Prettier/tsc lint, repo hygiene files, docs skeleton and GitHub Actions CI
- Depends on: none
- Risk: med
- Issue: route-generator-plan-t01

### Description
Greenfield repo (scope §2.1). This task sets the conventions every later task inherits (§3.1 tooling, §3.9, §2.7, §6 "Repo and tooling") and adds real CI so later PRs are gated.

Delivers: single-package `package.json` (TypeScript, ES modules, Node LTS engines), `tsconfig.json`, Vitest config with a global test setup that stubs `fetch` and fails loudly on any real network request, ESLint (typescript-eslint) with an import-boundary rule forbidding `src/core/**` from importing DOM, network, React, Leaflet or Supabase modules, Prettier config, `npm test` and `npm run lint` (lint = eslint + `tsc --noEmit` + `prettier --check`), `.gitignore` (node_modules, `.env`, `data/raw/`, `data/build/`), `.gitattributes` (LF for text and fixtures), `.env.example` with placeholders for every var in §3.7 (no real values, never a service-role key), `.github/workflows/ci.yml` (push and pull_request, Node LTS, `npm ci`, `npm run lint`, `npm test`, no secrets, no data download), `docs/TESTING_AND_EVALUATION.md` and `docs/TODO.md` in the shape §2.7 describes, and a README setup section. Placeholder dirs `src/core/`, `src/app/`, `scripts/`, `test/` with one trivial smoke test.

Acceptance: `npm ci && npm run lint && npm test` pass offline on Windows and in CI; a test proves the network guard throws; a test (or lint fixture) proves the core boundary rule fires; workflow file is valid and uses no secrets.

### Start prompt
Goal: set up the repo foundation and CI for a TypeScript route generator. Read scope §2.1, §2.7, §3.1 (tooling line), §3.7 (config list), §3.9, §4 "Testability and maintainability", §6 "Repo and tooling" and "Windows development machine".
Constraints: scripts must be Node, not POSIX shell (Windows + Linux CI). No secrets, no external resources. Keep dependencies to what tooling needs (typescript, vitest, eslint + typescript-eslint, prettier); React/Vite/Leaflet come in T15, jsdom too.
Not in this task: any app, graph or routing code (T2+), Vite/React setup (T15), Supabase (T18-T20).

## T2: Walk graph data model and versioned binary codec (encode/decode, gzip)
- Depends on: T1
- Risk: low
- Issue: route-generator-plan-t02

### Description
Defines the shared `WalkGraph` interface and edge-class / busy enums exactly as scope §3.3 "Graph data shape" (CSR adjacency of half-edges, typed arrays, delta-encoded geometry), plus `encodeGraph(graph) -> Uint8Array` and `decodeGraph(bytes) -> WalkGraph` with a versioned header and gzip. Decoding rejects unknown `formatVersion`. Lives in `src/core/graph/` (pure, runs in browser and Node; decompression via an injected or platform-neutral API). Small helpers: neighbours of a node, edge geometry as lon/lat array.

Acceptance: round-trip tests on handmade graphs preserve every array bit-for-bit; geometry delta encoding round-trips at 1e-6 degrees; version mismatch throws a typed error; core boundary lint passes.

### Start prompt
Goal: implement the WalkGraph types and binary codec. Read scope §3.3 (graph data shape and the paragraph after it), §3.6 (version check on cached graphs), §4 Performance (size targets).
Key files: `src/core/graph/types.ts`, `src/core/graph/codec.ts`, tests under `test/`.
Not in this task: OPL parsing (T3), building graphs from OSM (T4), CLI writing files (T6), loading in a worker (T22).

## T3: OPL parser and walkability profile classifier (Strict / Urban-inferred / Permissive, edge class, busyness)
- Depends on: T1
- Risk: low
- Issue: route-generator-plan-t03

### Description
A small streaming parser for osmium OPL text (nodes, ways with node refs and tags, and the landuse areas needed for the urban boundary), and pure tag-classification functions: for a way's tags and an "is urban" flag, under a given profile, return excluded or `{ edgeClass, busy }`. Implements the three profiles and the always-excluded rules of scope §3.2 D1 (motorway/trunk and links, `foot=no`, `access=no|private` without foot override, `sidewalk=no|none|separate`), sidewalk tags including `sidewalk:left/right`, and the busy proxy (highway class, `maxspeed`, `lanes`). Excludes driveways and parking aisles from `service`. Profile is a parameter; the provisional default is Urban-inferred.

Acceptance: table-driven tests cover every tag rule in §3.2 D1 and §2.2 for each profile; parser tests on handwritten OPL snippets, including CRLF input and malformed lines.

### Start prompt
Goal: OPL parsing plus walkability classification. Read scope §2.2 (tagging), §3.2 D1, §3.3 pipeline step 3, §7 assumptions on exclusions. Put code in `scripts/data/` or `src/build/` (Node-side, not `src/core`).
Not in this task: topology/contraction/spur computation (T4), osmium invocation (T5), coverage statistics (T7). Do not pick the final default profile; research (T8) does.

## T4: Graph builder: topology from shared nodes, degree-2 contraction, edge attributes, dead-end spur lengths, component pruning, and committed fixture graphs
- Depends on: T2, T3
- Risk: med
- Issue: route-generator-plan-t04

### Description
`buildGraph(oplText, { profile, urbanBoundary, region, minComponentM }) -> { graph: WalkGraph, stats }` per scope §3.3 step 3: keep admitted ways, build topology from shared node IDs, contract degree-2 chains into edges with polyline geometry, compute length, class, busy, start/end bearings, `edgeSpur` via 2-core leaf pruning, drop components below the threshold (keep the largest and any above a minimum length), and emit basic stats (node/edge counts, length by class, component sizes). Adds the handwritten OPL fixtures under `test/fixtures/` (grid, ring, tree with spurs, lollipop with start on a cul-de-sac, disconnected islands, ladder for variety) and a test helper `loadFixtureGraph(name)` that later core tasks reuse.

Acceptance: tests show contraction preserves total length, CSR has each undirected edge twice, spur values are correct on the tree and lollipop fixtures and 0 on 2-core edges, small islands are pruned, profile changes alter admitted edges as expected.

### Start prompt
Goal: build WalkGraph from OPL. Read scope §3.3 fully, §3.2 D1 (profiles), §4 route-correctness. Use T2's types/codec and T3's parser/classifier.
Not in this task: file I/O CLI and npm `data:build` script (T6), osmium download/extract (T5), routing (T9+).

## T5: Data pipeline download and extract: regions.json, data:download and data:extract via pinned osmium-tool Docker image
- Depends on: T1
- Risk: med
- Issue: route-generator-plan-t05

### Description
Scope §3.3 steps 1-2. Committed `regions.json` with Wellington and Christchurch (id, name, centre, provisional ~50 km bbox; final bboxes come from research D2). `npm run data:download` fetches the Geofabrik NZ `.osm.pbf` from `OSM_EXTRACT_URL` into `data/raw/` and records the extract timestamp; `npm run data:extract -- <region>` runs `osmium extract -b`, `osmium tags-filter` (walkable classes, roads, landuse polygons) and `osmium cat -f opl` through `OSMIUM_DOCKER_IMAGE` (pinned digest/tag), wrapped in Node so it works from PowerShell, Git Bash and Linux. Both steps are idempotent (skip when output is newer than input) and give clear errors when Docker is not running.

Acceptance: unit tests (no network, no Docker) cover argument building, Windows path translation for volume mounts, idempotency checks and regions.json validation, with child_process and fetch stubbed. Manual run documented in README and `docs/TESTING_AND_EVALUATION.md`. Outputs git-ignored.

### Start prompt
Goal: region config plus download/extract scripts. Read scope §2.2 "Access and volume", §3.3 steps 1-2, §6 "Data volume", "osmium Docker image on Windows". Only public OSM extracts may be downloaded; no accounts, keys or paid resources.
Not in this task: OPL parsing or graph building (T3/T4), the `data:build` CLI (T6), coverage stats (T7).

## T6: data:build CLI writing <region>.graph.bin and <region>.stats.json
- Depends on: T2, T4, T5
- Risk: low
- Issue: route-generator-plan-t06

### Description
`npm run data:build -- <region> [--profile <name>]` reads the region's OPL from T5's output, derives the urban boundary from landuse polygons (or a fixed radius option), calls T4's builder, and writes `data/build/<region>.graph.bin` (T2 codec) and `<region>.stats.json` (including compressed and in-memory size, needed for D4). Idempotent. Includes an ODbL attribution/licence notice in stats and README for derived graphs (§6).

Acceptance: test runs the CLI end-to-end on a fixture OPL in a temp dir and decodes the output; idempotency test; README documents the command.

### Start prompt
Goal: the build CLI. Read scope §3.3 step 3, §3.2 D4 thresholds, §6 ODbL items. Default profile stays the provisional Urban-inferred; research (T8) and tuning (T23) change defaults.
Not in this task: copying graphs into the web app build (T22), coverage report (T7/T8).

## T7: Coverage analysis script: walkable length by class and distance band, sidewalk tag shares, connectivity per profile, feasibility probe
- Depends on: T3, T4, T5
- Risk: low
- Issue: route-generator-plan-t07

### Description
The reproducible research tool from scope §3.2: `npm run research:coverage -- <region>` computes, from the region's OPL, walkable length per class (footway split sidewalk/crossing/other, path, track, pedestrian, steps, foot cycleway, living_street) in bands 0-5, 5-15, 15-30, 30-50 km; road sidewalk tag shares (yes/no/separate/untagged); per profile the largest component's length share, component count and share of grid sample starts snapping into it within 300 m; and a feasibility probe from ~30 sample starts (bounded Dijkstra reach and cycle availability for 2, 5, 10, 21, 42, 100 km). Writes stats JSON under `docs/research/` (small, committed) or `data/build/`.

Acceptance: tests on fixture OPL check band assignment, length sums, sidewalk shares, component metrics and probe output; no network.

### Start prompt
Goal: coverage analysis tooling only. Read scope §3.2 (bullets before "Output"), §2.2 coverage notes. Reuse T3/T4 code; a simple local Dijkstra is fine here (the routing core's version is T11).
Not in this task: running it on real data and writing `docs/research/coverage.md` with decisions (T8).

## T8: Research milestone: run coverage on Wellington and Christchurch and publish docs/research/coverage.md with decisions D1-D5
- Depends on: T6, T7
- Risk: med
- Issue: route-generator-plan-t08

### Description
The idea doc's First milestone. Run download, extract, coverage and build for both regions, then write `docs/research/coverage.md`: numbers per region and band, the visual spot-check list (town belt, Hutt river trail, Port Hills, Ōtākaro paths, one rural ring sample per city), measured graph sizes, and an explicit decision at D1 (profile, by the ~90% inner/suburb rule), D2 (final bboxes; long routes stay in range and may fail honestly), D3 (OSM only unless gaps justify more, with licence note), D4 (browser worker vs Node fallback by size thresholds; speed confirmed later in T23), D5 (stop or continue). Update `regions.json` bboxes and the default profile constant if the decisions change them. Commit the stats JSON, not raw data.

Acceptance: report exists with all five decisions and reproduction commands. If D5 triggers stop, the PR says so plainly so research-dependent tasks (T22, T23) are halted for the human.

### Start prompt
Goal: answer the First milestone and record D1-D5. Read scope §1.2 research outcome, §3.2 fully, §6 data and licensing, §7 open questions. Only public OSM downloads; light throttled Overpass at most; no accounts or keys.
Not in this task: tuning routing weights (T23), runtime adapter (T22).

## T9: Routing core contract: request/result types, validation, seedable PRNG, defaults module and resolveSurprise
- Depends on: T1
- Risk: low
- Issue: route-generator-plan-t09

### Description
`src/core/` contract from scope §3.4: `RouteRequest`, `GenerateOptions`, `GenerateResult`, `Route`, `RouteMetrics`, `WalkWeights` types; `validateRequest` (2-100 km, directness 0-1, valid type); a seedable PRNG (mulberry32 or sfc32) with a `seedFromCrypto` helper for app use; one documented defaults module (weights, tolerance 0.10, maxAttempts 40, timeLimitMs 120000, snap radius 300 m); and `resolveSurprise(rng, { distanceM, start })` per §3.5. Never uses `Math.random` (lint rule or test).

Acceptance: PRNG determinism and distribution sanity tests; validation tests at boundaries; resolveSurprise keeps distance and start, covers both types and both out-and-back values over seeds.

### Start prompt
Goal: core types and small pure utilities. Read scope §3.4 contract and "Randomness", §3.5, §4 route correctness. Seeds are never shown, stored or accepted from users (Backlog).
Not in this task: snapping (T10), Dijkstra (T11), walking (T12/T13), UI (T16).

## T10: Start snapping: grid spatial index over edges, virtual start node, connector, outside_region / no_walkable_path_near_start failures
- Depends on: T4, T9
- Risk: low
- Issue: route-generator-plan-t10

### Description
Scope §3.4 "Start snapping": a grid index over edge bounding boxes built on graph load; project the start to the nearest edge; fail `outside_region` outside bbox and `no_walkable_path_near_start` beyond 300 m; split the edge with a virtual node; produce the dashed uncounted connector when the offset exceeds a few metres; identify the stem (snapped start to first degree>=3 junction).

Acceptance: fixture tests for projection accuracy, both failures, connector threshold, virtual node splitting lengths correctly, stem detection on the lollipop fixture.

### Start prompt
Goal: snapping and spatial index in `src/core/`. Read scope §3.4 start snapping and acceptance (stem), §4. Use T4 fixtures/helper and T9 types.
Not in this task: walk logic (T12), Dijkstra (T11).

## T11: Bounded Dijkstra with binary heap: home(v) distances and shortest path home, with optional banned edges
- Depends on: T4
- Risk: low
- Issue: route-generator-plan-t11

### Description
Scope §3.4 loop step 1 and §6 "Dijkstra cost per attempt": a binary-heap Dijkstra over WalkGraph bounded by radius, returning `home(v)` and predecessor tree, plus a variant with a banned-edge set for out-and-back-off homing, and path reconstruction for the closing leg. Designed to be computed once per request and reused across attempts.

Acceptance: tests vs brute-force on fixtures, radius bound respected, banned edges respected, path reconstruction yields a contiguous edge chain.

### Start prompt
Goal: the shortest-path utilities used by loops. Read scope §3.4 loop steps 1 and 4, §6 Dijkstra risk. Pure `src/core/` code. Virtual start node integration can take a source node plus offset; T13 wires it to T10's snapping.
Not in this task: loop walk (T13), coverage probe (T7 has its own).

## T12: Biased walk engine, point-to-point generation, generateRoute with retries, failure reasons, time limit, cancellation and route metrics
- Depends on: T10
- Risk: med
- Issue: route-generator-plan-t12

### Description
Scope §3.4: the shared biased walk (softmax sampling over heading, reuse, spur, busy costs with temperature from directness; no mid-route U-turns except forced dead ends; spur avoidance always on), point-to-point mode (random bearing with drift, stop rule at 95% and ±10% band, best-node fallback), and `generateRoute(graph, request, options)` with retry loop (fresh randomness, soft relaxation only), `maxAttempts`, injected-clock `timeLimitMs`, `AbortSignal`, `onProgress`, most-specific failure reason, simplified GeoJSON geometry, and `RouteMetrics` plus an edge-set Jaccard helper. Loops return a clear not-implemented failure until T13.

Acceptance: property tests over many seeds and fixtures: contiguous walkable chain, length within tolerance, no U-turns, no spur entry except from the start, deterministic per seed, retry cap and timeout via injected clock, cancellation; variety test on the ladder fixture shows low overlap across seeds.

### Start prompt
Goal: walk engine and point-to-point. Read scope §3.4 (all but loop-specific steps), §4 route correctness and variety, §6 tuning risk (tests assert invariants, not tuned qualities).
Not in this task: loop technique (T13), worker (T22), real-data tuning (T23).

## T13: Loop generation: distance budget, rotating target heading, homing pressure, closing leg, out-and-back rules and stem
- Depends on: T11, T12
- Risk: med
- Issue: route-generator-plan-t13

### Description
Scope §3.4 loop steps 1-5 (decisions 4, 11, 21, 22): hard budget `used + len + home(v) <= distanceM*(1+tol)`, rotating heading with outbound hold-back and directness-scaled jitter, homing pressure from p>=0.5 or low slack, shortest-path closing leg in the last ~10%, out-and-back off = reuse ban except the stem (lazy recomputation of home with banned edges), out-and-back on = reuse penalty. Acceptance rules applied before returning.

Acceptance: property tests over seeds and fixtures: loops close at start, within ±10%, no reuse beyond stem when off, lollipop start works, impossible requests fail with `attempts_exhausted`, deterministic per seed; variety test on ladder/grid fixtures.

### Start prompt
Goal: loop mode in the core. Read scope §3.4 loop section and alternatives kept in reserve (do not build them), §4, §6 retry/tolerance risk. Use T11 Dijkstra and T12 walk engine.
Not in this task: harness (T14), tuning weights on real graphs (T23).

## T14: Offline evaluation harness: npm run eval over built graphs with per-band quality metrics table
- Depends on: T6, T13
- Risk: low
- Issue: route-generator-plan-t14

### Description
Scope §3.9 and §1.2: `npm run eval -- <region> [--n 200] [--seed]` loads `data/build/<region>.graph.bin`, samples starts by band, generates loops (both out-and-back values) and point-to-point across distance bands and directness values, plus Surprise-me draws, and prints distance error, closure, reuse, max radius ratio, spur m, busy fraction, consecutive re-roll Jaccard, identical-pair rate, failure rate by reason, and time. Optional JSON output. Not part of `npm test`.

Acceptance: a test runs the harness logic on a fixture graph with small n and checks the table/JSON shape; README documents usage.

### Start prompt
Goal: the evaluation harness. Read scope §3.9 evaluation, §4 variety/performance targets, §3.4 quality metrics.
Not in this task: running it on real data or tuning defaults (T23).

## T15: Web app shell: Vite + React + Leaflet map, env config module, OSM attribution, phone-first layout, start pin by tap/drag and geolocation
- Depends on: T1
- Risk: low
- Issue: route-generator-plan-t15

### Description
Scope §3.7: Vite + React + TS app in `src/app/`, react-leaflet map with tiles from `VITE_TILE_URL_TEMPLATE` and attribution from `VITE_TILE_ATTRIBUTION` (always showing "© OpenStreetMap contributors"), a typed config module reading all `VITE_` vars with defaults, full-screen map with bottom sheet (side panel on wide screens), start point via Locate me (`navigator.geolocation`, error states) or tapping/dragging a pin, optional faint region outlines from `regions.json`. Adds jsdom + Testing Library to Vitest, a Leaflet stub, `npm run dev`/`build`.

Acceptance: UI tests (jsdom, no network) for config defaults, geolocation success/denied, pin placement; attribution always rendered; layout usable at 360x640 with 44px targets; lint (react-hooks) passes.

### Start prompt
Goal: the app shell. Read scope §3.7 stack, layout, start input (not search), config; §4 phone usability and accessibility; §2.5.
Not in this task: route controls/generation (T16), geocoder search (T17), auth (T20), saved routes (T21), worker (T22).

## T16: Route controls and generation UX: RouteGenerator interface with mock, distance/type/directness/out-and-back, Generate, Re-roll, Surprise me, progress, cancel, failures
- Depends on: T9, T15
- Risk: low
- Issue: route-generator-plan-t16

### Description
Scope §3.5, §3.6 (interface), §3.7: `RouteGenerator { generate(request, signal, onProgress) }` interface plus a mock implementation used by default until T22; controls sheet (distance 2-100 km input+stepper, loop/point-to-point segmented control, directness slider, out-and-back toggle for loops only); Generate, Re-roll (repeats last action, fresh seed each time) and Surprise me (via `resolveSurprise`, chosen settings shown as chips); generating state with attempt count and Cancel; route polyline with start/end markers and direction cue, dashed connector; length shown; failure messages per reason; live-region announcements; collapsed sheet after a route.

Acceptance: UI tests with the mock cover each control, validation, re-roll semantics, surprise-then-edit behaviour, cancel, every failure message, and that two Generate calls use different seeds.

### Start prompt
Goal: generation UX against a mock generator. Read scope §3.4 failure reasons, §3.5, §3.6 last bullet, §3.7 layout/generating state, §4 accessibility. No seeds displayed or accepted.
Not in this task: real worker adapter (T22), save button behaviour (T21), search (T17).

## T17: Typed start-point search via configurable geocoder (submit only, NZ only, max 1 request per second)
- Depends on: T15
- Risk: low
- Issue: route-generator-plan-t17

### Description
Scope §3.7 start input and §2.5: search box that queries `VITE_GEOCODER_URL` (default public Nominatim) only on submit with `countrycodes=nz`, throttled to at most 1 request/s, showing a result list; choosing one sets the start pin. Errors and empty results handled.

Acceptance: tests with stubbed fetch for query building, throttling (injected clock), result selection and errors; no autocomplete.

### Start prompt
Goal: geocoder search. Read scope §2.5 geolocation/Nominatim bullet, §3.7 start input, §4 licensing/policies.
Not in this task: other start methods (T15), route generation (T16).

## T18: SavedRoutesRepo interface with in-memory fake and Supabase implementation
- Depends on: T9
- Risk: med
- Issue: route-generator-plan-t18

### Description
Scope §3.8: `SavedRoutesRepo { list(); get(id); save(input); rename(id, name); remove(id) }` in `src/app/data/`, `InMemorySavedRoutesRepo`, and `SupabaseSavedRoutesRepo` using `@supabase/supabase-js` against the `saved_routes` shape (name, region, route_type, request jsonb, length_m, geometry jsonb), with geometry simplified (Douglas-Peucker ~5 m) before saving and default names like "12.3 km loop – 29 Nov". Client creation from `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`, returning "not configured" when absent.

Acceptance: shared contract tests run against the fake; Supabase impl tested with a stubbed client; simplification tests; no network.

### Start prompt
Goal: persistence abstraction. Read scope §2.6, §3.8, §4 security. Only the anon key ever; no service-role key anywhere.
Not in this task: SQL migration/RLS (T19), sign-in UI (T20), saved-routes UI (T21).

## T19: saved_routes migration with owner-only RLS and optional local Supabase integration test
- Depends on: T18
- Risk: high
- Issue: route-generator-plan-t19

### Description
Scope §3.8 migration `supabase/migrations/<ts>_saved_routes.sql`: table, constraints, RLS enabled, select/insert/update/delete policies on `user_id = auth.uid()`, index. Supabase CLI config for a local stack only. Integration test exercising the Supabase repo and verifying one user cannot read or modify another's rows, skipped unless `SUPABASE_INTEGRATION=1`.

Acceptance: `npm test` skips the integration test by default and CI stays green without Supabase; a static test asserts the migration enables RLS and every policy is keyed on `auth.uid()`; README documents local-stack run. Never applied to a hosted project.

### Start prompt
Goal: schema plus RLS. Read scope §2.6, §3.8, §4 security, §6 pipeline guardrail and human setup. Do not create or touch any hosted Supabase project, keys or secrets.
Not in this task: repo code (T18), auth UI (T20).

## T20: Supabase magic-link sign-in UI, session handling, and graceful hiding when Supabase is not configured
- Depends on: T15
- Risk: high
- Issue: route-generator-plan-t20

### Description
Scope §3.7 Auth: sign-in prompt (email magic link via supabase-js, redirect to `SITE_URL`), signed-in state and sign-out, session persistence, copy advising opening the link in the same browser, and a notice hiding sign-in/save when Supabase env is absent. Auth state exposed through a small hook/context with a fake for tests.

Acceptance: UI tests with a stubbed auth client for request link, success/error, session restore, sign-out, and unconfigured mode; no network.

### Start prompt
Goal: auth UI. Read scope §2.6 auth, §3.7 Auth and Config, §6 magic-link risk. No provider or redirect configuration in any hosted project; that is the human's.
Not in this task: saving routes (T21), migration (T19).

## T21: Save and saved-routes UI: save with editable name, list, open, rename, delete with confirmation, signed-out save via sign-in
- Depends on: T16, T18, T20
- Risk: low
- Issue: route-generator-plan-t21

### Description
Scope §3.7 Saved routes and Auth, decision 19: Save on a generated route (default name editable), saved list (name, date, length, type), open draws the stored geometry, rename, delete with confirm. Pressing Save while signed out opens sign-in and keeps the unsaved route in memory until it completes.

Acceptance: UI tests with `InMemorySavedRoutesRepo` and fake auth cover every operation and the signed-out flow; hidden when Supabase unconfigured.

### Start prompt
Goal: saved-routes UX. Read scope §3.7, §3.8, §1.2 outcome 9. Use T18 repo, T20 auth, T16 route state.
Not in this task: migration (T19), real generator (T22).

## T22: Route runtime adapter per research D4: Web Worker (default) with lazy region graph loading, caching, version check and crypto seeding
- Depends on: T2, T8, T13, T16
- Risk: med
- Issue: route-generator-plan-t22

### Description
Scope §3.6. If D4 (in `docs/research/coverage.md`) keeps the browser default: a dedicated Web Worker running `generateRoute`, messages `load/generate/progress/result/cancel`, yielding between attempts; lazy fetch of `<VITE_GRAPH_BASE_URL>/<region>.graph.bin` chosen by start bbox, `DecompressionStream`, Cache API, format version check; seeding from `crypto.getRandomValues`; a Vite build step copying `data/build/*.graph.bin` into `/graphs/` with ODbL attribution/licence notice; the app uses this adapter instead of the mock. If D4 chose the fallback, deliver instead the Node `POST /api/route` wrapper plus HTTP adapter (`VITE_ROUTE_API_URL`), local only. If D5 stopped the epic, do not proceed.

Acceptance: adapter tests with a fake worker/fetch and fixture graph bytes cover load, generate, progress, cancel, stale-version rejection, region selection and different seeds per call; main thread never runs the core.

### Start prompt
Goal: real generation in the app. Read `docs/research/coverage.md` D4/D5 first, then scope §3.2 D4, §3.6, §4 performance, §6 ODbL and phone-memory risks. No hosting or external resources.
Not in this task: tuning weights (T23), saved routes (T21).

## T23: Tune routing defaults on real graphs and record evaluation results; confirm D4 speed threshold
- Depends on: T8, T14
- Risk: med
- Issue: route-generator-plan-t23

### Description
Using T14 on the Wellington and Christchurch graphs built with the D1/D2 choices, tune the defaults module (weights, temperature mapping, homing slack, retry cap, time limit) toward the §4 targets (Jaccard <=0.3, <1% identical pairs, >=95% success 2-21 km inner/suburb starts, generation times), and record per-band results, Surprise-me failure rate and the decision on D4 speed in `docs/TESTING_AND_EVALUATION.md`. Tests keep asserting invariants only.

Acceptance: committed defaults changes with before/after tables; all tests still pass; any unmet target logged in `docs/TODO.md`.

### Start prompt
Goal: tuning plus recorded evaluation. Read `docs/research/coverage.md`, scope §3.4 retries/metrics, §4, §6 tuning risks. Do not build the reserve alternatives (waypoint polygon etc.) without human agreement.
Not in this task: runtime adapter (T22).

## T24: Final docs and manual phone check: ARCHITECTURE.md, README completion, manual end-to-end testing section
- Depends on: T21, T22, T23
- Risk: low
- Issue: route-generator-plan-t24

### Description
Scope §3.9 Docs and §1.3: `docs/ARCHITECTURE.md` (condensed §3), README covering setup, env, data build, eval and licence notices, and a `## N. Manual Route Generator Testing (dev/test-only)` section in `docs/TESTING_AND_EVALUATION.md` describing the phone check over HTTPS (geolocation, generate, re-roll, surprise me, sign in, save, open on a second device), plus the human-setup checklist from §6 in `docs/TODO.md`.

Acceptance: docs match the shipped code and the §2.7 shapes; lint and tests pass.

### Start prompt
Goal: close the product docs. Read scope §1.3, §2.7, §3.9 docs, §6 human setup. Docs only; no new features.
Not in this task: folding the scope into docs and deleting `plan/epics/` (the epic close-out PR does that).
