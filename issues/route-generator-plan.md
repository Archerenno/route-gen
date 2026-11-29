---
id: route-generator-plan
title: "Random Running Route Generator"
type: epic
status: active
priority: med
scope: plan/epics/route-generator-plan/scope.md
tasks: [route-generator-plan-t01, route-generator-plan-t02, route-generator-plan-t03, route-generator-plan-t04, route-generator-plan-t05, route-generator-plan-t06, route-generator-plan-t07, route-generator-plan-t08, route-generator-plan-t09, route-generator-plan-t10, route-generator-plan-t11, route-generator-plan-t12, route-generator-plan-t13, route-generator-plan-t14, route-generator-plan-t15, route-generator-plan-t16, route-generator-plan-t17, route-generator-plan-t18, route-generator-plan-t19, route-generator-plan-t20, route-generator-plan-t21, route-generator-plan-t22, route-generator-plan-t23, route-generator-plan-t24]
---

# Random Running Route Generator: Idea Doc

Last updated: 2026-11-29 (v0.9, ready for handoff)

## The idea
A single-purpose tool. Enter a distance, choose point to point or loop, press generate, get a running route on a map. Nothing else.

## Core experience
- Inputs: distance, route type (point to point or loop), start point.
- Start point is either typed/picked by the user or taken from the browser's location.
- Output: the route drawn on a map. No export on day 1.
- Accounts are included on day 1 so saved routes are available across devices. Sign-in is expected to be handled by an existing service (user has Supabase in mind).
- Pressing generate repeatedly should give a different route almost every time. Getting the same route twice should be very unlikely.
- Point to point: the end point is fully random, with no direction hints from the user.
- Distance accuracy: within 10% either side of the requested distance is acceptable.
- If a suitable route is not found, the tool retries automatically up to a set number of attempts (number to be tuned during build). Only after that does it tell the user it could not find a route.

## Day 1 features
- **Re-roll:** one tap to generate a new route with the same settings.
- **Save:** keep a route you like so it can be found again later, on any device, tied to the user's account.
- **Surprise me mode:** the user still chooses the distance (runners usually know how far they want to go) and the start point. Everything else is randomised: loop versus point to point, the directness slider, and the out-and-back toggle.

## How routes are created
- Routes are grown step by step from the start point, making a choice at each intersection, rather than picking a destination and routing to it.
- The walk is biased, not purely random: it prefers heading onward over wandering, avoids retracing itself, and avoids pointless dead-end spurs.
- It stops when the target distance is reached (full distance for point to point, half distance for loops).
- Because every step stays on a footpath or trail, the end point is always reachable and the distance is easy to hit.
- Directness slider: the user controls how direct versus random the walk is. One end gives purposeful, fairly straight routes, the other gives true randomness.
- Loops: the route follows a rough polygon-like shape. The walk starts heading out, then gradually begins turning and steering back toward the start, always keeping enough distance left to actually get home. A combination of techniques is expected, built around a strict distance budget so the loop always closes at the right length (including at the messy end of the slider). The exact mix is deliberately left open for planning and implementation, where testing will show what works best in practice.
- The directness slider applies to the whole loop, not just the outbound half.

## Loop option
- A toggle on loops: allow or disallow out-and-back sections.
  - Off: the loop should be genuinely circular.
  - On: reusing the same stretch of path is fine.

## Running-specific requirements
- Routes MUST use footpaths and trails. Running on roads without footpaths is not acceptable.
- Route should avoid busy, unsuitable roads where possible.

## Scope
- Regions: New Zealand only, in practice Wellington and Christchurch.
- Platform: web, map view only for day 1. Phone use is important: the tool is likely opened on a phone at the start of a run, so it must work well on a small screen.
- Distance range: minimum 2km, maximum 100km.
- Wait time: up to 10 to 15 minutes is acceptable for a result. The user can leave the window open.
- Not a concern for day 1: closed or private paths, hills and elevation, safety (lighting, isolation, road crossings).

## Backlog (parked, all good ideas)
- GPX export for watches (likely the most valuable next addition)
- Share link that reopens the exact route
- Remember last used settings
- Seeded route codes so a route can be regenerated exactly
- "Avoid routes I have already run" using run history
- Elevation preference (flat to hilly)
- Themed routes (waterfront only, most green space, tour the parks)
- Route as art (loops shaped like a given pattern)
- Challenge mode (a random route plus a goal, such as a cafe at the halfway point)
- Strava or Garmin integration
- Weekly random route notification
- Multi-city expansion beyond Wellington and Christchurch
- Route "feel" preferences (e.g. favour parks and waterways, avoid city centres). Adds a moderate amount of complexity on top of the base tool, so deferred.

- Learned route taste (maybe, learning-driven): the tool learns what makes a route pleasant from thumbs up/down on generated routes. Expected product benefit is small for a single user, so only worth doing as a learning exercise or if other runners start using it. Try rule-based fixes first.

## Out of scope (for now)
- GPX or watch export
- Sharing and social features
- Elevation preferences, pace, turn-by-turn directions
- Regions beyond NZ

## Decisions log
| # | Decision | Status |
|---|----------|--------|
| 1 | Start point: user input or browser location | Decided |
| 2 | Coverage: Wellington and Christchurch | Decided |
| 3 | Output: map view only (day 1) | Decided |
| 4 | Out-and-back: user toggle on loops | Decided |
| 5 | Footpaths and trails required | Decided |
| 6 | Distance tolerance: 10% either side | Decided |
| 7 | Point to point end: fully random | Decided |
| 8 | Failure: retry up to a cap, then tell the user | Decided |
| 9 | Route feel preferences: day 2 | Decided |
| 10 | Route creation: biased random walk at intersections | Decided |
| 11 | Loops: rough polygon shape, turning and steering home partway through | Decided, method to be tested in implementation |
| 12 | Directness slider (direct to truly random) is a user input | Decided |
| 13 | Phone-friendly is a requirement | Decided |
| 14 | Distance range 2km to 100km | Decided |
| 15 | Wait time up to 10 to 15 minutes | Decided |
| 16 | Closed paths, hills, safety not a concern | Decided |
| 17 | Day 1 adds re-roll, save, and surprise me mode | Decided |
| 18 | Everything else brainstormed goes to backlog | Decided |
| 19 | Accounts in scope on day 1, saved routes work across devices | Decided |
| 20 | Surprise me: user sets distance, everything else randomised | Decided |
| 21 | Loop method: distance budget plus combined techniques, final mix settled by testing | Decided |
| 22 | Slider applies to the whole loop | Decided |

## Open questions
None blocking. Remaining technical choices (loop method mix, data coverage) are for the planning model.
## First milestone (for the planning model)
Before building anything, research whether the available map data has good enough footpath and trail coverage in Wellington and Christchurch, including areas beyond the cities for longer routes. This is a technical research question and it could change the whole plan, so it must be answered first.

## Risks
- Route quality (not ugly, not dead ends) is the hardest part of the idea.
- Footpath and trail coverage in the map data may be patchy in places, which could limit variety.
- Wellington's terrain and coastline may limit route variety more than Christchurch.
- A random walk can feel aimless or stay close to the start if the bias is poorly tuned.
- The walk needs direct access to the footpath and trail network, which may mean a heavier build than asking an existing routing service.

## Rough size
Small project. Roughly 20 to 30 hours for a working day-1 version, with quality tuning being open ended.


Split into tasks route-generator-plan-t01…route-generator-plan-t24.
