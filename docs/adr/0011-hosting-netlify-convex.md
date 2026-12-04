# 0011. Netlify hosts the frontend, Convex Cloud the backend

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

The rules require a public URL that works through the judging period (16 December 2026 to 29 January 2027).

## Decision

- **Frontend:** a static build hosted on Netlify, built with `npx convex deploy --cmd 'npm run build'` and a `CONVEX_DEPLOY_KEY` ([guide](https://docs.convex.dev/production/hosting/netlify)).
- **Backend:** a production deployment on Convex Cloud's Free plan.
- **Protecting the public demo:**
  - per-visitor demo waves,
  - a scheduled job that deletes demo waves older than 24 hours,
  - Convex's rate limiter on public mutations,
  - caps on entry length and wave size.

## Consequences

- We set up Netlify with Kiro's Netlify power, which also gives the write-up a power to describe.
- No secrets in the repo. The deploy key lives only in Netlify's environment settings.
