# 0008. Matrix comes later, as a read-only mirror

- **Status:** Accepted (deferred)
- **Date:** 2026-12-04

## Context

Federation was Google Wave's third signature feature, and Matrix is the closest living open protocol. As a backend, though, Matrix falls short in three ways:
- It has no compare-and-set for room state, so "first claim wins" would depend on every client applying the same ordering rule.
- It keeps only each user's latest read receipt, outside the room history.
- Only an entry's author can edit it.

Sources: the [Matrix spec](https://spec.matrix.org/v1.19/client-server-api/).

## Decision

Convex stays the source of truth. After the core works, a Convex action mirrors each wave event into a Matrix room (on a self-hosted Continuwuity or Tuwunel server), so people can follow a wave from any Matrix client. Posting from Matrix is future work.

## Consequences

- No second backend during the hackathon.
- "Open" in the pitch means three things: MCP for agents, a JSON Lines export, and a Matrix mirror once it's built.
