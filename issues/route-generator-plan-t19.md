---
id: route-generator-plan-t19
title: "saved_routes migration with owner-only RLS and optional local Supabase integration test"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T19
depends_on: [route-generator-plan-t18]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.8 migration `supabase/migrations/<ts>_saved_routes.sql`: table, constraints, RLS enabled, select/insert/update/delete policies on `user_id = auth.uid()`, index. Supabase CLI config for a local stack only. Integration test exercising the Supabase repo and verifying one user cannot read or modify another's rows, skipped unless `SUPABASE_INTEGRATION=1`.

Acceptance: `npm test` skips the integration test by default and CI stays green without Supabase; a static test asserts the migration enables RLS and every policy is keyed on `auth.uid()`; README documents local-stack run. Never applied to a hosted project.

## Start prompt
Goal: schema plus RLS. Read scope §2.6, §3.8, §4 security, §6 pipeline guardrail and human setup. Do not create or touch any hosted Supabase project, keys or secrets.
Not in this task: repo code (T18), auth UI (T20).

