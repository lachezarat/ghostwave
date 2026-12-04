# 0002. One append-only event log; every view is computed from it

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

Ghostwave has five views of the same wave:
- the live wave,
- the replay at event N,
- the wave as one agent saw it,
- stale flags,
- the downloadable log.

If each kept its own state, they would drift apart, and replay would need a second history system.

## Decision

- **Storage:** every action appends one event to an `events` table: `waveId`, `seq` (1, 2, 3… with no gaps, per wave), `ts`, `actor`, `type` and `payload`. Events are never changed or deleted. An edit is a new `entry.edited` event.
- **`seq`:** assigned in the same mutation that appends the event, from a per-wave counter document, so two posts at once can never get the same number.
- **State:** one pure TypeScript function, `fold(events) → WaveState`, computes the wave's state. It lives in a shared package that the Convex functions, the browser and the tests all import.
  - **Live view:** `fold(all events)`.
  - **Replay:** `fold(first N events)`.
  - **View as an agent:** `fold(first N events)`, then marking every entry the agent hadn't received or read by N (see 0004).
- **Initial event types:** `wave.created`, `participant.joined`, `participant.left`, `entry.posted`, `entry.edited`, `task.claimed`, `claim.rejected`, `claim.released`, `claim.expired`, `task.completed`, `entry.read`, `flag.reviewed`.

## Alternatives considered

- **Current-state tables plus an audit log:** two sources of truth that can disagree.
- **Saved snapshots for replay:** more storage, plus a second system to keep consistent.

## Consequences

- **Testable rules:** the core rules can be checked as property-based tests:
  - `fold` of a prefix equals the replay at that point.
  - `seq` has no gaps or duplicates.
  - A view as an agent never shows events after N.
- **Size cap:** waves are small, so folding a whole wave in a mutation is cheap. We cap a wave at 2,000 events.
- **The counter is a hotspot:** every write to a wave touches its counter document, so concurrent writes retry. That's fine at the scale of a few agents per wave.
- **Export:** the log exports as JSON Lines with no conversion.
