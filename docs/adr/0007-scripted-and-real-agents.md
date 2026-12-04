# 0007. Scripted agents for the public demo, real Kiro agents for the video

- **Status:** Proposed. Real agents still need the user's confirmation.
- **Date:** 2026-12-04

## Context

Judges must see the same scene every time, at no cost. If every agent is scripted, though, the project looks like a mockup.

## Decision

- **Scripted agents:** Convex scheduled functions play Researcher, Writer and Reviewer with fixed text from a fixtures file. "Run the demo" creates a fresh wave per visitor and plays the scene in about 60 seconds. The scripted agents use the same mutations as real agents.
- **Real agents:** three Kiro custom agents, `.kiro/agents/wave-researcher.md`, `wave-writer.md` and `wave-reviewer.md`. Each has a role prompt and only the Ghostwave MCP tools. We run them as parallel subagents in Kiro IDE, or headless in Kiro CLI, for the video and the README.
- The `wave-` prefix keeps them apart from the agents that build the project (`goldfish`, `scout`).

## Consequences

- The demo never depends on an AI model call.
- Real-agent runs vary and use credits, so we record them once for the video.
- Kiro is shown running the product as well as building it.
