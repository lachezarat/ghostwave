# Screens inventory

Every screen, dialog and panel, with its states and the mock that shows its direction (in `docs/design/ui/`). Styling follows [DESIGN.md](../../DESIGN.md).

All wave screens share the three-column shell:
- **Left:** navigation and "In this wave".
- **Center:** the wave.
- **Right:** the list of waves, or a details panel.
- **Bottom of the center column:** the scrubber.

| ID | Screen | Purpose | States | Main components | Mock | Flows |
|---|---|---|---|---|---|---|
| S1 | Home, empty | First visit, or no waves yet | Empty, loading | `display-lg` headline, "Run the demo" (primary), "New wave" (secondary), ghost illustration | — (to design) | UF1, UF2 |
| S2 | Wave, live | Work in a wave as it happens | Live, loading, empty wave ("No entries yet. Post the first task."), agent working, claim rejected, stale present | Header, chat (Message, Bubble, Marker), composer, scrubber at "Live" | `r2-1-live.png` | UF1–UF3, UF6 |
| S3 | Wave, history (chat) | Replay, and view as one agent | History as Everyone, history as an agent (ghosts), playing, at #0 ("Press play to replay this wave."), spotlight after a jump | History banner, ghost bubbles, disabled composer, scrubber | `r3-2-history-chat.png` | UF4, UF5 |
| S4 | Wave, timeline | Who read what, and when | Live, history, viewing as an agent, more than 60 events (condensed axis) | Swimlanes, read lines, playhead line, ghost cards | `r2-3-history-timeline.png` | UF5, UF7 |
| S5 | Why-stale panel | Explain a stale flag and act on it | Open, reviewed, revise requested | Panel, chain rows, ghost row, primary and secondary buttons | `r3-4-stale-details.png` | UF6 |
| S6 | New wave dialog | Create a wave | Default, validation error, creating | Dialog, inputs, agent picker | — | UF2 |
| S7 | Connect an agent dialog | Give an MCP agent access | Key not yet created, key shown once, agent connected, key revoked | Dialog, copyable fields, config snippets (Kiro, Claude Code, Cursor) | — | UF9 |
| S8 | Agents page | All agents across waves, with role and connection status | List, empty ("No agents yet. Run the demo or connect one.") | Table, avatars, status dots | — | UF9 |
| S9 | Waves list (right sidebar) | Switch between waves | Selected, unread, live, search with no results | Wave rows, Command search, "New wave" | in `r2-1-live.png` | UF2 |
| S10 | Event log sheet | The raw log and its export | Live, history (current event highlighted) | Sheet, Table, "Download log (.jsonl)" | — | UF8 |
| S11 | System states | Not found, connection lost, rate-limited, demo limit reached | One sentence and one action each, such as "Too many demo runs from here. Try again in a minute." | Empty-state layout, Sonner toast for short-lived errors | — | — |

## States every wave screen must handle

- **Loading:** skeleton rows in the wave and sidebars. Never a spinner over the whole page.
- **Connection lost:** a toast reading "Reconnecting…". The composer is disabled until Convex reconnects.
- **History mode:** the banner, the disabled composer, nothing after the playhead, and "Back to live".
- **View as an agent:** ghosts and the agent's lane or row highlighted. Read receipts stay visible.
- **Keyboard:** Space plays and pauses, the arrows step, Home and End jump to the start and live, Esc closes panels and dialogs.

## Still to design

S1, S6, S7, S8, S10 and S11 have no mocks yet. They should be designed from DESIGN.md directly, not from new image generations.
