# 0009. Vite, React, Tailwind v4 and shadcn/ui, themed from DESIGN.md

- **Status:** Proposed
- **Date:** 2026-12-04

## Context

We need a polished, consistent UI that agents can edit safely, hosted as static files on Netlify and talking to Convex.

## Decision

- **App:** a single-page app built with Vite, React and TypeScript, using Convex's React client. We don't need server rendering.
- **UI:** Tailwind CSS v4 and shadcn/ui. Components are copied into `src/components/ui/`, so we own and restyle them.
- **Design system:** `DESIGN.md` at the repo root holds the tokens and rules. Its values are mapped by hand to shadcn's CSS variables in `globals.css`, using the table in DESIGN.md's Implementation section.
- **Keeping them in sync:**
  - A Kiro steering file with `fileMatch` on UI files tells agents to follow DESIGN.md.
  - A hook runs `npx @google/design.md lint DESIGN.md` when DESIGN.md changes.
- **Icons and fonts:** Lucide icons. Playfair Display, Inter and IBM Plex Mono, self-hosted.

## Alternatives considered

- **Next.js:** server features we don't need, and a more complex Netlify setup.
- **Exporting tokens straight from DESIGN.md** (`design.md export --format css-tailwind`): the generated names don't match shadcn's variables, so we'd still need the mapping. Worth revisiting later.

## Consequences

- One place to change the look: edit DESIGN.md, then update `globals.css` to match.
- shadcn's registry and MCP server let Kiro add components on request.
