# Architecture decision records

Each record states one decision, why it was made, and what it costs. **Accepted** means agreed with the user. **Proposed** means it's the current plan but still needs a spike or the user's confirmation. To change a decision, add a new record that replaces the old one instead of rewriting it.

| # | Decision | Status |
|---|---|---|
| [0001](0001-convex-backend.md) | Convex is the backend | Accepted |
| [0002](0002-event-log-source-of-truth.md) | One append-only event log; every view is computed from it | Accepted |
| [0003](0003-claims-in-one-transaction.md) | Claims are checked and written in one transaction; the first claim wins | Accepted |
| [0004](0004-reads-are-events.md) | What an agent receives or reads is recorded as events, with targeted delivery | Proposed |
| [0005](0005-stale-flags-derived.md) | Stale flags are computed from reads and edits, and never block | Accepted |
| [0006](0006-mcp-endpoint-on-convex.md) | Agents connect through an MCP endpoint served by Convex | Proposed |
| [0007](0007-scripted-and-real-agents.md) | Scripted agents for the public demo, real Kiro agents for the video | Proposed |
| [0008](0008-matrix-later-mirror.md) | Matrix comes later, as a read-only mirror | Accepted |
| [0009](0009-frontend-stack.md) | Vite, React, Tailwind v4 and shadcn/ui, themed from DESIGN.md | Proposed |
| [0010](0010-chat-ui-shadcn-chat-components.md) | The chat uses shadcn's chat components, not assistant-ui | Proposed |
| [0011](0011-hosting-netlify-convex.md) | Netlify hosts the frontend, Convex Cloud the backend | Accepted |
| [0012](0012-visitor-sessions.md) | Visitor sessions are tokens issued by Wave_Core | Accepted |

Template for a new record:

```markdown
# NNNN. Title

- **Status:** Proposed | Accepted | Replaced by NNNN
- **Date:** YYYY-MM-DD

## Context
## Decision
## Alternatives considered
## Consequences
```
