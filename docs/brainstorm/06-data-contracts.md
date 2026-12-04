# Data contracts (exact shapes — implement these)

## Event (append-only log; the source of truth)
```json
{
  "id": 42,
  "wave_id": "w1",
  "seq": 42,
  "ts": "2026-12-04T09:12:03.120Z",
  "actor": "researcher",
  "type": "entry.posted",
  "payload": { "entry_id": "e7", "kind": "message", "content": "Found 3 sources on X" }
}
```
Event types: `entry.posted`, `entry.claimed`, `entry.released`, `entry.completed`, `entry.edited`.

## Wave state (derived — never stored separately)
```json
{
  "wave": { "id": "w1", "title": "Launch brief" },
  "participants": [
    { "id": "human", "kind": "human", "name": "You" },
    { "id": "researcher", "kind": "agent", "name": "Researcher" },
    { "id": "writer", "kind": "agent", "name": "Writer" },
    { "id": "reviewer", "kind": "agent", "name": "Reviewer" }
  ],
  "entries": [
    {
      "id": "e7", "author": "researcher", "kind": "message",
      "content": "Found 3 sources on X", "created_seq": 42,
      "states": { "human": "unread", "writer": "read", "reviewer": "unread" },
      "claimed_by": null, "done_by": []
    }
  ]
}
```

## API (minimal set)
| Method + path | Does | Returns |
|---|---|---|
| `POST /waves` | create wave | wave_id |
| `GET /waves/:id` | current state at seq `?at=N` (default: latest) | Wave state |
| `POST /waves/:id/entries` | post entry | entry |
| `POST /waves/:id/entries/:eid/claim` | claim as `{participant}` | 200, or **409** `{ "error": "already_claimed", "by": "researcher" }` |
| `POST /waves/:id/entries/:eid/release` / `/complete` | state change | entry |
| `PATCH /waves/:id/entries/:eid` | edit | appends `entry.edited` |
| `GET /waves/:id/events` | full log (for playback) | events[] |
| `WS /waves/:id` | live updates | event stream |

## Fixtures (deterministic demo text — use verbatim)
- Researcher posts: "Found 3 sources on the launch market." then claims it, completes it.
- Writer claims "Draft the launch brief" and posts: "Draft v1 ready for review."
- Reviewer tries the same lookup as Researcher → gets 409: *already claimed by Researcher*.
- Human edits the draft entry: "Draft v2 — tightened the intro."
- These strings are fixed: playback and the video depend on them.
