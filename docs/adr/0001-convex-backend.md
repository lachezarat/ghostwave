# 0001. Convex is the backend

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

Ghostwave needs a backend that:
- pushes every new event to every open screen,
- lets only the first of two simultaneous claims win,
- stays up for free through six weeks of judging,
- and is written in TypeScript, like the frontend.

The brainstorm planned a Node server with a SQLite file. Netlify and Vercel functions can't keep a writable SQLite file between calls, so that design has no free host.

## Decision

Use Convex for storage, server functions, live queries and scheduled jobs.

- Each Convex mutation runs as one serializable transaction and retries when it conflicts with another ([docs](https://docs.convex.dev/database/advanced/occ)). That is what makes claims and event numbering safe (see 0003).
- Live queries replace a hand-written WebSocket server.
- The scheduler runs the scripted demo agents and cleanup jobs.

## Alternatives considered

- **Node, SQLite and WebSockets on our own server:** simple locally, but has no free always-on host.
- **Matrix as the backend:** no compare-and-set for claims, and it keeps only each user's latest read receipt (see 0008).
- **Supabase or Postgres:** works, but every claim and counter needs the right lock or constraint by hand. Convex's own benchmark of agent-written backends ([convex/one-shot-evals](https://github.com/convex/one-shot-evals)) found that code agents usually write breaks under load on Postgres and stays correct on Convex. It's the vendor's benchmark, so we cite it with that caveat.

## Consequences

- **Free plan limits:** 1M function calls, 0.5 GB of storage and 1 GB of transfer a month, with errors if a deployment stays over them ([limits](https://docs.convex.dev/production/state/limits)). The demo therefore:
  - gives each visitor their own demo wave,
  - deletes old demo waves on a schedule,
  - and rate-limits public mutations.
- **Scrubbing happens in the browser** after the log loads, because every live update counts as a function call.
- The app depends on one vendor. The Convex backend is open source and can be self-hosted, which limits the risk.
- Convex's MCP server lets Kiro inspect the database while we build.
