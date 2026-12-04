# Design (defaults chosen — implement these, don't re-decide)

## Shape
Local-first web app + tiny agent runner. One process serves UI and API; agents are local scripts that talk to the same API a human would.

```
[human UI] ─┐
[agent 1] ──┼─ HTTP/WebSocket ─→ [core: wave server] ─→ [SQLite event log]
[agent 2] ──┘                        (append-only)
[agent 3] ──┘
```

## Stack (defaults)
- **TypeScript + Node** for core and agents. **Vite + React** for the UI. **SQLite** (better-sqlite3) for storage. No cloud services.
- Real-time via WebSocket (or SSE) for updates; polling is an acceptable fallback.
- Agents: plain Node scripts using the same HTTP API. Scripted outputs (see 06 for fixtures).

## Core model: event-sourced waves
- **Every action is an event**, appended in order: `entry.posted`, `entry.claimed`, `entry.released`, `entry.completed`, `entry.edited`.
- Current wave state = fold of events. Playback at time T = fold of first N events. One mechanism serves both — do not build a second history system.
- Events are immutable; edits append `entry.edited` with the new content (previous content stays in history).

## Claims (duplicate-work killer)
- `entry.claimed` stores the claimer. Server rejects concurrent claims for the same entry with HTTP 409 + claimant name.
- State machine per (entry, participant): `unread → read → claimed → done`, with `released` returning to `read`.

## Playback UI
- A timeline slider over event sequence numbers. Position = "after event N".
- While scrubbing: banner "Viewing history — wave frozen at HH:MM", input disabled.
- Play = auto-advance N at ~4 events/sec. Space toggles.

## UI layout (one screen)
- Left: participants with state chips. Center: entries (author, time, content, state chips per participant). Right or bottom: the playback timeline.
- Status colors: unread = neutral, read = blue, claimed = amber, done = green. Same colors everywhere.

## Guardrails
- Log before render: API writes the event, then broadcasts. UI never shows unconfirmed state.
- No secrets, no network dependency in demo path, scripted agents deterministic (fixed seeds/texts).
- Keep the event log human-readable (JSON lines) — the demo may show it once, it's evidence.
