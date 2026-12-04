---
inclusion: always
---

# Review loop: elephant and goldfish

The main session is the lead (the "elephant" in Google's Elephant-Goldfish Model). It holds the project context, drafts specs, and makes every change. Two custom agents in `.kiro/agents/` help it.

- **goldfish** reviews a document with fresh eyes. Run it before approving each spec phase, with the lens for that phase: requirements → `comprehension`, design → `design`, tasks → `readiness`. For the core spec, run a second goldfish with the `consistency` lens in parallel.
- Brief a goldfish with only the file path, the lens and an optional section. Don't explain or defend the document; that would defeat the fresh-eyes check.
- Save the merged findings, and what was changed or rejected and why, to `docs/reviews/YYYY-MM-DD-<spec>-<phase>.md`. Show any Blocker to the user before approving the phase.
- **scout** verifies external facts. Before a claim goes into a spec, the README, the video script or the blog, have scout check it. This covers competitors, "nobody does X", library and platform limits, and pricing. Billable deep research needs the user's go-ahead.
