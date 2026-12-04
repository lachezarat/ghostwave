---
name: kiro-log
description: Format and append entries to the Kiroween build log (docs/kiro-log.md). Use when logging a Kiro moment worth telling judges, at milestones, or when the user types /kiro-log to turn recent prompts and commits into log entries.
---

# Kiroween build log

`docs/kiro-log.md` is raw material for the Devpost "How we used Kiro" write-up, the blog post and the social post. Each entry is tagged with the Kiro features the write-up asks about, so each section can be assembled later by tag.

## Entry format

Append at the bottom, one entry per moment. Never rewrite earlier entries; add a follow-up entry instead.

```markdown
### YYYY-MM-DD HH:MM · Short title
- **Kiro:** one or more of IDE, CLI, Web, Crew, spec, steering, hook, skill, custom agent, subagent, MCP, PBT, power
- **What we did:** one or two sentences.
- **Result:** what happened, with numbers, file paths or task IDs.
- **Takeaway:** what we'd tell another builder (optional).
- **Quote:** the user's words or the prompt that worked (optional).
```

Use local time (`date '+%Y-%m-%d %H:%M'`). Plain words, no hype.

## /kiro-log (distill)

1. Find the time of the newest entry in `docs/kiro-log.md`.
2. Read the prompts after that time in `docs/prompt-log.local.md` (written by the UserPromptSubmit hook) and run `git log --since="<that time>" --stat`.
3. Pick the moments worth telling, using the criteria in `.kiro/steering/kiro-log.md`. Skip routine work.
4. Append the entries, then reply with the titles you added.
