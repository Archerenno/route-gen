---
id: route-generator-plan-t20
title: "Supabase magic-link sign-in UI, session handling, and graceful hiding when Supabase is not configured"
type: task
status: open
priority: med
labels: [epic:route-generator-plan]
epic: route-generator-plan
task: T20
depends_on: [route-generator-plan-t15]
scope: plan/epics/route-generator-plan/scope.md
---

## Description
Scope §3.7 Auth: sign-in prompt (email magic link via supabase-js, redirect to `SITE_URL`), signed-in state and sign-out, session persistence, copy advising opening the link in the same browser, and a notice hiding sign-in/save when Supabase env is absent. Auth state exposed through a small hook/context with a fake for tests.

Acceptance: UI tests with a stubbed auth client for request link, success/error, session restore, sign-out, and unconfigured mode; no network.

## Start prompt
Goal: auth UI. Read scope §2.6 auth, §3.7 Auth and Config, §6 magic-link risk. No provider or redirect configuration in any hosted project; that is the human's.
Not in this task: saving routes (T21), migration (T19).

