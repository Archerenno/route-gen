---
id: route-generator-plan-t18
title: "SavedRoutesRepo interface with in-memory fake and Supabase implementation"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T18
depends_on: [route-generator-plan-t09]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.8: `SavedRoutesRepo { list(); get(id); save(input); rename(id, name); remove(id) }` in `src/app/data/`, `InMemorySavedRoutesRepo`, and `SupabaseSavedRoutesRepo` using `@supabase/supabase-js` against the `saved_routes` shape (name, region, route_type, request jsonb, length_m, geometry jsonb), with geometry simplified (Douglas-Peucker ~5 m) before saving and default names like "12.3 km loop – 29 Nov". Client creation from `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`, returning "not configured" when absent.

Acceptance: shared contract tests run against the fake; Supabase impl tested with a stubbed client; simplification tests; no network.

## Start prompt
Goal: persistence abstraction. Read scope §2.6, §3.8, §4 security. Only the anon key ever; no service-role key anywhere.
Not in this task: SQL migration/RLS (T19), sign-in UI (T20), saved-routes UI (T21).

