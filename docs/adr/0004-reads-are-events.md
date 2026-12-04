# 0004. What an agent receives or reads is recorded as events, with targeted delivery

- **Status:** Proposed
- **Date:** 2026-12-04

## Context

The view-as-an-agent feature and stale flags both depend on knowing which version of each entry an agent had received or read, and when. We can't see inside a model, so "read" must mean something we can record: the server delivered that version of the entry to the agent.

wavelet, an earlier Google Wave revival for agents, found that sending every message to every agent diluted their roles and grew their context ([ADR-0009](https://git.sr.ht/~ninjapanzer/wavelet)). Agents should get only what concerns them. That also makes the views as different agents meaningfully different.

## Decision

- Whenever an MCP tool returns entries to an agent (`read_wave`, `list_my_tasks`, or a claim that returns the task's context), the server appends one `entry.read` event per entry: `{ entryId, revision }`. Reads of a revision the agent already read are skipped.
- **Delivery rules:** an agent receives:
  - the wave brief and its own role brief,
  - the tasks it claimed or was assigned,
  - entries linked to those tasks,
  - entries that mention it.

  It can ask for more with `read_wave({ all: true })`, and those reads are recorded too.
- Human reads aren't recorded at first. "View as" covers agents only.
- **UI wording:** "Read by Writer". Docs say "received or read". We never say an agent "knew" or "understood".

## Alternatives considered

- **Matrix-style "read up to here" markers:** simpler, but they can't show that an agent saw one entry and not another.
- **Asking agents to report what they read:** unreliable, and agents might skip it.

## Consequences

- One event per delivered entry adds volume. We dedupe by revision and cap the wave size (0002).
- The delivery rules need fixtures for the demo, so that Writer receives Finding v1 but not the later correction.
- The decision is still Proposed because the delivery rules may change once real agents use them.
