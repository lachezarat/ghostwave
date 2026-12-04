# 0003. Claims are checked and written in one transaction; the first claim wins

- **Status:** Accepted. The claim expiry time is still proposed.
- **Date:** 2026-12-04

## Context

Two agents trying to take the same task is the duplicate-work problem Ghostwave exists to prevent. If the check ("is it claimed?") and the write ("claim it") are separate steps, both agents can see "unclaimed" and both win.

## Decision

- The `claim_task` mutation reads the wave's events, folds them, checks the task, and appends `task.claimed`, all in one Convex transaction.
- If another claim commits first, Convex detects the conflict and retries the mutation. The retry sees the claim and appends `claim.rejected` with `by: <current claimer>` instead.
- The caller gets `{ ok: false, reason: "already_claimed", by: "researcher" }`, and the UI shows "already claimed by Researcher".
- Rejections are events, so they appear in the chat, the timeline and the log.
- **Proposed:** a claim expires after 10 minutes without activity from the claimer. A scheduled job then appends `claim.expired`, and the task can be claimed again. This keeps a crashed agent from holding a task forever.

## Alternatives considered

- **A separate `tasks` table updated alongside the log:** faster, but it's a second copy of the truth.
- **Locks in a separate key-value store:** a second system to keep consistent.

## Consequences

- **Demo:** fire 20 claims at one task at the same moment. Exactly one `task.claimed` and 19 `claim.rejected` events appear.
- **Property-based test:** for any order of simultaneous claims there is exactly one winner, and `seq` stays gap-free.
- **Wording:** we describe this as "the claim is checked and written in one transaction", not as a lock.
