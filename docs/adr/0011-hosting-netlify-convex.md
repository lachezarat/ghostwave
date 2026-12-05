# 0011. Netlify hosts the frontend, Convex Cloud the backend

- **Status:** Accepted
- **Date:** 2026-12-04
- **Updated:** 2026-12-05 (backend on the Starter plan, not the Free plan)

## Context

The rules require a public URL that works through the judging period (16 December 2026 to 29 January 2027).

## Decision

- **Frontend:** a static build hosted on Netlify, built with `npx convex deploy --cmd 'npm run build'` and a `CONVEX_DEPLOY_KEY` ([guide](https://docs.convex.dev/production/hosting/netlify)).
- **Backend:** a production deployment on Convex Cloud's **Starter** plan. Starter includes the Free allowances (1M function calls, 0.5 GB storage, 1 GB/month database I/O) and keeps serving past them, billing $2.20 per extra 1M function calls, $0.22 per extra GB of database I/O and $0.22 per extra GB-month of storage ([Convex limits](https://docs.convex.dev/production/state/limits), checked 2026-12-05). A deployment spike during judging therefore degrades into a small bill, not a disabled site. Self-hosting the open-source backend ([self-hosting docs](https://docs.convex.dev/self-hosting)) is a documented fallback. A Convex usage-limit disable threshold caps the worst-case spend (see the wave-core design's Cost budget).
- **Protecting the public demo:**
  - per-visitor demo waves,
  - a scheduled job that deletes demo waves older than 24 hours,
  - Convex's rate limiter on public mutations,
  - caps on entry length and wave size.

## Consequences

- We set up Netlify with Kiro's Netlify power, which also gives the write-up a power to describe.
- No secrets in the repo. The deploy key lives only in Netlify's environment settings.
