# 0001. Convex is the backend

- **Status:** Accepted
- **Date:** 2026-12-04
- **Updated:** 2026-12-05 (production runs on the Starter plan, not the Free plan)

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

## Decision: plan (updated 2026-12-05)

Production runs on Convex Cloud's **Starter** plan, not the Free plan. The user's reasoning: *"we can also selfhost convex right? if so why we are limiting ourselfs with this free tier? also if needed we can move to paid ones? prefer to focus on quality of logs"*.

Starter includes the Free monthly allowances and keeps serving past them with usage-based pricing, so a traffic spike during judging degrades into a small bill instead of a disabled deployment. Beyond the included 1M function calls, 0.5 GB database storage and 1 GB/month database I/O, Starter bills **$2.20 per additional 1M function calls, $0.22 per additional GB-month of storage and $0.22 per additional GB of database I/O** ([Convex limits](https://docs.convex.dev/production/state/limits), checked 2026-12-05). Self-hosting the open-source Convex backend ([self-hosting docs](https://docs.convex.dev/self-hosting)) removes the per-unit bill and stays available as a fallback.

## Consequences

- **Spend is predictable, not capped by the plan.** The demo still gives each visitor their own demo wave, deletes old demo waves on a schedule, and rate-limits public mutations — now to bound cost and abuse rather than to fit a hard Free-plan ceiling. A Convex usage-limit disable threshold sets the hard dollar guard (see the wave-core design's Cost budget).
- **Log quality comes before squeezing database I/O.** The wave-core design folds the whole event log on every write for one source of truth, and accepts the read cost that brings, rather than keeping a second indexed copy of the state to save I/O.
- **Scrubbing happens in the browser** after the log loads; it is also where the replay, view-as and export run.
- The app depends on one vendor. The Convex backend is open source and can be self-hosted, which limits the risk.
- Convex's MCP server lets Kiro inspect the database while we build.
