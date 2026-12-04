# Feature matrix

Every feature with its priority, the spec that builds it, the screens it appears on, and what it shows judges about Kiro.

**Priorities:**
- **Must:** the 3-minute demo breaks without it.
- **Should:** expected by judges, and planned.
- **Could:** only if time allows.
- **Later:** pitched as the next step, not built.

**Specs:**
- `wave-core`: the event log, `fold`, claims, reads and stale flags.
- `wave-ui`: screens and design system.
- `wave-agents`: the MCP endpoint, scripted agents and Kiro wave agents.

Screen IDs refer to [screens.md](screens.md). Flow IDs refer to [user-flows.md](user-flows.md). ADRs are in [docs/adr](../adr/README.md).

| ID | Feature | What it does | Priority | Spec | Screens / flows | Kiro showcase |
|---|---|---|---|---|---|---|
| F1 | Waves | Create, list, open and archive waves; each wave holds one task's work | Must | core, ui | S2, S6, S9 / UF2 | Spec |
| F2 | Entries | Post tasks, findings, drafts and messages; structured cards inside bubbles | Must | core, ui | S2 / UF2, UF3 | Spec |
| F3 | Enforced claims | One transaction checks and claims a task; the loser gets "already claimed by Researcher" as an event (ADR 0003) | Must | core | S2, S4 / UF3 | Property-based test: exactly one winner |
| F4 | Complete, release, expire | Mark done, give a task back, expire a claim after 10 minutes without activity | Should | core | S2 / UF3 | Spec |
| F5 | Edits as revisions | An edit appends a new revision; old revisions stay in the replay | Must | core | S2, S3 / UF6 | Property-based test |
| F6 | Read records | Every entry an agent receives is recorded with its revision (ADR 0004) | Must | core, agents | S2, S4 / UF3 | Spec |
| F7 | Targeted delivery | Agents get only their tasks, linked entries and mentions | Should | agents | — / UF3 | Steering (role briefs) |
| F8 | Live updates | Every screen updates as events arrive (Convex live queries) | Must | core, ui | S2 / UF1 | — |
| F9 | Replay scrubber | Play, pause, step, keyboard control, shareable `?at=` links; read-only in history | Must | ui | S3, S4 / UF4 | Property-based test: replay equals `fold` of a prefix |
| F10 | View as an agent | Show the wave as of event N with only what the agent received or read | Must | core, ui | S3, S4 / UF5 | Property-based test: no future events |
| F11 | Ghost entries | Entries the agent never received or read appear as ghosts | Must | ui | S3, S4 / UF5 | DESIGN.md |
| F12 | Stale flags | Work built on an older revision gets a flag that links to the read (ADR 0005) | Must | core, ui | S2, S3, S5 / UF6 | Property-based test |
| F13 | Why-stale panel | Shows the chain, with "Ask Writer to revise" and "Mark as reviewed" | Should | ui | S5 / UF6 | — |
| F14 | Timeline view | Swimlanes per participant with read lines and the playhead | Should | ui | S4 / UF7 | — |
| F15 | Event log and export | Log panel and "Download log (.jsonl)" | Should | core, ui | S10 / UF8 | — |
| F16 | MCP endpoint | Agents join a wave by URL and API key (ADR 0006) | Must | agents | S7 / UF9 | MCP |
| F17 | Scripted demo | "Run the demo" plays the Launch brief scene in a fresh wave per visitor | Must | agents | S1, S2 / UF1 | Hook: demo regression check |
| F18 | Kiro wave agents | `wave-researcher`, `wave-writer` and `wave-reviewer` as custom agents run from Kiro (ADR 0007) | Should | agents | — / UF9 | Custom agents, subagents, CLI |
| F19 | Role briefs | Each agent's instructions are posted into the wave and appear in the replay | Should | agents | S2 | Steering |
| F20 | Claim stress demo | 20 agents claim one task at once; exactly one wins | Could | agents | S2, S4 | Property-based test |
| F21 | Presence | Who is watching or working right now (Convex presence component) | Could | ui | S2 | — |
| F22 | Abuse protection | Rate limits, size caps, cleanup of demo waves (ADR 0011) | Must | core | S11 | — |
| F23 | Empty, loading and error states | One sentence and one action for each | Must | ui | S1, S11 | DESIGN.md |
| F24 | Matrix mirror | Wave events mirrored to a Matrix room, read-only (ADR 0008) | Later | — | — | — |
| F25 | Evaluation | Failure attribution and grading on what each agent read; re-run from step N | Later | — | — | — |
| F26 | Dark theme | Paper and ink swapped, same single accent | Later | ui | — | DESIGN.md |

## The demo path

The Must features in the order the demo shows them: F17 → F1 → F2 → F3 → F6 → F5 → F12 → F9 → F10 → F11.

If one of these fails, stop and fix it before working on any Should feature.
