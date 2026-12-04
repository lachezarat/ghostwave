# Prior art (what exists; how this differs)

*All verified in research on 2–4 Dec 2026. Put this in the repo README too — judges check honesty about prior art.*

| Existing work | What it does | How we differ |
|---|---|---|
| **Google Wave** (2009–2012) | Live doc+conversation with playback, robots, read states, federation | Died on network effects (everyone had to join). We take its two lost features and point them at agent teams — 3 bots are useful alone. |
| **Zulip** | Threaded chat with unread per topic | Read state at topic level; no per-participant-per-message state, no replay of the workspace. |
| **Slack/Teams threads + bots** | Bots as participants; theads | Bots are participants, but no claim/read tracking per message, no playback. |
| **Motif** (arXiv 2607.10531) | Watches browsing, suggests automations | Discovery of tasks; not a shared coordination object. |
| **AgentRoom / CRDT workspaces** | Multi-agent shared workspace research | Shared state without replay or read-state UX — research, not the product loop. |
| **Once / Gears-style outboxes** | Prevent duplicate *actions* (dedup of sends) | Prevent repeated actions; we prevent repeated *reading/claiming* of the same work item. Complementary. |
| **Temporal / workflow engines** | Durable execution + technical replay for engineers | Replay for machine debugging; ours is the human story of a shared task. |
| **A2A protocol** (Linux Foundation; 150+ orgs by Apr 2026) | Agent-to-agent interop across servers | We don't compete: we design the wave so federation is possible later. |

## One-line positioning
Everyone is building smarter agents; **nobody rebuilt the shared object they work in.** Playback + per-message read state for agent teams is the unclaimed pair.
