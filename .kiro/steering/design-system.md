---
inclusion: fileMatch
fileMatchPattern: ["**/*.tsx", "**/*.jsx", "**/*.css", "DESIGN.md", "components.json"]
---

# Design system

Ghostwave's UI follows `DESIGN.md` at the repo root. It holds the tokens and the rules; read it before changing any UI.

- **Components:** use shadcn/ui components from `src/components/ui/`. Add missing ones with the shadcn CLI or MCP server instead of writing them from scratch.
- **Chat:** use shadcn's chat components (Message, Bubble, Marker, Message Scroller), not assistant-ui (`docs/adr/0010-chat-ui-shadcn-chat-components.md`).
- **Colors:** use semantic classes (`bg-background`, `text-muted-foreground`, `bg-attention`, `bg-ghost-wash`). Never hard-code hex values or Tailwind palette colors.
- **Pumpkin** (`attention`) is only for stale flags, the playhead, unread counts, the live dot and the selection tint. Never put pumpkin text on paper, and never make buttons pumpkin.
- **Ghosts** (dashed outline, ghost glyph, "Never read by …") mean one thing only: the selected agent never received or read the entry.
- **Wording:** use the terms in DESIGN.md's Voice & Content Strategy (wave, entry, claim, stale, view as). Never write that an agent "knew" something.
- **Variants:** add new ones with `cva`, named after the DESIGN.md token.
- **Token changes:** if you change a token, update DESIGN.md first, then `globals.css`, and run `npx @google/design.md lint DESIGN.md`.
- **References:** `docs/design/ui/` holds the direction mocks; `docs/product/screens.md` lists the screens and their states.
