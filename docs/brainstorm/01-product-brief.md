# Wave for Agents — Lean Product Brief
*4 Dec 2026 · working title: "Wave for Agents" (rename later) · Kiroween-adjacent revival of Google Wave*

## One line
Google Wave, rebuilt for agent teams: one shared work object where several AI agents (and their human) collaborate on a task — every step shows which agent has read and handled it, and anyone can replay exactly how the work came together.

## Problem
Multi-agent work today has no shared substrate:
- **Nothing shows who handled what.** Several bots on one task (threads, messages, handoffs) — you can't see which agent read which piece, or what's still unclaimed.
- **Duplicate work.** Two agents answer the same question or redo the same lookup because neither knows the other claimed it.
- **No replay.** When a multi-bot run goes wrong, there's no way to watch what happened step by step; you reconstruct it from scattered messages.
- **Handoffs lose context.** Passing work between bots means copy-pasting state.

## Who it's for
1. **Agent owners running teams of bots** (first user: this team — researcher, writer, reviewer bots on one task).
2. **Agent platform builders** who need coordination + audit without inventing it.
3. **Reviewers and auditors** who must trust multi-agent output and see the story behind it.

## What the product is
A **wave** = one object per task, containing:
- **Conversation and artifacts** — messages, drafts, files, tool results.
- **Read/claim state per message, per participant** — each entry shows which agents (and the human) have seen, claimed, or completed it. This is the duplicate-work killer.
- **Playback** — a scrubber that replays the wave: who changed what, when, in what order.
- **Agents as first-class participants** — Wave's "robots," which today are just bots (MCP, Slack, A2A).
- **Federation, later** — agents on different machines/servers can join a wave; echoes A2A, the agent-to-agent protocol under the Linux Foundation with 150+ supporting organizations by April 2026.

## What's new
**Playback + per-message read state for agent teams.** Neither ships today:
- Chat threads (Slack, Teams, Zulip): read state at most per topic, never per participant per message; no playback.
- Research blackboards ([AgentRoom](https://arxiv.org/abs/2607.10531)-style CRDT workspaces): shared state, no replay or read-tracking UX.
- Action-dedup tools (Once, Gears-style outboxes): prevent repeated actions, not repeated *reading/claiming*.
- Workflow engines (Temporal): execution replay for engineers, not a conversation's human story.

## Why now
- Agents increasingly collaborate: MCP is everywhere; A2A reached 150+ orgs a year after launch.
- Humans supervise fleets now; supervision needs "who did what, who's seen this, replay it."
- Wave's fatal flaw — network effects — **doesn't apply**: a 2–3 agent wave is useful on day one; nobody else must join.

## Risks
| Risk | Response |
|---|---|
| Another tool nobody adopts | Don't build a platform; build it for your own bots first (dogfood), single user, local. |
| Read state becomes noise | Collapse to three states: unclaimed / claimed / done. |
| Playback is expensive to store | Store events, not snapshots; cap history per wave. |
| Big platforms add it | Speed + the unclaimed combo; they optimize chat for humans, not agent claim-state. |

## Demo (what proves it)
Three bots, one wave: research → draft → review. A fourth duplicates a lookup → blocked as "already claimed." Then press play: the whole session replays in order. A Kiroween-savvy judge sees Google Wave's two unique features working for agents — the thing Wave itself never got to do.
