# Random Running Route Generator: Scope

Source issue: `issues/route-generator-plan.md` (id `route-generator-plan`).

## 1. Problem and outcome

### 1.1 Problem

A runner who wants "about N km, somewhere new, starting here" has to plan the route by hand, or accept whatever a destination-based router gives them. Destination routers aim for a target point. They don't grow a varied route of a chosen length, and they often send runners along roads that have no footpath. The idea doc asks for one tool that does one job: enter a distance, pick loop or point to point, press generate, and get a different runnable route on a map almost every time.

### 1.2 Outcome (what is true when the epic is done)

**Research outcome (comes first).** A committed, reproducible coverage report answers the First milestone question: is OSM footpath and trail coverage in Wellington and Christchurch, including the peri-urban and rural ring that long routes need, good enough for footpath-only routing? The report gives numbers per region and per distance band, and records a decision at each of the decision points in §3.2. Nothing that depends on those answers is built until the report exists (see §3.2 for what depends on it).

**User outcomes.** A runner on a phone, in Wellington or Christchurch, can:
1. Set a start point by using the browser's location, by tapping or dragging a pin on the map, or by typing a place or address and choosing a result (decision 1).
2. Choose a distance from 2 to 100 km (decision 14) and a route type: loop or point to point.
3. Set the **directness slider**, from "direct" (purposeful, fairly straight) to "random" (decision 12). For loops it applies to the whole loop (decision 22).
4. For loops, toggle **out-and-back allowed**. Off means a genuinely circular route that doesn't reuse path. On means reuse is fine (decision 4).
5. Press **Generate** and, usually within seconds and always within the configured time limit (inside the 10 to 15 minute allowance, decision 15), see a route drawn on the map with its actual length. The route uses only footpaths and trails (decision 5), prefers quieter ways over busy roads, and is within ±10% of the requested distance (decision 6). Loops end at the start. Point-to-point routes end somewhere fully random (decision 7).
6. Press **Re-roll** to get a new route with the same settings. Repeated generation gives a different route almost every time.
7. Use **Surprise me**: set the distance and start, and the tool randomises route type, directness and out-and-back. The tool shows which settings it chose (decisions 17, 20).
8. When no route passes after the automatic retry cap, see a plain message saying no route was found, with the likely reason (for example "start is outside the supported area" or "couldn't close a loop this long from here"). The tool never shows a route that breaks the hard rules (decision 8).
9. Sign in (Supabase Auth), **save** a generated route, and later see, open and delete saved routes from any device signed in to the same account (decision 19). Generating routes doesn't need sign-in.

**Operator and developer outcomes.**
- One documented command per region downloads OSM data and builds that region's walk graph. The built data is git-ignored.
- `npm test` and `npm run lint` run fully offline. They need no network and no Supabase, and use small committed fixture graphs and seeded randomness. A GitHub Actions workflow runs them on every push and pull request.
- An offline evaluation command generates many routes from sample starts on a built graph and prints quality statistics (distance error, closure, reuse, spread, variety between re-rolls, failure rate, time). Tuning is done against these numbers.
- All configuration comes from environment variables, documented in a committed `.env.example`.

### 1.3 How anyone can observe that it works

- The coverage report exists in `docs/` with its numbers and the decision taken at each decision point.
- Unit tests on fixture graphs show, for fixed seeds, that every returned route is a continuous walk along walkable edges only, that loops close at the start, that lengths are within ±10%, that edges aren't reused when out-and-back is off (apart from the permitted stem, §3.4), that dead-end spurs are avoided, and that the retry cap and failure reporting work.
- Variety tests show that routes from different seeds with identical settings have low edge overlap on a fixture with enough branching.
- The evaluation harness, run on real Wellington and Christchurch graphs, reports success rate and quality metrics across the distance range. Results are recorded in `docs/TESTING_AND_EVALUATION.md`.
- Manual phone check on a small screen over HTTPS: geolocation start, generate, re-roll, surprise me, sign in, save, then open the saved route on a second device.

## 2. Codebase context and integration points

### 2.1 What exists in the repo today

There is no application code. The repo is greenfield. Tracked files, apart from pipeline tooling, are:

- `README.md`: a single heading (`# route-gen`) with no content.
- `issues/README.md` and `issues/route-generator-plan.md`: the issue tracker and this feature's idea doc.
- `.claude/`: the `/ship` pipeline (skills, reviewer agent, the `guard-merge.sh` hook, settings). This is tooling and is **not part of the product**. The feature does not change it, but the pipeline places expectations on the repo (see 2.7).

The repo has no `package.json`, `pyproject.toml`, lockfile, source tree, test suite, linter config, `docs/` directory, `plan/` directory (before this file), `.env.example`, `.gitignore`, or CI workflow (`.github/` is absent). Remote: `git@github.com:Archerenno/route-gen.git`. Base branch: `main` (no `dev` branch exists, so `/ship` targets `main`).

So every integration point below is **external**: a data source, library, service or convention the feature will depend on. Each entry says what it is and its relevant constraints. None of them has been chosen yet.

### 2.2 Map and path data: OpenStreetMap (primary candidate)

**What it is.** OpenStreetMap (OSM) is the only openly licensed, routable dataset that covers urban footpaths, sidewalks and trails across NZ in one consistent schema. Data arrives as nodes, ways and tags. A routable graph has to be built from ways that share nodes.

