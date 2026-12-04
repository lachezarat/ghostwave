---
inclusion: always
---

# Build log for the Kiroween write-up

This project is a Kiroween 2026 entry. Judges score how well we used Kiro, and the blog post needs real material, so keep `docs/kiro-log.md` current as we work.

- Before ending a turn that had a moment worth telling judges or blog readers, append one entry to `docs/kiro-log.md`. Follow the format in the `kiro-log` skill.
- Worth logging: a Kiro feature used (spec, steering, hook, skill, custom agent, subagent, MCP, property-based test, power, IDE vs CLI); a decision and its reason; a spec or steering change that improved the output; something Kiro caught, got wrong, or surprised us with; a prompt that worked well.
- Not worth logging: routine edits, retries, anything already logged.
- Facts only. Quote the user's own words when they explain a decision. Never log secrets, tokens or personal data.
- Only the main session writes the log. Subagents such as goldfish and scout put log-worthy notes in their reply instead.
