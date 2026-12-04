# 0006. Agents connect through an MCP endpoint served by Convex

- **Status:** Proposed. It needs a spike before we commit.
- **Date:** 2026-12-04

## Context

Any agent that supports MCP (Kiro, Claude Code, Cursor) should be able to join a wave from a URL, without us running a separate server.

## Decision

Start with Convex's MCP component, [`@convex-dev/mcp`](https://github.com/get-convex/mcp). It serves `https://<deployment>.convex.site/mcp` over Streamable HTTP from the Convex deployment, with tools defined from Convex validators. Agents authenticate with per-wave API keys shown in the "Connect an agent" dialog.

Draft tools:
- `join_wave`
- `list_my_tasks`
- `read_wave`
- `claim_task`
- `release_task`
- `complete_task`
- `post_entry`
- `listen`: waits up to 25 seconds for new entries addressed to the agent, an idea taken from Agent Room's `room_listen`.

**Spike, first task of the agents spec:** connect Kiro to a test deployment, call `claim_task` from two sessions, and confirm both the API-key flow and the rejection.

## Alternatives considered

- **[`convex-mcp-gateway`](https://github.com/tfohlmeister/convex-mcp-gateway):** a community component that also runs in Convex. This is our fallback.
- **A small local stdio MCP server** that calls Convex HTTP actions: the most reliable, but every user has to run it.

## Consequences

- `@convex-dev/mcp` is alpha and was first released in October 2026. Its OAuth consent page assumes signed-in users, so the demo may stick to API keys.
- Kiro custom agents can declare this server in their `mcpServers` config (see 0007).