**Relevant tagging** (see https://wiki.openstreetmap.org/wiki/Key:highway and https://wiki.openstreetmap.org/wiki/Key:footway):
- `highway=footway`: dedicated pedestrian paths. Sub-tagged `footway=sidewalk` when mapped as a separate way next to a road, `footway=crossing` for crossings, and `footway=link` and similar for connectors.
- `highway=path`: generic non-motorised paths, used a lot for trails. Access is refined with `foot=*`, `bicycle=*`, `horse=*`, and difficulty with `sac_scale=*` and `trail_visibility=*`.
- `highway=track`: unsealed vehicle tracks such as farm, forestry and 4WD tracks. Often runnable. `tracktype=grade1..5` describes the surface.
- `highway=pedestrian`, `highway=steps` (steps matter for a running route), `highway=cycleway` (often shared use, with `foot=yes|designated`), `highway=bridleway`.
- Sidewalks mapped as **road attributes** rather than separate ways: `sidewalk=both|left|right|separate|no` (and `sidewalk:left` / `sidewalk:right`) on `highway=residential|tertiary|...` ways (https://wiki.openstreetmap.org/wiki/Key:sidewalk). NZ mapping mixes both styles, so a road may carry a footpath only through this tag. A road with no `sidewalk` tag at all is ambiguous: it might have no footpath, or it might just not be mapped. This matters for the requirement that routes must use footpaths and trails.
- Road busyness proxies: the `highway=*` class (`motorway`, `trunk`, `primary`, `secondary`, ...), plus `maxspeed=*` and `lanes=*`.
- Access restrictions: `access=private|no`, `foot=no`. Per the idea doc, closed or private paths are not a day-1 concern, but these tags exist and cost nothing to read.

**Coverage in Wellington and Christchurch (as generally reported, not yet verified).** The idea doc's First milestone must verify this. What follows is the general picture, not a measurement:
- Both city centres and inner suburbs are actively mapped. NZ OSM has had large imports and community work (the LINZ address and road imports, and a strong local mapping community; see https://wiki.openstreetmap.org/wiki/New_Zealand).
- Wellington's town belt, the Skyline Track, Makara Peak, Polhill and the wider trail network are usually reported as well mapped because of mountain-biking and tramping interest. Separately mapped sidewalks (`footway=sidewalk`) are patchier, and many suburban streets rely on road tags only or have no sidewalk tagging at all.
- Christchurch has a lot of mapping from the post-earthquake rebuild, and the Port Hills tracks and river paths (Avon/Ōtākaro, Heathcote) are well represented. The same caveat about sidewalk tagging on suburban roads applies.
- Rural and peri-urban areas, which a 50 to 100 km route needs, rely more on `highway=track` and on road shoulders with no footpath. For routes that must stay on footpaths and trails, connectivity there may be sparse.
- Ways to measure this: Overpass queries counting footway/path/track length and sidewalk-tag share per area (https://overpass-turbo.eu/), Taginfo NZ statistics (https://taginfo.openstreetmap.org/), and visual checks against a pedestrian-focused render.

**Access and volume.**
- Regional extracts: Geofabrik publishes a daily New Zealand `.osm.pbf` (https://download.geofabrik.de/australia-oceania/new-zealand.html). It is a few hundred MB compressed for the whole country, so city or region subsets have to be cut with osmium or a bounding-box tool. BBBike custom extracts are an alternative (https://extract.bbbike.org/).
- Overpass API: live queries, but public instances have usage limits and are not meant to be an application's production backend (https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances).
- Licence: ODbL 1.0 (https://www.openstreetmap.org/copyright). Displayed maps need attribution, and a derived database that is distributed publicly triggers share-alike. See §6.

### 2.3 Supplementary NZ data sources (optional)

- **DOC tracks** (Department of Conservation open data, https://doc-deptconservation.opendata.arcgis.com/): official tracks on conservation land, published under CC BY 4.0. Useful for checking or filling trail coverage outside the cities. It is not a routable network on its own and does not join up with urban footpaths.
- **LINZ Data Service** (https://data.linz.govt.nz/): NZ road centrelines, topographic tracks (Topo50 track layer) and similar, under CC BY 4.0. Wellington City Council and Christchurch City Council open-data portals may publish footpath or asset layers. Whether they exist, how complete they are, and what licence they carry is unverified.
- **NZ Walking Access Commission** (Herenga ā Nuku) maps (https://www.walkingaccess.govt.nz/): public access information. Whether it is available as data, and on what licence, is unverified.
- Mixing these with OSM data raises licence compatibility questions (CC BY 4.0 with ODbL) and requires conflation work.

### 2.4 Routing and graph tooling options

The idea doc fixes the method: a biased random walk that is grown step by step at intersections (decision 10), rather than routing to a destination. So a classic shortest-path engine is not the core algorithm. The feature needs **direct access to the walkable graph**, meaning nodes, edges, lengths, tags and adjacency. Candidates:

- **Building a custom graph from OSM PBF.** This means parsing with a PBF reader and building an in-memory adjacency structure.
  - JS/TS: `osm-pbf-parser`, `osmium` bindings (via osmium-tool on the CLI), `@turf/turf` for geometry.
  - Python: `pyosmium` (https://osmcode.org/pyosmium/), `osmnx` (https://osmnx.readthedocs.io/), which builds `networkx` walking graphs straight from OSM with a `network_type="walk"` filter. osmnx is convenient for research and offline preprocessing. Memory use for large regions is high.
- **pgRouting on PostGIS** (https://pgrouting.org/): graph algorithms in Postgres. osm2pgrouting imports OSM data. Supabase supports the `postgis` and `pgrouting` extensions (https://supabase.com/docs/guides/database/extensions). This puts the graph in the database, but a step-by-step walk would then be many round-trips or a PL/pgSQL implementation.
- **Routing engines**: OSRM (https://project-osrm.org/), GraphHopper (https://www.graphhopper.com/, Apache-2.0 open-source core), Valhalla (https://valhalla.github.io/valhalla/). Each has a configurable foot profile. They are good for shortest-path legs, for example a "steer home" leg in a loop, but they do not expose step-by-step graph walking without forking or preprocessing. Running them means self-hosting a server process. On Windows that means Docker.
- **Hosted routing APIs** (OpenRouteService https://openrouteservice.org/, which has a `round_trip` option for foot profiles, GraphHopper hosted, Mapbox Directions): these need API keys and have quotas, and they do not support the decided random-walk method. At most they could be a fallback.
- **Where the walk runs.** Options are in the browser (the graph is shipped as a static asset, so a region graph must stay small), on a server or serverless function (Supabase Edge Functions are Deno with CPU and memory limits, https://supabase.com/docs/guides/functions/limits), or in a separate backend service. The 10 to 15 minute wait allowance (decision 15) relaxes compute limits but not memory limits.

### 2.5 Web map rendering

- **Leaflet** (https://leafletjs.com/): small, raster-tile oriented, mature, mobile friendly. Draws polylines easily.
- **MapLibre GL JS** (https://maplibre.org/): WebGL vector tiles, BSD-licensed fork of Mapbox GL. Smooth on phones, and needs a vector tile or style source.
- **OpenLayers** (https://openlayers.org/): full-featured and heavier.
- Wrappers if a framework is chosen: `react-leaflet`, `react-map-gl` (MapLibre mode).
- **Tile sources**: the standard `tile.openstreetmap.org` server is governed by the OSM Tile Usage Policy (https://operations.osmfoundation.org/policies/tiles/). It allows light use only, requires attribution and a valid identifying referer, and disallows heavy or bulk use. For anything beyond light use, the alternatives are commercial or free-tier providers (MapTiler, Stadia Maps, Thunderforest; these need API keys created by the human), or self-hosted Protomaps PMTiles (https://protomaps.com/) served as a static file. Attribution ("© OpenStreetMap contributors") must be shown on the map in every case.
- Browser geolocation (decision 1): `navigator.geolocation` requires a secure context (HTTPS, or `localhost` in development) and user permission (https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API). Typed or picked start points need geocoding or a map click. Nominatim's public instance has a strict usage policy, at most 1 request per second with no autocomplete (https://operations.osmfoundation.org/policies/nominatim/).

### 2.6 Supabase: auth and Postgres

- **Auth** (https://supabase.com/docs/guides/auth): email/password, magic link, and OAuth providers. The browser uses `@supabase/supabase-js` (https://supabase.com/docs/reference/javascript/introduction). OAuth providers and redirect URLs are configured in the Supabase dashboard by the project owner.
- **Postgres**: saved routes (decision 19, across devices) would live in a table protected by **Row Level Security** policies keyed on `auth.uid()` (https://supabase.com/docs/guides/database/postgres/row-level-security). Without RLS, the public anon/publishable key exposes the table to everyone. The PostGIS extension is available for storing geometry. A plain GeoJSON/JSONB column is the alternative.
- **Keys and config**: the client needs the project URL and the anon/publishable key. Both are safe to expose in the browser only when RLS is enabled. The service-role/secret key bypasses RLS and must never reach the client or the repo. All config comes from **environment variables only** (for example `SUPABASE_URL` and `SUPABASE_ANON_KEY`, prefixed according to whatever bundler is chosen, such as `VITE_` or `NEXT_PUBLIC_`), with a committed `.env.example` that contains placeholders and a git-ignored `.env`. None of these files exist yet.
- **Local development**: the Supabase CLI (https://supabase.com/docs/guides/local-development) runs a local stack in Docker, which is installed on the dev machine. Migrations would live under `supabase/migrations/`. Tests can run against the local stack without touching a hosted project.
- Free-tier constraints: paused projects after inactivity, database size limits (https://supabase.com/pricing).

### 2.7 Repo tooling the pipeline expects

These come from `.claude/skills/*` and `.claude/agents/reviewer.md`, and the feature's deliverables must satisfy them:

- **Tests**: `execute` must "write or update tests covering every acceptance criterion" and "run the test suite and linter locally" (`.claude/skills/execute/SKILL.md`). Its allowed Bash commands are `git`, `gh`, `npm`, `pytest` and `python`, so the test and lint entry points must be reachable through `npm ...` or `pytest`/`python`. No test framework or linter is set up yet.
- **No CI**: there is no `.github/workflows/`. `merge` says "this repo has no PR-gating CI, so a green PR proves nothing" and runs the suite locally before merging (`.claude/skills/merge/SKILL.md`, Step 3). `summarize` says the same. However, `.claude/agents/reviewer.md` and the plan template (`.claude/skills/plan_feat/SKILL.md`, acceptance criteria) both require "CI green". That conflicts with the absence of CI. See §6.
- **Docs**: `merge` folds each PR's summary into `docs/` and expects `docs/TESTING_AND_EVALUATION.md`, which holds numbered `## N. Manual <Feature> Testing (dev/test-only)` sections with a Contents list and `Functionality | How to simulate/test | Expected output` tables. Open follow-ups go to `docs/TODO.md`. `bug_report` also writes `docs/TODO.md` and `docs/WORK_BLOCKS.md`. `summarize` writes `docs/summaries/PR#_<slug>.md`. None of these files or directories exist, so the first task that reaches merge has to create them.
- **Epic flow**: `.claude/skills/ship/epic.md` commits this scope on a `docs/<slug>-scope` branch. Task files `issues/route-generator-plan-tNN.md` are created later. A close-out PR folds the scope into `docs/` and deletes `plan/epics/route-generator-plan/`.
- **Branching**: `execute` uses worktrees at `../<repo-name>-<slug>` on `feature/<slug>` branches. Never commit to `main`.

## 3. Technical concept

### 3.1 Architecture overview

A single TypeScript repository with one npm package (no monorepo tooling) containing four parts that share types:

```
             build time (developer machine)                      run time (phone browser)
 Geofabrik NZ .osm.pbf
        |  osmium-tool (Docker), wrapped in npm scripts
        v
 region extract + tag filter  -> OPL text
        |  graph builder (TS, Node)          
        v
 data/build/<region>.graph.bin  -- served as static asset -->  Web Worker: routing core
 data/build/<region>.stats.json                                   ^          | Route (GeoJSON + metrics)
                                                                  | Request  v
                                                         UI (React + Leaflet map)
                                                                  |
                                                         Supabase (Auth + saved_routes table, RLS)
```

1. **Data pipeline** (`scripts/data/`, Node + osmium-tool): download, cut region, filter tags, build the compact walk graph and coverage statistics. Build time only.
2. **Routing core** (`src/core/`): pure TypeScript with no DOM, no network and no global randomness. Input: a graph, a request and an RNG. Output: a route or a typed failure. It runs unchanged in a Web Worker, in Node (tests, evaluation harness), and in a server process if the fallback in §3.2 D4 is taken.
3. **Web app** (`src/app/`): Vite + React + Leaflet. A phone-first single screen: map, controls sheet, generate / re-roll / surprise me, save, saved list, sign in.
4. **Persistence** (`src/app/data/` + `supabase/migrations/`): a `SavedRoutesRepo` interface with a Supabase implementation and an in-memory fake for tests.

Plus **tooling**: Vitest, ESLint (typescript-eslint), `tsc --noEmit`, Prettier check, a GitHub Actions workflow running lint, typecheck and tests, `.env.example`, `.gitignore`, `.gitattributes` (LF), and the `docs/` files the pipeline expects (§2.7).

### 3.2 Research milestone and the decisions it drives

The research is a reproducible script, not a one-off look at a map. It reuses the data pipeline's region cut and tag filter (so it gives data-pipeline work an early start), and it computes per region:

- Length of each walkable class (`footway` split into sidewalk / crossing / other, `path`, `track`, `pedestrian`, `steps`, `cycleway` with foot access, `living_street`), split into concentric bands from the centre: inner city (0 to 5 km), suburbs (5 to 15 km), peri-urban (15 to 30 km), outer ring (30 to 50 km).
- For road classes, the share of length where `sidewalk*` is tagged yes / no / separate / untagged.
- For each candidate **walkability profile** (below): the largest connected component's share of walkable length, the number of components, and the share of a grid of sample start points that snap into the largest component within 300 m.
- A feasibility probe: from about 30 sample starts per region, can the routing core's distance-budget machinery (§3.4) close loops and reach point-to-point lengths of 2, 5, 10, 21, 42 and 100 km? At research time this can be a simple bounded-reachability check (Dijkstra radius and cycle availability) if the walk itself isn't ready yet.
- A short visual spot-check list of known areas (Wellington town belt, Hutt river trail, Christchurch Port Hills, Ōtākaro river paths, one rural ring sample per city), with screenshots or notes.

Output: `docs/research/coverage.md` plus the generated stats JSON. The report ends with an explicit choice at each decision point:

- **D1, walkability profile** (it decides how decision 5 "footpaths and trails only" is put into practice where OSM is ambiguous):
  - *Strict*: only dedicated ways (footway / path / pedestrian / steps / track / foot-accessible cycleway / living_street) plus roads tagged `sidewalk=yes|both|left|right`.
  - *Urban-inferred* (provisional default): Strict, plus untagged `residential` / `unclassified` / `living_street` / `service=*` (not driveways or parking aisles) roads inside an urban boundary (derived from OSM `landuse=residential|commercial|retail` polygons or a fixed urban radius chosen in research), on the basis that NZ urban streets almost always have footpaths.
  - *Permissive*: Urban-inferred, plus untagged `tertiary` roads in urban areas.
  - Always excluded under every profile: `motorway`, `trunk`, their links, any way with `foot=no` or `access=no|private` without a foot override, and roads tagged `sidewalk=no|none` (or `sidewalk=separate`, where the separate footway is used instead).
  - Rule: pick the least permissive profile under which the largest component covers at least ~90% of sample starts in the inner city and suburbs bands. If none qualifies, escalate (D5).
- **D2, region extent and long routes.** Choose each region's bounding box (provisionally about 50 km around the centre, §6) based on where the walkable network stays connected. If 42 to 100 km routes are infeasible from most starts under the chosen profile, the requirement (decision 14) stays. Long requests from poorly connected starts then fail honestly through the retry and failure path, and the report says so. The plan doesn't quietly cap distances.
- **D3, supplementary data.** Default: OSM only. Bring in DOC or LINZ tracks only if the report shows material trail gaps in the outer bands that those sources would fill, and only after a licence check (§6). That would add a conflation step to the pipeline, which the design allows for but doesn't build up front.
- **D4, where the walk runs.** Default: a Web Worker in the browser (§3.6). If the built graph for a region is larger than about **15 MB compressed** or about **150 MB in memory**, or if a mid-range phone takes more than about 30 s per generation in the evaluation harness, switch to the fallback: the same core behind a small Node HTTP endpoint (`POST /api/route`) that keeps the graph in memory. The UI talks to a `RouteGenerator` interface, so only its adapter changes.
- **D5, stop condition.** If no profile gives a usable connected network in the inner city and suburbs bands of either city, stop the epic after the research. The UI, routing and auth work doesn't proceed until the human decides.

What doesn't depend on the research and can go ahead regardless: repo tooling and CI, the graph data model, the routing core developed against fixture graphs, the UI shell with mock routes, and Supabase auth and saved routes. What does depend on it: the walkability profile's default, region bounding boxes, the graph build used in production, the D4 runtime choice, and tuning of default weights and thresholds against real graphs.

### 3.3 Data pipeline and graph format

**Pipeline steps** (npm scripts. Each step is idempotent and skips work when its output is newer than its input):
1. `data:download`: fetch the Geofabrik New Zealand `.osm.pbf` into `data/raw/` (git-ignored). The URL comes from config, and the script records the extract's timestamp.
2. `data:extract -- <region>`: `osmium extract -b <bbox>` then `osmium tags-filter` keeping walkable highway classes, roads (so sidewalk attributes can be judged), and landuse polygons for the urban boundary. Then `osmium cat -f opl` to text. osmium-tool runs through a pinned Docker image so it works the same on Windows and in CI. Region definitions (id, display name, centre, bbox) live in a committed `regions.json`.
3. `data:build -- <region> [--profile urban-inferred]`: a TS (Node) builder parses OPL, applies the walkability profile, builds topology from shared node IDs, contracts degree-2 chains into edges with polyline geometry, computes per-edge attributes, removes components smaller than a threshold (keeping the largest per region and any above a minimum length), and writes `<region>.graph.bin` and `<region>.stats.json` into `data/build/` (git-ignored). The web app reads graphs from `GRAPH_BASE_URL`, which defaults to the app's own `/graphs/` path, populated from `data/build/` at build time.

OPL was chosen because it is a line-based text format that keeps node references, so a small TS parser is enough and test fixtures can be handwritten. GeoJSON export loses shared-node topology. Pure-JS PBF readers are less maintained.

**Graph data shape** (in memory. The binary file is a versioned header followed by these typed arrays, then gzip):

```ts
interface WalkGraph {
  formatVersion: number;
  region: { id: string; name: string; bbox: [minLon, minLat, maxLon, maxLat]; builtFrom: string /* extract timestamp */; profile: string };
  nodeCount: number;
  nodeLon: Float64Array; nodeLat: Float64Array;          // junctions and endpoints only (degree != 2)
  // CSR adjacency: directed half-edges; each undirected edge appears twice
  adjOffset: Uint32Array;    // length nodeCount + 1
  adjEdge: Uint32Array;      // half-edge -> undirected edge id
  adjTo: Uint32Array;        // half-edge -> neighbour node
  edgeCount: number;
  edgeLength: Float32Array;  // metres
  edgeClass: Uint8Array;     // enum: footway, sidewalk, path, track, steps, cycleway, pedestrian, road_with_sidewalk, road_inferred, ...
  edgeBusy: Uint8Array;      // 0 quiet .. 3 busy (from adjacent road class / maxspeed / lanes)
  edgeBearingStart: Int16Array; edgeBearingEnd: Int16Array; // degrees, for turn angles
  edgeSpur: Float32Array;    // metres of dead-end spur beyond this edge in the 'away' direction (0 if part of 2-core)
  edgeGeomOffset: Uint32Array; edgeGeom: Int32Array;       // delta-encoded 1e-6 degree coordinates
}
```

`edgeSpur` is precomputed by repeatedly pruning leaf nodes (building the graph's 2-core) and summing the pruned length, so the walk can avoid pointless dead ends in constant time. Busy-road information is kept on sidewalk edges and inferred-road edges so that "avoid busy roads where possible" is a soft cost, not a hard exclusion.

**Fixture graphs** for tests are tiny handwritten OPL files (grid, ring, tree with spurs, a lollipop where the start is on a cul-de-sac, disconnected islands, a ladder for variety) built by the same builder in-test. They are committed under `test/fixtures/`.

### 3.4 Routing core

**Contract:**

```ts
type RouteType = 'loop' | 'point_to_point';
interface RouteRequest {
  start: { lat: number; lon: number };
  distanceM: number;              // 2000..100000
  type: RouteType;
  directness: number;             // 0 (random) .. 1 (direct)
  allowOutAndBack: boolean;       // loops only; ignored for point_to_point
}
interface GenerateOptions {
  rng: () => number;              // uniform [0,1); product passes a freshly seeded PRNG, tests pass a fixed seed
  maxAttempts: number;            // retry cap (decision 8), from config
  timeLimitMs: number;            // wall-clock cap, from config, well inside 10–15 min
  tolerance: number;              // 0.10 (decision 6)
  weights?: Partial<WalkWeights>; // tunables; defaults in one module
  onProgress?: (attempt: number) => void;
  signal?: AbortSignal;           // cancel from UI
}
type GenerateResult =
  | { ok: true; route: Route; attempts: number }
  | { ok: false; reason: 'outside_region' | 'no_walkable_path_near_start' | 'attempts_exhausted' | 'timed_out' | 'cancelled'; attempts: number; detail?: string };
interface Route {
  geometry: GeoJSON.LineString;   // lon/lat, simplified for display/storage
  lengthM: number;
  type: RouteType;
  request: RouteRequest;          // the resolved request (after surprise-me resolution)
  edgeIds: number[];              // for metrics/tests; not persisted
  metrics: RouteMetrics;          // distanceError, reuseFraction, maxRadiusM, spurM, busyFraction
}
```

`generateRoute(graph, request, options)` is synchronous and pure, given the RNG. The worker wraps it and yields between attempts so it can be cancelled.

**Start snapping.** Project the start onto the nearest edge using a precomputed grid index over edge bounding boxes, built when the graph loads. If the nearest walkable edge is more than 300 m away, fail with `no_walkable_path_near_start`. Outside the region bbox, fail with `outside_region`. The snapped point becomes a virtual node splitting that edge. The route geometry begins with a short connector from the user's point to the snapped point only if they differ by more than a few metres, and that connector is shown dashed and not counted. Region choice: the region whose bbox contains the start. With two NZ cities there is no overlap.

**Biased walk (shared by both route types).** State: current node, arrival bearing, distance used, per-edge use count, and the path so far. At each node, candidate half-edges are scored and one is sampled in proportion to `exp(-cost / T)`:

- *Heading cost*: angular deviation between the candidate's start bearing and the **target heading** (defined per route type below). The weight scales with directness.
- *Turn-back cost*: an immediate U-turn onto the arrival edge is forbidden unless the node has degree 1 (a forced dead end, which is only reachable at the start or via the stem).
- *Reuse cost*: a per-use penalty on already-used edges. It is a hard ban for loops with out-and-back off.
- *Spur cost*: proportional to `edgeSpur`. Entering a dead-end spur is never needed except when starting inside one.
- *Busy cost*: proportional to `edgeBusy`, scaled by edge length.
- *Temperature* `T`: falls as directness rises. At directness 0 the soft costs (heading, busy) are almost flat, so the choice is near-uniform among allowed edges. Hard rules (no U-turn, budget, reuse ban, walkable only) always apply, and spur avoidance stays on. "Truly random" means random among sensible options, not a walk that wanders into dead ends.

**Point to point.** The target heading is set once from a uniform random bearing, with a small random drift per kilometre that grows as directness falls. The walk stops at the first node where `used ≥ distanceM × (1 − tolerance/2)`. If the edge just taken overshoots past `+tolerance`, the attempt instead stops at the best node visited inside the band. The end point is wherever the walk stops, with no user direction hint (decision 7). A walk that reaches a node with no allowed candidates fails the attempt.

**Loop: starting technique mix** (decision 21. This is the testable starting design, and the mix and weights are settled by the evaluation harness):
1. **Distance budget (hard).** Before walking, run one bounded Dijkstra from the start over the graph (radius about `distanceM/2 × 1.2`) to get `home(v)`, the shortest walking distance back to the start from every node in range. With out-and-back off, `home` is recomputed lazily on a graph where used edges are banned, only when the walk enters the homing phase. A candidate edge to `v` is allowed only if `used + len + home(v) ≤ distanceM × (1 + tolerance)`. This guarantees that every partial loop can still close within budget, which is the "always keep enough distance to get home" rule.
2. **Rotating target heading (polygon shape).** Pick a random initial bearing θ₀ and a random turn direction (clockwise or anticlockwise). The target heading at progress `p = used / distanceM` is `θ₀ ± 360° × p` (with jitter that grows as directness falls). That traces a rough polygon or circle. For the first part of the walk, rotation is held back (outbound phase, `p < ~0.15`) so the route actually leaves the start.
3. **Homing pressure.** Once `p ≥ 0.5` (the half-distance point named in the idea doc), or once remaining budget falls below `home(v) × slack` (slack about 1.3), add a cost on edges that don't reduce `home`. Its weight rises as the remaining budget approaches `home(v)`.
4. **Closing leg.** When `remaining − home(current)` is less than about 10% of `distanceM`, finish with the shortest path home (from the Dijkstra tree, or with used edges banned when out-and-back is off). The closing leg is part of the route and counts toward length.
5. **Acceptance.** Length within ±10%, ends at the start, and (out-and-back off) no edge reused except the **stem**: the shared run from the snapped start to its first junction of degree 3 or more, which can't be avoided when starting on a cul-de-sac. The directness slider applies throughout (decision 22): it scales jitter in steps 2 and 3 as well as the temperature.

Alternatives kept in reserve if the harness shows the starting mix fails (rejected as the starting design because each is weaker on one of the decided properties):
- *Waypoint polygon*: pick 3 to 5 random waypoints on a rough circle and join them with shortest paths. This gives good shape and length, but it is destination routing, not a walk grown at intersections (decision 10). It could serve as a last-resort fallback for the final attempts at large distances, but only if the human agrees.
- *Out-and-back mirror*: walk half, return by the same path. Valid only with out-and-back on, and that loop is too dull to be the default.
- *Hosted round-trip APIs* (OpenRouteService `round_trip`): network, keys and quotas, and not the decided method.

**Retries and failure (decision 8).** Each attempt draws fresh randomness from the same RNG stream. After a failed attempt the core may slightly relax soft weights (for example lowering the reuse penalty when out-and-back is on, or raising the temperature) but never hard rules. It stops at `maxAttempts` (default 40, tuned in build) or `timeLimitMs` (default 120 s, within decision 15), and returns the most specific failure reason it saw.

**Quality metrics** (computed for every route and used by both the tests and the evaluation harness): distance error, closure gap (loops), reuse fraction, maximum radius from start ÷ distance (catches "stays near the start"), spur metres, busy-road fraction, and turn count per km. Variety is measured across routes: edge-set Jaccard overlap between consecutive re-rolls from one start.

**Randomness.** The core never calls `Math.random`. It uses a small seedable PRNG (for example mulberry32 or sfc32). The app seeds it from `crypto.getRandomValues` on every Generate or Re-roll, so routes vary in the product. Seeds are not shown, stored or accepted from the user (seeded route codes are Backlog). Tests and the evaluation harness pass fixed seeds.

### 3.5 Surprise me

A pure function `resolveSurprise(rng, { distanceM, start }) → RouteRequest` picks the type (loop or point to point with equal probability), directness (uniform 0 to 1), and, for loops, out-and-back (equal probability). Distance and start always come from the user (decision 20). The resolved request is returned on the `Route` and shown in the UI as chips. Re-roll repeats the user's last action: if it was Surprise me, Re-roll surprises again with fresh randomness. If the user starts with Surprise me and then changes a setting, the next Generate uses the settings as shown.

### 3.6 Runtime placement and graph loading (default D4: browser)

- The routing core runs in a dedicated **Web Worker**. Messages: `load(regionId)` → `loaded | error`; `generate(request, seed)` → `progress(attempt)` … `result(GenerateResult)`; `cancel`. The main thread never blocks.
- The worker fetches `<GRAPH_BASE_URL>/<region>.graph.bin` only when a start point falls in that region, decompresses it (`DecompressionStream`), and keeps it in memory for the session. The browser HTTP cache plus the Cache API keep it for repeat visits. A graph format version check refuses stale caches.
- The UI depends on a `RouteGenerator` interface (`generate(request, signal, onProgress) → Promise<GenerateResult>`). The default implementation is the worker adapter. The D4 fallback is an HTTP adapter calling a Node endpoint that wraps the same core. That would need a host chosen by the human.

### 3.7 Web app

- **Stack:** Vite + React + TypeScript. The map is Leaflet through react-leaflet, with raster tiles from `TILE_URL_TEMPLATE` (default: the OSM standard tile server, for light personal use under its policy) and attribution from `TILE_ATTRIBUTION`. "© OpenStreetMap contributors" is always shown.
- **Layout (phone first):** a full-screen map with a bottom sheet holding the controls: start (Locate me / tap map / search), distance (numeric input plus stepper, km), type (segmented: loop / point to point), directness slider, out-and-back toggle (shown for loops only), and large Generate, Re-roll and Surprise me buttons. Once a route exists the sheet collapses to show the route length, the chosen settings, and Save / Re-roll. On wider screens the sheet becomes a side panel.
- **Start input:** `navigator.geolocation` (HTTPS or localhost). Tapping the map places or moves a draggable pin. Search sends a geocoding request only on submit (no autocomplete), at most one request per second, with results restricted to NZ (`countrycodes=nz`) and the endpoint from `GEOCODER_URL` (default: public Nominatim, within its policy). The supported regions' outlines can be shown faintly so users can see where routes are possible.
- **Generating state:** a spinner with the attempt count and a Cancel button. Results are drawn as a polyline with start and end markers and a direction cue (arrowheads or start/finish labels). Failures show the reason text from §3.4.
- **Saved routes:** a list view (name, date, length, type). Opening one draws it. Delete asks for confirmation. Names default to e.g. "12.3 km loop – 29 Nov" and can be edited when saving.
- **Auth:** Supabase Auth email magic link (works with Supabase's built-in email provider without extra provider setup; OAuth can be added by the human later). The session persists through supabase-js. Pressing Save while signed out opens the sign-in prompt and keeps the unsaved route in memory until sign-in finishes. The magic-link return goes to `SITE_URL`.
- **Config** (Vite exposes only `VITE_`-prefixed vars to the client): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TILE_URL_TEMPLATE`, `VITE_TILE_ATTRIBUTION`, `VITE_GEOCODER_URL`, `VITE_GRAPH_BASE_URL`, `VITE_ROUTE_MAX_ATTEMPTS`, `VITE_ROUTE_TIME_LIMIT_MS`, and, for the D4 fallback only, `VITE_ROUTE_API_URL`. Build scripts read `OSM_EXTRACT_URL` and `OSMIUM_DOCKER_IMAGE`. All of these are listed in `.env.example` with placeholder or default values. If Supabase isn't configured, the app still generates routes and hides save and sign-in with a notice. That is what makes local runs and tests work without Supabase.

### 3.8 Persistence (Supabase)

Migration `supabase/migrations/<ts>_saved_routes.sql`:

```sql
create table public.saved_routes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  region text not null,
  route_type text not null check (route_type in ('loop','point_to_point')),
  request jsonb not null,          -- resolved RouteRequest incl. directness, allowOutAndBack, surprise flag
  length_m integer not null,
  geometry jsonb not null,         -- GeoJSON LineString, simplified (Douglas–Peucker ~5 m)
  created_at timestamptz not null default now()
);
alter table public.saved_routes enable row level security;
-- select / insert / update / delete policies: using (user_id = auth.uid()) [with check (user_id = auth.uid())]
create index on public.saved_routes (user_id, created_at desc);
```

Saved routes store **geometry**, not a seed or edge IDs. That keeps them independent of graph rebuilds and doesn't touch the seeded-route-codes backlog item. JSONB was chosen over PostGIS because no spatial queries are needed on day 1. Saved geometry is a Produced Work under ODbL (§6).

`SavedRoutesRepo { list(); get(id); save(input); rename(id, name); remove(id) }` has a `SupabaseSavedRoutesRepo` and an `InMemorySavedRoutesRepo`. UI tests use the fake. An optional integration test against a local Supabase stack (`supabase start`) is skipped unless `SUPABASE_INTEGRATION=1` is set, so CI and the default `npm test` never need it. The pipeline doesn't apply migrations to a hosted project.

### 3.9 Testing, evaluation and CI

- **Vitest** for the core, the builder (from fixture OPL) and the UI (jsdom + Testing Library, with the `RouteGenerator` and `SavedRoutesRepo` fakes, and Leaflet stubbed where jsdom can't render). There are no network calls in tests: `fetch` is stubbed and the test setup fails loudly on any real request.
- **Property-style tests** over many fixed seeds and fixtures check the hard invariants: every route is a contiguous chain of walkable edges, it is within tolerance, loops close, the reuse rule holds, there are no U-turns except at forced dead ends, and only `RouteRequest`-valid inputs are accepted.
- **Evaluation harness** `npm run eval -- <region> [--n 200]` runs in Node on built graphs (not part of `npm test`, since it needs data) and prints a metrics table per distance band and route type. Its results feed tuning and the docs.
- **Lint and typecheck:** ESLint (typescript-eslint, react-hooks), `tsc --noEmit`, and `prettier --check`. `npm run lint` covers all three.
- **CI:** `.github/workflows/ci.yml` runs on push and pull_request: Node LTS, `npm ci`, `npm run lint`, `npm test`. No secrets and no data download. Until the workflow lands, PRs record local runs (§2.7).
- **Docs:** `README.md` covers setup, env and data build. `docs/TESTING_AND_EVALUATION.md` and `docs/TODO.md` are created in the shape §2.7 describes, plus `docs/research/coverage.md` and `docs/ARCHITECTURE.md` (a condensed form of this section).

### 3.10 Key decisions and rejected alternatives (summary)

| Decision | Chosen | Rejected (why) |
|---|---|---|
| Language | TypeScript throughout | Python core (osmnx) plus a TS UI: two toolchains, and the walk can't run in the browser |
| Walk engine | Custom walk on own graph | OSRM, GraphHopper, Valhalla or hosted APIs: no step-by-step graph walking, and they need servers or keys (§2.4) |
| Graph in DB | No | pgRouting on Supabase: a walk with one query per step is chatty, and the core couldn't be tested offline |
| Walk location | Browser Web Worker (D4 fallback: Node endpoint) | Supabase Edge Functions: memory and CPU limits for a 50 km-radius graph |
| PBF tooling | osmium-tool in Docker → OPL → TS builder | Pure-JS PBF parsers (less maintained); osmnx (Python, GDAL on Windows) |
| Map | Leaflet + raster tiles | MapLibre: needs a vector tile source or style, so more setup; Leaflet is enough for drawing a polyline |
| Storage | JSONB GeoJSON | PostGIS geometry: no spatial queries needed yet |
| Auth | Magic link | Password: more UI; OAuth: needs human-side provider setup |

## 4. Non-functional requirements

**Route correctness (hard, always true for any returned route)**
- Every segment lies on an edge the chosen walkability profile admits (decision 5). Roads with no footpath, motorways and trunk roads are never used. The only off-graph part is the dashed start connector, which isn't counted.
- Length is within ±10% of the request (decision 6). Requests outside 2 to 100 km are rejected in the UI and by the core.
- A loop ends at its start. With out-and-back off, no edge is reused beyond the start stem.
- The walk never makes a U-turn mid-route and never enters a dead-end spur unless it starts inside one.

**Variety**
- On the real graphs, for each distance band (2 to 5, 5 to 21, 21 to 42, 42 to 100 km), the median edge-set Jaccard overlap between two consecutive re-rolls with identical settings from the same start is at most 0.3, and identical routes appear in under 1% of pairs. These are evaluation-harness targets, recorded with results, not CI gates.

**Performance**
- Default runtime (D4 browser): the graph for one region is at most ~15 MB compressed on the wire and ~150 MB in memory. Loading and decoding on a mid-range phone takes under ~10 s on a warm cache.
- Median generation time under 10 s for routes up to 21 km and under 60 s up to 100 km on a mid-range phone. The hard ceiling is `timeLimitMs` (default 120 s, configurable and always under the 10 to 15 minute allowance, decision 15). The main thread never blocks for more than ~50 ms, and Cancel always responds.
- Success rate (a route returned within the retry cap) of at least 95% for 2 to 21 km requests from starts inside the inner city and suburbs bands. The rate for longer bands is measured and reported (it depends on D2).

**Phone usability (decision 13)**
- Fully usable at 360 × 640 CSS px in portrait. Touch targets at least 44 × 44 px. Primary actions can be reached one-handed in the bottom sheet. There is no horizontal scrolling, and the map pans and zooms with touch.
- Works on current iOS Safari and Android Chrome. Desktop browsers work too, with a side-panel layout.

**Accessibility**
- All controls have labels and can be operated by keyboard. The slider and toggles expose their values to assistive technology. Colour contrast meets WCAG 2.1 AA for text and controls. Route length and failure messages are announced through a live region.

**Security and privacy**
- RLS is enabled on `saved_routes`, with every policy keyed on `auth.uid()`. Only the anon/publishable key reaches the client. The service-role key never appears in code, config or `.env.example`.
- No secrets are committed. `.env` is git-ignored, and `.env.example` holds placeholders only.
- The user's location stays in the browser unless they save a route (the saved geometry then includes the start). Typed searches go to the configured geocoder. There is no analytics or tracking on day 1.

**Licensing and third-party policies**
- OSM attribution is visible on the map at all times. The coverage report and README state that graph files are ODbL derivative databases, and they carry attribution and a licence notice when served.
- Default use of public OSM tiles and Nominatim stays within their usage policies: identifying referer, no bulk requests, geocoding on submit only, at most 1 request per second.

**Testability and maintainability**
- `npm test` and `npm run lint` pass offline with no Supabase and no built region data. The core is deterministic for a given seed. No test depends on wall-clock timing except through injected clocks.
- The routing core has no dependency on DOM, network or Supabase modules, enforced by an ESLint import-boundary rule.
- Scripts run on Windows (PowerShell or Git Bash) and Linux CI. They are Node scripts, not POSIX shell, and Docker is used only for osmium. `.gitattributes` enforces LF for text and fixtures.
- Tunable weights, thresholds and caps live in one documented defaults module, and configurable limits are read from env.

## 5. Out of scope

Not built in this epic:
- Everything in the idea doc's **Backlog**: GPX export, share links, remembering last-used settings, seeded route codes (including any UI or URL that shows or accepts a seed), avoiding routes already run, elevation preference, themed routes, route-as-art, challenge mode, Strava or Garmin integration, weekly notifications, multi-city expansion, route "feel" preferences, and learned route taste.
- Everything in the idea doc's **Out of scope**: GPX or watch export, sharing and social features, elevation, pace, turn-by-turn directions, and regions beyond NZ. Within NZ, only Wellington and Christchurch (decision 2).
- Day-1 non-concerns (decision 16): closed or private path handling beyond the cheap `access`/`foot` tag exclusion in §3.2, hills and elevation, safety (lighting, isolation, crossings).
- User direction hints or destination choice for point to point (decision 7). Manual route editing or dragging waypoints.
- Offline or PWA mode and installable app. Native apps.
- Live OSM updates or a scheduled data refresh. Graphs are rebuilt manually by command.
- Conflating DOC, LINZ or council data, unless D3 calls for it. That would be a new decision for the human.
- A hosted routing server, unless D4 calls for it (the design allows for it, §3.6).
- Creating or configuring any external resource: the Supabase project, auth providers, redirect URLs, the tile provider account or keys, hosting, domains, production env vars, or applying migrations to a hosted database. The human does these (§6).
- Rate limiting, admin tools, analytics, and email template customisation.

## 6. Risks and hazards

### Pipeline guardrail
- **No pipeline stage may create paid or external resources or write secrets.** This covers Supabase projects, tile-provider or routing API keys, hosting accounts, DNS, and so on. Stages may write `.env.example` with placeholders and code that reads env vars. Real values are supplied by the human.

### External setup the human must do (blocking for end-to-end use, not for local development)
- Create the Supabase project. Record its URL and anon/publishable key in a local `.env`. Enable an auth method and configure redirect URLs for local and production origins. Apply migrations to the hosted project, or allow the pipeline to apply them only to a local stack.
- Choose a tile provider and create an API key, or accept light use of OSM's tile server under its policy for personal use, or self-host PMTiles.
- Choose hosting for the web app (HTTPS is needed for geolocation on phones) and for any backend or graph service. Set production env vars there.
- Any hosted routing or geocoding API key, if one is chosen.

### Data and licensing
- **OSM ODbL 1.0**: every map view must show "© OpenStreetMap contributors" with a link to the copyright page. A preprocessed graph derived from OSM is a Derivative Database. If it is publicly distributed, for example as a static asset served to browsers, ODbL share-alike and attribution obligations apply to it (https://osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ). Saved user routes are Produced Works and generally fine.
- Mixing DOC/LINZ (CC BY 4.0) or council data with OSM needs a licence check before redistribution.
- Third-party usage policies (OSM tiles, Nominatim, public Overpass) forbid heavy or production use. Relying on them unthrottled risks being blocked.

### Data volume and coverage
- The NZ PBF is a few hundred MB. A region graph for 100 km routes (decision 14) must cover a radius of roughly 50 km around Wellington or Christchurch. That covers the Hutt, Porirua and Kāpiti for Wellington, and Selwyn, Waimakariri and Banks Peninsula for Christchurch. Graph build time, memory and artefact size are unknown until measured. Committing large data files to git is a hazard: use download-and-build scripts and git-ignore the outputs.
- Footpath coverage is the idea doc's First milestone and the main plan-changing unknown. The ambiguity in sidewalk tagging (§2.2) directly affects whether "must use footpaths" (decision 5) leaves a connected graph, especially outside city centres and for long routes.
- Wellington's terrain, harbour and coastline constrain connectivity, which is an idea-doc risk. Disconnected graph components (islands of footpath) can trap a random walk.
- OSM data changes over time. Refresh cadence and reproducibility of graph builds are undefined.

### Repo and tooling
- **No existing tests, linter, package manifest or project structure.** The first task sets conventions that every later task inherits.
- **No CI.** Verification is local-only. The reviewer agent and plan template require "CI green", which cannot be satisfied literally. Downstream stages need a stated substitute (for example, a local test and lint run recorded in the PR) or the reviewer will block.
- **Randomness makes tests hard.** Behaviour that must be "different almost every time" and quality tuning that is "open ended" need seeded or injectable randomness to be testable, and the backlog item "seeded route codes" must not be built (Backlog).
- **`docs/` does not exist.** The first merge must create `docs/TESTING_AND_EVALUATION.md` and `docs/TODO.md` in the expected shape.
- **`guard-merge.sh` depends on `jq`, which is not installed on the dev machine** (`which jq` finds nothing). If `jq` is missing, `cmd` is empty and the hook never blocks anything, so the merge guard is silently inactive. This is pipeline tooling outside the product, recorded here as a hazard only.

### Windows development machine
- Windows 11, with Git Bash and PowerShell. Node v26 and npm are installed. `python` resolves to the WindowsApps path, which may be the Microsoft Store stub rather than a real interpreter. Docker Desktop is installed.
- Native geospatial tooling (osmium-tool, osm2pgrouting, OSRM/Valhalla builds, GDAL for `osmnx`/`geopandas`) is awkward on Windows. It usually needs Docker, WSL, conda or prebuilt wheels. npm scripts must avoid POSIX-only shell syntax, or explicitly target Git Bash.
- Path separators, CRLF line endings (no `.gitattributes` exists) and long-path limits can break scripts and fixtures.
- Mobile testing of geolocation needs HTTPS or a tunnel. A phone hitting a LAN `http://` dev server will not get location.

### Product risks carried from the idea doc
- Route quality (not ugly, no dead ends) is the hardest part.
- Patchy footpath and trail coverage may limit variety.
- Wellington terrain and coastline may limit variety more than Christchurch.
- A poorly tuned random walk can feel aimless or stay close to the start.
- Direct graph access may mean a heavier build than calling an existing routing service.

### Risks introduced by the design (define-done pass)
- **Inferred footpaths can break decision 5.** The *Urban-inferred* and *Permissive* profiles (§3.2 D1) assume that untagged urban streets have footpaths. Where that is wrong, a route uses a road without a footpath. Mitigations: the research measures how much length depends on inference, busy inferred roads cost more, and the report states the residual risk. The human may prefer *Strict* even at a cost in variety.
- **Browser graph size and memory on phones.** A ~50 km-radius graph may exceed the D4 thresholds, or iOS Safari memory limits may kill the worker tab. That is the trigger for the Node fallback, which needs hosting the human must set up. Until it is measured, this is the largest unknown in the design.
- **First-load cost on mobile data.** Fetching a multi-MB graph at the start of a run on cellular may be slow. Mitigations: lazy per-region load, caching, and a progress indicator. This can't be removed entirely without a server.
- **ODbL share-alike for served graph files.** Serving `<region>.graph.bin` to browsers is public distribution of a derivative database. Attribution, an ODbL licence notice and an offer of the database (or the build recipe) must accompany it. Getting this wrong is a licence breach, not just a policy issue.
- **Dijkstra cost per attempt.** A bounded Dijkstra for `home(v)` on large graphs, plus recomputation with banned edges when out-and-back is off, may dominate generation time for long loops. Mitigations: compute it once per request and reuse it across attempts (the start is fixed), recompute lazily, and use a binary-heap priority queue.
- **Region boundary effects.** Starts near a bbox edge, or point-to-point routes at high directness and long distance, run into the graph boundary, which acts like a dead end. The walk turns, but variety drops and the failure rate rises. That is acceptable but should be visible in evaluation.
- **Tuning may never converge.** Weights interact (temperature against homing, spur against reuse). The evaluation harness is the only defence, and "good" route quality stays partly subjective (an idea-doc risk). Hard-coding thresholds in tests makes later tuning cause test failures, so tests assert invariants, not tuned qualities.
- **Retry and tolerance tension.** Strict acceptance with a low attempt cap fails too often, especially with out-and-back off on tree-like trail networks (Wellington hills). A high cap makes waits longer. Decision 8 leaves the cap to tuning. Surprise me can draw hard combinations (direct + no out-and-back + long), so its failure rate needs its own measurement.
- **Seeded RNG leaking into the product.** If the app reused a fixed seed (from a test helper, say) or seeded from time with low resolution, re-rolls would repeat. Product seeding must come from `crypto.getRandomValues`, and a test should check that two app-level generate calls use different seeds.
- **Fixture graphs aren't representative.** Invariant tests on tiny graphs pass while real-graph behaviour is poor. The evaluation harness on real data covers this but isn't in CI (no data in CI).
- **osmium Docker image on Windows.** Volume mounts, path translation, and Docker Desktop not running break `data:extract`. A pinned image and Node-wrapped invocation reduce, but don't remove, the friction. CI doesn't run the data pipeline, so breakage there is caught only by hand.
- **Public tile server and Nominatim defaults.** These are fine for one personal user. If more runners adopt the tool, the policies are breached. The env-configurable endpoints exist so the human can switch providers, but they won't switch themselves.
- **Magic-link redirect on phones.** Links opened in a mail app's in-app browser may land in a different browser context from the one the user started in, so sign-in appears not to work. The human must configure `SITE_URL` and redirect URLs per environment. The UX copy should tell users to open the link in the same browser.
- **Saved geometry size.** A 100 km route with fine detail can produce large JSONB rows. Simplification (§3.8) limits this. Very long point lists also slow Leaflet on low-end phones.
- **The research may need a heavier pipeline than planned.** If D3 (supplementary data) or D4 (server) is triggered, the scope grows in pipeline and hosting. If D5 (stop) is triggered, everything after the research is paused.

## 7. Assumptions and open questions

Carried from the idea doc: open questions are "none blocking". The loop method mix (decision 21) and data coverage are left to planning, and coverage research is the First milestone, which must come first (§3.2).

### Assumptions

- ASSUMED: TypeScript for every part (data builder, routing core, web app, tests) in a single npm package (because one toolchain keeps the pipeline's allowed `npm` commands sufficient, lets the core run in browser and Node unchanged, and avoids Python/GDAL friction on Windows).
- ASSUMED: Vite + React + TypeScript for the web app (because it is the most widely used, well-documented SPA setup, with first-class env-var handling and fast tests through Vitest).
- ASSUMED: Leaflet via react-leaflet with raster tiles from an env-configured URL template, defaulting to the OSM standard tile server for light personal use (because drawing a polyline on a phone-friendly map needs nothing heavier, and no provider account can be created by the pipeline).
- ASSUMED: OpenStreetMap is the sole data source at the start, with DOC/LINZ/council data only if research decision D3 calls for it (because OSM is the only openly licensed routable dataset covering both urban footpaths and trails in one schema, and mixing sources adds licence and conflation work).
- ASSUMED: The data pipeline is Geofabrik NZ PBF → osmium-tool (pinned Docker image) for region cut and tag filter → OPL text → a TypeScript graph builder (because osmium is the standard, well-maintained OSM tool, Docker makes it work the same on Windows, and OPL keeps node topology in a format simple enough to parse and to handwrite as fixtures).
- ASSUMED: Downloading public OSM extracts and light, throttled Overpass use during the research and data build are allowed for the pipeline (because they create no accounts, resources or secrets. Tests never use the network).
- ASSUMED: A compact CSR-style binary graph with contracted degree-2 chains, precomputed dead-end spur lengths and a busy-road attribute per edge (because constant-time adjacency and spur lookup are what a step-by-step walk needs, and typed arrays keep memory and transfer size small enough for a browser).
- ASSUMED: The walk runs in a browser Web Worker by default, with the same core behind a Node HTTP endpoint as the fallback if research decision D4's size or speed thresholds (~15 MB compressed, ~150 MB in memory, ~30 s per generation) are exceeded (because static hosting needs no server for the human to run, and the 10 to 15 minute allowance relaxes CPU limits but phone memory is the real constraint).
- ASSUMED: Walkability is a selectable profile (Strict / Urban-inferred / Permissive), with Urban-inferred as the provisional default until research picks the least permissive profile that connects about 90% of inner-city and suburban sample starts (because OSM sidewalk tagging in NZ is incomplete, and treating every untagged street as footpath-less would likely fragment the graph, while treating every road as walkable would break decision 5).
- ASSUMED: Motorway, trunk, `foot=no`, `access=no|private` (without a foot override) and `sidewalk=no` roads are excluded under every profile, and busy roads that have footpaths are only penalised (because the idea doc says busy roads are to be avoided "where possible", while footpath use is mandatory).
- ASSUMED: Each region is a fixed bounding box of about 50 km around the city centre, finalised by research decision D2, and the graph boundary acts as a dead end for the walk (because 100 km loops need about that reach, and long point-to-point routes that would leave the region are rare and can fail honestly).
- ASSUMED: If long routes (42 to 100 km) prove infeasible from many starts, the 2 to 100 km range stays and such requests fail through the normal retry and failure message, rather than being capped (because decision 14 is decided and isn't for this pass to change).
- ASSUMED: The loop starting design combines a hard distance budget (shortest-distance-home from one bounded Dijkstra per request), a rotating target heading for a rough polygon shape, homing pressure from the half-distance point, and a shortest-path closing leg in the last ~10% of budget (because the budget rule guarantees closure at the right length, the rotating heading gives the polygon-like shape decision 11 describes, and each part can be tested and tuned separately as decision 21 expects).
- ASSUMED: The closing leg of a loop may use a shortest path home over at most ~10% of the distance (because exact closure by a pure walk is unreliable, and a short, final, budget-bounded leg keeps the route essentially grown at intersections per decision 10).
- ASSUMED: The waypoint-polygon method is kept only as an unbuilt reserve, not a fallback in the product (because it is destination routing, which decision 10 rules out as the core method).
- ASSUMED: The directness slider maps to softmax temperature plus heading jitter, and at its random end the hard rules (no mid-route U-turn, budget, reuse ban, walkable only) and dead-end avoidance still apply (because the idea doc's bias rules describe the walk as a whole, and "truly random" means random among sensible choices).
- ASSUMED: With out-and-back off, edge reuse is banned except for the stem from the start to its first junction of degree 3 or more (because a start on a cul-de-sac can't otherwise form any loop, and "genuinely circular" is still met beyond that stem).
- ASSUMED: Point-to-point walks stop at the first node at or above 95% of the target and accept anything within ±10% (because decision 6 gives the tolerance, and stopping slightly early avoids overshooting on long edges).
- ASSUMED: Default retry cap is 40 attempts with a 120 s wall-clock limit, both configurable by env (because decision 8 leaves the number to tuning, and 120 s is a comfortable start inside the 10 to 15 minute allowance that keeps a waiting runner's experience bearable).
- ASSUMED: Retries may relax soft weights but never hard rules (because a returned route must always meet decisions 4, 5 and 6, while softer preferences can give way to find any route).
- ASSUMED: The core takes an injected seedable PRNG. The app seeds it from `crypto.getRandomValues` on every Generate and Re-roll, and seeds are never shown, stored or accepted (because tests need determinism while the product must vary, and seeded route codes are Backlog).
- ASSUMED: Surprise me picks loop or point to point with equal probability, directness uniform from 0 to 1, out-and-back with equal probability for loops, shows the chosen settings, and Re-roll after Surprise me surprises again (because decision 20 randomises "everything else" with no weighting given, and re-roll means "same action again").
- ASSUMED: A start more than 300 m from any walkable edge, or outside both regions, fails immediately with a specific message, and a dashed uncounted connector joins the user's point to the snapped start (because a start a few metres off the path is normal, but a distant one means the user is outside coverage).
- ASSUMED: Typed start points use a geocoder on submit only (no autocomplete), restricted to NZ, with an env-configured endpoint defaulting to public Nominatim (because decision 1 asks for typed input, and Nominatim's policy forbids autocomplete and heavy use).
- ASSUMED: Generating routes needs no account. Sign-in is needed only to save or view saved routes, and a route made while signed out survives the sign-in flow in memory (because the core loop must stay one tap from opening, and accounts exist for cross-device saves, decision 19).
- ASSUMED: Supabase Auth uses email magic links on day 1 (because they work with Supabase's built-in email provider without the human registering OAuth apps, and they avoid password UI).
- ASSUMED: Saved routes are stored as simplified GeoJSON geometry plus the resolved request in a JSONB-based `saved_routes` table with owner-only RLS. Saved routes can be listed, opened, renamed and deleted (because geometry survives graph rebuilds, PostGIS adds nothing without spatial queries, and these are the minimum operations for "found again later").
- ASSUMED: The app runs without Supabase config, with save and sign-in hidden and a notice shown, and every Supabase access sits behind a `SavedRoutesRepo` interface with an in-memory fake (because tests and local runs must not need Supabase).
- ASSUMED: An optional Supabase integration test runs only against a local `supabase start` stack when `SUPABASE_INTEGRATION=1` is set, and the pipeline never applies migrations to a hosted project (because the pipeline may not touch external resources).
- ASSUMED: Vitest for all tests, ESLint (typescript-eslint, react-hooks, an import-boundary rule for the core), `tsc --noEmit` and `prettier --check` behind `npm run lint` (because these are the default, best-supported choices for a Vite + TypeScript project and run under the allowed `npm` commands).
- ASSUMED: GitHub Actions CI runs `npm ci`, `npm run lint` and `npm test` on Node LTS for push and pull_request, with no secrets and no data download (because the constraint requires CI for tests and lint, and real-data evaluation can't run without the network and built graphs).
- ASSUMED: Route quality and variety targets (§4 Variety, success rates) are evaluation-harness targets recorded in docs, not CI gates, while CI asserts hard invariants (because tuning is open-ended and tuned thresholds in tests would turn every tuning change into a test failure).
- ASSUMED: The research milestone produces `docs/research/coverage.md` from a reproducible script and ends with explicit decisions D1 to D5 (because the idea doc says its answer could change the whole plan, so the answer has to be checkable and the branch points written down).
- ASSUMED: Built data (`data/raw/`, `data/build/`) is git-ignored and rebuilt by command, while small handwritten OPL fixtures are committed (because national and regional OSM files are hundreds of MB and change daily, §6).

### Open questions (non-blocking; record answers in the coverage report or docs)
- Which walkability profile is acceptable to the human if research shows only *Urban-inferred* or *Permissive* keeps the network connected? (Footpath strictness against variety, D1.)
- If the browser graph exceeds D4 thresholds, the Node fallback needs hosting the human must choose and create. Until then, the D4 fallback can be developed and tested only locally.
- Production tile provider and geocoder, if usage grows beyond light personal use of OSM's public services.
- Graph refresh cadence (manual for now).
