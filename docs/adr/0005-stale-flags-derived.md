# 0005. Stale flags are computed from reads and edits, and never block

- **Status:** Accepted. Exactly how `basedOn` is set is still proposed.
- **Date:** 2026-12-04

## Context

When an entry changes after an agent read it, the work that agent built on the old version may be wrong. We want to point at that work and the read behind it, without stopping the team. SpecManager does this for documents with non-blocking badges, and agent-coherence does it for files. We apply it to entries in a shared wave and link each flag back to the replay.

## Decision

- Each posted entry records `basedOn`: a list of `{ entryId, revision }` pairs.
  - **Proposed default:** the entries the agent received or read since it claimed its current task.
  - An agent can pass `based_on` explicitly to narrow the list.
- An entry is stale when any entry in its `basedOn` list now has a newer revision. Stale status is computed by `fold`, never stored.
- **The flag shows:**
  - which entry changed (v1 → v2),
  - which agent read the old version,
  - and the event number of that read.

  "Jump to Writer's read" moves the scrubber there.
- Flags warn and never block. The panel offers "Ask Writer to revise", which posts a task to Writer, and "Mark as reviewed", which appends `flag.reviewed`.

## Consequences

- The default `basedOn` may flag too much. We'll check it against the demo fixtures and against real agents.
- **Property-based test:** an entry is stale exactly when a `basedOn` revision has since been superseded.
